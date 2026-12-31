package vn.luma.services;

import java.time.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.luma.exceptions.ApiException;
import vn.luma.models.dtos.ExamModels.*;
import vn.luma.repositories.ExamRepository;
import vn.luma.repositories.ExamRepository.State;
import vn.luma.repositories.StudyRepository;
import static vn.luma.services.LearningService.*;

@Service
@Transactional
public class ExamService {
    private final ExamRepository repo;
    private final StudyRepository owners;
    public ExamService(ExamRepository repo,StudyRepository owners){this.repo=repo; this.owners=owners;}

    public List<ExamSet> sets(String family){
        return repo.catalog().stream().filter(s->family==null || s.family().equalsIgnoreCase(family)).toList();
    }
    public ExamSet set(String slug,String family){
        return sets(family).stream().filter(s->s.slug().equals(slug) || (family!=null && s.slug().equalsIgnoreCase(family+"-"+slug)))
            .findFirst().orElseThrow(LearningService::missing);
    }
    private Paper paper(String id){
        return repo.catalog().stream().flatMap(s->s.papers().stream()).filter(p->p.id().equals(id))
            .findFirst().orElseThrow(LearningService::missing);
    }
    private State locked(UUID user,UUID id){return repo.lock(user,id).orElseThrow(LearningService::missing);}
    private static Instant now(){return Instant.ofEpochMilli(System.currentTimeMillis());}
    private static boolean overdue(State state,Instant time){
        return state.status().equals("ACTIVE") && !time.isBefore(state.deadline());
    }
    private static long left(State state,Instant time){
        return state.deadline()==null?state.leftMs():Math.max(0,Duration.between(time,state.deadline()).toMillis());
    }
    private State current(UUID user,UUID id){
        State state=locked(user,id);
        if(overdue(state,now())){
            finish(state,true);
            return locked(user,id);
        }
        return state;
    }
    public void expire(UUID user,UUID id){current(user,id);}
    public List<History> history(UUID user){return repo.history(user);}
    public Run start(UUID user,boolean staff,Start in){
        owners.lock(user);
        var old=repo.previous(user,in.clientKey());
        var requested=new HashSet<>(in.parts());
        if(requested.size()!=in.parts().size()) throw invalid("Mỗi phần chỉ được chọn một lần.");
        if(old.isPresent()){
            var state=locked(user,old.get());
            if(!state.paperId().equals(in.paperId()) || !state.mode().equals(in.mode()) || state.revision()!=in.version()
                    || !repo.selected(state.id()).equals(requested)) throw conflict();
            return get(user,state.id());
        }
        var paper=paper(in.paperId());
        if(!staff && !paper.tier().equals("FREE"))
            throw new ApiException(HttpStatus.FORBIDDEN,"LOCKED_EXAM","Bạn chưa có quyền làm đề này.");
        if(paper.version()!=in.version()) throw conflict();
        long ms=0;
        for(Part part:paper.parts()) if(requested.remove(part.code())) ms+=part.durationSec()*1000L;
        if(!requested.isEmpty() || ms==0) throw invalid("Hãy chọn đúng phần của đề thi.");
        return get(user,repo.create(user,in,ms,now()));
    }

    public Run get(UUID user,UUID id){
        var state=current(user,id);
        var questions=state.status().equals("ACTIVE")?repo.questions(id):List.<Question>of();
        var time=now();
        return new Run(id,state.paperId(),state.family(),state.title(),state.revision(),state.mode(),state.status(),
            state.version(),time,state.deadline(),left(state,time),questions);
    }
    private static String norm(String text){return text.strip().replaceAll("(?U)\\s+"," ").toLowerCase(Locale.ROOT);}
    private static boolean valid(String value,int limit,int size){
        return limit>0?norm(value).split(" ").length<=limit:
            value.length()==1 && value.charAt(0)>='A' && value.charAt(0)<'A'+size;
    }
    @Transactional(noRollbackFor=ApiException.class)
    public Answer answer(UUID user,UUID id,UUID qid,Answer answer){
        var state=current(user,id);
        if(!state.status().equals("ACTIVE")) throw conflict();
        var q=repo.slot(id,qid)
            .orElseThrow(()->invalid("Câu hỏi nằm ngoài phạm vi bài thi."));
        if(!answer.value().isBlank() && !valid(answer.value(),q.wordLimit(),q.choices()))
            throw invalid("Đáp án không hợp lệ hoặc vượt giới hạn từ.");
        var old=q.answer();
        if(!old.version().equals(answer.version())){
            if(old.version()==answer.version()+1 && old.value().equals(answer.value()) && old.flagged()==answer.flagged()) return old;
            throw conflict();
        }
        if(overdue(state,now())){finish(state,true);throw conflict();}
        return repo.save(id,qid,answer);
    }

