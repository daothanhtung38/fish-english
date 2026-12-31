package vn.luma.models.dtos;

import jakarta.validation.constraints.*;
import java.util.UUID;
import java.time.Instant;
import java.util.List;

public final class PilotModels {
    private PilotModels() {}
    public record Code(@NotNull @Pattern(regexp="[0-9]{6}") String code) {}
    public record Forgot(@NotBlank @Email @Size(max=254) String email) {}
    public record Reset(@NotNull @Pattern(regexp="[a-zA-Z0-9_-]{43}") String token,
                        @NotBlank @Size(min=10,max=72) String password) {}
    public record Contact(@NotBlank @Email @Size(max=254) String email,
                          @NotNull @Pattern(regexp="BUG|ACCOUNT|LESSON|PRIVACY|OTHER") String category,
                          @NotBlank @Size(max=2000) String body) {}
    public record Review(@NotNull @Min(1) @Max(5) Integer stars,@NotBlank @Size(max=1000) String body,Boolean shared) {}
    public record Message(UUID id,String category,String body,Integer stars,boolean shared,Instant createdAt,
                          String contactEmail,boolean mine) {}
    public record Board(List<Message> items,int count,double average) {}
    public record Step(String slug,String title,String coverUrl,String cefr,String topic,String mode,
                       int done,int total,int seconds,boolean started,boolean completed,boolean matchesGoal) {}
    public record Path(String goal,String cefr,int minutes,List<Step> lessons,int finished,
                       boolean guideClosed,boolean recorded,boolean saved,boolean reviewed) {}
    public record Stage(String key,long reached,long left) {}
    public record Funnel(List<Stage> stages,long recorded,long saved,long reviewed) {}
}
