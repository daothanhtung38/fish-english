package vn.luma.services;

import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.luma.models.dtos.IdentityModels.Me;
import vn.luma.models.dtos.PilotModels.*;
import vn.luma.models.dtos.ProgressModels.Entry;
import vn.luma.repositories.*;

@Service
@Transactional(readOnly=true)
public class PilotService {
    private static final List<String> CEFR=List.of("A1","A2","B1","B2","C1","C2");
    private final PilotRepository repo;
    private final ProgressRepository progress;
    private final StudyRepository study;

    public PilotService(PilotRepository repo,ProgressRepository progress,StudyRepository study) {
        this.repo=repo;this.progress=progress;this.study=study;
    }
    @Transactional
    public void mark(UUID id,String key) {
        study.lock(id);
        repo.mark(id,key);
    }
    public Path path(Me user) {
        var preferences=user.preferences();
        String goal=preferences.goal();
        String topic=switch(goal) {
            case "TOEIC","WORK" -> "work";
            case "IELTS" -> "study";
            case "TRAVEL" -> "travel";
            default -> "daily";
        };
        UUID id=user.id();
        Map<String,Entry> completed=new HashMap<>(),active=new HashMap<>();
        for(Entry entry:progress.history(id,false)) {
            if(entry.done()>=entry.total() && entry.total()>0) completed.putIfAbsent(entry.slug(),entry);
            else if(entry.latest()) active.putIfAbsent(entry.slug(),entry);
        }
        List<Step> steps=new ArrayList<>();
        for(var l:repo.lessons(topic,goal.toLowerCase(Locale.ROOT))) {
            var last=completed.getOrDefault(l.slug(),active.get(l.slug()));
            boolean preferSpeaking=goal.equals("COMMUNICATION") || goal.equals("TRAVEL");
            String mode=l.shadow() && (preferSpeaking || !l.dictate())?"shadowing":"dictation";
            steps.add(new Step(l.slug(),l.title(),l.cover(),l.cefr(),l.topic(),last==null?mode:last.mode(),
                    last==null?0:last.done(),last==null?l.total():last.total(),l.seconds(),last!=null,completed.containsKey(l.slug()),l.match()));
        }
        int level=CEFR.indexOf(preferences.cefr());
        steps.sort(Comparator.comparingInt((Step t)->t.completed()?2:t.started()?0:1)
                .thenComparingInt(t->2*Math.abs(level-CEFR.indexOf(t.cefr()))+(t.matchesGoal()?0:3))
                .thenComparing(t->t.matchesGoal()?0:1).thenComparing(Step::cefr));
        return new Path(goal,preferences.cefr(),preferences.dailyMinutes(),steps,(int)steps.stream().filter(Step::completed).count(),
                repo.has(id,"SELECT 1 FROM pilot_step WHERE learner_id=? AND step='GUIDE_CLOSED'"),
                repo.has(id,"SELECT 1 FROM pilot_step WHERE learner_id=? AND step='RECORDED'"),
                repo.has(id,"SELECT 1 FROM saved_item WHERE user_id=?"),repo.has(id,"SELECT 1 FROM review_event WHERE user_id=?"));
    }
    public Board board(UUID user) {return repo.feedback(user);}
    @Transactional
    public UUID contact(Contact data) {return repo.submit(null,data.email(),data.category(),data.body(),null,false);}
    @Transactional
    public UUID review(UUID user,Review data) {return repo.submit(user,null,"REVIEW",data.body(),data.stars(),Boolean.TRUE.equals(data.shared()));}
    public Funnel funnel() {return repo.funnel();}
    public List<Message> reports() {return repo.reports();}
}
