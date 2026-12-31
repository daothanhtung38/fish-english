package vn.luma.controllers;

import java.util.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import vn.luma.exceptions.ApiException;
import vn.luma.models.dtos.VocabularyModels.*;
import vn.luma.services.IdentityService;
import vn.luma.services.VocabularyService;
import vn.luma.services.StudyService.Actor;

@RestController
@RequestMapping("/api/v1")
public class VocabularyController {
    private final VocabularyService vocabulary;
    private final IdentityService identities;

    public VocabularyController(VocabularyService vocabulary, IdentityService identities) {
        this.vocabulary=vocabulary;
        this.identities=identities;
    }

    private Actor current(Authentication auth) {
        if (auth==null) throw new ApiException(HttpStatus.UNAUTHORIZED,"LOGIN_REQUIRED","Hãy đăng nhập để học.");
        return new Actor(identities.me(auth.getName()).id(),auth.getAuthorities().stream()
                .anyMatch(r -> r.getAuthority().equals("ROLE_EDITOR") || r.getAuthority().equals("ROLE_ADMIN")));
    }

    @GetMapping("/dictionary")
    public List<Sense> lookup(Authentication auth,@RequestParam String q,
                              @RequestParam(defaultValue="vi") String locale,
                              @RequestParam(required=false) UUID contextId) {
        return vocabulary.lookup(current(auth),q,locale,contextId);
    }

    @GetMapping("/saved-items")
    public List<Card> notebook(Authentication auth) { return vocabulary.notebook(current(auth)); }

    @PostMapping("/saved-items")
    public Card save(Authentication auth,@RequestBody @Valid Save request) {
        return vocabulary.save(current(auth),request);
    }

    @PostMapping("/saved-items/manual")
    public Card manual(Authentication auth,@RequestBody @Valid Manual request) {
        return vocabulary.manual(current(auth),request);
    }

    @GetMapping("/decks")
    public DeckPage decks(Authentication auth,@RequestParam(defaultValue="") String tag,
                          @RequestParam(defaultValue="") String level,@RequestParam(defaultValue="0") int cursor,
                          @RequestParam(defaultValue="30") int limit) {
        return vocabulary.list(current(auth).id(),tag,level,cursor,limit);
    }

    @GetMapping("/decks/{slug}")
    public DeckDetail deck(Authentication auth,@PathVariable String slug) {
        return vocabulary.detail(current(auth).id(),slug);
    }

    @PostMapping("/decks")
    public DeckDetail create(Authentication auth,@RequestBody @Valid CreateDeck request) {
        return vocabulary.create(current(auth).id(),request);
    }

    @PostMapping("/decks/{slug}/save")
    public DeckDetail enroll(Authentication auth,@PathVariable String slug) {
        return vocabulary.enroll(current(auth).id(),slug);
    }

    @GetMapping("/reviews/due")
    public Due due(Authentication auth,@RequestParam(defaultValue="VOCABULARY") String kind,
                   @RequestParam(defaultValue="0") int cursor,@RequestParam(defaultValue="20") int limit) {
        return vocabulary.due(current(auth),kind,cursor,limit);
    }

    @PostMapping("/reviews/{id}/rate")
    public Receipt rate(Authentication auth,@PathVariable UUID id,@RequestBody @Valid Rate request) {
        return vocabulary.rate(current(auth).id(),id,request);
    }
}
