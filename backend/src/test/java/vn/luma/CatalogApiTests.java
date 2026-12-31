package vn.luma;

import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import vn.luma.services.IdentityService;
import vn.luma.models.dtos.IdentityModels;
import java.net.*;
import java.net.http.*;
import java.util.*;
import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class CatalogApiTests {
    @LocalServerPort int port;
    @Autowired IdentityService identities;
    @Autowired org.springframework.jdbc.core.JdbcTemplate db;

    @Autowired org.springframework.transaction.PlatformTransactionManager txManager;
    @Autowired vn.luma.repositories.JobRepository jobStore;
    @Autowired vn.luma.services.JobService jobService;

    @Test void retryLeaseRefundAndCancellationAreAtomic() throws Exception {
        var account=user("LEARNER");
        var owner=UUID.fromString(expectPhase8(account,"GET","/me",null,200).get("id").asText());
        // Keep jobs inside this transaction so the scheduled worker cannot claim them during assertions.
        new org.springframework.transaction.support.TransactionTemplate(txManager).executeWithoutResult(tx->{
            var request=new vn.luma.models.dtos.AssessmentModels.SubmitImport(
                "youtube:abcdefghijk","PRIVATE","Test","One line.",true,UUID.randomUUID());
            var first=jobService.submit(owner,null,request);
            assertThat(jobService.submit(owner,null,request)).isEqualTo(first);
            for(int n=1;n<=3;n++){
                db.update("UPDATE learning_job SET available_at=CURRENT_TIMESTAMP WHERE id=?",first.jobId());
                var active=jobStore.claim(10).orElseThrow().info();
                assertThat(active.id()).isEqualTo(first.jobId());
                assertThat(active.attempts()).isEqualTo(n);
                jobStore.fail(active,"TIMEOUT",true);
                jobStore.finish(active,"stale response");
                var task=jobService.get(owner,first.jobId());
                assertThat(task.job().state()).isEqualTo(n<3?"QUEUED":"FAILED");
                assertThat(task.remaining()).isEqualTo(n<3?19:20);
            }
            assertThat(jobService.submit(owner,null,request).jobId()).isEqualTo(first.jobId());
            var last=jobService.submit(owner,null,new vn.luma.models.dtos.AssessmentModels.SubmitImport(
                "youtube:abcdefghijk","PRIVATE","New request","Retry now.",true,UUID.randomUUID()));
            var lease=jobStore.claim(10).orElseThrow().info();
            assertThat(jobService.cancel(owner,last.jobId()).remaining()).isEqualTo(20);
            jobStore.finish(lease,"stale response");
            assertThat(jobService.get(owner,last.jobId()).job().state()).isEqualTo("CANCELLED");
            tx.setRollbackOnly();
        });
    }

    JsonNode expectPhase8(Browser b,String method,String path,Object body,int status) throws Exception {
        var res=call(b,method,path,body);
        assertThat(res.statusCode()).as(method+" "+path+" "+res.body()).isEqualTo(status);
        return status==204?null:json.readTree(res.body());
    }

    JsonNode awaitJob(Browser user,JsonNode receipt,String target) throws Exception {
        for(int n=0;n<120;n++){
            var result=expectPhase8(user,"GET","/jobs/"+receipt.get("jobId").asText(),null,200);
            if(List.of("SUCCEEDED","CANCELLED","FAILED").contains(result.get("job").get("state").asText())){
                assertThat(result.get("job").get("state").asText()).as(result.toString()).isEqualTo(target);
                return result;
            }
            Thread.sleep(100);
        }
        throw new AssertionError("Worker did not finish");
    }

    @Test void submissionsKeepTheirOriginalDraftAndAreChargedOnce() throws Exception {
        var learner=user("LEARNER");
        var other=user("LEARNER");
        var prompts=expectPhase8(learner,"GET","/writing/prompts?mode=SENTENCE&level=A2",null,200);
        assertThat(prompts.toString()).contains("directions").doesNotContain("reference","IELTS");
        String path="/drafts/directions";
        for(int i=1;i<=3;i++)expectPhase8(learner,"PUT",path,Map.of("body","My answer "+i,"sectionId","main","baseRevision",i-1),200);
        var form=Map.of("promptId","directions","draftRevision",3,"hintIds",List.of("1"),"clientKey",UUID.randomUUID());
        var receipt=expectPhase8(learner,"POST","/writing/submissions",form,202);
        var change=Map.of("body","Keep writing","sectionId","main","baseRevision",3);
        expectPhase8(learner,"PUT",path,change,200);
        expectPhase8(learner,"PUT",path,change,409);
        assertThat(expectPhase8(learner,"POST","/writing/submissions",form,202)).isEqualTo(receipt);
        assertThat(receipt.get("remaining").asInt()).isEqualTo(19);
        var result=awaitJob(learner,receipt,"SUCCEEDED");
        assertThat(result.get("submission").get("body").asText()).isEqualTo("My answer 3");
        assertThat(result.get("feedback").get("score").isNull()).isTrue();
        assertThat(expectPhase8(learner,"GET",path,null,200).get(0).get("body").asText()).isEqualTo("Keep writing");
        expectPhase8(other,"GET","/jobs/"+receipt.get("jobId").asText(),null,404);
        expectPhase8(other,"GET","/editor/calibration",null,403);
        var editor=user("EDITOR");
        var samples=expectPhase8(editor,"GET","/editor/calibration",null,200);
        for(var sample:samples)if(sample.get("rubricVersion").asText().equals("sentence-v1")){
            var pair=sample.get("samples");
            var provider=sample.get("providerVersion").asText();
            var approve="/editor/calibration/sentence-v1";
            expectPhase8(editor,"POST",approve,Map.of("marks",List.of(0,0),"providerVersion",provider),400);
            expectPhase8(editor,"POST",approve,Map.of("marks",List.of(pair.get(0).get("score").asInt(),
                pair.get(1).get("score").asInt()),"providerVersion",provider),200);
        }
        assertThat(awaitJob(learner,receipt,"SUCCEEDED").get("feedback").get("score").isNumber()).isTrue();
        expectPhase8(learner,"PUT",path,Map.of("body","123","sectionId","main","baseRevision",4),200);
        var next=expectPhase8(learner,"POST","/writing/submissions",Map.of("promptId","directions","draftRevision",5,
            "hintIds",List.of(),"parentId",result.get("submission").get("id").asText(),"clientKey",UUID.randomUUID()),202);
        assertThat(awaitJob(learner,next,"SUCCEEDED").get("feedback").get("score").asInt(-1)).isZero();
    }

    @Test void permittedSubtitlesRequireConsentAndPublicationAndFailedJobsRefund() throws Exception {
        var learner=user("LEARNER");
        var other=user("LEARNER");
        var form=new HashMap<String,Object>(Map.of("sourceRef","youtube:abcdefghijk","title","Sample",
            "visibility","COMMUNITY","transcript","| missing","consent",false,"clientKey",UUID.randomUUID()));
        expectPhase8(learner,"POST","/imports",form,400);
        form.put("consent",true);
        var bad=expectPhase8(learner,"POST","/imports",form,202);
        assertThat(awaitJob(learner,bad,"FAILED").get("remaining").asInt()).isEqualTo(20);
        form.put("transcript","I am here.\nSee you soon. | Hẹn gặp lại.");
        expectPhase8(learner,"POST","/imports",form,409);
        form.put("clientKey",UUID.randomUUID());
        var ok=expectPhase8(learner,"POST","/imports",form,202);
        String path="/imports/"+awaitJob(learner,ok,"SUCCEEDED").get("job").get("resultRef").asText();
        expectPhase8(other,"GET",path,null,404);
        var parts=expectPhase8(learner,"GET",path,null,200).get("segments");
        assertThat(parts.size()).isEqualTo(2);
        var publish=Map.of("version",0,"segments",parts);
        expectPhase8(learner,"PUT",path+"/publish",Map.of("version",0,"segments",List.of(parts.get(0),parts.get(0))),400);
        expectPhase8(learner,"PUT",path+"/publish",publish,200);
        expectPhase8(learner,"PUT",path+"/publish",publish,409);
        expectPhase8(other,"GET",path,null,200);
        expectPhase8(other,"PUT",path+"/publish",publish,404);
    }

    @Test void speechConsentOwnershipAndRemoval() throws Exception {
        var editor=user("EDITOR");
        var learner=user("LEARNER");
        var other=user("LEARNER");
        var live=publish(editor,create(editor,draft(slug())));
        var room=expectPhase8(learner,"POST","/sessions",Map.of("lessonId",live.get("lessonId").asText(),
            "revisionId",live.get("revisionId").asText(),"mode","shadowing","resume",true,"clientKey","open-1"),200);
        String path="/sessions/"+room.get("sessionId").asText();
        var segment=room.get("lines").get(0).get("segmentId").asText();
        var bytes=java.nio.ByteBuffer.allocate(32044).order(java.nio.ByteOrder.LITTLE_ENDIAN);
        bytes.putInt(0x46464952).putInt(32036).putInt(0x45564157).putInt(0x20746d66).putInt(16)
            .putShort((short)1).putShort((short)1).putInt(16000).putInt(32000).putShort((short)2).putShort((short)16)
            .putInt(0x61746164).putInt(32000);
        var form=new HashMap<String,Object>(Map.of("segmentId",segment,"consent",true,"clientKey",UUID.randomUUID(),"wav","YWJj"));
        expectPhase8(learner,"POST",path+"/recordings",form,400);
        form.put("wav",Base64.getEncoder().encodeToString(bytes.array()));
        form.put("consent",false);
        expectPhase8(learner,"POST",path+"/recordings",form,400);
        form.put("consent",true);
        var file=expectPhase8(learner,"POST",path+"/recordings",form,200);
        assertThat(expectPhase8(learner,"POST",path+"/recordings",form,200)).isEqualTo(file);
        String id=file.get("recordingRef").asText();
        var speech=Map.of("segmentId",segment,"recordingRef",id,"consent",true,"clientKey",UUID.randomUUID());
        expectPhase8(other,"POST",path+"/speech",speech,404);
        var receipt=expectPhase8(learner,"POST",path+"/speech",speech,202);
        assertThat(awaitJob(learner,receipt,"SUCCEEDED").get("feedback").get("issues").size()).isPositive();
        expectPhase8(other,"DELETE","/recordings/"+id,null,404);
        expectPhase8(learner,"DELETE","/recordings/"+id,null,204);
        assertThat(db.queryForObject("SELECT count(*) FROM speech_recording WHERE id=? AND wav IS NOT NULL",
            Integer.class,UUID.fromString(id))).isZero();
    }

    @Test void dictationSessionGradesOnceAndRetainsTheOriginalRevision() throws Exception {
        var editor=user("EDITOR");
        var learner=user("LEARNER");
        var other=user("LEARNER");
        String slug=slug();
        var live=publish(editor,create(editor,draft(slug)));
        var preview=call(learner,"GET","/lessons/"+slug+"?mode=dictation",null);
        assertThat(preview.statusCode()).as(preview.body()).isEqualTo(200);
        assertThat(preview.body()).doesNotContain("noon","translationVi","textEn","notebook");
        var start=Map.of("lessonId",live.get("lessonId").asText(),"revisionId",live.get("revisionId").asText(),
                "mode","dictation","resume",true,"clientKey","open-1");
        var response=call(learner,"POST","/sessions",start);
        assertThat(response.statusCode()).as(response.body()).isEqualTo(200);
        var room=json.readTree(response.body());
        var id=room.get("sessionId").asText();
        String path="/sessions/"+id, submit=path+"/attempts";
        assertThat(json.readTree(call(learner,"POST","/sessions",start).body()).get("sessionId").asText()).isEqualTo(id);
        var first=room.get("lesson").get("segments").get(0).get("id").asText();
        var input=Map.of("segmentId",first,"answer","We meet noon","revealedIndices",List.of(),"clientKey","try-01");
        var denied=call(other,"POST",submit,input);
        assertThat(denied.statusCode()).as(denied.body()).isEqualTo(404);
        assertThat(call(guest(),"POST",submit,input).statusCode()).isEqualTo(401);
        try(var pool=java.util.concurrent.Executors.newFixedThreadPool(2)) {
            var one=pool.submit(()->call(learner,"POST",submit,input));
            var two=pool.submit(()->call(learner,"POST",submit,input));
            var a=one.get(); var b=two.get();
            assertThat(a.statusCode()).as(a.body()).isEqualTo(200);
            assertThat(b.statusCode()).as(b.body()).isEqualTo(200);
            var scored=json.readTree(a.body());
            assertThat(scored).isEqualTo(json.readTree(b.body()));
            assertThat(scored.get("score").asInt()).isEqualTo(75);
            assertThat(scored.get("missing").get(0).get("word").asText()).isEqualTo("at");
            assertThat(scored.get("progressPct").asInt()).isEqualTo(50);
        }
        var retry=new HashMap<String,Object>(input);
        retry.put("answer","We meet at noon.");
        assertThat(call(learner,"POST",submit,retry).statusCode()).isEqualTo(409);
        retry.put("clientKey","try-02");
        for (int i=0;i<2;i++) {
            var hint=call(learner,"POST",path+"/hints",Map.of("segmentId",first,"index",3));
            assertThat(hint.statusCode()).as(hint.body()).isEqualTo(200);
        }
        var second=json.readTree(call(learner,"POST",submit,retry).body());
        assertThat(second.get("score").asInt()).isEqualTo(75);
        assertThat(second.get("done").asInt()).isEqualTo(1);
        assertThat(db.queryForObject("SELECT COUNT(*) FROM attempt WHERE session_id=?",Integer.class,UUID.fromString(id))).isEqualTo(2);
        assertThat(db.queryForObject("SELECT COUNT(*) FROM segment_completion WHERE segment_id=?",Integer.class,UUID.fromString(first))).isOne();
        assertThat(call(learner,"PUT",path+"/note",Map.of("segmentId",first,"body","Private note")).statusCode()).isEqualTo(200);
        assertThat(call(other,"GET",path,null).statusCode()).isEqualTo(404);
        var resumed=call(learner,"GET",path,null);
        assertThat(resumed.body()).contains("Private note").doesNotContain("notebook");
        assertThat(json.readTree(resumed.body()).get("cursor").asInt()).isEqualTo(2);
        var revision=call(editor,"POST","/editor/lessons/"+start.get("lessonId")+"/revisions",
                Map.of("baseRevisionId",start.get("revisionId")));
        var published=publish(editor,json.readTree(revision.body()));
        var newSegment=json.readTree(call(learner,"GET","/lessons/"+slug+"?mode=dictation",null).body())
                .get("segments").get(0).get("id").asText();
        retry.put("segmentId",newSegment);
        retry.put("clientKey","try-03");
        assertThat(call(learner,"POST",submit,retry).statusCode()).isEqualTo(409);
        var fresh=new HashMap<String,Object>(start);
        fresh.put("revisionId",published.get("revisionId").asText());
        fresh.put("clientKey","open-2");
        var old=json.readTree(call(learner,"POST","/sessions",fresh).body());
        assertThat(old.get("sessionId").asText()).isEqualTo(id);
        assertThat(old.get("lesson").get("revisionId").asText()).isEqualTo(start.get("revisionId"));
    }

    @Test void progressIsPrivateAndDeduplicatedAcrossModesAndOverlappingTabs() throws Exception {
        var editor=user("EDITOR");
        var learner=user("LEARNER");
        var other=user("LEARNER");
        var live=publish(editor,create(editor,draft(slug())));
        var open=new HashMap<String,Object>();
        open.put("lessonId",live.get("lessonId").asText());
        open.put("revisionId",live.get("revisionId").asText());
        open.put("resume",true);
        open.put("mode","shadowing");
        open.put("clientKey","first");
        var response=call(learner,"POST","/sessions",open);
        assertThat(response.statusCode()).as(response.body()).isEqualTo(200);
        var room=json.readTree(response.body());
        String path="/sessions/"+room.get("sessionId").asText();
        var segment=room.get("lines").get(0).get("segmentId").asText();
        var mark=path+"/shadowing/"+segment;
        assertThat(call(other,"PUT",mark,null).statusCode()).isEqualTo(404);
        for(int i=0;i<2;i++) {
            var done=json.readTree(call(learner,"PUT",mark,null).body());
            assertThat(done.get("cursor").asInt()).isEqualTo(2);
            assertThat(done.get("done").asInt()).isOne();
            assertThat(done.get("scores")).isEmpty();
        }
        var setting=Map.of("speed",0.75,"mode","loop","translation",false);
        assertThat(call(learner,"PUT","/me/playback",setting).statusCode()).isEqualTo(200);
        assertThat(json.readTree(call(learner,"GET",path,null).body()).get("playback").get("speed").asDouble()).isEqualTo(0.75);
        var note="/segments/"+segment+"/note";
        var body=Map.of("version",0,"text","My own words");
        assertThat(call(learner,"PUT",note,body).statusCode()).isEqualTo(200);
        assertThat(call(learner,"PUT",note,body).statusCode()).isEqualTo(409);
        assertThat(call(other,"GET","/me/notes",null).body()).doesNotContain("My own words");
        assertThat(call(learner,"GET","/me/notes",null).body()).contains("My own words");
        assertThat(call(learner,"PUT",note,Map.of("version",1,"text","")).statusCode()).isEqualTo(200);
        assertThat(json.readTree(call(learner,"GET","/me/notes",null).body())).isEmpty();
        open.put("mode","dictation");
        assertThat(call(learner,"POST","/sessions",open).statusCode()).isEqualTo(409);
        open.put("clientKey","second");
        var dict=json.readTree(call(learner,"POST","/sessions",open).body());
        assertThat(dict.get("lines")).isEmpty();
        String dictPath="/sessions/"+dict.get("sessionId").asText();
        var answer=Map.of("segmentId",segment,"answer","We meet at noon","revealedIndices",List.of(),"clientKey","d");
        assertThat(call(learner,"POST",path+"/attempts",answer).statusCode()).isEqualTo(400);
        assertThat(call(learner,"POST",dictPath+"/attempts",answer).statusCode()).isEqualTo(200);
        var now=java.time.Instant.ofEpochMilli(System.currentTimeMillis()-1000);
        var first=Map.of("eventId",UUID.randomUUID(),"start",now.minusSeconds(45).toString(),"end",now.minusSeconds(10).toString());
        var second=Map.of("eventId",UUID.randomUUID(),"start",now.minusSeconds(20).toString(),"end",now.toString());
        for(int i=0;i<2;i++) {
            assertThat(call(learner,"POST",path+"/activity",first).statusCode()).isEqualTo(204);
            assertThat(call(learner,"POST",dictPath+"/activity",second).statusCode()).isEqualTo(204);
        }
        for(String query:List.of("","?tz=UTC","?tz=America%2FNew_York")) {
            var dashboard=call(learner,"GET","/dashboard"+query,null);
            assertThat(dashboard.statusCode()).as(dashboard.body()).isEqualTo(200);
            var data=json.readTree(dashboard.body());
            assertThat(data.get("xp").asInt()).isEqualTo(20);
            assertThat(data.get("unfinished")).hasSize(2);
            long seconds=0;
            for(var day:data.get("heatmap")) seconds+=day.get("activeSec").asLong();
            assertThat(seconds).isBetween(44L,45L);
        }
        open.put("clientKey","restart");
        open.put("resume",false);
        var next=json.readTree(call(learner,"POST","/sessions",open).body());
        assertThat(call(learner,"POST","/sessions/"+next.get("sessionId").asText()+"/attempts",answer).statusCode()).isEqualTo(200);
        assertThat(json.readTree(call(learner,"GET","/dashboard",null).body()).get("xp").asInt()).isEqualTo(20);
        assertThat(call(learner,"GET","/dashboard?from=2025-01-01&to=2026-12-31",null).statusCode()).isEqualTo(400);
        assertThat(call(learner,"GET","/dashboard?tz=invalid",null).statusCode()).isEqualTo(400);
        assertThat(json.readTree(call(other,"GET","/me/history",null).body())).isEmpty();
    }

    @Test void vocabularyUsesOneCardPerSenseAndManyValidatedContexts() throws Exception {
        var editor=user("EDITOR");
        var learner=user("LEARNER");
        var other=user("LEARNER");
        String slug=slug();
        var lesson=draft(slug);
        lesson.put("segments",List.of(
            Map.of("startMs",0,"endMs",2700,"textEn","We meet at a bank.","translationVi","Gặp ở ngân hàng.","speaker","A"),
            Map.of("startMs",2900,"endMs",6100,"textEn","The bank is closed.","translationVi","Ngân hàng đóng cửa.","speaker","B")));
        publish(editor,create(editor,lesson));
        var segments=json.readTree(call(learner,"GET","/lessons/"+slug,null).body()).get("segments");
        String first=segments.get(0).get("id").asText(),second=segments.get(1).get("id").asText();
        var result=call(learner,"GET","/dictionary?q=Bank&contextId="+first,null);
        assertThat(result.statusCode()).as(result.body()).isEqualTo(200);
        var senses=json.readTree(result.body());
        assertThat(senses).hasSize(2);
        assertThat(senses.get(0).get("pronunciations")).hasSize(2);
        String id=senses.get(0).get("id").asText(),another=senses.get(1).get("id").asText();
        assertThat(call(learner,"POST","/saved-items",Map.of("senseId",id,"segmentId",first,"tokenIndex",0)).statusCode()).isEqualTo(400);
        assertThat(json.readTree(call(learner,"GET","/saved-items",null).body())).isEmpty();
        for(int i=0;i<2;i++){
            var saved=call(learner,"POST","/saved-items",Map.of("senseId",id,"segmentId",first,"tokenIndex",4));
            assertThat(saved.statusCode()).as(saved.body()).isEqualTo(200);
            assertThat(json.readTree(saved.body()).get("contexts")).hasSize(1);
        }
        var both=call(learner,"POST","/saved-items",Map.of("senseId",id,"segmentId",second,"tokenIndex",1));
        assertThat(json.readTree(both.body()).get("contexts")).hasSize(2);
        assertThat(call(learner,"POST","/saved-items",Map.of("senseId",another)).statusCode()).isEqualTo(200);
        assertThat(json.readTree(call(learner,"GET","/saved-items",null).body())).hasSize(2);
        assertThat(json.readTree(call(other,"GET","/saved-items",null).body())).isEmpty();
        assertThat(json.readTree(call(learner,"GET","/dashboard",null).body()).get("due")).hasSize(2);
        var publicDeck=Map.of("title","Banks","visibility","COMMUNITY","level","A2","senseIds",List.of(id,another));
        var created=call(learner,"POST","/decks",publicDeck);
        assertThat(created.statusCode()).as(created.body()).isEqualTo(200);
        var path="/decks/"+json.readTree(created.body()).get("deck").get("slug").asText();
        assertThat(call(other,"GET",path,null).body()).contains("Banks").doesNotContain("closed",second);
        for (int i=0;i<2;i++) assertThat(call(other,"POST",path+"/save",null).statusCode()).isEqualTo(200);
        assertThat(json.readTree(call(other,"GET","/reviews/due?limit=1",null).body()).get("total").asInt()).isEqualTo(2);
    }

    @Test void reviewRatingIsAtomicAndIdempotentAndPrivateWordsStayPrivate() throws Exception {
        var learner=user("LEARNER");
        var other=user("LEARNER");
        var input=Map.of("lemma","privatephrase","gloss","Nghĩa riêng","example","Only visible to me.");
        var badContext=new HashMap<String,Object>(input);
        badContext.put("segmentId",UUID.randomUUID());
        badContext.put("tokenIndex",0);
        assertThat(call(learner,"POST","/saved-items/manual",badContext).statusCode()).isEqualTo(404);
        assertThat(json.readTree(call(learner,"GET","/dictionary?q=privatephrase",null).body())).isEmpty();
        var saved=call(learner,"POST","/saved-items/manual",input);
        assertThat(saved.statusCode()).as(saved.body()).isEqualTo(200);
        var card=json.readTree(saved.body());
        String sense=card.get("sense").get("id").asText(),id=card.get("id").asText();
        assertThat(json.readTree(call(other,"GET","/dictionary?q=privatephrase",null).body())).isEmpty();
        assertThat(call(other,"POST","/saved-items",Map.of("senseId",sense)).statusCode()).isEqualTo(404);
        var deck=new HashMap<String,Object>(Map.of("title","Private","visibility","COMMUNITY","level","A1","senseIds",List.of(sense)));
        assertThat(call(learner,"POST","/decks",deck).statusCode()).isEqualTo(400);
        deck.put("visibility","PRIVATE");
        var mine=json.readTree(call(learner,"POST","/decks",deck).body()).get("deck").get("slug").asText();
        assertThat(call(other,"GET","/decks/"+mine,null).statusCode()).isEqualTo(404);
        var extra=new HashMap<String,Object>(input);
        extra.put("deckSlug",mine);
        extra.put("lemma","secondphrase");
        assertThat(call(learner,"POST","/saved-items/manual",extra).statusCode()).isEqualTo(200);
        var rating=Map.of("version",0,"rating","NORMAL","clientKey","device-one");
        var competing=Map.of("version",0,"rating","EASY","clientKey","device-two");
        String url="/reviews/"+id+"/rate";
        assertThat(call(other,"POST",url,rating).statusCode()).isEqualTo(404);
        try(var pool=java.util.concurrent.Executors.newFixedThreadPool(2)) {
            var a=pool.submit(()->call(learner,"POST",url,rating));
            var b=pool.submit(()->call(learner,"POST",url,competing));
            var one=a.get(); var two=b.get();
            assertThat(List.of(one.statusCode(),two.statusCode())).containsExactlyInAnyOrder(200,409);
            boolean won=one.statusCode()==200;
            assertThat(call(learner,"POST",url,won?rating:competing).body()).isEqualTo(won?one.body():two.body());
        }
        assertThat(db.queryForObject("SELECT COUNT(*) FROM review_event WHERE card_id=?",Integer.class,UUID.fromString(id))).isOne();
        assertThat(db.queryForObject("SELECT version FROM review_card WHERE id=?",Long.class,UUID.fromString(id))).isOne();
        assertThat(json.readTree(call(learner,"GET","/dashboard",null).body()).get("due")).hasSize(1);
    }

    @Test void lockedLessonsCannotStartAStudySession() throws Exception {
        var editor=user("EDITOR"); var learner=user("LEARNER");
        var d=draft(slug()); d.put("tier","PLUS");
        var live=publish(editor,create(editor,d));
        var start=Map.of("lessonId",live.get("lessonId").asText(),"revisionId",live.get("revisionId").asText(),
                "mode","dictation","resume",true,"clientKey","locked");
        assertThat(call(learner,"POST","/sessions",start).statusCode()).isEqualTo(403);
    }
    final JsonMapper json=JsonMapper.builder().build();
    record Browser(HttpClient http,String csrf) {}
    Browser guest() throws Exception {
        var c=HttpClient.newBuilder().cookieHandler(new CookieManager(null,CookiePolicy.ACCEPT_ALL)).build();
        String csrf=json.readTree(send(c,"GET","/api/v1/auth/csrf",null,null).body()).get("token").asText();return new Browser(c,csrf);
    }
    Browser user(String role) throws Exception {
        String email="catalog-"+UUID.randomUUID()+"@study.test",pass="StudyCatalog!2026";
        identities.create(new IdentityModels.Registration("Biên tập",email,pass),role,true);
        Browser b=guest();var result=send(b.http(),"POST","/api/v1/auth/login","email="+email+"&password="+pass,b.csrf());
        assertThat(result.statusCode()).isEqualTo(200);
        return new Browser(b.http(),json.readTree(send(b.http(),"GET","/api/v1/auth/csrf",null,null).body()).get("token").asText());
    }
    HttpResponse<String> send(HttpClient c,String method,String path,String body,String csrf) throws Exception {
        var req=HttpRequest.newBuilder(URI.create("http://localhost:"+port+path));
        if(csrf!=null)req.header("X-CSRF-TOKEN",csrf);
        if(body!=null)req.header("Content-Type",path.endsWith("/login")?"application/x-www-form-urlencoded":"application/json");
        return c.send(req.method(method,body==null?HttpRequest.BodyPublishers.noBody():HttpRequest.BodyPublishers.ofString(body)).build(),HttpResponse.BodyHandlers.ofString());
    }
    HttpResponse<String> call(Browser b,String method,String path,Object body) throws Exception {return send(b.http(),method,"/api/v1"+path,body==null?null:json.writeValueAsString(body),b.csrf());}
    Map<String,Object> draft(String slug) {
        Map<String,Object> d=new LinkedHashMap<>();d.put("slug",slug);d.put("title","Original catalog "+slug);d.put("summary","A small original lesson.");d.put("cefr","A2");d.put("tier","FREE");d.put("coverUrl","/assets/tea.jpg");d.put("modes",List.of("dictation","shadowing"));d.put("topicSlugs",List.of("daily"));d.put("tagSlugs",List.of("short","conversation"));d.put("media",Map.of("kind","audio","url","/media/coffee-with-a-friend.wav","durationMs",7614,"sourceNote","Original Study test material."));d.put("segments",List.of(Map.of("startMs",0,"endMs",2700,"textEn","We meet at noon.","translationVi","Chúng ta gặp nhau vào buổi trưa.","speaker","A"),Map.of("startMs",2900,"endMs",6100,"textEn","Please bring a notebook.","translationVi","Hãy mang theo một cuốn sổ.","speaker","B")));d.put("version",0);return d;
    }
    String slug(){return "test-"+UUID.randomUUID();}
    JsonNode create(Browser b,Map<String,Object> d) throws Exception {var r=call(b,"POST","/editor/lessons",d);assertThat(r.statusCode()).as(r.body()).isEqualTo(201);return json.readTree(r.body());}
    JsonNode publish(Browser b,JsonNode editor) throws Exception {var r=call(b,"POST","/editor/revisions/"+editor.get("revisionId").asText()+"/publish",Map.of("version",editor.get("draft").get("version").asLong()));assertThat(r.statusCode()).as(r.body()).isEqualTo(200);return json.readTree(r.body());}
    @Test void editorCanPublishAndGuestsCanReadOnlyPublishedContent() throws Exception {
        var editor=user("EDITOR");var guest=guest();String slug=slug();var created=create(editor,draft(slug));
        assertThat(call(guest,"GET","/lessons/"+slug,null).statusCode()).isEqualTo(404);
        assertThat(call(guest,"GET","/editor/revisions/"+created.get("revisionId").asText(),null).statusCode()).isEqualTo(401);
        publish(editor,created);var detail=call(guest,"GET","/lessons/"+slug,null);
        assertThat(detail.statusCode()).isEqualTo(200);assertThat(json.readTree(detail.body()).get("segments")).hasSize(2);
        assertThat(json.readTree(detail.body()).get("media").get("sourceNote").asText()).contains("Original");
    }
    @Test void learnersCannotCreateModifyOrPreviewEditorialData() throws Exception {
        var learner=user("LEARNER");var editor=user("EDITOR");var created=create(editor,draft(slug()));String id=created.get("revisionId").asText();
        assertThat(call(learner,"POST","/editor/lessons",draft(slug())).statusCode()).isEqualTo(403);
        assertThat(call(learner,"GET","/editor/revisions/"+id,null).statusCode()).isEqualTo(403);
        assertThat(call(learner,"PUT","/editor/revisions/"+id,draft(slug())).statusCode()).isEqualTo(403);
    }
    @Test void invalidTimestampsAndMissingRightsCannotBePublished() throws Exception {
        var editor=user("EDITOR");var d=draft(slug());d.put("segments",List.of(Map.of("startMs",6000,"endMs",9000,"textEn","Invalid time.","translationVi","Sai mốc.")));
        var created=create(editor,d);var result=call(editor,"POST","/editor/revisions/"+created.get("revisionId").asText()+"/publish",Map.of("version",0));assertThat(result.statusCode()).isEqualTo(400);
        d=draft(slug());d.put("media",Map.of("kind","audio","url","/media/test.wav","durationMs",7614,"sourceNote",""));created=create(editor,d);
        assertThat(call(editor,"POST","/editor/revisions/"+created.get("revisionId").asText()+"/publish",Map.of("version",0)).statusCode()).isEqualTo(400);
    }
    @Test void overlappingSegmentsCannotBePublished() throws Exception {
        var editor=user("EDITOR");var d=draft(slug());d.put("segments",List.of(Map.of("startMs",0,"endMs",3000,"textEn","First.","translationVi","Một."),Map.of("startMs",2000,"endMs",4000,"textEn","Second.","translationVi","Hai.")));
        var created=create(editor,d);assertThat(call(editor,"POST","/editor/revisions/"+created.get("revisionId").asText()+"/publish",Map.of("version",0)).statusCode()).isEqualTo(400);
    }
    @Test void missingTranslationAndUnavailableLocalMediaCannotBePublished() throws Exception {
        var editor=user("EDITOR");var d=draft(slug());d.put("segments",List.of(Map.of("startMs",0,"endMs",2700,"textEn","Original sentence.","translationVi","")));
        var created=create(editor,d);assertThat(call(editor,"POST","/editor/revisions/"+created.get("revisionId").asText()+"/publish",Map.of("version",0)).statusCode()).isEqualTo(400);
        d=draft(slug());d.put("media",Map.of("kind","audio","url","/media/not-available.wav","durationMs",7614,"sourceNote","Original recording."));created=create(editor,d);
        assertThat(call(editor,"POST","/editor/revisions/"+created.get("revisionId").asText()+"/publish",Map.of("version",0)).statusCode()).isEqualTo(400);
    }
    @Test void nullSegmentIsRejectedBeforeAnyDatabaseWrite() throws Exception {
        var editor=user("EDITOR");var d=draft(slug());d.put("segments",Collections.singletonList(null));
        assertThat(call(editor,"POST","/editor/lessons",d).statusCode()).isEqualTo(400);
    }
    @Test void publishedVersionsAreImmutableAndDraftsDoNotChangeLiveContent() throws Exception {
        var editor=user("EDITOR");String slug=slug();var d=draft(slug);var live=publish(editor,create(editor,d));String oldId=live.get("revisionId").asText();
        d.put("version",1);assertThat(call(editor,"PUT","/editor/revisions/"+oldId,d).statusCode()).isEqualTo(409);
        var next=call(editor,"POST","/editor/lessons/"+live.get("lessonId").asText()+"/revisions",Map.of("baseRevisionId",oldId));assertThat(next.statusCode()).as(next.body()).isEqualTo(201);
        var nextJson=json.readTree(next.body());String nextId=nextJson.get("revisionId").asText();d.put("version",0);d.put("title","Revised catalog lesson");
        var changed=call(editor,"PUT","/editor/revisions/"+nextId,d);assertThat(changed.statusCode()).isEqualTo(200);
        var before=json.readTree(call(guest(),"GET","/lessons/"+slug,null).body());assertThat(before.get("lesson").get("revisionId").asText()).isEqualTo(oldId);
        publish(editor,json.readTree(changed.body()));var after=json.readTree(call(guest(),"GET","/lessons/"+slug,null).body());assertThat(after.get("lesson").get("title").asText()).isEqualTo("Revised catalog lesson");
        assertThat(call(editor,"GET","/editor/revisions/"+oldId,null).statusCode()).isEqualTo(200);
    }
    @Test void staleEditsAndDuplicateSlugsAreRejected() throws Exception {
        var editor=user("ADMIN");var d=draft(slug());var c=create(editor,d);String id=c.get("revisionId").asText();
        assertThat(call(editor,"POST","/editor/lessons",d).statusCode()).isEqualTo(409);
        assertThat(call(editor,"PUT","/editor/revisions/"+id,d).statusCode()).isEqualTo(200);
        assertThat(call(editor,"PUT","/editor/revisions/"+id,d).statusCode()).isEqualTo(409);
    }
    @Test void plusLessonDoesNotLeakMediaOrTranscriptToLearners() throws Exception {
        var editor=user("EDITOR");String slug=slug();var d=draft(slug);d.put("tier","PLUS");d.put("media",Map.of("kind","audio","url","/media/the-power-of-a-pause.wav","durationMs",6899,"sourceNote","Original protected content."));publish(editor,create(editor,d));
        var detail=json.readTree(call(user("LEARNER"),"GET","/lessons/"+slug,null).body());assertThat(detail.get("lesson").get("locked").asBoolean()).isTrue();assertThat(detail.get("media").isNull()).isTrue();assertThat(detail.get("segments")).isEmpty();
        var g=guest();assertThat(send(g.http(),"GET","/media/the-power-of-a-pause.wav",null,null).statusCode()).isEqualTo(404);
        var staff=json.readTree(call(editor,"GET","/lessons/"+slug,null).body());assertThat(staff.get("segments")).hasSize(2);
    }
    @Test void filtersPaginationAndTaxonomyCountsDoNotDuplicateLessons() throws Exception {
        var editor=user("EDITOR");String token="search"+UUID.randomUUID().toString().replace("-","");
        for(int i=0;i<3;i++){var d=draft(slug());d.put("title",token+" "+i);publish(editor,create(editor,d));}
        var g=guest();var page=json.readTree(call(g,"GET","/lessons?q="+token+"&topic=daily&tag=short&level=A2&mode=dictation&limit=2",null).body());assertThat(page.get("total").asLong()).isEqualTo(3);assertThat(page.get("items")).hasSize(2);assertThat(page.get("hasMore").asBoolean()).isTrue();
        var next=json.readTree(call(g,"GET","/lessons?q="+token+"&cursor="+page.get("nextCursor").asText()+"&limit=2",null).body());assertThat(next.get("items")).hasSize(1);
        assertThat(call(g,"GET","/lessons?level=INVALID",null).statusCode()).isEqualTo(400);
        var escaped=json.readTree(call(g,"GET","/lessons?q=%25%25%25",null).body());assertThat(escaped.get("total").asLong()).isZero();
    }
    @Test void archivingHidesPublishedLessonAndCanBeReversed() throws Exception {
        var editor=user("EDITOR");String slug=slug();var live=publish(editor,create(editor,draft(slug)));String id=live.get("lessonId").asText();long version=live.get("lessonVersion").asLong();
        assertThat(call(editor,"POST","/editor/lessons/"+id+"/archive",Map.of("version",version)).statusCode()).isEqualTo(204);
        assertThat(call(guest(),"GET","/lessons/"+slug,null).statusCode()).isEqualTo(404);
        assertThat(call(editor,"POST","/editor/lessons/"+id+"/restore",Map.of("version",version+1)).statusCode()).isEqualTo(204);
        assertThat(call(guest(),"GET","/lessons/"+slug,null).statusCode()).isEqualTo(200);
    }
    @Test void savedSelectionAndDurationFiltersComposeWithSearchAndPagination() throws Exception {
        var editor=user("EDITOR");var ids=new ArrayList<String>();String token="duration"+UUID.randomUUID().toString().replace("-", "");
        for(int ms:new int[]{10000,300000,600000}) {
            var d=draft(slug());d.put("title",token+" "+ms);
            d.put("media",Map.of("kind","audio","url","/media/coffee-with-a-friend.wav","durationMs",ms,"sourceNote","Original filter test fixture."));
            ids.add(publish(editor,create(editor,d)).get("lessonId").asText());
        }
        var g=guest();String selection=String.join(",",ids);
        for(String range:new String[]{"under-5","5-10","over-10"}) {
            var result=json.readTree(call(g,"GET","/lessons?q="+token+"&duration="+range+"&ids="+selection,null).body());
            assertThat(result.get("total").asLong()).isEqualTo(1);
        }
        var single=json.readTree(call(g,"GET","/lessons?ids="+ids.getFirst(),null).body());
        assertThat(single.get("items")).hasSize(1);
        assertThat(call(g,"GET","/lessons?ids=invalid",null).statusCode()).isEqualTo(400);
        assertThat(call(g,"GET","/lessons?duration=invalid",null).statusCode()).isEqualTo(400);
    }
    @Test void unsafeUrlsAndUnknownTaxonomyRollbackWholeCreation() throws Exception {
        var editor=user("EDITOR");var d=draft(slug());d.put("coverUrl","javascript:alert(1)");assertThat(call(editor,"POST","/editor/lessons",d).statusCode()).isEqualTo(400);
        d=draft(slug());d.put("topicSlugs",List.of("not-a-real-topic"));assertThat(call(editor,"POST","/editor/lessons",d).statusCode()).isEqualTo(400);
        var rows=json.readTree(call(editor,"GET","/editor/lessons",null).body());String slug=d.get("slug").toString();assertThat(rows.toString()).doesNotContain(slug);
        assertThat(call(editor,"POST","/editor/topics",Map.of("slug","topic-"+UUID.randomUUID(),"title","A new topic","description","Original")).statusCode()).isEqualTo(201);
    }

    @Test void subtitlesArePrivateAndRequireTheCurrentVersion() throws Exception {
        var editor=user("EDITOR");
        var owner=user("LEARNER");
        var other=user("LEARNER");
        String slug=slug();
        var lesson=publish(editor,create(editor,draft(slug)));
        String path="/my-lessons/"+slug;
        var line=Map.of("startMs",0,"endMs",1200,"textEn","My line","translationVi","Bản riêng","speaker","A");
        var input=Map.of("revisionId",lesson.get("revisionId").asText(),"version",0,"segments",List.of(line));
        var response=call(owner,"PUT",path,input);
        assertThat(response.statusCode()).as(response.body()).isEqualTo(200);
        assertThat(call(owner,"GET",path,null).body()).contains("My line");
        assertThat(call(other,"GET",path,null).body()).doesNotContain("My line");
        assertThat(call(owner,"PUT",path,input).statusCode()).isEqualTo(409);
        var overlapping=Map.of("revisionId",lesson.get("revisionId").asText(),"version",1,"segments",List.of(line,line));
        assertThat(call(owner,"PUT",path,overlapping).statusCode()).isEqualTo(400);
    }

    @Test void onlyStaffMayLinkAChannelByHandle() throws Exception {
        var editor=user("EDITOR");
        var learner=user("LEARNER");
        String path="/editor/channels/everyday";
        int version=db.queryForObject("SELECT version FROM reading_channel WHERE slug='everyday'",Integer.class);
        var input=Map.of("title","Everyday English","summary","Short talks","youtube","@everyday","version",version);
        assertThat(call(learner,"PUT",path,input).statusCode()).isEqualTo(403);
        assertThat(call(editor,"PUT",path,input).statusCode()).isEqualTo(204);
        assertThat(call(editor,"PUT",path,input).statusCode()).isEqualTo(409);
        assertThat(call(learner,"GET","/reading-library",null).body()).contains("@everyday");
    }
}
