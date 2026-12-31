package vn.luma.repositories;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.luma.models.dtos.VocabularyModels.*;

@Repository
public class DeckRepository {
    private final JdbcTemplate db;
    private final VocabularyRepository vocabulary;
    public DeckRepository(JdbcTemplate db,VocabularyRepository vocabulary) {
        this.db=db;
        this.vocabulary=vocabulary;
    }

    private record Row(String slug,String title,String tag,String level,String visibility,boolean mine,
                       UUID group,String groupTitle,UUID sense,String lemma,boolean saved,boolean due) {}

    private List<Row> rows(UUID user,String slug,Instant now) {
        return db.query("""
                SELECT d.*,g.id AS gid,g.title AS group_title,s.id AS sid,e.lemma,i.id AS item,c.due_at
                FROM deck d JOIN deck_group g ON g.deck_id=d.id
                JOIN deck_card k ON k.group_id=g.id AND k.deck_id=d.id
                JOIN lex_sense s ON s.id=k.sense_id JOIN lex_entry e ON e.id=s.entry_id
                LEFT JOIN saved_item i ON i.sense_id=s.id AND i.user_id=?
                LEFT JOIN review_card c ON c.user_id=i.user_id AND c.target_id=i.id
                WHERE (d.visibility<>'PRIVATE' OR d.owner_id=?)
                  AND (e.owner_id IS NULL OR (d.visibility='PRIVATE' AND e.owner_id=?))
                  AND (?='' OR d.slug=?)
                ORDER BY d.created_at DESC,d.id,g.order_no,k.order_no
                """,(r,i)->{
            Timestamp due=r.getTimestamp("due_at");
            return new Row(r.getString("slug"),r.getString("title"),r.getString("tag"),
                    r.getString("level"),r.getString("visibility"),user.equals(r.getObject("owner_id",UUID.class)),
                    r.getObject("gid",UUID.class),r.getString("group_title"),r.getObject("sid",UUID.class),
                    r.getString("lemma"),r.getObject("item")!=null,due!=null && !due.toInstant().isAfter(now));
        },user,user,user,slug,slug);
    }

    private Deck summary(List<Row> rows) {
        var d=rows.getFirst();
        return new Deck(d.slug(),d.title(),d.tag(),d.level(),d.visibility(),d.mine(),rows.size(),
                (int)rows.stream().filter(Row::saved).count(),(int)rows.stream().filter(Row::due).count(),
                rows.stream().limit(3).map(Row::lemma).toList());
    }

    public List<Deck> list(UUID user,Instant now) {
        Map<String,List<Row>> all=new LinkedHashMap<>();
        for (Row row:rows(user,"",now)) all.computeIfAbsent(row.slug(),k->new ArrayList<>()).add(row);
        return all.values().stream().map(this::summary).toList();
    }

    public Optional<DeckDetail> detail(UUID user,String slug,Instant now) {
        var rows=rows(user,slug,now);
        if (rows.isEmpty()) return Optional.empty();
        var senses=vocabulary.byIds(user,rows.stream().map(Row::sense).toList());
        Map<UUID,Group> groups=new LinkedHashMap<>();
        for (Row row:rows) groups.computeIfAbsent(row.group(),id->new Group(id,row.groupTitle(),new ArrayList<>()))
                .senses().add(senses.get(row.sense()));
        return Optional.of(new DeckDetail(summary(rows),List.copyOf(groups.values())));
    }

    public String create(UUID user,CreateDeck input,Collection<UUID> ids) {
        UUID deck=UUID.randomUUID(),group=UUID.randomUUID();
        String slug="set-"+deck;
        db.update("""
                INSERT INTO deck(id,slug,owner_id,visibility,title,tag,level) VALUES(?,?,?,?,?,?,?)
                """,deck,slug,user,input.visibility(),input.title().strip(),
                "PRIVATE".equals(input.visibility())?"Cá nhân":"Cộng đồng",input.level());
        db.update("INSERT INTO deck_group(id,deck_id,title,order_no) VALUES(?,?,?,1)",group,deck,"Từ vựng");
        int order=0;
        for(UUID id:ids) db.update("INSERT INTO deck_card(deck_id,group_id,order_no,sense_id) VALUES(?,?,?,?)",
                deck,group,++order,id);
        return slug;
    }

    public boolean addPrivate(UUID user,String slug,UUID sense) {
        var ids=db.queryForList("SELECT id FROM deck WHERE owner_id=? AND visibility='PRIVATE' AND slug=?",
                UUID.class,user,slug);
        if (ids.isEmpty()) return false;
        UUID deck=ids.getFirst();
        db.update("""
                INSERT INTO deck_card(deck_id,group_id,order_no,sense_id)
                SELECT g.deck_id,g.id,(SELECT COALESCE(MAX(k.order_no),0)+1 FROM deck_card k WHERE k.group_id=g.id),?
                FROM deck_group g WHERE g.deck_id=? AND g.order_no=1
                  AND NOT EXISTS(SELECT 1 FROM deck_card k WHERE k.deck_id=g.deck_id AND k.sense_id=?)
                """,sense,deck,sense);
        return true;
    }
}
