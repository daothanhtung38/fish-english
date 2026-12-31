package vn.luma.repositories;

import java.sql.*;
import java.time.Instant;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.luma.models.dtos.ExamModels.*;

@Repository
public class ExamRepository {
    private final JdbcTemplate db;
    public ExamRepository(JdbcTemplate db) { this.db=db; }

    public record State(UUID id,UUID owner,String paperId,String title,String family,int revision,
                        String mode,String status,int version,Instant deadline,long leftMs) {}
    public record Key(String accepted,String explanation) {}
    public record Score(Instant submittedAt,String reason,int raw,int total,String scale) {}
    private static UUID uuid(ResultSet r,String column) throws SQLException {return r.getObject(column,UUID.class);}

    public List<ExamSet> catalog() {
        Map<String,List<Part>> parts=new HashMap<>();
        db.query("""
            SELECT p.paper_id,p.code,p.title,p.skill,p.duration_sec,p.seq,count(q.id) AS n
            FROM exam_part p JOIN exam_paper e ON p.paper_id=e.id AND p.revision=e.current_version
            JOIN exam_stimulus g ON g.part_id=p.id JOIN exam_question q ON q.stimulus_id=g.id
            GROUP BY p.paper_id,p.code,p.title,p.skill,p.duration_sec,p.seq ORDER BY p.seq
            """,r->{
                parts.computeIfAbsent(r.getString(1),k->new ArrayList<>()).add(
                    new Part(r.getString(2),r.getString(3),r.getString(4),r.getInt(5),r.getInt(7)));
            });
        Map<String,List<Paper>> papers=new HashMap<>();
        db.query("""
            SELECT e.*,(SELECT count(*) FROM exam_run u WHERE u.paper_id=e.id) AS attempts
            FROM exam_paper e ORDER BY e.route
            """,r->{
                String id=r.getString("id");
                papers.computeIfAbsent(r.getString("set_slug"),k->new ArrayList<>()).add(
                    new Paper(id,r.getString("route"),r.getString("title"),r.getString("tier"),
                        r.getInt("current_version"),r.getLong("attempts"),parts.getOrDefault(id,List.of())));
            });
        return db.query("SELECT * FROM exam_set ORDER BY edition_year DESC,slug",(r,i)->
            new ExamSet(r.getString(1),r.getString(2),r.getString(3),r.getString(4),r.getInt(5),
                papers.getOrDefault(r.getString(1),List.of())));
    }

    public List<History> history(UUID owner) {
        return db.query("""
            SELECT u.id,s.family,p.title,u.status,u.mode,u.started_at,r.raw_score,r.total
            FROM exam_run u JOIN exam_paper p ON p.id=u.paper_id JOIN exam_set s ON s.slug=p.set_slug
            LEFT JOIN exam_result r ON r.run_id=u.id WHERE u.learner_id=?
            ORDER BY CASE WHEN u.status='SUBMITTED' THEN 1 ELSE 0 END,u.started_at DESC LIMIT 100
            """,(r,i)->new History(uuid(r,"id"),r.getString(2),r.getString(3),r.getString(4),r.getString(5),
                r.getTimestamp(6).toInstant(),r.getObject(7,Integer.class),r.getObject(8,Integer.class)),owner);
    }

    public Optional<UUID> previous(UUID owner,UUID key) {
        return db.queryForList("SELECT id FROM exam_run WHERE learner_id=? AND client_key=?",UUID.class,owner,key).stream().findFirst();
    }
    public Set<String> selected(UUID id) {
        return new HashSet<>(db.queryForList("""
            SELECT p.code FROM exam_run_part r JOIN exam_part p ON r.part_id=p.id WHERE r.run_id=?
            """,String.class,id));
    }
    public UUID create(UUID owner,Start in,long ms,Instant now) {
        UUID id=UUID.randomUUID();
        db.update("""
            INSERT INTO exam_run(id,learner_id,paper_id,revision,mode,status,started_at,deadline,remaining_ms,client_key)
            VALUES(?,?,?,?,?,'ACTIVE',?,?,?,?)
            """,id,owner,in.paperId(),in.version(),in.mode(),Timestamp.from(now),Timestamp.from(now.plusMillis(ms)),ms,in.clientKey());
        for(String code:in.parts()) db.update("""
            INSERT INTO exam_run_part SELECT ?,id FROM exam_part WHERE paper_id=? AND revision=? AND code=?
            """,id,in.paperId(),in.version(),code);
        return id;
    }
    public Optional<State> lock(UUID owner,UUID id) {
        // Lock only the attempt, never the entire paper or another learner's attempt.
        if(db.queryForList("SELECT id FROM exam_run WHERE learner_id=? AND id=? FOR UPDATE",UUID.class,owner,id).isEmpty())
            return Optional.empty();
        return db.query("""
            SELECT u.*,p.title,s.family FROM exam_run u JOIN exam_paper p ON p.id=u.paper_id
            JOIN exam_set s ON s.slug=p.set_slug WHERE u.id=?
            """,(r,i)->new State(id,owner,r.getString("paper_id"),r.getString("title"),r.getString("family"),
                r.getInt("revision"),r.getString("mode"),r.getString("status"),r.getInt("version"),
                r.getTimestamp("deadline")==null?null:r.getTimestamp("deadline").toInstant(),r.getLong("remaining_ms")),id).stream().findFirst();
    }

