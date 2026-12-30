package vn.luma.controllers;

import java.util.UUID;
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

    public StudyController(StudyService study, IdentityService identities) {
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
        return study.preview(current(auth),slug);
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
