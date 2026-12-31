package vn.luma.repositories;

import java.sql.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import tools.jackson.databind.json.JsonMapper;
import vn.luma.models.dtos.LearningModels.*;

@Repository
public class LearningRepository {
    private final JdbcTemplate db;
    private final JsonMapper json;

    public LearningRepository(JdbcTemplate db, JsonMapper json) {
        this.db=db;
        this.json=json;
    }

    public List<Point> points(UUID user) {
        return db.query("""
            SELECT p.*, count(e.id) AS total, count(a.exercise_id) AS solved FROM grammar_point p
            JOIN lesson_exercise e ON e.point_slug=p.slug
            LEFT JOIN (SELECT DISTINCT exercise_id FROM exercise_attempt WHERE learner_id=? AND correct) a
              ON a.exercise_id=e.id
            GROUP BY p.slug,p.seq,p.title,p.subtitle,p.cefr,p.exam_tag,p.related ORDER BY p.seq
            """, (r,i)->new Point(r.getString("slug"), r.getString("title"), r.getString("subtitle"),
                r.getString("cefr"),r.getString("exam_tag"),r.getInt("solved"),r.getInt("total")),user);
    }

    public Grammar grammar(UUID user, Point point, List<Point> points) {
        var blocks=db.query("SELECT * FROM grammar_block WHERE point_slug=? ORDER BY seq",
                (r,i)->new Block(r.getString("heading"),r.getString("body"),r.getString("example")),point.slug());
        String related=db.queryForObject("SELECT related FROM grammar_point WHERE slug=?",String.class,point.slug());
        return new Grammar(point,blocks,questions(user,point.slug(),null),points.stream()
                .filter(p->p.slug().equals(related)).toList());
    }

    public List<Question> questions(UUID user, String point, String edition) {
        return db.query("""
            SELECT e.*, EXISTS(SELECT 1 FROM exercise_attempt a WHERE a.exercise_id=e.id
            AND a.learner_id=? AND a.correct) AS solved FROM lesson_exercise e
            WHERE point_slug=? OR edition_id=? ORDER BY seq
            """, (r,i)->{
            var options=new ArrayList<>(Arrays.asList(json.readValue(r.getString("options_json"),Option[].class)));
            Collections.shuffle(options);
            return new Question(r.getString("id"),r.getString("kind"),r.getString("prompt"),options,r.getBoolean("solved"));
        },user,point,edition);
    }

    public record Key(String point, String edition, String kind, List<Option> options, String accepted, String why) {}
    public Optional<Key> key(String id) {
        return db.query("SELECT * FROM lesson_exercise WHERE id=?", (r,i)->new Key(
                r.getString("point_slug"),r.getString("edition_id"),r.getString("kind"),
                Arrays.asList(json.readValue(r.getString("options_json"),Option[].class)),
                r.getString("accepted"),r.getString("explanation")),id).stream().findFirst();
    }

    public record Prior(String id, String answer, Receipt receipt) {}
    public Optional<Prior> prior(UUID user, UUID clientKey) {
        return db.query("SELECT * FROM exercise_attempt WHERE learner_id=? AND client_key=?", (r,i)->
                new Prior(r.getString("exercise_id"),r.getString("response"),json.readValue(r.getString("receipt"),Receipt.class)),
                user,clientKey).stream().findFirst();
    }

    public Receipt record(UUID user, String id, Answer input, Key key, boolean correct) {
        var questions=questions(user,key.point(),key.edition());
        int solved=(int)questions.stream().filter(q->q.solved() || (correct && q.id().equals(id))).count();
        var result=new Receipt(correct,key.why(),solved,questions.size());
        db.update("""
            INSERT INTO exercise_attempt(learner_id,client_key,exercise_id,response,correct,receipt)
            VALUES (?,?,?,?,?,?)
            """,user,input.clientKey(),id,input.response(),correct,json.writeValueAsString(result));
        return result;
    }

