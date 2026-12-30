package vn.luma.services;

import vn.luma.models.security.AccountRole;

import java.nio.charset.StandardCharsets;
import java.time.ZoneId;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.luma.exceptions.ApiException;
import vn.luma.mapper.IdentityMapper;
import vn.luma.models.entities.Identity;
import vn.luma.models.entities.Learner;
import vn.luma.models.entities.Preference;
import vn.luma.models.dtos.IdentityModels.*;
import vn.luma.repositories.IdentityRepository;
import vn.luma.repositories.LearnerRepository;
import vn.luma.repositories.PreferenceRepository;

@Service
public class IdentityService {
    private final IdentityRepository identities;
    private final LearnerRepository learners;
    private final PreferenceRepository preferences;
    private final PasswordEncoder encoder;

    public IdentityService(
            IdentityRepository identities, LearnerRepository learners,
            PreferenceRepository preferences, PasswordEncoder encoder) {
        this.identities = identities;
        this.learners = learners;
        this.preferences = preferences;
        this.encoder = encoder;
    }

    public static String normalize(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    @Transactional
    public Me register(Registration registration) {
        return create(registration, AccountRole.LEARNER.name(), false);
    }

    @Transactional
    public Me create(Registration registration, String role, boolean onboarded) {
        String email = normalize(registration.email());
        String name = registration.displayName().strip();
        if (name.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Vui lòng nhập tên của bạn.");
        }
        if (registration.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Mật khẩu vượt quá 72 byte UTF-8.");
        }
        if (identities.findByProviderAndSubject("email", email).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_EXISTS", "Email này đã được đăng ký.");
        }

        Learner learner = learners.save(new Learner(name, role));
        identities.save(new Identity(learner, email, encoder.encode(registration.password())));
        Preference preference = new Preference(learner.getId());
        preference.setOnboardingCompleted(onboarded);
        preferences.saveAndFlush(preference);
        return me(email);
    }

    @Transactional(readOnly = true)
    public Me me(String email) {
        Identity identity = identities.findByProviderAndSubject("email", normalize(email))
                .orElseThrow(() -> new ApiException(
                        HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Vui lòng đăng nhập lại."));
        Preference preference = preferences.findById(identity.getLearner().getId()).orElseThrow();
        return IdentityMapper.toMe(identity, preference);
    }

    @Transactional
    public Me update(String email, Patch patch) {
        Me user = me(email);
        Preference preference = preferences.findById(user.id()).orElseThrow();
        if (!Objects.equals(preference.getVersion(), patch.version())) {
            throw new ApiException(
                    HttpStatus.CONFLICT, "VERSION_CONFLICT", "Cài đặt đã thay đổi. Vui lòng tải lại.");
        }
        if (patch.timezone() != null) {
            try {
                ZoneId.of(patch.timezone());
            } catch (Exception e) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "TIMEZONE", "Múi giờ chưa hợp lệ.");
            }
            preference.setTimezone(patch.timezone());
        }
        if (patch.dailyMinutes() != null) {
            if (!Set.of(10, 15, 20, 30, 45, 60).contains(patch.dailyMinutes())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "DAILY_MINUTES", "Mục tiêu phút chưa hợp lệ.");
            }
            preference.setDailyMinutes(patch.dailyMinutes());
        }
        if (patch.displayName() != null) {
            String name = patch.displayName().strip();
            if (name.isEmpty()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Tên không được để trống.");
            }
            learners.findById(user.id()).orElseThrow().setDisplayName(name);
        }
        if (patch.locale() != null) preference.setLocale(patch.locale());
        if (patch.translationLocale() != null) preference.setTranslationLocale(patch.translationLocale());
        if (patch.cefr() != null) preference.setCefr(patch.cefr());
        if (patch.goal() != null) preference.setGoal(patch.goal());
        if (patch.onboardingCompleted() != null) preference.setOnboardingCompleted(patch.onboardingCompleted());
        preference.touch();
        preferences.flush();
        return me(email);
    }
}
