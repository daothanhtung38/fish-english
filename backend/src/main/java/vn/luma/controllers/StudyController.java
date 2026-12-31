package vn.luma.controllers;

import java.util.UUID;
import java.util.List;
import java.time.LocalDate;
import vn.luma.models.dtos.ProgressModels.*;
import vn.luma.services.ProgressService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import vn.luma.exceptions.ApiException;
import vn.luma.models.dtos.StudyModels.*;
import vn.luma.services.IdentityService;
import vn.luma.services.StudyService;
import vn.luma.services.StudyService.Actor;

@RestController
@RequestMapping("/api/v1")
public class StudyController {
    private final StudyService study;
    private final IdentityService identities;

    private final ProgressService progress;

    public StudyController(StudyService study, IdentityService identities, ProgressService progress) {
        this.progress=progress;
        this.study=study;
        this.identities=identities;
    }

    private Actor current(Authentication auth) {
        if (auth==null) throw new ApiException(HttpStatus.UNAUTHORIZED,"LOGIN_REQUIRED","Hãy đăng nhập để học.");
        return new Actor(identities.me(auth.getName()).id(),auth.getAuthorities().stream()
                .anyMatch(r -> r.getAuthority().equals("ROLE_EDITOR") || r.getAuthority().equals("ROLE_ADMIN")));
    }

    @GetMapping(value="/lessons/{slug}",params="mode=dictation")
    public Lesson preview(Authentication auth, @PathVariable String slug) {
        return study.preview(current(auth),slug,"dictation");
    }
    @GetMapping(value="/lessons/{slug}",params="mode=shadowing")
    public Lesson previewShadow(Authentication auth, @PathVariable String slug) {
        return study.preview(current(auth),slug,"shadowing");
    }
    @GetMapping("/dashboard")
    public Dashboard dashboard(Authentication auth, @RequestParam(required=false) LocalDate from,
                               @RequestParam(required=false) LocalDate to, @RequestParam(required=false) String tz) {
        return progress.dashboard(current(auth),from,to,tz);
    }
    @GetMapping("/me/history")
    public List<Entry> history(Authentication auth) {
        return progress.history(current(auth));
    }
    @GetMapping("/me/notes")
    public List<Memo> notes(Authentication auth) {
        return progress.notes(current(auth));
    }
    @PutMapping("/segments/{id}/note")
    public SavedNote noteForSegment(Authentication auth, @PathVariable UUID id, @Valid @RequestBody EditNote input) {
        return study.editNote(current(auth),id,input);
    }
    @PutMapping("/me/playback")
    public Playback playback(Authentication auth, @RequestBody @Valid Playback input) {
        return study.playback(current(auth),input);
    }
    @PostMapping("/sessions/{id}/activity")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void record(Authentication auth, @PathVariable UUID id, @RequestBody @Valid Activity input) {
        progress.record(current(auth),id,input);
    }
    @PutMapping("/sessions/{id}/shadowing/{segment}")
    public Session practice(Authentication auth, @PathVariable UUID id, @PathVariable UUID segment) {
        return study.practice(current(auth),id,segment);
    }
    @PostMapping("/sessions")
    public Session open(Authentication auth, @RequestBody @Valid Open input) {
        return study.open(current(auth),input);
    }
    @GetMapping("/sessions/{id}")
    public Session session(Authentication auth, @PathVariable UUID id) {
        return study.view(current(auth),id);
    }
    @PostMapping("/sessions/{id}/attempts")
    public Result submit(Authentication auth, @PathVariable UUID id, @RequestBody @Valid Submit input) {
        return study.submit(current(auth),id,input);
    }
    @PostMapping("/sessions/{id}/hints")
    public Hint reveal(Authentication auth, @PathVariable UUID id, @RequestBody @Valid Reveal input) {
        return study.reveal(current(auth),id,input);
    }
    @PutMapping("/sessions/{id}/note")
    public Note note(Authentication auth, @PathVariable UUID id, @RequestBody @Valid Note input) {
        return study.note(current(auth),id,input);
    }
}
