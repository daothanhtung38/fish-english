package vn.luma.models.dtos;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;

public final class CatalogModels {
    private CatalogModels() {}
    public record Taxon(UUID id, String slug, String title, String description, long lessonCount) {}
    public record TaxonInput(@NotBlank @Pattern(regexp="[a-z0-9]+(?:-[a-z0-9]+)*") @Size(max=100) String slug,
                             @NotBlank @Size(max=100) String title, @Size(max=500) String description) {}
    public record MediaInput(@NotNull @Pattern(regexp="audio|video") String kind,
                             @NotNull @Size(max=2000) String url, @Min(0) @Max(14400000) int durationMs,
                             @NotNull @Size(max=1500) String sourceNote) {}
    public record SegmentInput(@Min(0) int startMs, @Min(0) int endMs,
                               @NotBlank @Size(max=3000) String textEn,
                               @Size(max=3000) String translationVi, @Size(max=100) String speaker) {}
    public record DraftInput(@Size(max=120) @Pattern(regexp="[a-z0-9]+(?:-[a-z0-9]+)*") String slug,
                              @NotBlank @Size(max=160) String title,
                              @NotNull @Size(max=1200) String summary,
                              @NotNull @Pattern(regexp="A1|A2|B1|B2|C1|C2") String cefr,
                              @NotNull @Pattern(regexp="FREE|PLUS") String tier,
                              @NotNull @Size(max=2000) String coverUrl,
                              @NotNull @Size(min=1,max=2) List<@NotNull @Pattern(regexp="dictation|shadowing") String> modes,
                              @NotNull @Size(max=20) List<@NotBlank @Size(max=100) String> topicSlugs,
                              @NotNull @Size(max=30) List<@NotBlank @Size(max=100) String> tagSlugs,
                              @NotNull @Valid MediaInput media,
                              @NotNull @Size(max=500) List<@NotNull @Valid SegmentInput> segments,
                              @Min(0) long version) {}
    public record VersionInput(@Min(0) long version) {}
    public record RevisionInput(@NotNull UUID baseRevisionId) {}
    public record Card(UUID id, String slug, UUID revisionId, String title, String summary, String cefr,
                       String tier, String coverUrl, int durationMs, int segmentCount, List<String> modes,
                       boolean locked, List<String> topicSlugs) {}
    public record Segment(UUID id, int seq, int startMs, int endMs, String textEn, String translationVi, String speaker) {}
    public record Detail(Card lesson, int revisionNo, MediaInput media, List<Segment> segments,
                         List<Taxon> topics, List<Taxon> tags, String lockReason) {}
    public record EditorRow(UUID id, String slug, String title, String cefr, String tier, boolean archived,
                            UUID publishedRevisionId, UUID draftRevisionId, long version, int revisionNo) {}
    public record EditorDetail(UUID lessonId, String slug, UUID revisionId, int revisionNo,
                               String status, boolean archived, long lessonVersion, DraftInput draft) {}
}
