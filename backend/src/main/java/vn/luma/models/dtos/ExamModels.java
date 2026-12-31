package vn.luma.models.dtos;

import java.time.Instant;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

public final class ExamModels {
    private ExamModels() {}

    public record Part(String code,String title,String skill,int durationSec,int count) {}
    public record Paper(String id,String route,String title,String tier,int version,long attempts,List<Part> parts) {}
    public record ExamSet(String slug,String family,String title,String provider,int year,List<Paper> papers) {}
    public record Start(@NotBlank String paperId,@NotNull @Min(1) Integer version,
        @NotEmpty @Size(max=20) List<@NotBlank String> parts,
        @NotNull @Pattern(regexp="MOCK|PRACTICE") String mode,@NotNull UUID clientKey) {}
    public record Answer(@NotNull @Size(max=300) String value,boolean flagged,@NotNull @Min(0) Integer version) {}
    public record Change(@NotNull @Min(0) Integer version,@NotNull UUID clientKey) {}
    public record Submit(@NotNull UUID clientKey) {}

    // Only these fields can cross the candidate boundary before submission.
    public record Question(UUID id,UUID groupId,String part,String skill,String passage,String audio,String photo,
        String prompt,int wordLimit,List<String> options,Answer answer) {}
    public record Run(UUID id,String paperId,String family,String title,int revision,String mode,String status,
        int version,Instant serverTime,Instant deadline,long remainingMs,List<Question> questions) {}
    public record History(UUID id,String family,String title,String status,String mode,Instant startedAt,Integer raw,Integer total) {}
    public record Solution(Question question,String accepted,String explanation,boolean correct) {}
    public record Breakdown(String skill,int raw,int total) {}
    public record Result(UUID id,String family,String title,String mode,int revision,Instant submittedAt,
        String reason,int raw,int total,String scale,List<Breakdown> skills,List<Solution> solutions) {}

    public record Item(@NotBlank @Size(max=2000) String prompt,@Min(0) @Max(20) int wordLimit,
        @NotNull @Size(max=6) List<@NotBlank @Size(max=600) String> options,
        @NotBlank @Size(max=300) String accepted,@NotBlank @Size(max=3000) String explanation) {}
    public record Group(@NotNull @Size(max=12000) String passage,
        @NotNull @Pattern(regexp="(/assets/exam/[a-z0-9-]+[.]wav)?") String audio,
        @NotNull @Pattern(regexp="(/assets/(professional/)?[a-z0-9-]+[.]jpg)?") String photo,
        @NotEmpty @Size(max=50) List<@NotNull @Valid Item> questions) {}
    public record Section(@NotNull @Pattern(regexp="[A-Z0-9]{1,12}") String code,@NotBlank @Size(max=120) String title,
        @NotNull @Pattern(regexp="LISTENING|READING") String skill,@Min(30) @Max(7200) int durationSec,
        @NotEmpty @Size(max=60) List<@NotNull @Valid Group> groups) {}
    public record Edition(@NotNull @Min(1) Integer version,@NotEmpty @Size(max=20) List<@NotNull @Valid Section> parts) {}
}
