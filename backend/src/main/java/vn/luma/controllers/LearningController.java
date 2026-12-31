package vn.luma.controllers;

import jakarta.validation.Valid;
import java.util.*;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import vn.luma.models.dtos.LearningModels.*;
import vn.luma.services.IdentityService;
import vn.luma.services.LearningService;

@RestController
@RequestMapping("/api/v1")
public class LearningController {
    private final LearningService service;
    private final IdentityService identity;
    public LearningController(LearningService service,IdentityService identity) {
        this.service=service;
        this.identity=identity;
    }

    private UUID user(Authentication auth) { return identity.me(auth.getName()).id(); }

    @GetMapping("/grammar")
    public List<Point> points(Authentication a) { return service.points(user(a)); }

    @GetMapping("/grammar/{slug}")
    public Grammar grammar(Authentication a,@PathVariable String slug) { return service.grammar(user(a),slug); }

    @PostMapping("/exercises/{id}/check")
    public Receipt check(Authentication a,@PathVariable String id,@Valid @RequestBody Answer answer) {
        return service.check(user(a),id,answer);
    }

    @GetMapping("/reading-library")
    public CollectionData library(Authentication a) { return service.library(user(a)); }

    @GetMapping("/stories/{slug}")
    public Reader reader(Authentication a,@PathVariable String slug,@RequestParam(required=false) String edition) {
        return service.reader(user(a),slug,edition);
    }

    @GetMapping("/editions/{id}/audio")
    public ResponseEntity<Resource> audio(Authentication a,@PathVariable String id) {
        var file=new ClassPathResource("reading/"+service.audio(user(a),id));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).contentType(MediaType.parseMediaType("audio/wav")).body(file);
    }

    @PutMapping("/bookmarks/{editionId}")
    public Bookmark mark(Authentication a,@PathVariable String editionId,@Valid @RequestBody Bookmark input) {
        return service.mark(user(a),editionId,input);
    }

    @GetMapping("/my-lessons/{slug}")
    public MySubtitles subtitles(Authentication a,@PathVariable String slug) { return service.subtitles(user(a),slug); }

    @PutMapping("/my-lessons/{slug}")
    public MySubtitles save(Authentication a,@PathVariable String slug,@Valid @RequestBody MySubtitles input) {
        return service.save(user(a),slug,input);
    }
}
