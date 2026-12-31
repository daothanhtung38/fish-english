package vn.luma.models.dtos;

import jakarta.validation.constraints.*;
import java.util.List;
import java.util.UUID;

/** Request and response models for account and preference endpoints. */
public final class IdentityModels {
    private IdentityModels() {}

    public record Registration(
            @NotBlank @Size(max = 80) String displayName,
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(min = 10, max = 72,
                    message = "Mật khẩu cần từ 10 đến 72 ký tự.") String password) {}

    public record Preferences(
            String locale, String translationLocale, String timezone, String cefr,
            String goal, int dailyMinutes, boolean onboardingCompleted, long version) {}

    public record Me(
            UUID id, String displayName, String email, boolean emailVerified,
            List<String> roles, Preferences preferences) {}

    public record Patch(
            @NotNull Long version,
            @Size(min = 1, max = 80) String displayName,
            @Pattern(regexp = "vi|en") String locale,
            @Pattern(regexp = "vi|en") String translationLocale,
            @Size(max = 80) String timezone,
            @Pattern(regexp = "A1|A2|B1|B2|C1|C2") String cefr,
            @Pattern(regexp = "COMMUNICATION|WORK|TRAVEL|IELTS|TOEIC") String goal,
            Integer dailyMinutes,
            Boolean onboardingCompleted) {}
}
