package vn.luma.models.dtos;

import java.util.*;
import java.time.Instant;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import vn.luma.models.dtos.CatalogModels.SegmentInput;

public final class AssessmentModels {
    private AssessmentModels() {}

    public record PromptPart(
            String id,
            String source,
            List<String> hints) {}

    public record WritingPrompt(
            String id,
            String mode,
            String title,
            String sourceLocale,
            String level,
            String topic,
            String taskType,
            String band,
            String tone,
            int targetWords,
            String instructions,
            List<String> requirements,
            String rubricVersion,
            List<PromptPart> parts) {}

    public record DraftVersion(
            int revision,
            String sectionId,
            String body,
            int wordCount,
            Instant updatedAt) {}

    public record WritingSnapshot(
            UUID id,
            String promptId,
            int draftRevision,
            String body,
            int wordCount,
            UUID parentId,
            List<String> hintIds) {}

    public record FileReceipt(
            UUID recordingRef,
            Instant expiresAt,
            int durationMs) {}

    public record Finding(
            String criterion,
            String note,
            String suggestion) {}

    public record Feedback(
            Integer score,
            int scale,
            Map<String,Integer> metrics,
            List<Finding> issues,
            boolean reviewed) {}

    public record TaskInfo(
            UUID id,
            String kind,
            String state,
            String stage,
            int attempts,
            UUID resultRef,
            String errorCode,
            boolean retryable,
            String rubricVersion,
            String providerVersion,
            boolean charged,
            Instant createdAt) {}

    public record TaskDetail(
            TaskInfo job,
            WritingSnapshot submission,
            Feedback feedback,
            FileReceipt recording,
            int remaining) {}

    public record QueueReceipt(
            UUID jobId,
            int remaining) {}

    public record TaskList(
            List<TaskInfo> items,
            int remaining,
            int limit) {}

    public record ImportedLesson(
            UUID id,
            String title,
            String sourceRef,
            String visibility,
            int version,
            boolean published,
            boolean owner,
            String mediaUrl,
            int durationMs,
            List<@Valid SegmentInput> segments) {}

    public record Benchmark(
            String sample,
            String response,
            int score) {}

    public record Calibration(
            String rubricVersion,
            String providerVersion,
            List<Benchmark> samples,
            boolean reviewed) {}

    public record CustomPrompt(
            @NotNull @Pattern(regexp="SENTENCE|PARAGRAPH|EMAIL|IELTS") String mode,
            @NotBlank @Size(max=200) String title,
            @NotBlank @Size(max=4000) String source,
            @NotNull @Pattern(regexp="[ABC][12]") String level,
            @Min(1) @Max(1000) int targetWords) {}

    public record DraftChange(
            @NotNull @Size(max=20000) String body,
            @NotBlank @Size(max=32) String sectionId,
            @Min(0) int baseRevision) {}

    public record SubmitWriting(
            @NotBlank @Size(max=96) String promptId,
            @Positive int draftRevision,
            @NotNull @Size(max=12) List<@NotNull String> hintIds,
            UUID parentId,
            @NotNull UUID clientKey) {}

    public record SpeechUpload(
            @NotNull UUID segmentId,
            @NotNull UUID clientKey,
            boolean consent,
            @NotBlank @Size(max=2560100) String wav) {}

    public record SubmitSpeech(
            @NotNull UUID segmentId,
            @NotNull UUID recordingRef,
            boolean consent,
            @NotNull UUID clientKey) {}

    public record SubmitImport(
            @NotBlank @Size(max=200) String sourceRef,
            @NotNull @Pattern(regexp="PRIVATE|COMMUNITY") String visibility,
            @NotBlank @Size(max=160) String title,
            @NotNull @Size(max=40000) String transcript,
            boolean consent,
            @NotNull UUID clientKey) {}

    public record PublishImport(
            @Min(0) int version,
            @NotEmpty @Size(max=300) List<@NotNull @Valid SegmentInput> segments) {}

    public record ReviewInput(
            @NotBlank String providerVersion,
            @NotEmpty @Size(max=10) List<@NotNull Integer> marks) {}

}
