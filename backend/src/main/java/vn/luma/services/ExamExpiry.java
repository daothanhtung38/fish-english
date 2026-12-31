package vn.luma.services;

import java.time.Instant;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import vn.luma.repositories.ExamRepository;

@Component
public class ExamExpiry {
    private final ExamService exams;
    private final ExamRepository repo;
    public ExamExpiry(ExamService exams,ExamRepository repo){this.exams=exams;this.repo=repo;}
    @Scheduled(fixedDelay=3000)
    public void collect(){
        for(var run:repo.expired(Instant.now())) exams.expire(run.getKey(),run.getValue());
    }
}
