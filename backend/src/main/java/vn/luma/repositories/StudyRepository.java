package vn.luma.repositories;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import tools.jackson.databind.json.JsonMapper;
import vn.luma.models.dtos.StudyModels.*;

@Repository
public class StudyRepository {
    private final JdbcTemplate db;
    private final JsonMapper json;
    public StudyRepository(JdbcTemplate db, JsonMapper json) {
        this.db = db;
        this.json = json;
    }

    public record Version(UUID id, UUID lesson, UUID live, String slug, String title, String cefr,
                          String cover, boolean dictation, boolean restricted) {}
    public record Room(UUID id, UUID revision, int cursor) {}
    public record Opened(UUID id, UUID revision, boolean resume) {}
    public record Stored(Result result, String requested, int duration) {}
    public record Token(UUID segment, int index) {}

    // Lock the owner before checking idempotency, including simultaneous opens from two devices.
    public void lock(UUID learner) {
        db.queryForObject("SELECT id FROM learner WHERE id=? FOR UPDATE", UUID.class, learner);
    }

    public Optional<Version> version(UUID id) {
        return db.query("""
                SELECT r.*, l.slug, l.published_revision_id, live.tier AS live_tier
                FROM catalog_revision r JOIN catalog_lesson l ON r.lesson_id=l.id
                JOIN catalog_revision live ON live.id=l.published_revision_id
                WHERE r.id=? AND r.status='PUBLISHED' AND l.archived=FALSE
                """, (rs,i) -> new Version(id,rs.getObject("lesson_id",UUID.class),
                rs.getObject("published_revision_id",UUID.class),rs.getString("slug"),rs.getString("title"),
                rs.getString("cefr"),rs.getString("cover_url"),rs.getBoolean("dictation"),
                !"FREE".equals(rs.getString("tier")) || !"FREE".equals(rs.getString("live_tier"))),id)
                .stream().findFirst();
    }

    public boolean pinnedMedia(UUID learner, String url) {
        return db.queryForObject("""
                SELECT COUNT(*) FROM study_session s JOIN catalog_revision r ON r.id=s.revision_id
                JOIN catalog_media m ON m.id=r.media_id JOIN catalog_lesson l ON l.id=r.lesson_id
                JOIN catalog_revision live ON live.id=l.published_revision_id
                WHERE s.learner_id=? AND m.url=? AND l.archived=FALSE AND r.status='PUBLISHED'
                AND r.tier='FREE' AND live.tier='FREE'
                """,Integer.class,learner,url)>0;
    }

    public Optional<Opened> opened(UUID learner, String key) {
        return db.query("SELECT * FROM study_open_request WHERE learner_id=? AND client_key=?",
                (rs,i) -> new Opened(rs.getObject("session_id",UUID.class),
                rs.getObject("requested_revision",UUID.class),rs.getBoolean("resume")),learner,key)
                .stream().findFirst();
    }

    public Optional<UUID> latest(UUID learner, UUID lesson) {
        return db.queryForList("""
                SELECT s.id FROM study_session s JOIN catalog_revision r ON s.revision_id=r.id
                WHERE s.learner_id=? AND r.lesson_id=? AND s.mode='dictation'
                ORDER BY s.created_at DESC,s.id DESC LIMIT 1
                """,UUID.class,learner,lesson).stream().findFirst();
    }

    public UUID create(UUID learner, UUID revision) {
        UUID id=UUID.randomUUID();
        db.update("INSERT INTO study_session(id,learner_id,revision_id,mode) VALUES(?,?,?,'dictation')",
                id,learner,revision);
        return id;
    }

    public void remember(UUID learner, Open input, UUID session) {
        db.update("""
                INSERT INTO study_open_request(learner_id,client_key,requested_revision,resume,session_id)
                VALUES(?,?,?,?,?)
                """,learner,input.clientKey(),input.revisionId(),input.resume(),session);
    }

