package vn.luma;

import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import vn.luma.services.IdentityService;
import vn.luma.models.dtos.IdentityModels;
import java.net.*;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class ApiFlowTests {
    @LocalServerPort int port;
    @Autowired IdentityService identities;
    @Autowired JdbcTemplate jdbc;
    final JsonMapper json=JsonMapper.builder().build();
    final String password="TestPassword!2026";
    HttpClient browser() {return HttpClient.newBuilder().cookieHandler(new CookieManager(null,CookiePolicy.ACCEPT_ALL)).build();}
    HttpResponse<String> request(HttpClient c,String method,String path,String body,String token) throws Exception {
        var b=HttpRequest.newBuilder(URI.create("http://localhost:"+port+"/api/v1"+path));
        if(token!=null)b.header("X-CSRF-TOKEN",token);
        if(body!=null)b.header("Content-Type",path.endsWith("/login")?"application/x-www-form-urlencoded":"application/json");
        return c.send(b.method(method,body==null?HttpRequest.BodyPublishers.noBody():HttpRequest.BodyPublishers.ofString(body)).build(),HttpResponse.BodyHandlers.ofString());
    }
    String csrf(HttpClient c) throws Exception {return json.readTree(request(c,"GET","/auth/csrf",null,null).body()).get("token").asText();}
    String email() {return "test-"+UUID.randomUUID()+"@luma.test";}
    String registration(String email) {return "{\"displayName\":\"An Nguyễn\",\"email\":\""+email+"\",\"password\":\""+password+"\",\"role\":\"ADMIN\"}";}
    void register(HttpClient c,String email) throws Exception {
        assertThat(request(c,"POST","/auth/register",registration(email),csrf(c)).statusCode()).isEqualTo(201);
    }
    void login(HttpClient c,String email) throws Exception {
        var r=request(c,"POST","/auth/login","email="+URLEncoder.encode(email,StandardCharsets.UTF_8)+"&password="+password,csrf(c));
        assertThat(r.statusCode()).as(r.body()).isEqualTo(200);
    }
    JsonNode me(HttpClient c) throws Exception {
        var r=request(c,"GET","/me",null,null);assertThat(r.statusCode()).isEqualTo(200);return json.readTree(r.body());
    }
    @Test void guestsCannotReadProfilesAndWritesRequireCsrf() throws Exception {
        var c=browser();assertThat(request(c,"GET","/me",null,null).statusCode()).isEqualTo(401);
        assertThat(request(c,"POST","/auth/register",registration(email()),null).statusCode()).isEqualTo(403);
    }
    @Test void registrationNormalizesEmailAndCannotChooseRole() throws Exception {
        var c=browser();String e=email();register(c,e.toUpperCase(Locale.ROOT));
        var duplicate=request(c,"POST","/auth/register",registration(e),csrf(c));
        assertThat(duplicate.statusCode()).isEqualTo(409);
        login(c,e);var me=me(c);assertThat(me.get("email").asText()).isEqualTo(e);
        assertThat(me.get("roles").get(0).asText()).isEqualTo("LEARNER");
        assertThat(me.toString()).doesNotContain("password", "passwordHash");
        assertThat(request(c,"GET","/admin/status",null,null).statusCode()).isEqualTo(403);
        assertThat(jdbc.queryForObject("select count(*) from spring_session where principal_name=?",Integer.class,e)).isPositive();
    }
    @Test void invalidRegistrationDoesNotCreateAccount() throws Exception {
        var c=browser();var body="{\"displayName\":\" \",\"email\":\"bad\",\"password\":\"123\"}";
        assertThat(request(c,"POST","/auth/register",body,csrf(c)).statusCode()).isEqualTo(400);
    }
    @Test void loginRefreshAndLogoutUsePersistentCookieSessions() throws Exception {
        var c=browser();String e=email();register(c,e);
        assertThat(request(c,"POST","/auth/login","email="+e+"&password=incorrect",csrf(c)).statusCode()).isEqualTo(401);
        login(c,e);assertThat(me(c).get("email").asText()).isEqualTo(e);
        assertThat(me(c).get("email").asText()).isEqualTo(e);
        assertThat(request(c,"POST","/auth/logout",null,null).statusCode()).isEqualTo(403);
        assertThat(request(c,"POST","/auth/logout",null,csrf(c)).statusCode()).isEqualTo(204);
        assertThat(request(c,"GET","/me",null,null).statusCode()).isEqualTo(401);
        assertThat(jdbc.queryForObject("select count(*) from spring_session where principal_name=?",Integer.class,e)).isZero();
    }
    @Test void preferencesValidateAndRejectStaleVersion() throws Exception {
        var c=browser();String e=email();register(c,e);login(c,e);String t=csrf(c);
        assertThat(request(c,"PATCH","/me/preferences","{\"version\":0,\"dailyMinutes\":999}",t).statusCode()).isEqualTo(400);
        assertThat(request(c,"PATCH","/me/preferences","{\"version\":0,\"timezone\":\"Made/Up\"}",t).statusCode()).isEqualTo(400);
        var changed=request(c,"PATCH","/me/preferences","{\"version\":0,\"goal\":\"WORK\",\"cefr\":\"B1\",\"dailyMinutes\":15,\"onboardingCompleted\":true}",t);
        assertThat(changed.statusCode()).as(changed.body()).isEqualTo(200);
        assertThat(json.readTree(changed.body()).get("preferences").get("version").asLong()).isEqualTo(1);
        assertThat(request(c,"PATCH","/me/preferences","{\"version\":0,\"dailyMinutes\":30}",t).statusCode()).isEqualTo(409);
        assertThat(me(c).get("preferences").get("dailyMinutes").asInt()).isEqualTo(15);
    }
    @Test void profileOnlyChangesAlsoAdvanceVersion() throws Exception {
        var c=browser();String e=email();register(c,e);login(c,e);
        var changed=request(c,"PATCH","/me/preferences","{\"version\":0,\"displayName\":\"Tên mới\"}",csrf(c));
        assertThat(changed.statusCode()).isEqualTo(200);
        assertThat(json.readTree(changed.body()).get("preferences").get("version").asLong()).isEqualTo(1);
    }
    @Test void sessionsCannotReadOrOverwriteOtherProfiles() throws Exception {
        var a=browser();var b=browser();String ea=email(),eb=email();register(a,ea);register(b,eb);login(a,ea);login(b,eb);
        request(a,"PATCH","/me/preferences","{\"version\":0,\"displayName\":\"Alice\"}",csrf(a));
        assertThat(me(b).get("displayName").asText()).isEqualTo("An Nguyễn");
        assertThat(me(a).get("id").asText()).isNotEqualTo(me(b).get("id").asText());
    }
    @Test void editorAndAdminHaveDifferentPrivileges() throws Exception {
        for(String role:List.of("EDITOR","ADMIN")) {
            String e=email();identities.create(new IdentityModels.Registration("Staff",e,password),role,true);
            var c=browser();login(c,e);
            assertThat(request(c,"GET","/editor/status",null,null).statusCode()).isEqualTo(200);
            assertThat(request(c,"GET","/admin/status",null,null).statusCode()).isEqualTo(role.equals("ADMIN")?200:403);
        }
    }

    private String localMail(String recipient,String subject) throws Exception {
        var directory=java.nio.file.Path.of("target","test-outbox");
        for(int attempt=0;attempt<80;attempt++) {
            try(var files=java.nio.file.Files.list(directory)) {
                for(var file:files.toList()) {
                    String text=java.nio.file.Files.readString(file);
                    if(text.startsWith("To: "+recipient+"\n") && text.contains(subject)) return text;
                }
            }
            Thread.sleep(50);
        }
        throw new AssertionError("Missing test mail");
    }

    @Test void confirmEmailThenRecoverAccountOnceAndRevokeSessions() throws Exception {
        String email=email(); var client=browser(); var alt=browser();
        register(client,email);login(client,email);login(alt,email);
        assertThat(me(client).get("emailVerified").asBoolean()).isFalse();
        var matcher=java.util.regex.Pattern.compile("là ([0-9]{6})").matcher(localMail(email,"Xác minh"));
        assertThat(matcher.find()).isTrue();
        var code=json.writeValueAsString(Map.of("code",matcher.group(1)));
        assertThat(request(client,"POST","/auth/resend",null,csrf(client)).statusCode()).isEqualTo(429);
        assertThat(request(client,"POST","/auth/verify",code,csrf(client)).statusCode()).isEqualTo(204);
        assertThat(me(alt).get("emailVerified").asBoolean()).isTrue();
        assertThat(request(client,"POST","/auth/verify",code,csrf(client)).statusCode()).isEqualTo(400);

        var guest=browser();
        for(String address:List.of(email,email())) {
            var res=request(guest,"POST","/auth/forgot-password",json.writeValueAsString(Map.of("email",address)),csrf(guest));
            assertThat(res.statusCode()).isEqualTo(202);
            assertThat(res.body()).isEmpty();
        }
        var token=localMail(email,"Đặt lại").split("#")[1].strip();
        var body=json.writeValueAsString(Map.of("token",token,"password","NewPassword!0123"));
        assertThat(request(guest,"POST","/auth/reset-password",body,csrf(guest)).statusCode()).isEqualTo(204);
        assertThat(request(guest,"POST","/auth/reset-password",body,csrf(guest)).statusCode()).isEqualTo(400);
        for(var old:List.of(client,alt)) assertThat(request(old,"GET","/me",null,null).statusCode()).isEqualTo(401);
        assertThat(request(guest,"POST","/auth/login","email="+email+"&password="+password,csrf(guest)).statusCode()).isEqualTo(401);
        assertThat(request(guest,"POST","/auth/login","email="+email+"&password=NewPassword!0123",csrf(guest)).statusCode()).isEqualTo(200);
    }

    @Test void lockExpiredCodesAndLimitRepeatedLogin() throws Exception {
        String email=email();var c=browser();register(c,email);login(c,email);
        var proof=java.util.regex.Pattern.compile("là ([0-9]{6})").matcher(localMail(email,"Xác minh"));
        assertThat(proof.find()).isTrue();
        String wrong=proof.group(1).equals("000000")?"000001":"000000";
        for(int i=0;i<6;i++)
            assertThat(request(c,"POST","/auth/verify",json.writeValueAsString(Map.of("code",i<5?wrong:proof.group(1))),csrf(c)).statusCode()).isEqualTo(400);
        assertThat(me(c).get("emailVerified").asBoolean()).isFalse();
        var guest=browser();String t=csrf(guest);
        for(int i=0;i<9;i++)
            assertThat(request(guest,"POST","/auth/login","email="+email+"&password=incorrect",t).statusCode()).isEqualTo(i<8?401:429);
    }

    @Test void pilotReportsAndReviewsRespectAccountBoundaries() throws Exception {
        var a=browser(); var b=browser();String first=email(),other=email();
        register(a,first);login(a,first);register(b,other);login(b,other);
        assertThat(request(a,"POST","/me/guide-completed",null,csrf(a)).statusCode()).isEqualTo(204);
        assertThat(request(a,"POST","/me/recorded",null,csrf(a)).statusCode()).isEqualTo(204);
        var path=request(a,"GET","/learning-path",null,null);
        assertThat(path.statusCode()).as(path.body()).isEqualTo(200);
        assertThat(json.readTree(path.body()).get("recorded").asBoolean()).isTrue();
        assertThat(json.readTree(request(b,"GET","/learning-path",null,null).body()).get("guideClosed").asBoolean()).isFalse();
        String secret=UUID.randomUUID().toString();
        var review=json.writeValueAsString(Map.of("body",secret,"stars",4));
        var sent=request(a,"POST","/feedback",review,csrf(a));
        assertThat(sent.statusCode()).as(sent.body()).isEqualTo(201);
        assertThat(request(a,"GET","/feedback",null,null).body()).contains(secret);
        assertThat(request(b,"GET","/feedback",null,null).body()).doesNotContain(secret);
        var publicReview=json.writeValueAsString(Map.of("body","nice pilot","stars",5,"shared",true));
        assertThat(request(a,"POST","/feedback",publicReview,csrf(a)).statusCode()).isEqualTo(201);
        assertThat(request(b,"GET","/feedback",null,null).body()).contains("nice pilot").doesNotContain(first);
        assertThat(request(a,"GET","/admin/pilot",null,null).statusCode()).isEqualTo(403);
        var guest=browser();
        var contact=json.writeValueAsString(Map.of("email",first,"category","BUG","body","Need help"));
        assertThat(request(guest,"POST","/contact",contact,csrf(guest)).statusCode()).isEqualTo(201);
        String staff=email();identities.create(new IdentityModels.Registration("Admin",staff,password),"ADMIN",true);
        login(guest,staff);
        var data=request(guest,"GET","/admin/pilot",null,null);
        assertThat(data.statusCode()).as(data.body()).isEqualTo(200);
        assertThat(data.body()).contains(secret,"Need help");
        assertThat(json.readTree(data.body()).get("funnel").toString()).contains("COMPLETED").doesNotContain(first,secret,"Need help");
        assertThat(request(a,"POST","/me/revoke-sessions",null,csrf(a)).statusCode()).isEqualTo(204);
        assertThat(request(a,"GET","/me",null,null).statusCode()).isEqualTo(401);
        assertThat(me(b).get("email").asText()).isEqualTo(other);
    }

    @Test void proofIsBoundToOneAccountAndExpires() throws Exception {
        var owner=browser();var other=browser();String email=email(),second=email();
        register(owner,email);register(other,second);login(owner,email);login(other,second);
        var code=java.util.regex.Pattern.compile("là ([0-9]{6})").matcher(localMail(email,"Xác minh"));
        assertThat(code.find()).isTrue();
        String body=json.writeValueAsString(Map.of("code",code.group(1)));
        // Remove the second challenge to test binding independently of a possible random code collision.
        jdbc.update("DELETE FROM account_challenge WHERE learner_id IN (SELECT learner_id FROM identity WHERE subject=?)",second);
        assertThat(request(other,"POST","/auth/verify",body,csrf(other)).statusCode()).isEqualTo(400);
        jdbc.update("UPDATE account_challenge SET expires_at=? WHERE learner_id IN (SELECT learner_id FROM identity WHERE subject=?)",
                java.sql.Timestamp.from(java.time.Instant.now().minusSeconds(60)),email);
        assertThat(request(owner,"POST","/auth/verify",body,csrf(owner)).statusCode()).isEqualTo(400);
        for(var c:List.of(owner,other)) assertThat(me(c).get("emailVerified").asBoolean()).isFalse();
    }

    @Test void stableOptionIdsAndRetriesOnlyCountOnce() throws Exception {
        var c=browser();
        String e=email(); register(c,e); login(c,e);
        var get=request(c,"GET","/grammar/subject-pronouns?locale=vi",null,null);
        assertThat(get.body()).doesNotContain("accepted","explanation");
        var q=json.readTree(get.body()).get("exercises").get(0);
        var options=new ArrayList<JsonNode>();
        q.get("options").forEach(options::add);
        Collections.reverse(options);
        String we=options.stream().filter(o->o.get("label").asText().equals("We")).findFirst().orElseThrow().get("id").asText();
        String path="/exercises/"+q.get("id").asText()+"/check";
        for(int n=0;n<2;n++) {
            String key=UUID.randomUUID().toString();
            String body=json.writeValueAsString(Map.of("clientKey",key,"response",we));
            var first=request(c,"POST",path,body,csrf(c));
            assertThat(first.statusCode()).as(first.body()).isEqualTo(200);
            assertThat(json.readTree(first.body()).get("solved").asInt()).isEqualTo(1);
            assertThat(request(c,"POST",path,body,csrf(c)).body()).isEqualTo(first.body());
            assertThat(request(c,"POST",path,body.replace(we,"o3"),csrf(c)).statusCode()).isEqualTo(409);
        }
        assertThat(json.readTree(request(c,"GET","/grammar/subject-pronouns",null,null).body()).get("point").get("solved").asInt()).isEqualTo(1);
    }

    @Test void bookmarksBelongToLearnerAndEditionEvenAfterWithdrawal() throws Exception {
        var c=browser(); var editor=browser();
        String e=email(); register(c,e); login(c,e);
        String staff=email();identities.create(new IdentityModels.Registration("Staff",staff,password),"EDITOR",true);
        login(editor,staff);
        String id="test-"+UUID.randomUUID();
        jdbc.update("INSERT INTO reading_edition VALUES(?, 'the-hidden-path', 50, 'the-hidden-path.wav',26600,CURRENT_TIMESTAMP,NULL)",id);
        jdbc.update("INSERT INTO reading_paragraph SELECT ?,seq,start_ms,end_ms,original_text,translation FROM reading_paragraph WHERE edition_id='the-hidden-path-v2'",id);
        String url="/bookmarks/"+id;
        String mark=json.writeValueAsString(Map.of("paragraphId",2,"positionMs",6400,"version",0));
        assertThat(request(c,"PUT",url,mark.replace("6400","50"),csrf(c)).statusCode()).isEqualTo(400);
        assertThat(request(c,"PUT",url,mark,csrf(c)).statusCode()).isEqualTo(200);
        assertThat(request(c,"PUT",url,mark,csrf(c)).statusCode()).isEqualTo(409);
        assertThat(request(c,"DELETE","/editor/editions/"+id,null,csrf(c)).statusCode()).isEqualTo(403);
        assertThat(request(editor,"DELETE","/editor/editions/"+id,null,csrf(editor)).statusCode()).isEqualTo(204);
        String path="/stories/the-hidden-path?edition="+id;
        assertThat(request(c,"GET",path,null,null).body()).contains("6400","withdrawn");
        assertThat(request(editor,"GET",path,null,null).statusCode()).isEqualTo(404);
        assertThat(request(editor,"GET","/editions/"+id+"/audio",null,null).statusCode()).isEqualTo(404);
        assertThat(request(c,"GET","/stories/the-hidden-path",null,null).body()).contains("the-hidden-path-v2").doesNotContain(id);
    }

    @Test void editorialWorkflowHonoursEmbargoAndAudience() throws Exception {
        var c=browser();var guest=browser();
        String staff=email();identities.create(new IdentityModels.Registration("Staff",staff,password),"EDITOR",true);
        login(c,staff);
        String slug="story-"+UUID.randomUUID(), secret="private-"+UUID.randomUUID();
        String draft=json.writeValueAsString(Map.of("slug",slug,"baseRevision",0,"headline","Test","category","Blog",
                "author","fish","body",secret,"audience","MEMBERS"));
        String desk="/editor/articles";
        var result=request(c,"POST",desk,draft,csrf(c));
        assertThat(result.statusCode()).as(result.body()).isEqualTo(200);
        String path=desk+"/"+slug+"/1";
        assertThat(request(c,"POST",path,"{\"action\":\"PUBLISH\"}",csrf(c)).statusCode()).isEqualTo(409);
        for (String action:List.of("SUBMIT","APPROVE","PUBLISH")) {
            var input=json.writeValueAsString(Map.of("action",action,"publishedAt","2099-01-01T00:00:00Z"));
            assertThat(request(c,"POST",path,input,csrf(c)).statusCode()).isEqualTo(200);
        }
        assertThat(request(c,"GET","/journal",null,null).body()).doesNotContain(slug,secret);
        jdbc.update("UPDATE editorial_article SET published_at=CURRENT_TIMESTAMP WHERE slug=?",slug);
        assertThat(request(c,"GET","/journal",null,null).body()).contains(secret);
        assertThat(request(guest,"GET","/journal",null,null).body()).contains(slug).doesNotContain(secret);
        assertThat(request(c,"GET","/journal/html/"+slug,null,null).body()).doesNotContain(secret);
        assertThat(request(guest,"GET","/journal/html/luyen-nghe",null,null).body()).contains("<h1>Nghe");
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM editorial_audit WHERE target=?",Integer.class,slug)).isEqualTo(4);
    }

    private HttpClient examLearner() throws Exception {
        String address=email();
        var c=browser();register(c,address);login(c,address);return c;
    }
    private JsonNode examCall(HttpClient c,String method,String route,String body,String token) throws Exception {
        var r=request(c,method,route,body,token);
        assertThat(r.statusCode()).as(r.body()).isEqualTo(200);
        return json.readTree(r.body());
    }
    private String openExam(String paper,String parts,String mode){
        return "{\"paperId\":\""+paper+"\",\"version\":1,\"mode\":\""+mode+"\",\"parts\":"+parts+",\"clientKey\":\""+UUID.randomUUID()+"\"}";
    }
    @Test void examRunScopesKeysAnswersAndTime() throws Exception {
        var c=examLearner();var token=csrf(c);
        var route="/exam-runs";
        var set=examCall(c,"GET","/exam-sets/2026?family=toeic",null,null);
        assertThat(set.toString()).doesNotContain("accepted","explanation");
        assertThat(request(c,"POST",route,openExam("toeic-01","[]","MOCK"),token).statusCode()).isEqualTo(400);
        var start=openExam("toeic-01","[\"P1\",\"P3\"]","PRACTICE");
        var run=examCall(c,"POST",route,start,token);
        assertThat(run.get("questions").size()).isEqualTo(45);
        assertThat(run.toString()).doesNotContain("\"explanation\":","\"accepted\":","\"correct\":","exam_key");
        assertThat(examCall(c,"POST",route,start,token).get("id")).isEqualTo(run.get("id"));
        var id=run.get("id").asText();
        var base=route+"/"+id;
        var q=run.get("questions").get(0).get("id").asText();
        String answer="{\"value\":\"A\",\"flagged\":true,\"version\":0}";
        String save=base+"/answers/"+q;
        assertThat(request(c,"GET",base+"/result",null,null).statusCode()).isEqualTo(409);
        assertThat(request(c,"GET",base,null,null).body()).doesNotContain("accepted","explanation");
        assertThat(request(c,"GET","/editor/exam-papers/toeic-01",null,null).statusCode()).isEqualTo(403);
        assertThat(request(examLearner(),"GET",base,null,null).statusCode()).isEqualTo(404);
        var other=examCall(c,"POST",route,openExam("toeic-01","[\"P5\"]","MOCK"),token);
        assertThat(request(c,"PUT",base+"/answers/"+other.get("questions").get(0).get("id").asText(),answer,token).statusCode()).isEqualTo(400);
        assertThat(examCall(c,"PUT",save,answer,token).get("version").asInt()).isEqualTo(1);
        assertThat(examCall(c,"PUT",save,answer,token).get("version").asInt()).isEqualTo(1);
        assertThat(request(c,"PUT",save,answer.replace("\"A\"","\"B\""),token).statusCode()).isEqualTo(409);
        String change="{\"version\":0,\"clientKey\":\""+UUID.randomUUID()+"\"}";
        assertThat(request(c,"POST",route+"/"+other.get("id").asText()+"/pause",change,token).statusCode()).isEqualTo(400);
        var pause=examCall(c,"POST",base+"/pause",change,token);
        assertThat(pause.get("questions").size()).isZero();
        assertThat(examCall(c,"POST",base+"/pause",change,token).get("remainingMs")).isEqualTo(pause.get("remainingMs"));
        assertThat(request(c,"PUT",save,answer,token).statusCode()).isEqualTo(409);
        String resume="{\"version\":1,\"clientKey\":\""+UUID.randomUUID()+"\"}";
        var active=examCall(c,"POST",base+"/resume",resume,token);
        assertThat(active.get("remainingMs").asLong()).isBetween(1L,pause.get("remainingMs").asLong());
        assertThat(active.get("questions").get(0).get("answer").get("flagged").asBoolean()).isTrue();
        assertThat(request(c,"POST",base+"/pause",change.replace("0,","2,"),token).statusCode()).isEqualTo(409);
        jdbc.update("UPDATE exam_run SET deadline=? WHERE id=?",java.sql.Timestamp.from(java.time.Instant.now().minusSeconds(1)),UUID.fromString(id));
        String submit="{\"clientKey\":\""+UUID.randomUUID()+"\"}";
        try(var pool=java.util.concurrent.Executors.newVirtualThreadPerTaskExecutor()){
            var a=pool.submit(()->examCall(c,"POST",base+"/submit",submit,token));
            var b=pool.submit(()->examCall(c,"POST",base+"/submit",resume,token));
            var result=a.get();
            assertThat(result).isEqualTo(b.get());
            assertThat(result.get("reason").asText()).isEqualTo("TIMEOUT");
            assertThat(result.get("raw").asInt()).isOne();
            assertThat(result.get("total").asInt()).isEqualTo(45);
            assertThat(result.get("scale")==null || result.get("scale").isNull()).isTrue();
            assertThat(result.get("solutions").get(0).get("explanation").asText()).isNotBlank();
        }
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM exam_result WHERE run_id=?",Integer.class,UUID.fromString(id))).isOne();
        assertThat(request(c,"PUT",save,answer,token).statusCode()).isEqualTo(409);
    }

    @Test void examEditionRemainsPinnedAndExamAnswersArePrivate() throws Exception {
        var c=examLearner();var token=csrf(c);
        var run=examCall(c,"POST","/exam-runs",openExam("ielts-l1","[\"S1\"]","MOCK"),token);
        var base="/exam-runs/"+run.get("id").asText();
        var save=base+"/answers/"+run.get("questions").get(0).get("id").asText();
        String response="{\"version\":0,\"value\":\" SIX \",\"flagged\":false}";
        assertThat(request(c,"PUT",save,response.replace("SIX","too many"),token).statusCode()).isEqualTo(400);
        examCall(c,"PUT",save,response,token);
        var editor=examLearner();String address=me(editor).get("email").asText();
        jdbc.update("UPDATE learner SET role='EDITOR' WHERE id=?",UUID.fromString(me(editor).get("id").asText()));
        editor=browser();login(editor,address);String key=csrf(editor);
        String path="/editor/exam-papers/ielts-l1";
        var edition=examCall(editor,"GET",path,null,null);
        var revised=edition.toString().replace("6|six","7|seven");
        assertThat(examCall(editor,"PUT",path,revised,key).get("version").asInt()).isEqualTo(2);
        assertThat(request(editor,"PUT",path,revised,key).statusCode()).isEqualTo(409);
        var result=examCall(c,"POST",base+"/submit","{\"clientKey\":\""+UUID.randomUUID()+"\"}",token);
        assertThat(result.get("revision").asInt()).isOne();
        assertThat(result.get("raw").asInt()).isOne();
        assertThat(request(editor,"GET",base+"/result",null,null).statusCode()).isEqualTo(404);
    }

    @Test void examExpiredWithoutBrowserAndOnlyFullPaperUsesApprovedScale() throws Exception {
        var c=examLearner(); var key=csrf(c);
        UUID staff=UUID.fromString(me(c).get("id").asText());
        jdbc.update("UPDATE learner SET role='EDITOR' WHERE id=?",staff);
        jdbc.update("INSERT INTO exam_score_map VALUES ('toeic-mini',1,0,'Practice scale 0',?)",staff);
        var full=examCall(c,"POST","/exam-runs",openExam("toeic-mini","[\"P4\",\"P5\"]","MOCK"),key);
        UUID id=UUID.fromString(full.get("id").asText());
        jdbc.update("UPDATE exam_run SET deadline=? WHERE id=?",java.sql.Timestamp.from(java.time.Instant.now().minusSeconds(5)),id);
        var until=System.nanoTime()+java.time.Duration.ofSeconds(12).toNanos();
        while(jdbc.queryForObject("SELECT COUNT(*) FROM exam_result WHERE run_id=?",Integer.class,id)==0 && System.nanoTime()<until)
            Thread.sleep(150);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM exam_result WHERE run_id=?",Integer.class,id)).isOne();
        var score=examCall(c,"GET","/exam-runs/"+id+"/result",null,null);
        assertThat(score.get("scale").asText()).isEqualTo("Practice scale 0");
        assertThat(score.get("reason").asText()).isEqualTo("TIMEOUT");
        var partial=examCall(c,"POST","/exam-runs",openExam("toeic-mini","[\"P5\"]","MOCK"),key);
        var result=examCall(c,"POST","/exam-runs/"+partial.get("id").asText()+"/submit","{\"clientKey\":\""+UUID.randomUUID()+"\"}",key);
        assertThat(result.get("scale")==null || result.get("scale").isNull()).isTrue();
    }
}
