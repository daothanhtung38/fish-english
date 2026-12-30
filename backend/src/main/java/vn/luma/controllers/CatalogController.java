package vn.luma.controllers;

import vn.luma.models.global.Page;

import vn.luma.services.CatalogService;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import vn.luma.services.IdentityService;
import static vn.luma.models.dtos.CatalogModels.*;
import java.util.*;

@RestController
@RequestMapping("/api/v1")
public class CatalogController {
    private final CatalogService catalog;
    private final IdentityService identities;
    public CatalogController(CatalogService catalog, IdentityService identities) {
        this.catalog = catalog;
        this.identities = identities;
    }

    private boolean staff(Authentication authentication) {
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(role -> role.getAuthority().equals("ROLE_EDITOR")
                        || role.getAuthority().equals("ROLE_ADMIN"));
    }

    @GetMapping("/topics")
    public List<Taxon> topics() {
        return catalog.taxonomy("topic");
    }

    @GetMapping("/tags")
    public List<Taxon> tags() {
        return catalog.taxonomy("tag");
    }

    @GetMapping("/lessons")
    public Page<Card> lessons(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "") String level,
            @RequestParam(defaultValue = "") String topic,
            @RequestParam(defaultValue = "") String tag,
            @RequestParam(defaultValue = "") String mode,
            @RequestParam(defaultValue = "") String tier,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int cursor,
            @RequestParam(defaultValue = "12") int limit,
            @RequestParam(defaultValue = "") String duration,
            @RequestParam(defaultValue = "") String ids,
            Authentication authentication) {
        return catalog.lessons(q, level, topic, tag, mode, tier, sort, cursor, limit, duration, ids, staff(authentication));
    }

    @GetMapping("/lessons/{slug}")
    public Detail detail(@PathVariable String slug, Authentication authentication) {
        return catalog.detail(slug, staff(authentication));
    }

    @GetMapping("/editor/lessons")
    public List<EditorRow> editorLessons() {
        return catalog.editorLessons();
    }

    @PostMapping("/editor/lessons")
    @ResponseStatus(HttpStatus.CREATED)
    public EditorDetail create(@Valid @RequestBody DraftInput input, Authentication authentication) {
        return catalog.create(input, identities.me(authentication.getName()).id());
    }

    @GetMapping("/editor/revisions/{id}")
    public EditorDetail preview(@PathVariable UUID id) {
        return catalog.preview(id);
    }

    @PutMapping("/editor/revisions/{id}")
    public EditorDetail update(@PathVariable UUID id, @Valid @RequestBody DraftInput input) {
        return catalog.update(id, input);
    }

    @PostMapping("/editor/revisions/{id}/publish")
    public EditorDetail publish(@PathVariable UUID id, @Valid @RequestBody VersionInput input) {
        return catalog.publish(id, input.version());
    }

    @PostMapping("/editor/lessons/{id}/revisions")
    @ResponseStatus(HttpStatus.CREATED)
    public EditorDetail newRevision(@PathVariable UUID id, @Valid @RequestBody RevisionInput input) {
        return catalog.newRevision(id, input.baseRevisionId());
    }

    @PostMapping("/editor/lessons/{id}/archive")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void archive(@PathVariable UUID id, @Valid @RequestBody VersionInput input) {
        catalog.archive(id, input.version(), true);
    }

    @PostMapping("/editor/lessons/{id}/restore")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void restore(@PathVariable UUID id, @Valid @RequestBody VersionInput input) {
        catalog.archive(id, input.version(), false);
    }

    @PostMapping("/editor/topics")
    @ResponseStatus(HttpStatus.CREATED)
    public Taxon createTopic(@Valid @RequestBody TaxonInput input) {
        return catalog.createTaxon("topic", input);
    }

    @PostMapping("/editor/tags")
    @ResponseStatus(HttpStatus.CREATED)
    public Taxon createTag(@Valid @RequestBody TaxonInput input) {
        return catalog.createTaxon("tag", input);
    }
}
