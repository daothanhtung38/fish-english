package vn.luma.services;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.luma.models.dtos.AssessmentModels.*;
import vn.luma.repositories.JobRepository;
import vn.luma.repositories.StudyRepository;
import static vn.luma.services.LearningService.*;

@Service
public class SpeechFiles {
    public record Signal(int milliseconds,int targetMs,int volume) {}
    private final JdbcTemplate db;
    private final StudyRepository study;
    private final JobRepository jobs;
    public SpeechFiles(JdbcTemplate db,StudyRepository study,JobRepository jobs) {
        this.db=db;
        this.study=study;
        this.jobs=jobs;
    }

    private int target(UUID user,UUID session,UUID segment) {
        var room=study.room(user,session).filter(r->"shadowing".equals(r.mode())).orElseThrow(LearningService::missing);
        return db.query("SELECT end_ms-start_ms FROM catalog_segment WHERE revision_id=? AND id=?",
            (r,i)->r.getInt(1),room.revision(),segment).stream().findFirst().orElseThrow(LearningService::missing);
    }

    // The browser exports a canonical PCM16 mono WAV. Never trust a filename or a client duration.
    private int validate(byte[] wav) {
        var b=ByteBuffer.wrap(wav).order(ByteOrder.LITTLE_ENDIAN);
        if(wav.length<44+8000 || wav.length>44+60*32000 || wav.length%2!=0 ||
            b.getInt(0)!=0x46464952 || b.getInt(4)!=wav.length-8 || b.getInt(8)!=0x45564157 ||
            b.getInt(12)!=0x20746d66 || b.getInt(16)!=16 || b.getShort(20)!=1 || b.getShort(22)!=1 ||
            b.getInt(24)!=16000 || b.getInt(28)!=32000 || b.getShort(32)!=2 || b.getShort(34)!=16 ||
            b.getInt(36)!=0x61746164 || b.getInt(40)!=wav.length-44)
            throw invalid("Cần WAV mono PCM 16 kHz dài từ 0,25 đến 60 giây.");
        return (wav.length-44)/32;
    }

    @Transactional
    public FileReceipt upload(UUID user,UUID session,SpeechUpload input) {
        if(!input.consent())throw invalid("Bạn cần đồng ý trước khi gửi bản ghi.");
        target(user,session,input.segmentId());
        byte[] bytes;
        try { bytes=Base64.getDecoder().decode(input.wav()); }
        catch(IllegalArgumentException ex){ throw invalid("Tệp âm thanh không đọc được."); }
        int duration=validate(bytes);
        study.lock(user);
        var existing=db.query("SELECT * FROM speech_recording WHERE learner_id=? AND client_key=?",(r,i)->{
            if(!session.equals(r.getObject("session_id",UUID.class)) || !input.segmentId().equals(r.getObject("segment_id",UUID.class))
                || !Arrays.equals(bytes,r.getBytes("wav")) || !r.getTimestamp("expires_at").toInstant().isAfter(Instant.now()))
                throw conflict();
            return new FileReceipt(r.getObject("id",UUID.class),r.getTimestamp("expires_at").toInstant(),duration);
        },user,input.clientKey());
        if(!existing.isEmpty())return existing.getFirst();
        if(db.queryForObject("SELECT count(*) FROM speech_recording WHERE learner_id=? AND wav IS NOT NULL",
                Integer.class,user)>=20)throw invalid("Hãy xóa bớt bản ghi đã gửi trước khi tải thêm.");
        UUID id=UUID.randomUUID();
        var until=Instant.now().plusSeconds(3600).truncatedTo(java.time.temporal.ChronoUnit.MILLIS);
        db.update("""
            INSERT INTO speech_recording(id,learner_id,session_id,segment_id,client_key,duration_ms,wav,consent_at,expires_at)
            VALUES(?,?,?,?,?,?,?,CURRENT_TIMESTAMP,?)
            """,id,user,session,input.segmentId(),input.clientKey(),duration,bytes,Timestamp.from(until));
        return new FileReceipt(id,until,duration);
    }

    public void check(UUID user,UUID session,SubmitSpeech in) {
        if(!in.consent())throw invalid("Cần sự đồng ý chấm bản ghi.");
        target(user,session,in.segmentId());
        var found=db.queryForObject("""
            SELECT count(*) FROM speech_recording WHERE id=? AND learner_id=? AND session_id=? AND segment_id=?
            AND wav IS NOT NULL AND expires_at>CURRENT_TIMESTAMP
            """,Integer.class,in.recordingRef(),user,session,in.segmentId());
        if(found!=1)throw missing();
        if(db.queryForObject("SELECT count(*) FROM learning_job WHERE recording_id=?",Integer.class,in.recordingRef())>0)throw conflict();
    }

    public Signal signal(UUID user,UUID id) {
        return db.query("""
            SELECT r.wav,r.duration_ms,s.end_ms-s.start_ms AS target FROM speech_recording r
            JOIN catalog_segment s ON s.id=r.segment_id
            WHERE r.id=? AND r.learner_id=? AND r.wav IS NOT NULL AND r.expires_at>CURRENT_TIMESTAMP
            """,(r,i)->{
            byte[] bytes=r.getBytes("wav");
            var pcm=ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN);
            double power=0;
            for(int n=44;n<bytes.length;n+=2){ double v=pcm.getShort(n)/32768d; power+=v*v; }
            return new Signal(r.getInt("duration_ms"),r.getInt("target"),
                (int)Math.round(Math.sqrt(power/((bytes.length-44)/2))*100));
        },id,user).stream().findFirst().orElseThrow(LearningService::missing);
    }

    public FileReceipt receipt(UUID user,UUID id) {
        return db.query("""
            SELECT expires_at,duration_ms FROM speech_recording WHERE learner_id=? AND id=?
            AND removed_at IS NULL AND expires_at>CURRENT_TIMESTAMP
            """,(r,i)->new FileReceipt(id,r.getTimestamp(1).toInstant(),r.getInt(2)),user,id).stream().findFirst().orElse(null);
    }

    @Transactional
    public void delete(UUID user,UUID id) {
        study.lock(user);
        jobs.cancelRecording(user,id);
        if(db.update("UPDATE speech_recording SET wav=NULL,removed_at=CURRENT_TIMESTAMP WHERE id=? AND learner_id=?",id,user)==0)
            throw missing();
    }

    public void purge() {
        db.update("UPDATE speech_recording SET wav=NULL,removed_at=CURRENT_TIMESTAMP WHERE removed_at IS NULL AND expires_at<=CURRENT_TIMESTAMP");
    }
}
