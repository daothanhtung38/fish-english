package vn.luma.models.dtos;

import java.time.*;
import java.util.*;
import jakarta.validation.constraints.*;

public final class ProgressModels {
    private ProgressModels() {}
    public record Activity(@NotNull UUID eventId, @NotNull Instant start, @NotNull Instant end) {}
    public record Day(LocalDate date, long activeSec, int completed, int xp, boolean goalMet) {}
    public record Entry(UUID sessionId, UUID revisionId, String slug, String title, String coverUrl, String cefr,
                        String mode, int cursor, int done, int total, Instant updatedAt, boolean latest) {}
    public record Memo(UUID segmentId, String title, String slug, int seq, String body,
                       long version, Instant updatedAt) {}
    public record Dashboard(LocalDate today, String timezone, int goalMinutes, long activeSec, int streak,
                            int xp, List<Day> heatmap, List<Entry> unfinished, List<Entry> history,
                            List<String> due) {}
}
