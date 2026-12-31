package vn.luma.repositories;

import java.sql.Timestamp;
import java.time.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.luma.models.dtos.ProgressModels.*;

@Repository
public class ProgressRepository {
    private final JdbcTemplate db;
    public ProgressRepository(JdbcTemplate db) { this.db=db; }

    public record Preference(ZoneId zone, int goal) {}
    public record Span(Instant start, Instant end) {}
    public record Event(UUID session, Span span) {}

    public Preference preferences(UUID user) {
        return db.queryForObject("SELECT timezone,daily_minutes FROM preference WHERE learner_id=?",
                (r,i)->new Preference(ZoneId.of(r.getString(1)),r.getInt(2)),user);
    }

    public Optional<Event> event(UUID user, UUID key) {
        return db.query("SELECT session_id,started_at,ended_at FROM study_activity WHERE learner_id=? AND event_id=?",
                (r,i)->new Event(r.getObject(1,UUID.class),new Span(r.getTimestamp(2).toInstant(),
                        r.getTimestamp(3).toInstant())),user,key).stream().findFirst();
    }

    public void append(UUID user, UUID session, Activity event, ZoneId zone) {
        db.update("""
                INSERT INTO study_activity(learner_id,event_id,session_id,started_at,ended_at,zone_id)
                VALUES(?,?,?,?,?,?)
                """,user,event.eventId(),session,Timestamp.from(event.start()),Timestamp.from(event.end()),zone.getId());
        db.update("""
                UPDATE study_session SET updated_at=? WHERE id=? AND learner_id=? AND updated_at<?
                """,Timestamp.from(event.end()),session,user,Timestamp.from(event.end()));
    }

    public List<Span> intervals(UUID user, Instant from, Instant to) {
        return db.query("""
                SELECT started_at,ended_at FROM study_activity WHERE learner_id=? AND ended_at>? AND started_at<?
                ORDER BY started_at
                """,(r,i)->new Span(r.getTimestamp(1).toInstant(),r.getTimestamp(2).toInstant()),
                user,Timestamp.from(from),Timestamp.from(to));
    }

    public void updateDay(UUID user, Preference prefs, LocalDate day, long ms) {
        db.update("DELETE FROM study_day_stat WHERE learner_id=? AND zone_id=? AND local_date=?",
                user,prefs.zone().getId(),day);
        db.update("INSERT INTO study_day_stat(learner_id,zone_id,local_date,active_ms) VALUES(?,?,?,?)",
                user,prefs.zone().getId(),day,ms);
        if (ms>=prefs.goal()*60000L) db.update("""
                INSERT INTO study_milestone(learner_id,local_date,kind,goal_minutes)
                SELECT ?,?,'daily',? WHERE NOT EXISTS (SELECT 1 FROM study_milestone
                    WHERE learner_id=? AND local_date=? AND kind='daily')
                """,user,day,prefs.goal(),user,day);
    }

    public Map<LocalDate,Long> totals(UUID user, ZoneId zone) {
        var totals=new HashMap<LocalDate,Long>();
        db.query("SELECT local_date,active_ms FROM study_day_stat WHERE learner_id=? AND zone_id=?",
                r->{ totals.put(r.getObject(1,LocalDate.class),r.getLong(2)); },user,zone.getId());
        return totals;
    }

    public boolean differentZone(UUID user, ZoneId zone) {
        return !db.queryForList("SELECT 1 FROM study_activity WHERE learner_id=? AND zone_id<>? LIMIT 1",
                Integer.class,user,zone.getId()).isEmpty();
    }

    public Map<LocalDate,Integer> completions(UUID user, ZoneId zone) {
        var counts=new HashMap<LocalDate,Integer>();
        db.query("SELECT completed_at FROM segment_completion WHERE learner_id=?",
                r->{ counts.merge(r.getTimestamp(1).toInstant().atZone(zone).toLocalDate(),1,Integer::sum); },user);
        return counts;
    }

    public List<Entry> history(UUID user, boolean staff) {
        return db.query("""
                SELECT s.*,l.slug,r.title,r.cover_url,r.cefr,
                    ROW_NUMBER() OVER (PARTITION BY r.lesson_id,s.mode ORDER BY s.created_at DESC,s.id DESC) AS rn,
                    (SELECT COUNT(*) FROM catalog_segment c WHERE c.revision_id=r.id) AS total,
                    CASE WHEN s.mode='dictation' THEN
                        (SELECT COUNT(DISTINCT a.segment_id) FROM attempt a WHERE a.session_id=s.id)
                    ELSE (SELECT COUNT(*) FROM shadow_practice p WHERE p.session_id=s.id) END AS done
                FROM study_session s JOIN catalog_revision r ON s.revision_id=r.id
                JOIN catalog_lesson l ON l.id=r.lesson_id JOIN catalog_revision live ON live.id=l.published_revision_id
                WHERE s.learner_id=? AND l.archived=FALSE AND r.status='PUBLISHED'
                  AND (? OR (r.tier='FREE' AND live.tier='FREE'))
                ORDER BY s.updated_at DESC,s.id DESC
                """,(r,i)->new Entry(r.getObject("id",UUID.class),r.getObject("revision_id",UUID.class),
                r.getString("slug"),r.getString("title"),r.getString("cover_url"),r.getString("cefr"),
                r.getString("mode"),r.getInt("cursor_seq"),r.getInt("done"),r.getInt("total"),
                r.getTimestamp("updated_at").toInstant(),r.getInt("rn")==1),user,staff);
    }

    public List<Memo> notes(UUID user, boolean staff) {
        return db.query("""
                SELECT n.segment_id,r.title,l.slug,c.seq,n.body,n.version,n.updated_at
                FROM study_note n JOIN catalog_segment c ON c.id=n.segment_id
                JOIN catalog_revision r ON r.id=c.revision_id JOIN catalog_lesson l ON l.id=r.lesson_id
                JOIN catalog_revision live ON live.id=l.published_revision_id
                WHERE n.learner_id=? AND n.body<>'' AND l.archived=FALSE AND r.status='PUBLISHED'
                  AND (? OR (r.tier='FREE' AND live.tier='FREE')) ORDER BY n.updated_at DESC
                """,(r,i)->new Memo(r.getObject(1,UUID.class),r.getString(2),r.getString(3),r.getInt(4),
                r.getString(5),r.getLong(6),r.getTimestamp(7).toInstant()),user,staff);
    }
}
