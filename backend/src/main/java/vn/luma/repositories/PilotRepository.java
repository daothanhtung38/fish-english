package vn.luma.repositories;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.luma.models.dtos.PilotModels.*;

@Repository
public class PilotRepository {
    private final JdbcTemplate db;
    public PilotRepository(JdbcTemplate db) { this.db=db; }

    public record Lesson(String slug,String title,String cover,String cefr,String topic,
                         boolean shadow,boolean dictate,int total,int seconds,boolean match) {}

    public List<Lesson> lessons(String topic,String goal) {
        return db.query("""
            SELECT l.slug,r.title,r.cover_url,r.cefr,r.shadowing,r.dictation,m.duration_ms,
              (SELECT COUNT(*) FROM catalog_segment s WHERE s.revision_id=r.id) AS total,
              (SELECT MIN(t.title) FROM catalog_revision_topic rt JOIN catalog_topic t ON t.id=rt.topic_id
                WHERE rt.revision_id=r.id) AS topic,
              (EXISTS (SELECT 1 FROM catalog_revision_topic rt JOIN catalog_topic t ON t.id=rt.topic_id
                WHERE rt.revision_id=r.id AND t.slug=?)
              OR EXISTS (SELECT 1 FROM catalog_revision_tag rt JOIN catalog_tag t ON t.id=rt.tag_id
                WHERE rt.revision_id=r.id AND t.slug=?)) AS goal_match
            FROM catalog_lesson l JOIN catalog_revision r ON r.id=l.published_revision_id
            JOIN catalog_media m ON m.id=r.media_id
            WHERE l.archived=FALSE AND r.status='PUBLISHED' AND r.tier='FREE' AND (r.shadowing OR r.dictation)
            ORDER BY r.title,l.slug
            """,(r,i)->new Lesson(r.getString("slug"),r.getString("title"),r.getString("cover_url"),
                r.getString("cefr"),r.getString("topic"),r.getBoolean("shadowing"),r.getBoolean("dictation"),
                r.getInt("total"),(r.getInt("duration_ms")+999)/1000,r.getBoolean("goal_match")),topic,goal);
    }

    public boolean has(UUID id,String sql) {
        return Boolean.TRUE.equals(db.queryForObject("SELECT EXISTS ("+sql+")",Boolean.class,id));
    }
    public void mark(UUID user,String step) {
        if(db.queryForObject("SELECT COUNT(*) FROM pilot_step WHERE learner_id=? AND step=?",Long.class,user,step)==0)
            db.update("INSERT INTO pilot_step(learner_id,step) VALUES(?,?)",user,step);
    }
    public UUID submit(UUID id,String email,String category,String body,Integer stars,boolean shared) {
        UUID key=UUID.randomUUID();
        db.update("INSERT INTO pilot_feedback(id,learner_id,contact_email,category,body,stars,shared) VALUES(?,?,?,?,?,?,?)",
                key,id,email,category,body.strip(),stars,shared);
        return key;
    }
    public Board feedback(UUID user) {
        var messages=db.query("""
            SELECT id,body,stars,shared,created_at,learner_id FROM pilot_feedback
            WHERE category='REVIEW' AND (shared=TRUE OR learner_id=?) ORDER BY created_at DESC LIMIT 50
            """,(r,i)->new Message(r.getObject(1,UUID.class),"REVIEW",r.getString(2),r.getInt(3),r.getBoolean(4),
                    r.getTimestamp(5).toInstant(),null,user.equals(r.getObject(6,UUID.class))),user);
        return db.queryForObject("SELECT COUNT(*),AVG(stars) FROM pilot_feedback WHERE shared=TRUE",
            (r,i)->new Board(messages,r.getInt(1),r.getDouble(2)));
    }
    public List<Message> reports() {
        return db.query("""
            SELECT id,category,body,stars,shared,created_at,contact_email FROM pilot_feedback
            ORDER BY created_at DESC LIMIT 100
            """,(r,i)->new Message(r.getObject(1,UUID.class),r.getString(2),r.getString(3),
                r.getObject(4,Integer.class),r.getBoolean(5),r.getTimestamp(6).toInstant(),r.getString(7),false));
    }

    // The funnel projects only counts. A finished lesson requires every segment in one mode.
    public Funnel funnel() {
        return db.queryForObject("""
            WITH cohort AS (
              SELECT l.id,p.onboarding_completed AS ready,
                EXISTS(SELECT 1 FROM study_session s WHERE s.learner_id=l.id) AS opened,
                EXISTS(SELECT 1 FROM segment_completion c WHERE c.learner_id=l.id) AS attempted,
                EXISTS(SELECT 1 FROM segment_completion c WHERE c.learner_id=l.id GROUP BY c.revision_id,c.mode
                  HAVING COUNT(*)=(SELECT COUNT(*) FROM catalog_segment g WHERE g.revision_id=c.revision_id)) AS finished,
                EXISTS(SELECT 1 FROM pilot_step t WHERE t.learner_id=l.id AND t.step='RECORDED') AS recorded,
                EXISTS(SELECT 1 FROM saved_item w WHERE w.user_id=l.id) AS saved,
                EXISTS(SELECT 1 FROM review_event e WHERE e.user_id=l.id) AS reviewed
              FROM learner l JOIN preference p ON p.learner_id=l.id WHERE l.role='LEARNER'
            )
            SELECT COUNT(*),COUNT(CASE WHEN ready THEN 1 END),
              COUNT(CASE WHEN ready AND opened THEN 1 END),
              COUNT(CASE WHEN ready AND opened AND attempted THEN 1 END),
              COUNT(CASE WHEN ready AND opened AND attempted AND finished THEN 1 END),
              COUNT(CASE WHEN recorded THEN 1 END),COUNT(CASE WHEN saved THEN 1 END),COUNT(CASE WHEN reviewed THEN 1 END)
            FROM cohort
            """,(r,i)->{
                String[] keys={"REGISTERED","ONBOARDED","STARTED","PRACTICED","COMPLETED"};
                var stages=new ArrayList<Stage>();
                for(int k=0;k<keys.length;k++) stages.add(new Stage(keys[k],r.getLong(k+1),
                        k==keys.length-1?0:r.getLong(k+1)-r.getLong(k+2)));
                return new Funnel(stages,r.getLong(6),r.getLong(7),r.getLong(8));
            });
    }
}
