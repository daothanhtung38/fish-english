package vn.luma.repositories;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import vn.luma.models.dtos.AssessmentModels.*;

@Repository
public class JobRepository {
    public record Row(TaskInfo info, UUID user, String request, String result) {}
    private final JdbcTemplate db;
    public JobRepository(JdbcTemplate db) { this.db=db; }

    private TaskInfo info(ResultSet r,int i) throws SQLException {
        String kind=r.getString("kind");
        String ref=switch(kind) {
            case "SPEECH" -> "recording_id";
            case "WRITING" -> "submission_id";
            default -> "import_id";
        };
        return new TaskInfo(r.getObject("id",UUID.class),kind,r.getString("state"),r.getString("stage"),
            r.getInt("attempts"),r.getObject(ref,UUID.class),r.getString("error_code"),r.getBoolean("retryable"),
            r.getString("rubric_version"),r.getString("provider_version"),r.getBoolean("charged"),
            r.getTimestamp("created_at").toInstant());
    }

    private Row row(ResultSet r,int i) throws SQLException {
        return new Row(info(r,i),r.getObject("learner_id",UUID.class),r.getString("request_data"),r.getString("result_data"));
    }

    public Optional<Row> prior(UUID user,UUID key) {
        return db.query("SELECT * FROM learning_job WHERE learner_id=? AND client_key=?",this::row,user,key).stream().findFirst();
    }

    public Optional<Row> get(UUID user,UUID job) {
        return db.query("SELECT * FROM learning_job WHERE learner_id=? AND id=?",this::row,user,job).stream().findFirst();
    }

    public List<TaskInfo> list(UUID user) {
        return db.query("SELECT * FROM learning_job WHERE learner_id=? ORDER BY created_at DESC LIMIT 100",this::info,user);
    }

    public int used(UUID user,LocalDate day) {
        return db.queryForObject("SELECT COUNT(*) FROM learning_job WHERE learner_id=? AND quota_day=? AND charged",
            Integer.class,user,day);
    }

    public UUID enqueue(UUID user,UUID key,String input,String kind,UUID ref,String rubric,String provider,LocalDate day) {
        var id=UUID.randomUUID();
        db.update("""
            INSERT INTO learning_job(id,learner_id,client_key,request_data,kind,submission_id,recording_id,
              import_id,rubric_version,provider_version,quota_day,state,stage,available_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,'QUEUED','WAITING',CURRENT_TIMESTAMP)
            """,id,user,key,input,kind,kind.equals("WRITING")?ref:null,kind.equals("SPEECH")?ref:null,
            kind.equals("IMPORT")?ref:null,rubric,provider,day);
        return id;
    }

    // Only the current lease may finish or refund an attempt. Recover abandoned leases after a restart.
    @Transactional
    public Optional<Row> claim(int timeoutSeconds) {
        var candidate=db.query("""
            SELECT * FROM learning_job WHERE (state='QUEUED' AND available_at<=CURRENT_TIMESTAMP)
                OR (state='RUNNING' AND lease_until<CURRENT_TIMESTAMP)
            ORDER BY available_at,created_at LIMIT 1 FOR UPDATE
            """,this::row).stream().findFirst();
        if(candidate.isEmpty())return candidate;
        Row task=candidate.get();
        if(task.info().attempts()>=3){
            fail(task.info(),"TIMEOUT",true);
            return Optional.empty();
        }
        db.update("""
            UPDATE learning_job SET state='RUNNING',stage=?,attempts=attempts+1,lease_until=?,error_code=NULL,retryable=FALSE
            WHERE id=?
            """,task.info().kind().equals("IMPORT")?"ALIGNING":"ASSESSING",
            Timestamp.from(Instant.now().plusSeconds(timeoutSeconds+5)),task.info().id());
        return get(task.user(),task.info().id());
    }

    public void finish(TaskInfo info,String result) {
        db.update("""
            UPDATE learning_job SET state='SUCCEEDED',stage='DONE',result_data=?,lease_until=NULL
            WHERE id=? AND state='RUNNING' AND attempts=?
            """,result,info.id(),info.attempts());
    }

    public void fail(TaskInfo info,String reason,boolean transientFailure) {
        boolean retry=transientFailure && info.attempts()<3;
        db.update("""
            UPDATE learning_job SET state=?,stage=?,error_code=?,retryable=?,charged=?,lease_until=NULL,available_at=?
            WHERE id=? AND state='RUNNING' AND attempts=?
            """,retry?"QUEUED":"FAILED",retry?"RETRY":"ERROR",reason,transientFailure,retry,
            Timestamp.from(Instant.now().plusSeconds(1L<<info.attempts())),info.id(),info.attempts());
    }

    public void cancel(UUID user,UUID job) {
        db.update("""
            UPDATE learning_job SET state='CANCELLED',stage='STOPPED',charged=FALSE,retryable=FALSE,error_code=NULL,
              lease_until=NULL WHERE learner_id=? AND id=? AND state IN ('QUEUED','RUNNING')
            """,user,job);
    }

    public void cancelRecording(UUID user,UUID recording) {
        db.update("""
            UPDATE learning_job SET state='CANCELLED',stage='STOPPED',charged=FALSE,retryable=FALSE,error_code=NULL,
              lease_until=NULL WHERE learner_id=? AND recording_id=? AND state IN ('QUEUED','RUNNING')
            """,user,recording);
    }
}
