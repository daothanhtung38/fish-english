package vn.luma.repositories;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.luma.models.dtos.AssessmentModels.*;

@Repository
public class WritingRepository {
    private final JdbcTemplate db;
    public WritingRepository(JdbcTemplate db) { this.db=db; }

    public List<WritingPrompt> prompts(UUID user) {
        var parts=new LinkedHashMap<String,List<PromptPart>>();
        db.query("""
            SELECT s.* FROM prompt_part s JOIN writing_prompt p ON s.prompt_id=p.id
            WHERE p.owner_id IS NULL OR p.owner_id=? ORDER BY s.seq
            """, r->{
                parts.computeIfAbsent(r.getString("prompt_id"),k->new ArrayList<>())
                    .add(new PromptPart(r.getString("section_id"),r.getString("source_text"),
                        List.of(r.getString("hint_one"),r.getString("hint_two"))));
            },user);
        return db.query("""
            SELECT * FROM writing_prompt WHERE owner_id IS NULL OR owner_id=? ORDER BY cefr,id
            """,(r,i)->new WritingPrompt(r.getString("id"),r.getString("mode"),r.getString("title"),
                r.getString("source_locale"),r.getString("cefr"),r.getString("topic"),r.getString("task_type"),
                r.getString("band"),r.getString("tone"),r.getInt("target_words"),r.getString("instructions"),
                Arrays.asList(r.getString("requirements").split("[|]")),r.getString("rubric_version"),
                parts.get(r.getString("id"))),user);
    }

    public String insert(UUID user,CustomPrompt p) {
        String id=UUID.randomUUID().toString();
        String locale=Set.of("SENTENCE","PARAGRAPH").contains(p.mode())?"vi":"en";
        db.update("""
            INSERT INTO writing_prompt(id,owner_id,mode,title,source_locale,cefr,topic,task_type,band,tone,
                target_words,instructions,requirements,rubric_version) VALUES (?,?,?,?,?,?,'Đề riêng','Tự tạo','','Tự chọn',?,?,?,?)
            """,id,user,p.mode(),p.title().strip(),locale,p.level(),p.targetWords(),
            "Viết bằng tiếng Anh theo đề của bạn.","Bám sát yêu cầu|Soát lại ngữ pháp",p.mode().toLowerCase(Locale.ROOT)+"-v1");
        db.update("INSERT INTO prompt_part VALUES (?,'main',1,?,?,?,'')",id,p.source().strip(),
            "Xác định ý chính trước khi viết.","Đọc lại từng câu, kiểm tra chủ ngữ và động từ.");
        return id;
    }

    public List<DraftVersion> history(UUID user,String id) {
        return db.query("""
            SELECT * FROM writing_draft WHERE learner_id=? AND prompt_id=? ORDER BY revision DESC
            """,(r,i)->new DraftVersion(r.getInt("revision"),r.getString("section_id"),r.getString("body"),
                r.getInt("word_count"),r.getTimestamp("updated_at").toInstant()),user,id);
    }

    public void save(UUID user,String id,DraftChange input) {
        String body=input.body().strip();
        int words=body.isEmpty()?0:body.split("(?U)\\s+").length;
        db.update("""
            INSERT INTO writing_draft(learner_id,prompt_id,revision,section_id,body,word_count) VALUES(?,?,?,?,?,?)
            """,user,id,input.baseRevision()+1,input.sectionId(),input.body(),words);
    }

    public void submit(UUID id,UUID user,SubmitWriting input,DraftVersion draft) {
        db.update("""
            INSERT INTO writing_submission(id,learner_id,prompt_id,draft_revision,parent_id,hint_ids,body,word_count)
            VALUES(?,?,?,?,?,?,?,?)
            """,id,user,input.promptId(),draft.revision(),input.parentId(),String.join(",",input.hintIds()),
            draft.body(),draft.wordCount());
    }

    public Optional<WritingSnapshot> snapshot(UUID user,UUID id) {
        return db.query("SELECT * FROM writing_submission WHERE learner_id=? AND id=?",(r,i)->
            new WritingSnapshot(id,r.getString("prompt_id"),r.getInt("draft_revision"),r.getString("body"),
                r.getInt("word_count"),r.getObject("parent_id",UUID.class),r.getString("hint_ids").isBlank()
                    ? List.of():Arrays.asList(r.getString("hint_ids").split(","))),user,id).stream().findFirst();
    }
}
