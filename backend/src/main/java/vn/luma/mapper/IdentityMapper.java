package vn.luma.mapper;

import java.util.List;
import vn.luma.models.entities.Identity;
import vn.luma.models.entities.Learner;
import vn.luma.models.entities.Preference;
import vn.luma.models.dtos.IdentityModels.Me;
import vn.luma.models.dtos.IdentityModels.Preferences;

/** Converts persisted account data to API responses without exposing credentials. */
public final class IdentityMapper {
    private IdentityMapper() {}

    public static Me toMe(Identity identity, Preference preference) {
        Learner learner = identity.getLearner();
        return new Me(
                learner.getId(), learner.getDisplayName(), identity.getSubject(), identity.isEmailVerified(),
                List.of(learner.getRole()),
                new Preferences(
                        preference.getLocale(), preference.getTranslationLocale(),
                        preference.getTimezone(), preference.getCefr(), preference.getGoal(),
                        preference.getDailyMinutes(), preference.isOnboardingCompleted(),
                        preference.getVersion()));
    }
}
