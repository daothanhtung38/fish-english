package vn.luma.models.dtos;

import java.util.*;
import jakarta.validation.constraints.*;
import vn.luma.models.dtos.CatalogModels.MediaInput;
import vn.luma.services.DictationScorer.Change;
import vn.luma.services.DictationScorer.Missing;

public final class StudyModels {
    private StudyModels() {}
    public record Open(@NotNull UUID lessonId, @NotNull UUID revisionId,
                       @NotNull @Pattern(regexp="dictation|shadowing") String mode, boolean resume,
                       @NotBlank @Size(max=100) String clientKey) {}
    public record Submit(@NotNull UUID segmentId, @NotBlank @Size(max=3000) String answer,
                         @NotNull @Size(max=3000) List<@NotNull @PositiveOrZero Integer> revealedIndices,
                         @NotBlank @Size(max=100) String clientKey,
                         @Min(0) @Max(86400000) Integer durationMs) {
        public Submit { if (durationMs == null) durationMs = 0; }
    }
    public record Reveal(@NotNull UUID segmentId, @PositiveOrZero int index) {}
    public record Hint(UUID segmentId, int index, String word) {}
    public record Note(@NotNull UUID segmentId, @NotNull @Size(max=3000) String body, @PositiveOrZero Long version) {}
    public record EditNote(@NotNull @Size(max=3000) String text, @NotNull @PositiveOrZero Long version) {}
    public record SavedNote(UUID segmentId, String body, long version, java.time.Instant updatedAt) {}
    public record ShadowLine(UUID segmentId, String textEn, String translationVi, boolean done) {}
    public record Playback(double speed, @NotNull @Pattern(regexp="sentence|loop|continuous") String mode,
                           boolean translation) {}
    public record Cue(UUID id, int seq, int startMs, int endMs, String speaker, List<Integer> wordLengths) {}
    public record Lesson(UUID lessonId, UUID revisionId, String slug, String title, String cefr,
                         String coverUrl, MediaInput media, List<Cue> segments) {}
    public record Result(UUID id, UUID segmentId, int score, String formula, String answer,
                         String reference, String translationVi, Set<Integer> revealedIndices,
                         List<Change> diff, List<Missing> missing, int done, int total, int progressPct) {}
    public record Score(UUID segmentId, int first, int best, int count, Result latest) {}
    public record Session(UUID sessionId, Lesson lesson, String mode, int cursor, int done, int total,
                          int progressPct, List<Score> scores, List<Hint> hints, List<Note> notes,
                          List<ShadowLine> lines, Playback playback) {}
}
