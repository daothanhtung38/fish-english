package vn.luma.operations;

import vn.luma.services.CatalogService;
import vn.luma.repositories.CatalogRepository;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ClassPathResource;

import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;
import static vn.luma.models.dtos.CatalogModels.*;

/** Original text and locally synthesized audio, for local use and staging. */
@Component @Profile({"local","staging"})
public class CatalogDemoSeed implements CommandLineRunner {
    private final CatalogService catalog;
    private final CatalogRepository repository;
    public CatalogDemoSeed(CatalogService catalog,CatalogRepository repository){this.catalog=catalog;this.repository=repository;}
    public void run(String... args) throws Exception {
        try(var input=new ClassPathResource("catalog-demo.json").getInputStream()) {
            for(DraftInput draft:JsonMapper.builder().build().readValue(input,DraftInput[].class)) {
                if(repository.existsBySlug(draft.slug()))continue;
                EditorDetail created=catalog.create(draft,null);
                catalog.publish(created.revisionId(),created.draft().version());
            }
        }
        try(var input=new ClassPathResource("catalog-draft-examples.json").getInputStream()) {
            for(DraftInput draft:JsonMapper.builder().build().readValue(input,DraftInput[].class)) {
                if(!repository.existsBySlug(draft.slug()))catalog.create(draft,null);
            }
        }
    }
}
