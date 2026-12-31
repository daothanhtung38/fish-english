package vn.luma.services;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;
import vn.luma.models.dtos.AssessmentModels.*;
import vn.luma.repositories.WritingRepository;
import static vn.luma.services.LearningService.*;

@Service
public class AssessmentService {
    private final AssessmentAdapter adapter;
    private final JdbcTemplate db;
    private final WritingRepository writing;
    private final SpeechFiles files;
    private final JsonMapper json;
    public AssessmentService(AssessmentAdapter adapter,JdbcTemplate db,WritingRepository writing,SpeechFiles files,JsonMapper json) {
        this.adapter=adapter;
        this.db=db;
        this.writing=writing;
        this.files=files;
        this.json=json;
    }

    record Rubric(String version,String mode,Set<String> dimensions,int scale) {}
    private List<Rubric> rubrics() {
        return db.query("SELECT * FROM assessment_rubric WHERE mode<>'IMPORT' ORDER BY version",(r,i)->
            new Rubric(r.getString("version"),r.getString("mode"),Set.of(r.getString("dimensions").split("\\|")),r.getInt("scale_max")));
    }

    String version(){return adapter.version();}

    private Feedback validate(Rubric rubric,Feedback result) {
        if(result.scale()!=rubric.scale() || result.score()==null || result.score()<0 || result.score()>rubric.scale()
            || !result.metrics().keySet().equals(rubric.dimensions())
            || result.metrics().values().stream().anyMatch(v->v==null || v<0 || v>rubric.scale())
            || result.issues().size()>30 || result.issues().stream().anyMatch(issue->
                !rubric.dimensions().contains(issue.criterion()) || issue.note().isBlank() || issue.suggestion().isBlank()))
            throw new IllegalStateException("Invalid assessment result");
        return result;
    }

    String process(UUID user,TaskInfo job) {
        var rubric=rubrics().stream().filter(r->r.version().equals(job.rubricVersion())).findFirst().orElseThrow();
        if(!version().equals(job.providerVersion()))throw new IllegalStateException("Provider changed");
        Feedback result;
        if(job.kind().equals("SPEECH"))result=adapter.speech(files.signal(user,job.resultRef()));
        else{
            var submission=writing.snapshot(user,job.resultRef()).orElseThrow();
            int target=db.queryForObject("SELECT target_words FROM writing_prompt WHERE id=?",Integer.class,submission.promptId());
            result=adapter.writing(rubric.mode(),submission.body(),target);
        }
        return json.writeValueAsString(validate(rubric,result));
    }

    private boolean reviewed(String rubric,String provider){
        return db.queryForObject("SELECT COUNT(*) FROM rubric_review WHERE rubric_version=? AND provider_version=?",
            Integer.class,rubric,provider)>0;
    }

    Feedback visible(TaskInfo job,String raw){
        if(raw==null || job.kind().equals("IMPORT"))return null;
        var result=json.readValue(raw,Feedback.class);
        boolean approved=reviewed(job.rubricVersion(),job.providerVersion());
        return new Feedback(approved?result.score():null,result.scale(),approved?result.metrics():Map.of(),result.issues(),approved);
    }

    private Benchmark sample(Rubric r,String label,String body,Feedback feedback){
        return new Benchmark(label,body,validate(r,feedback).score());
    }

    private List<Benchmark> examples(Rubric r){
        if(r.mode().equals("SPEECH"))return List.of(
            sample(r,"Câu mẫu 2 giây","Im lặng 1 giây",adapter.speech(new SpeechFiles.Signal(1000,2000,0))),
            sample(r,"Câu mẫu 2 giây","Bản ghi 1,8 giây, âm lượng RMS 8%",adapter.speech(new SpeechFiles.Signal(1800,2000,8))));
        String body=switch(r.mode()){
            case "EMAIL" -> "Hello Sam,\nCould we meet tomorrow instead?\nBest regards,\nTom";
            case "IELTS" -> "I support exams because they offer feedback.\nFor example, students can track progress.";
            case "PARAGRAPH" -> "The lake was quiet. We walked along the shore.";
            default -> "Could you show me the way to the station?";
        };
        int target=body.split("\\s+").length;
        String title="Mẫu cấu trúc ngắn · "+target+" từ";
        return List.of(sample(r,title,"i think",adapter.writing(r.mode(),"i think",target)),
            sample(r,title,body,adapter.writing(r.mode(),body,target)));
    }

    public List<Calibration> calibration(){
        return rubrics().stream().map(r->new Calibration(r.version(),version(),examples(r),reviewed(r.version(),version()))).toList();
    }

    @Transactional
    public Calibration review(UUID editor,String id,ReviewInput input) {
        var row=calibration().stream().filter(r->r.rubricVersion().equals(id)).findFirst().orElseThrow(LearningService::missing);
        if(!input.providerVersion().equals(row.providerVersion()) || row.reviewed())throw conflict();
        if(input.marks().size()!=row.samples().size())throw invalid("Cần đối chiếu đủ mẫu.");
        for(int i=0;i<input.marks().size();i++){
            int mark=input.marks().get(i);
            if(mark<0 || mark>100 || Math.abs(mark-row.samples().get(i).score())>10)
                throw invalid("Điểm của biên tập viên phải trong thang 100 và lệch tối đa 10 điểm với mỗi mẫu.");
        }
        db.update("""
            INSERT INTO rubric_review(rubric_version,provider_version,reviewer,comparisons,reviewed_at)
            VALUES(?,?,?,?,CURRENT_TIMESTAMP)
            """,id,version(),editor,json.writeValueAsString(Map.of("samples",row.samples(),"marks",input.marks())));
        return new Calibration(id,version(),row.samples(),true);
    }
}
