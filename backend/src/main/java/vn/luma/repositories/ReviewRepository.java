package vn.luma.repositories;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.luma.models.dtos.VocabularyModels.Receipt;
import vn.luma.services.ReviewScheduler;
import vn.luma.services.ReviewScheduler.Schedule;

@Repository
public class ReviewRepository {
    private final JdbcTemplate db;

    public ReviewRepository(JdbcTemplate db) { this.db = db; }

    public record State(UUID id, UUID item, UUID sense, String note, Instant due,
                        int minutes, int lapses, long version) {}

    public Optional<UUID> saved(UUID user, UUID sense) {
        return db.queryForList("SELECT id FROM saved_item WHERE user_id=? AND sense_id=?",
                UUID.class,user,sense).stream().findFirst();
    }

    public UUID save(UUID user, UUID sense, Instant now) {
        return saved(user,sense).orElseGet(()->{
            UUID item=UUID.randomUUID();
            db.update("INSERT INTO saved_item(id,user_id,sense_id,created_at) VALUES(?,?,?,?)",
                    item,user,sense,Timestamp.from(now));
            db.update("INSERT INTO review_card(id,user_id,kind,target_id,due_at) VALUES(?,?,'VOCABULARY',?,?)",
                    UUID.randomUUID(),user,item,Timestamp.from(now));
            return item;
        });
    }

    public void context(UUID item, UUID segment, int index, String excerpt) {
        db.update("""
                INSERT INTO saved_context(item_id,segment_id,token_no,excerpt)
                SELECT ?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM saved_context
                  WHERE item_id=? AND segment_id=? AND token_no=?)
                """,item,segment,index,excerpt,item,segment,index);
    }

    public List<String> dueIds(UUID user, Instant now) {
        return db.queryForList("""
                SELECT id FROM review_card WHERE user_id=? AND due_at<=? ORDER BY due_at,id
                """,UUID.class,user,Timestamp.from(now)).stream().map(UUID::toString).toList();
    }

    public Instant nextDue(UUID user, Instant now) {
        return db.queryForList("""
                SELECT due_at FROM review_card WHERE user_id=? AND due_at>? ORDER BY due_at LIMIT 1
                """,Timestamp.class,user,Timestamp.from(now)).stream().findFirst().map(Timestamp::toInstant).orElse(null);
    }

    private List<State> find(UUID user, String condition, Object... args) {
        var params=new ArrayList<Object>();
        params.add(user);
        Collections.addAll(params,args);
        return db.query("""
                SELECT c.*,i.sense_id,i.note FROM review_card c JOIN saved_item i ON c.target_id=i.id
                WHERE c.user_id=?
                """+condition,(r,i)->new State(r.getObject("id",UUID.class),r.getObject("target_id",UUID.class),
                r.getObject("sense_id",UUID.class),r.getString("note"),r.getTimestamp("due_at").toInstant(),
                r.getInt("interval_minutes"),r.getInt("lapses"),r.getLong("version")),params.toArray());
    }

    public List<State> notebook(UUID user) { return find(user,"ORDER BY i.created_at DESC,i.id"); }
    public List<State> byItem(UUID user,UUID item) { return find(user,"AND c.target_id=?",item); }
    public Optional<State> byId(UUID user,UUID id) { return find(user,"AND c.id=?",id).stream().findFirst(); }
    public List<State> due(UUID user, Instant now,int limit,int offset) {
        return find(user,"AND c.due_at<=? ORDER BY c.due_at,c.id LIMIT ? OFFSET ?",Timestamp.from(now),limit,offset);
    }

    public Optional<Receipt> event(UUID user, String key) {
        return db.query("SELECT * FROM review_event WHERE user_id=? AND client_key=?",
                (r,i)->new Receipt(r.getObject("id",UUID.class),r.getObject("card_id",UUID.class),
                        r.getString("rating"),r.getTimestamp("next_due").toInstant(),r.getInt("interval_minutes"),
                        r.getInt("lapses"),r.getLong("previous_version")+1),user,key).stream().findFirst();
    }

    public boolean advance(UUID user,State card,Schedule schedule) {
        return db.update("""
                UPDATE review_card SET due_at=?,interval_minutes=?,lapses=?,version=version+1
                WHERE user_id=? AND id=? AND version=? AND due_at<=?
                """,Timestamp.from(schedule.dueAt()),schedule.minutes(),schedule.lapses(),user,card.id(),
                card.version(),Timestamp.from(schedule.reviewedAt()))==1;
    }

    public Receipt log(UUID user, State card, Schedule schedule, String rating, String key) {
        UUID event=UUID.randomUUID();
        db.update("""
                INSERT INTO review_event(id,user_id,card_id,client_key,previous_version,previous_due,rating,
                reviewed_at,next_due,interval_minutes,lapses,algorithm) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)
                """,event,user,card.id(),key,card.version(),Timestamp.from(card.due()),rating,
                Timestamp.from(schedule.reviewedAt()),Timestamp.from(schedule.dueAt()),schedule.minutes(),
                schedule.lapses(),ReviewScheduler.VERSION);
        return new Receipt(event,card.id(),rating,schedule.dueAt(),schedule.minutes(),schedule.lapses(),card.version()+1);
    }
}
