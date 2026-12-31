package vn.luma.controllers;

import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import vn.luma.models.dtos.LearningModels.*;
import vn.luma.services.IdentityService;
import vn.luma.services.PublishingService;

@RestController
@RequestMapping("/api/v1")
public class PublishingController {
    private final PublishingService service;
    private final IdentityService identity;

    public PublishingController(PublishingService service,IdentityService identity) {
        this.service=service;
        this.identity=identity;
    }

    private UUID actor(Authentication a) { return identity.me(a.getName()).id(); }

    @GetMapping("/journal")
    public Journal journal(Authentication a) { return service.journal(a==null); }

    @GetMapping(value="/journal/html/{slug}",produces="text/html;charset=UTF-8")
    public String html(@PathVariable String slug) { return service.html(slug); }

    @GetMapping("/editor/articles")
    public Desk desk() { return service.desk(); }

    @PostMapping("/editor/articles")
    public Desk create(Authentication a,@Valid @RequestBody Draft draft) { return service.draft(actor(a),draft); }

    @PostMapping("/editor/articles/{slug}/{revision}")
    public Desk decide(Authentication a,@PathVariable String slug,@PathVariable int revision,
                       @Valid @RequestBody Decision decision) {
        return service.decide(actor(a),slug,revision,decision);
    }

    @PutMapping("/editor/channels/{slug}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void updateChannel(Authentication a,@PathVariable String slug,@Valid @RequestBody ChannelForm form) {
        service.updateChannel(actor(a),slug,form);
    }

    @DeleteMapping("/editor/editions/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void withdraw(Authentication a,@PathVariable String id) { service.withdraw(actor(a),id); }
}