    private static final String CONTENT="""
            FROM exam_part p JOIN exam_stimulus g ON g.part_id=p.id JOIN exam_question q ON q.stimulus_id=g.id
            """;
    private static final String SCOPE=" JOIN exam_run_part rp ON rp.part_id=p.id AND rp.run_id=? ";
    private static final String ORDER=" ORDER BY p.seq,g.seq,q.seq";

    private Map<UUID,List<String>> options(String where,Object... args) {
        Map<UUID,List<String>> out=new HashMap<>();
        db.query("SELECT q.id,c.label "+CONTENT+" JOIN exam_choice c ON c.question_id=q.id "+where+" ORDER BY c.seq",
            r->{out.computeIfAbsent(uuid(r,"id"),k->new ArrayList<>()).add(r.getString(2));},args);
        return out;
    }

    public List<Question> questions(UUID runId) {
        var options=options(SCOPE,runId);
        return db.query("""
            SELECT q.id,g.id AS gid,p.code,p.skill,g.passage,g.audio,g.photo,q.prompt,q.word_limit,
            COALESCE(a.response,'') AS response,a.flagged,a.version
            """+CONTENT+SCOPE+" LEFT JOIN exam_answer a ON a.run_id=rp.run_id AND a.question_id=q.id "+ORDER,
            (r,i)->new Question(uuid(r,"id"),uuid(r,"gid"),r.getString(3),r.getString(4),r.getString(5),
                r.getString(6),r.getString(7),r.getString(8),r.getInt(9),options.getOrDefault(uuid(r,"id"),List.of()),
                new Answer(r.getString(10),r.getBoolean(11),r.getInt(12))),runId);
    }
    public Map<UUID,Key> keys(UUID runId) {
        Map<UUID,Key> out=new HashMap<>();
        db.query("SELECT q.id,k.accepted,k.explanation "+CONTENT+SCOPE+" JOIN exam_key k ON k.question_id=q.id",
            r->{out.put(uuid(r,"id"),new Key(r.getString(2),r.getString(3)));},runId);
        return out;
    }
    public record AnswerSlot(int wordLimit,int choices,Answer answer) {}
    public Optional<AnswerSlot> slot(UUID runId,UUID questionId) {
        return db.query("""
            SELECT q.word_limit,(SELECT count(*) FROM exam_choice c WHERE c.question_id=q.id),
            COALESCE(a.response,''),a.flagged,a.version
            """+CONTENT+SCOPE+" LEFT JOIN exam_answer a ON a.run_id=rp.run_id AND a.question_id=q.id WHERE q.id=?",
            (r,i)->new AnswerSlot(r.getInt(1),r.getInt(2),new Answer(r.getString(3),r.getBoolean(4),r.getInt(5))),
            runId,questionId).stream().findFirst();
    }
    public Answer save(UUID id,UUID q,Answer a) {
        if(a.version()==0) db.update("INSERT INTO exam_answer VALUES(?,?,?,?,1)",id,q,a.value(),a.flagged());
        else db.update("UPDATE exam_answer SET response=?,flagged=?,version=version+1 WHERE run_id=? AND question_id=?",
            a.value(),a.flagged(),id,q);
        return new Answer(a.value(),a.flagged(),a.version()+1);
    }
    public Optional<String> transition(UUID id,UUID key) {
        return db.query("SELECT action_name,base_version FROM exam_transition WHERE run_id=? AND client_key=?",
            (r,i)->r.getString(1)+":"+r.getInt(2),id,key).stream().findFirst();
    }
    public void change(UUID id,Change c,String status,long ms,Instant deadline) {
        db.update("INSERT INTO exam_transition VALUES(?,?,?,?)",id,c.clientKey(),status,c.version());
        db.update("UPDATE exam_run SET status=?,version=version+1,remaining_ms=?,deadline=? WHERE id=?",
            status,ms,deadline==null?null:Timestamp.from(deadline),id);
    }
    public Score score(UUID id) {
        return db.queryForObject("SELECT * FROM exam_result WHERE run_id=?",
            (r,i)->new Score(r.getTimestamp(2).toInstant(),r.getString(3),r.getInt(4),r.getInt(5),r.getString(6)),id);
    }
    public void finish(State state,Instant at,String reason,int raw,int total) {
        // Conversions apply only to an approved mapping of this complete, immutable revision.
        String scale=db.queryForList("""
            SELECT display_score FROM exam_score_map WHERE paper_id=? AND revision=? AND raw_score=?
            AND approved_by IS NOT NULL AND (SELECT count(*) FROM exam_run_part WHERE run_id=?) =
            (SELECT count(*) FROM exam_part WHERE paper_id=? AND revision=?)
            """,String.class,state.paperId(),state.revision(),raw,state.id(),state.paperId(),state.revision())
            .stream().findFirst().orElse(null);
        db.update("INSERT INTO exam_result VALUES(?,?,?,?,?,?)",state.id(),Timestamp.from(at),reason,raw,total,scale);
        db.update("UPDATE exam_run SET status='SUBMITTED',version=version+1,remaining_ms=0,deadline=NULL WHERE id=?",state.id());
    }
    public List<Map.Entry<UUID,UUID>> expired(Instant now) {
        return db.query("""
            SELECT learner_id,id FROM exam_run WHERE status='ACTIVE' AND deadline<=? ORDER BY deadline LIMIT 100
            """,(r,i)->Map.entry(uuid(r,"learner_id"),uuid(r,"id")),Timestamp.from(now));
    }

