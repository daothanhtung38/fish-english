package vn.luma.services;

import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;
import vn.luma.exceptions.ApiException;
import vn.luma.models.dtos.AssessmentModels.*;
import vn.luma.repositories.*;
import static vn.luma.services.LearningService.*;

@Service
public class JobService {
    private final StudyRepository owners;
    private final JobRepository jobs;
    private final WritingRepository snapshots;
    private final WritingService writing;
    private final ImportService imports;
    private final AssessmentService assessor;
    private final SpeechFiles files;
    private final JsonMapper json;
    private final int limit;

    public JobService(StudyRepository owners,JobRepository jobs,WritingRepository snapshots,WritingService writing,
            ImportService imports,AssessmentService assessor,SpeechFiles files,JsonMapper json,
            @Value("${luma.assessment.daily-limit:20}") int limit) {
        this.owners=owners;
        this.jobs=jobs;
        this.snapshots=snapshots;
        this.writing=writing;
        this.imports=imports;
        this.assessor=assessor;
        this.files=files;
        this.json=json;
        this.limit=limit;
    }

    private LocalDate today(){return LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));}
    private int remaining(UUID user,LocalDate day){return Math.max(0,limit-jobs.used(user,day));}

    // All three operations share a per-learner critical section and one idempotency namespace.
    @Transactional
    public QueueReceipt submit(UUID user,UUID session,Object request) {
        UUID key=switch(request){
            case SubmitWriting w -> w.clientKey();
            case SubmitSpeech s -> s.clientKey();
            case SubmitImport i -> i.clientKey();
            default -> throw new IllegalArgumentException();
        };
        String data=Objects.toString(session,"")+json.writeValueAsString(request);
        owners.lock(user);
        LocalDate day=today();
        var prior=jobs.prior(user,key);
        if(prior.isPresent()){
            if(!prior.get().request().equals(data))throw conflict();
            return new QueueReceipt(prior.get().info().id(),remaining(user,day));
        }
        if(remaining(user,day)==0)throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,"QUOTA","Đã hết lượt hôm nay. Bạn vẫn có thể lưu nháp và luyện nói trên máy.");
        UUID ref=UUID.randomUUID();
        String kind,rubric,provider=assessor.version();
        switch(request){
            case SubmitWriting w -> {
                kind="WRITING";
                rubric=writing.freeze(user,ref,w);
            }
            case SubmitSpeech s -> {
                kind="SPEECH";
                files.check(user,session,s);
                ref=s.recordingRef();
                rubric="speech-v1";
            }
            case SubmitImport i -> {
                imports.prepare(user,ref,i);
                kind="IMPORT";
                rubric="import-v1";
                provider="lines-v1";
            }
            default -> throw new IllegalArgumentException();
        }
        UUID id=jobs.enqueue(user,key,data,kind,ref,rubric,provider,day);
        return new QueueReceipt(id,remaining(user,day));
    }

    public TaskList list(UUID user){return new TaskList(jobs.list(user),remaining(user,today()),limit);}

    public TaskDetail get(UUID user,UUID id){
        var row=jobs.get(user,id).orElseThrow(LearningService::missing);
        var job=row.info();
        return new TaskDetail(job,job.kind().equals("WRITING")?snapshots.snapshot(user,job.resultRef()).orElseThrow():null,
            assessor.visible(job,row.result()),job.kind().equals("SPEECH")?files.receipt(user,job.resultRef()):null,
            remaining(user,today()));
    }

    @Transactional
    public TaskDetail cancel(UUID user,UUID id){
        owners.lock(user);
        jobs.cancel(user,id);
        return get(user,id);
    }
}