    public Run change(UUID user,UUID id,Change in,boolean pause){
        var state=current(user,id);
        String target=pause?"PAUSED":"ACTIVE";
        var previous=repo.transition(id,in.clientKey());
        if(previous.isPresent()){
            if(!previous.get().equals(target+":"+in.version())) throw conflict();
            return get(user,id);
        }
        if(state.status().equals("SUBMITTED"))return get(user,id);
        if(!state.mode().equals("PRACTICE"))throw invalid("Thi thử chạy liên tục đến khi nộp hoặc hết giờ.");
        if(state.version()!=in.version() || state.status().equals(target))throw conflict();
        var time=now();
        if(overdue(state,time))return get(user,id);
        long ms=left(state,time);
        repo.change(id,in,target,ms,pause?null:time.plusMillis(ms));
        return get(user,id);
    }
    private List<Solution> solutions(UUID id){
        var keys=repo.keys(id);
        return repo.questions(id).stream().map(q->{
            var k=keys.get(q.id());
            var response=norm(q.answer().value());
            boolean correct=!response.isEmpty() && Arrays.stream(k.accepted().split("\\|")).map(ExamService::norm).anyMatch(response::equals);
            return new Solution(q,k.accepted(),k.explanation(),correct);
        }).toList();
    }
    // Every path holds the same row lock until answers and the unique score are committed together.
    private void finish(State state,boolean timedOut){
        var rows=solutions(state.id());
        int raw=(int)rows.stream().filter(Solution::correct).count();
        repo.finish(state,timedOut?state.deadline():now(),timedOut?"TIMEOUT":"MANUAL",raw,rows.size());
    }
    public Result submit(UUID user,UUID id){
        var state=locked(user,id);
        if(!state.status().equals("SUBMITTED"))finish(state,overdue(state,now()));
        return result(user,id);
    }
    public Result result(UUID user,UUID id){
        var state=current(user,id);
        if(!state.status().equals("SUBMITTED"))throw new ApiException(HttpStatus.CONFLICT,"EXAM_OPEN","Chỉ xem lời giải sau khi nộp.");
        var score=repo.score(id);
        var rows=solutions(id);
        var skills=rows.stream().map(s->s.question().skill()).distinct().map(skill->{
            var group=rows.stream().filter(s->s.question().skill().equals(skill)).toList();
            return new Breakdown(skill,(int)group.stream().filter(Solution::correct).count(),group.size());
        }).toList();
        return new Result(id,state.family(),state.title(),state.mode(),state.revision(),score.submittedAt(),score.reason(),
            score.raw(),score.total(),score.scale(),skills,rows);
    }

    public Edition edit(String id){return repo.edition(paper(id));}
    public Edition publish(String id,UUID editor,Edition edition){
        Set<String> codes=new HashSet<>();
        int count=0;
        for(var part:edition.parts()){
            if(!codes.add(part.code()))throw invalid("Mã phần bị trùng.");
            for(var group:part.groups()){
                if(part.skill().equals("LISTENING") && group.audio().isEmpty())throw invalid("Phần nghe cần có âm thanh.");
                for(var item:group.questions()){
                    if(++count>250) throw invalid("Tối đa 250 câu mỗi đề.");
                    int size=item.options().size();
                    if((item.wordLimit()==0 && size<2) || (item.wordLimit()>0 && size!=0))
                        throw invalid("Chọn trắc nghiệm hoặc nhập số từ cho câu điền.");
                    for(var key:item.accepted().split("\\|",-1)){
                        if(key.isBlank() || !valid(key,item.wordLimit(),size))throw invalid("Đáp án không khớp câu "+count+".");
                    }
                }
            }
        }
        if(!repo.publish(id,editor,edition))throw conflict();
        return edit(id);
    }
}
