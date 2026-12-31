package vn.luma.services;

import java.util.concurrent.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.*;
import org.springframework.stereotype.Component;
import vn.luma.exceptions.ApiException;
import vn.luma.repositories.JobRepository;

@Component
@EnableScheduling
public class AssessmentWorker {
    private final JobRepository jobs;
    private final AssessmentService assessment;
    private final ImportService imports;
    private final SpeechFiles audio;
    private final int timeout;

    public AssessmentWorker(JobRepository jobs,AssessmentService assessment,ImportService imports,SpeechFiles audio,
            @Value("${luma.assessment.timeout-seconds:15}") int timeout) {
        this.jobs=jobs;
        this.assessment=assessment;
        this.imports=imports;
        this.audio=audio;
        this.timeout=timeout;
    }

    @Scheduled(fixedDelay=30000)
    public void purge(){audio.purge();}

    @Scheduled(fixedDelayString="${luma.assessment.poll-ms:500}")
    public void tick(){jobs.claim(timeout).ifPresent(this::perform);}

    void perform(JobRepository.Row row){
        var job=row.info();
        var work=new FutureTask<>(()->job.kind().equals("IMPORT")?
            imports.process(row.user(),job.resultRef()):assessment.process(row.user(),job));
        Thread.startVirtualThread(work);
        try {
            jobs.finish(job,work.get(timeout,TimeUnit.SECONDS));
        }catch(TimeoutException e){
            jobs.fail(job,"TIMEOUT",true);
        }catch(InterruptedException e){
            Thread.currentThread().interrupt();
            jobs.fail(job,"INTERRUPTED",true);
        }catch(ExecutionException e){
            if(e.getCause() instanceof ApiException)jobs.fail(job,job.kind().equals("IMPORT")?"INVALID_SUBTITLES":"RECORDING_UNAVAILABLE",false);
            else jobs.fail(job,"SERVICE_ERROR",true);
        }finally{
            work.cancel(true);
        }
    }
}
