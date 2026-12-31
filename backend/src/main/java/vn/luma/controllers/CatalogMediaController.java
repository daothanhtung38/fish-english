package vn.luma.controllers;

import vn.luma.services.CatalogService;
import vn.luma.services.IdentityService;
import vn.luma.repositories.StudyRepository;

import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/** Local sources use the same publication/access checks as lesson content. */
@RestController
public class CatalogMediaController {
    @org.springframework.beans.factory.annotation.Value("${LUMA_MEDIA_DIR:}")
    private String directory;
    private final CatalogService catalog;
    private final StudyRepository study;
    private final IdentityService identities;
    public CatalogMediaController(CatalogService c, StudyRepository study, IdentityService identities) {
        catalog=c;
        this.study=study;
        this.identities=identities;
    }
    @GetMapping("/media/{fileName}")
    public ResponseEntity<Resource> media(@PathVariable String fileName,Authentication a) {
        boolean staff=a!=null&&a.getAuthorities().stream().anyMatch(r->r.getAuthority().equals("ROLE_EDITOR")||r.getAuthority().equals("ROLE_ADMIN"));
        if(!fileName.matches("[a-zA-Z0-9][a-zA-Z0-9._-]{0,150}")||fileName.contains("..")) return ResponseEntity.notFound().build();
        String url="/media/"+fileName;
        if(!catalog.canReadLocalMedia(url,staff) && (a==null || !study.pinnedMedia(identities.me(a.getName()).id(),url)))
            return ResponseEntity.notFound().build();
        Resource resource=directory.isBlank()?new ClassPathResource("static/media/"+fileName):
                new org.springframework.core.io.FileSystemResource(java.nio.file.Path.of(directory,fileName));
        if(!resource.exists())return ResponseEntity.notFound().build();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).contentType(MediaTypeFactory.getMediaType(resource).orElse(MediaType.APPLICATION_OCTET_STREAM)).body(resource);
    }
}
