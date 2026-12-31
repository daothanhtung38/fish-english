package vn.luma.controllers;

import vn.luma.services.IdentityService;
import vn.luma.models.dtos.IdentityModels;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class IdentityController {
    private final IdentityService service;

    private final vn.luma.services.AccountRecovery recovery;

    public IdentityController(IdentityService service,vn.luma.services.AccountRecovery recovery) {
        this.recovery=recovery;
        this.service = service;
    }

    @GetMapping("/auth/csrf")
    public Map<String, String> csrf(CsrfToken token) {
        return Map.of("token", token.getToken(), "headerName", token.getHeaderName());
    }

    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    public IdentityModels.Me register(@Valid @RequestBody IdentityModels.Registration registration) {
        var learner=service.register(registration);
        try { recovery.issue(learner.email(),false); }
        catch (vn.luma.exceptions.ApiException unavailable) {
            // Account creation committed. A mail outage must not strand the new learner.
            org.slf4j.LoggerFactory.getLogger(IdentityController.class).warn("PILOT_ALERT verification_pending");
        }
        return learner;
    }

    @GetMapping("/me")
    public IdentityModels.Me me(Authentication authentication) {
        return service.me(authentication.getName());
    }

    @PatchMapping("/me/preferences")
    public IdentityModels.Me update(Authentication authentication, @Valid @RequestBody IdentityModels.Patch patch) {
        return service.update(authentication.getName(), patch);
    }

    @GetMapping("/admin/status")
    public Map<String, String> admin() {
        return Map.of("role", "ADMIN");
    }

    @GetMapping("/editor/status")
    public Map<String, String> editor() {
        return Map.of("role", "EDITOR");
    }
}