    public Optional<Room> room(UUID learner, UUID session) {
        return db.query("SELECT revision_id,cursor_seq FROM study_session WHERE id=? AND learner_id=?",
                (rs,i)->new Room(session,rs.getObject(1,UUID.class),rs.getInt(2)),session,learner)
                .stream().findFirst();
    }

    public List<Token> hints(UUID session) {
        return db.query("SELECT segment_id,token_index FROM study_hint WHERE session_id=? ORDER BY token_index",
                (rs,i)->new Token(rs.getObject(1,UUID.class),rs.getInt(2)),session);
    }

    public void reveal(UUID session, Reveal reveal) {
        if (!hints(session).contains(new Token(reveal.segmentId(),reveal.index())))
            db.update("INSERT INTO study_hint(session_id,segment_id,token_index) VALUES(?,?,?)",
                    session,reveal.segmentId(),reveal.index());
    }

    public List<Note> notes(UUID learner, UUID revision) {
        return db.query("""
                SELECT n.segment_id,n.body FROM study_note n JOIN catalog_segment c ON c.id=n.segment_id
                WHERE n.learner_id=? AND c.revision_id=? ORDER BY c.seq
                """,(rs,i)->new Note(rs.getObject(1,UUID.class),rs.getString(2)),learner,revision);
    }

    public void saveNote(UUID learner, Note note) {
        db.update("DELETE FROM study_note WHERE learner_id=? AND segment_id=?",learner,note.segmentId());
        if (!note.body().isBlank()) db.update("INSERT INTO study_note(learner_id,segment_id,body) VALUES(?,?,?)",
                learner,note.segmentId(),note.body());
    }

    public Optional<Stored> attempt(UUID session, String key) {
        return db.query("SELECT result_json,requested_hints,duration_ms FROM attempt WHERE session_id=? AND client_key=?",
                (rs,i)->new Stored(json.readValue(rs.getString(1),Result.class),rs.getString(2),rs.getInt(3)),
                session,key).stream().findFirst();
    }

    public List<Score> scores(UUID session) {
        return db.query("""
                SELECT a.segment_id,f.score AS first_score,stats.best,stats.tries,a.result_json
                FROM (SELECT segment_id, min(ordinal) AS initial_id, max(ordinal) AS latest_id,
                      max(score) AS best, count(*) AS tries FROM attempt WHERE session_id=? GROUP BY segment_id) stats
                JOIN attempt a ON a.ordinal=stats.latest_id JOIN attempt f ON f.ordinal=stats.initial_id
                """,(rs,i)->new Score(rs.getObject(1,UUID.class),rs.getInt(2),rs.getInt(3),rs.getInt(4),
                json.readValue(rs.getString(5),Result.class)),session);
    }

    public Set<UUID> answered(UUID session) {
        return new HashSet<>(db.queryForList("SELECT DISTINCT segment_id FROM attempt WHERE session_id=?",
                UUID.class,session));
    }

    public void record(UUID learner, Room room, Submit input, Result result, int cursor) {
        db.update("""
                INSERT INTO attempt(id,session_id,revision_id,segment_id,client_key,raw_input,requested_hints,
                reveal_set,duration_ms,score,formula,result_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)
                """,result.id(),room.id(),room.revision(),input.segmentId(),input.clientKey(),input.answer(),
                new TreeSet<>(input.revealedIndices()).toString(),result.revealedIndices().toString(),
                input.durationMs(),result.score(),result.formula(),json.writeValueAsString(result));
        db.update("""
                INSERT INTO segment_completion(learner_id,revision_id,mode,segment_id,first_attempt_id)
                SELECT ?,?,'dictation',?,? WHERE NOT EXISTS (
                  SELECT 1 FROM segment_completion WHERE learner_id=? AND revision_id=?
                  AND mode='dictation' AND segment_id=?)
                """,learner,room.revision(),input.segmentId(),result.id(),learner,room.revision(),input.segmentId());
        db.update("DELETE FROM study_hint WHERE session_id=? AND segment_id=?",room.id(),input.segmentId());
        db.update("UPDATE study_session SET cursor_seq=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",cursor,room.id());
    }
}
