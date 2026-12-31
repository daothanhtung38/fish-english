package vn.luma.repositories;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.stereotype.Repository;
import vn.luma.models.dtos.VocabularyModels.*;
import vn.luma.services.StudyService.Actor;

@Repository
public class VocabularyRepository {
    private final JdbcTemplate db;
    public VocabularyRepository(JdbcTemplate db) { this.db=db; }

    private static String placeholders(int size) { return String.join(",",Collections.nCopies(size,"?")); }

    private Map<UUID,Sense> senses(UUID user,String filter,List<?> args) {
        var params=new ArrayList<Object>(List.of(user,user));
        params.addAll(args);
        Map<UUID,Sense> result=new LinkedHashMap<>();
        db.query("""
                SELECT s.*,e.lemma,e.owner_id,p.accent,p.ipa,p.audio_url,x.example,i.id AS item
                FROM lex_sense s JOIN lex_entry e ON e.id=s.entry_id
                LEFT JOIN lex_pronunciation p ON p.entry_id=e.id
                LEFT JOIN lex_usage x ON x.sense_id=s.id
                LEFT JOIN saved_item i ON i.sense_id=s.id AND i.user_id=?
                WHERE (e.owner_id IS NULL OR e.owner_id=?)
                """+filter+" ORDER BY e.lemma,s.id,p.accent DESC,x.order_no",
                (RowCallbackHandler) r->{
                    UUID id=r.getObject("id",UUID.class);
                    Sense sense=result.get(id);
                    if (sense==null) {
                        sense=new Sense(id,r.getString("lemma"),r.getString("part_of_speech"),
                                r.getString("gloss"),r.getString("definition"),r.getString("source"),
                                new ArrayList<>(),new ArrayList<>(),r.getObject("item")!=null,r.getObject("owner_id")!=null);
                        result.put(id,sense);
                    }
                    var accent=r.getString("accent");
                    if (accent!=null) {
                        var sound=new Pronunciation(accent,r.getString("ipa"),r.getString("audio_url"));
                        if (!sense.pronunciations().contains(sound)) sense.pronunciations().add(sound);
                    }
                    String example=r.getString("example");
                    if (example!=null && !sense.examples().contains(example)) sense.examples().add(example);
                },params.toArray());
        return result;
    }

    public Map<UUID,Sense> byIds(UUID user, Collection<UUID> ids) {
        if (ids.isEmpty()) return Map.of();
        return senses(user,"AND s.id IN ("+placeholders(ids.size())+")",List.copyOf(ids));
    }

    public List<Sense> lookup(UUID user,String word) {
        return List.copyOf(senses(user,"AND e.lemma=?",List.of(word)).values());
    }

    public UUID manual(UUID user,String word,String gloss,String example) {
        var old=lookup(user,word).stream().filter(s->s.gloss().equalsIgnoreCase(gloss)).findFirst();
        if (old.isPresent()) return old.get().id();
        UUID entry=db.queryForList("SELECT id FROM lex_entry WHERE owner_id=? AND lemma=?",UUID.class,user,word)
                .stream().findFirst().orElseGet(()->{
                    UUID id=UUID.randomUUID();
                    db.update("INSERT INTO lex_entry(id,lemma,owner_id) VALUES(?,?,?)",id,word,user);
                    return id;
                });
        UUID sense=UUID.randomUUID();
        db.update("""
                INSERT INTO lex_sense(id,entry_id,part_of_speech,gloss,source) VALUES(?,?,'Tự thêm',?,'Cá nhân')
                """,sense,entry,gloss);
        if (!example.isBlank()) db.update("INSERT INTO lex_usage(sense_id,order_no,example) VALUES(?,1,?)",sense,example);
        return sense;
    }

    // Recheck both pinned and live visibility, even for contexts that were saved before an archive or tier change.
    private static final String ACCESS="""
            JOIN catalog_revision r ON r.id=c.revision_id JOIN catalog_lesson l ON l.id=r.lesson_id
            JOIN catalog_revision live ON live.id=l.published_revision_id
            WHERE r.status='PUBLISHED' AND l.archived=FALSE AND (? OR (r.tier='FREE' AND live.tier='FREE'))
              AND (r.id=live.id OR EXISTS (SELECT 1 FROM study_session z WHERE z.learner_id=? AND z.revision_id=r.id))
            """;

    public Optional<String> segment(Actor actor,UUID id) {
        return db.queryForList("SELECT c.text_en FROM catalog_segment c "+ACCESS+"AND c.id=?",
                String.class,actor.staff(),actor.id(),id).stream().findFirst();
    }

    public Map<UUID,List<Context>> contexts(Actor actor,List<UUID> items) {
        Map<UUID,List<Context>> contexts=new HashMap<>();
        if (!items.isEmpty()) {
            var params=new ArrayList<Object>(List.of(actor.staff(),actor.id(),actor.id()));
            params.addAll(items);
            db.query("""
                    SELECT k.item_id,k.segment_id,k.token_no,k.excerpt,r.title FROM saved_context k
                    JOIN saved_item i ON i.id=k.item_id JOIN catalog_segment c ON c.id=k.segment_id
                    """+ACCESS+"AND i.user_id=? AND i.id IN ("+placeholders(items.size())+") ORDER BY r.title,c.seq,k.token_no",
                    (RowCallbackHandler)r->contexts.computeIfAbsent(r.getObject(1,UUID.class),id->new ArrayList<>())
                            .add(new Context(r.getObject(2,UUID.class),r.getInt(3),r.getString(4),r.getString(5))),
                    params.toArray());
        }
        return contexts;
    }
}
