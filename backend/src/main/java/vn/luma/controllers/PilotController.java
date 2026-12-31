package vn.luma.controllers;

import jakarta.validation.Valid;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import vn.luma.models.dtos.PilotModels.*;
import vn.luma.operations.ApiAlerts;
import vn.luma.services.*;

@RestController
@RequestMapping("/api/v1")
public class PilotController {
    private final PilotService pilot;
    private final IdentityService users;
    private final ApiAlerts alerts;
    public PilotController(PilotService pilot,IdentityService users,ApiAlerts alerts) {
        this.pilot=pilot;this.users=users;this.alerts=alerts;
    }

    @GetMapping("/learning-path")
    public Path path(Authentication user) {return pilot.path(users.me(user.getName()));}
    @PostMapping("/me/guide-completed") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void dismiss(Authentication user) {pilot.mark(users.me(user.getName()).id(),"GUIDE_CLOSED");}
    @PostMapping("/me/recorded") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void record(Authentication user) {pilot.mark(users.me(user.getName()).id(),"RECORDED");}
    @PostMapping("/contact") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,UUID> contact(@Valid @RequestBody Contact input) {return Map.of("id",pilot.contact(input));}
    @GetMapping("/feedback")
    public Board feedback(Authentication user) {return pilot.board(users.me(user.getName()).id());}
    @PostMapping("/feedback") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,UUID> review(Authentication user,@Valid @RequestBody Review input) {
        return Map.of("id",pilot.review(users.me(user.getName()).id(),input));
    }
    @GetMapping("/admin/pilot")
    public Map<String,Object> overview() {
        return Map.of("funnel",pilot.funnel(),"serverErrors",alerts.failures(),"messages",pilot.reports());
    }
}