    public List<Edition> editions(UUID user) {
        return db.query("""
            SELECT e.*,w.title,w.cover,w.kind,w.cefr,w.channel_slug,w.point_slug,b.paragraph_id,b.position_ms,b.version
            FROM reading_edition e JOIN reading_work w ON w.slug=e.work_slug
            LEFT JOIN reading_bookmark b ON b.edition_id=e.id AND b.learner_id=?
            WHERE e.released_at<=CURRENT_TIMESTAMP AND (e.withdrawn_at IS NULL OR b.learner_id IS NOT NULL)
            ORDER BY e.edition_no DESC,e.work_slug
            """,(r,i)->new Edition(r.getString("id"),r.getString("work_slug"),r.getInt("edition_no"),
                r.getString("kind"),r.getString("title"),r.getString("cover"),r.getString("cefr"),
                r.getString("channel_slug"),r.getString("point_slug"),r.getInt("duration_ms"),
                r.getTimestamp("withdrawn_at")!=null,r.getObject("version")==null?null:
                new Bookmark(r.getInt("paragraph_id"),r.getInt("position_ms"),r.getLong("version"))),user);
    }

    public CollectionData library(UUID user) {
        var channels=db.query("SELECT * FROM reading_channel ORDER BY slug",(r,i)->new Channel(
                r.getString("slug"),r.getString("title"),r.getString("summary"),r.getString("cover"),r.getString("youtube_handle"),r.getInt("version")));
        var personal=db.query("""
            SELECT l.lesson_slug,r.title,r.cover_url,l.version FROM personal_lesson l
            JOIN catalog_revision r ON r.id=l.revision_id WHERE l.learner_id=? ORDER BY l.updated_at DESC
            """,(r,i)->new Personal(r.getString(1),r.getString(2),r.getString(3),r.getLong(4)),user);
        return new CollectionData(channels,editions(user),personal);
    }

    public List<Paragraph> paragraphs(String edition) {
        return db.query("SELECT * FROM reading_paragraph WHERE edition_id=? ORDER BY seq",
            (r,i)->new Paragraph(r.getInt("seq"),r.getInt("start_ms"),r.getInt("end_ms"),
                    r.getString("original_text"),r.getString("translation")),edition);
    }

    public String audio(String edition) {
        return db.queryForObject("SELECT audio_file FROM reading_edition WHERE id=?", String.class,edition);
    }

    public void bookmark(UUID user, String id, Bookmark mark) {
        if (mark.version()==1) {
            db.update("""
                INSERT INTO reading_bookmark(learner_id,edition_id,paragraph_id,position_ms,version)
                VALUES(?,?,?,?,1)
                """,user,id,mark.paragraphId(),mark.positionMs());
        } else {
            db.update("""
                UPDATE reading_bookmark SET paragraph_id=?,position_ms=?,version=?,updated_at=CURRENT_TIMESTAMP
                WHERE learner_id=? AND edition_id=?
                """,mark.paragraphId(),mark.positionMs(),mark.version(),user,id);
        }
    }

    public Optional<MySubtitles> subtitles(UUID user,String slug) {
        return db.query("SELECT subtitles FROM personal_lesson WHERE learner_id=? AND lesson_slug=?",
                (r,i)->json.readValue(r.getString(1),MySubtitles.class),user,slug).stream().findFirst();
    }

    public void save(UUID user,String slug,MySubtitles data) {
        if (data.version()==1) {
            db.update("""
                INSERT INTO personal_lesson(learner_id,lesson_slug,revision_id,subtitles,version) VALUES(?,?,?,?,1)
                """,user,slug,data.revisionId(),json.writeValueAsString(data));
        } else {
            db.update("""
                UPDATE personal_lesson SET revision_id=?, subtitles=?, version=?, updated_at=CURRENT_TIMESTAMP
                WHERE learner_id=? AND lesson_slug=?
                """,data.revisionId(),json.writeValueAsString(data),data.version(),user,slug);
        }
    }
}
