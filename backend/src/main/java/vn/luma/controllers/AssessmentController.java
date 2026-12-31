package vn.luma.controllers;

import jakarta.validation.Valid;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import vn.luma.models.dtos.AssessmentModels.*;
import vn.luma.services.*;

@RestController
@RequestMapping("/api/v1")
public class AssessmentController {
    private final IdentityService identity;
    private final WritingService writing;
    private final SpeechFiles files;
    private final JobService jobs;
    private final ImportService imports;
    private final AssessmentService assessment;

    public AssessmentController(IdentityService identity,WritingService writing,SpeechFiles files,JobService jobs,
            ImportService imports,AssessmentService assessment) {
        this.identity=identity;
        this.writing=writing;
        this.files=files;
        this.jobs=jobs;
        this.imports=imports;
        this.assessment=assessment;
    }

    private UUID uid(Authentication a){return identity.me(a.getName()).id();}

    @GetMapping("/writing/prompts")
    public List<WritingPrompt> writingPrompts(Authentication a,@RequestParam Map<String,String> filters){
        return writing.prompts(uid(a),filters);
    }

    @PostMapping("/writing/prompts")
    public WritingPrompt createWritingPrompt(Authentication a,@Valid @RequestBody CustomPrompt body){
        return writing.create(uid(a),body);
    }

    @GetMapping("/drafts/{id}")
    public List<DraftVersion> draftHistory(Authentication a,@PathVariable String id){
        return writing.history(uid(a),id);
    }

    @PutMapping("/drafts/{id}")
    public DraftVersion saveWritingDraft(Authentication a,@PathVariable String id,@Valid @RequestBody DraftChange body){
        return writing.save(uid(a),id,body);
    }

    @PostMapping("/writing/submissions")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public QueueReceipt submitWriting(Authentication a,@Valid @RequestBody SubmitWriting body){
        return jobs.submit(uid(a),null,body);
    }

    @PostMapping("/sessions/{id}/recordings")
    public FileReceipt uploadRecording(Authentication a,@PathVariable UUID id,@Valid @RequestBody SpeechUpload body){
        return files.upload(uid(a),id,body);
    }

    @DeleteMapping("/recordings/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteRecording(Authentication a,@PathVariable UUID id){
        files.delete(uid(a),id);
    }

    @PostMapping("/sessions/{id}/speech")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public QueueReceipt submitSpeech(Authentication a,@PathVariable UUID id,@Valid @RequestBody SubmitSpeech body){
        return jobs.submit(uid(a),id,body);
    }

    @GetMapping("/jobs")
    public TaskList listTasks(Authentication a){
        return jobs.list(uid(a));
    }

    @GetMapping("/jobs/{id}")
    public TaskDetail getTask(Authentication a,@PathVariable UUID id){
        return jobs.get(uid(a),id);
    }

    @PostMapping("/jobs/{id}/cancel")
    public TaskDetail cancelTask(Authentication a,@PathVariable UUID id){
        return jobs.cancel(uid(a),id);
    }

    @PostMapping("/imports")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public QueueReceipt importLesson(Authentication a,@Valid @RequestBody SubmitImport body){
        return jobs.submit(uid(a),null,body);
    }

    @GetMapping("/imports")
    public List<ImportedLesson> importedLessons(Authentication a){
        return imports.list(uid(a));
    }

    @GetMapping("/imports/{id}")
    public ImportedLesson getImportedLesson(Authentication a,@PathVariable UUID id){
        return imports.get(uid(a),id);
    }

    @PutMapping("/imports/{id}/publish")
    public ImportedLesson publishImportedLesson(Authentication a,@PathVariable UUID id,@Valid @RequestBody PublishImport body){
        return imports.publish(uid(a),id,body);
    }

    @GetMapping("/editor/calibration")
    public List<Calibration> getCalibration(Authentication a){
        return assessment.calibration();
    }

    @PostMapping("/editor/calibration/{id}")
    public Calibration approveCalibration(Authentication a,@PathVariable String id,@Valid @RequestBody ReviewInput body){
        return assessment.review(uid(a),id,body);
    }
}
