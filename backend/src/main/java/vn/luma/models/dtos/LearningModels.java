package vn.luma.models.dtos;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Instant;
import vn.luma.models.dtos.CatalogModels.SegmentInput;
import java.util.*;

public final class LearningModels {
    private LearningModels() {}

    public record Option(String id, String label) {}
    public record Question(String id, String kind, String prompt, List<Option> options, boolean solved) {}
    public record Answer(@NotBlank @Size(max=300) String response, @NotNull UUID clientKey) {}
    public record Receipt(boolean correct, String explanation, int solved, int total) {}
    public record Point(String slug, String title, String subtitle, String cefr, String examTag, int solved, int total) {}
    public record Block(String heading, String body, String example) {}
    public record Grammar(Point point, List<Block> blocks, List<Question> exercises, List<Point> related) {}

    public record Channel(String slug, String title, String summary, String cover, String youtube, int version) {}
    public record ChannelForm(@NotBlank @Size(max=160) String title, @NotBlank @Size(max=400) String summary,
                              @NotNull @Pattern(regexp="(?:@[A-Za-z0-9._-]{3,30})?") String youtube,
                              @NotNull @PositiveOrZero Integer version) {}
    public record Bookmark(@NotNull @Positive Integer paragraphId, @NotNull @PositiveOrZero Integer positionMs,
                           @NotNull @PositiveOrZero Long version) {}
    public record Edition(String id, String slug, int edition, String kind, String title, String cover,
                          String cefr, String channel, String grammar, int durationMs, boolean withdrawn, Bookmark bookmark) {}
    public record Paragraph(int id, int startMs, int endMs, String text, String translation) {}
    public record Reader(Edition work, List<Paragraph> paragraphs, List<Question> exercises) {}
    public record Personal(String slug, String title, String cover, long version) {}
    public record MySubtitles(@NotNull UUID revisionId, @NotNull @PositiveOrZero Long version,
                              @NotEmpty @Size(max=500) List<@NotNull @Valid SegmentInput> segments) {}
    public record CollectionData(List<Channel> channels, List<Edition> editions, List<Personal> mine) {}

    public record Contributor(String slug, String name, String duty, String bio) {}
    public record Faq(String question, String answer) {}
    public record Article(String slug, int revision, String headline, String category, String author,
                          String body, String audience, String state, Instant publishedAt, boolean locked) {}
    public record Journal(List<Article> articles, List<Contributor> contributors, List<Faq> faq) {}
    public record Audit(String target, int revision, String action, String actor, Instant createdAt) {}
    public record Desk(List<Article> articles, List<Contributor> contributors, List<Audit> history) {}
    public record Draft(@NotBlank @Size(max=80) @Pattern(regexp="[a-z0-9]+(-[a-z0-9]+)*") String slug,
                        @NotNull @PositiveOrZero Integer baseRevision, @NotBlank @Size(max=160) String headline,
                        @NotBlank @Size(max=100) String category, @NotBlank @Size(max=80) String author,
                        @NotBlank @Size(max=30000) String body, @NotNull @Pattern(regexp="PUBLIC|MEMBERS") String audience) {}
    public record Decision(@NotBlank String action, Instant publishedAt) {}
}