    public Edition edition(Paper paper) {
        List<Section> sections=new ArrayList<>();
        String where=" WHERE p.paper_id=? AND p.revision=? ";
        var choices=options(where,paper.id(),paper.version());
        db.query("SELECT p.code,p.title,p.skill,p.duration_sec,g.id AS gid,g.passage,g.audio,g.photo,q.id,q.prompt,q.word_limit,k.accepted,k.explanation "
            +CONTENT+" JOIN exam_key k ON k.question_id=q.id "+where+ORDER,new org.springframework.jdbc.core.RowCallbackHandler(){
            UUID groupId;
            public void processRow(ResultSet r) throws SQLException {
                if(sections.isEmpty() || !sections.getLast().code().equals(r.getString(1)))
                    sections.add(new Section(r.getString(1),r.getString(2),r.getString(3),r.getInt(4),new ArrayList<>()));
                var groups=sections.getLast().groups();
                if(!uuid(r,"gid").equals(groupId)){
                    groupId=uuid(r,"gid");
                    groups.add(new Group(r.getString(6),r.getString(7),r.getString(8),new ArrayList<>()));
                }
                groups.getLast().questions().add(new Item(r.getString(10),r.getInt(11),choices.getOrDefault(uuid(r,"id"),List.of()),
                    r.getString(12),r.getString(13)));
            }
        },paper.id(),paper.version());
        return new Edition(paper.version(),sections);
    }

    public boolean publish(String paper,UUID editor,Edition edition) {
        int revision=edition.version()+1;
        if(db.update("UPDATE exam_paper SET current_version=? WHERE id=? AND current_version=?",revision,paper,edition.version())!=1)
            return false;
        db.update("INSERT INTO exam_revision(paper_id,revision,editor_id) VALUES(?,?,?)",paper,revision,editor);
        int n=0;
        for(var part:edition.parts()){
            UUID pid=UUID.randomUUID();
            db.update("INSERT INTO exam_part VALUES(?,?,?,?,?,?,?,?)",pid,paper,revision,part.code(),part.title(),part.skill(),++n,part.durationSec());
            int groupNo=0;
            for(var group:part.groups()){
                UUID gid=UUID.randomUUID();
                db.update("INSERT INTO exam_stimulus VALUES(?,?,?,?,?,?)",gid,pid,++groupNo,group.passage(),group.audio(),group.photo());
                int num=0;
                for(var q:group.questions()){
                    UUID id=UUID.randomUUID();
                    db.update("INSERT INTO exam_question VALUES(?,?,?,?,?)",id,gid,++num,q.prompt(),q.wordLimit());
                    int option=0;
                    for(var label:q.options()) db.update("INSERT INTO exam_choice VALUES(?,?,?)",id,++option,label);
                    db.update("INSERT INTO exam_key VALUES(?,?,?)",id,q.accepted(),q.explanation());
                }
            }
        }
        return true;
    }
}
