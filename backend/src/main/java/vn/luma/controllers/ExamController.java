package vn.luma.controllers;

import jakarta.validation.Valid;
import java.util.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import vn.luma.models.dtos.ExamModels.*;
import vn.luma.services.*;

@RestController
@RequestMapping("/api/v1")
public class ExamController {
    private final ExamService exams;
    private final IdentityService identity;
    public ExamController(ExamService exams,IdentityService identity){this.exams=exams; this.identity=identity;}
    private UUID user(Authentication a){return identity.me(a.getName()).id();}

    @GetMapping("/exam-sets")
    public List<ExamSet> list(@RequestParam(required=false) String family){return exams.sets(family);}
    @GetMapping("/exam-sets/{slug}")
    public ExamSet set(@PathVariable String slug,@RequestParam(required=false) String family){return exams.set(slug,family);}
    @GetMapping("/exam-runs")
    public List<History> history(Authentication a){return exams.history(user(a));}
    @PostMapping("/exam-runs")
    public Run start(Authentication a,@Valid @RequestBody Start body){
        var me=identity.me(a.getName());
        return exams.start(me.id(),me.roles().stream().anyMatch(Set.of("EDITOR","ADMIN")::contains),body);
    }
    @GetMapping("/exam-runs/{id}")
    public Run get(Authentication a,@PathVariable UUID id){return exams.get(user(a),id);}
    @PutMapping("/exam-runs/{id}/answers/{qid}")
    public Answer save(Authentication a,@PathVariable UUID id,@PathVariable UUID qid,@Valid @RequestBody Answer body){
        return exams.answer(user(a),id,qid,body);
    }
    @PostMapping("/exam-runs/{id}/pause")
    public Run pause(Authentication a,@PathVariable UUID id,@Valid @RequestBody Change body){return exams.change(user(a),id,body,true);}
    @PostMapping("/exam-runs/{id}/resume")
    public Run resume(Authentication a,@PathVariable UUID id,@Valid @RequestBody Change body){return exams.change(user(a),id,body,false);}
    @PostMapping("/exam-runs/{id}/submit")
    public Result submit(Authentication a,@PathVariable UUID id,@Valid @RequestBody Submit body){return exams.submit(user(a),id);}
    @GetMapping("/exam-runs/{id}/result")
    public Result result(Authentication a,@PathVariable UUID id){return exams.result(user(a),id);}
    @GetMapping("/editor/exam-papers/{id}")
    public Edition edit(@PathVariable String id){return exams.edit(id);}
    @PutMapping("/editor/exam-papers/{id}")
    public Edition publish(Authentication a,@PathVariable String id,@Valid @RequestBody Edition body){
        return exams.publish(id,user(a),body);
    }
}
