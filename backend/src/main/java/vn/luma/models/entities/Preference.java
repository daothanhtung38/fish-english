package vn.luma.models.entities;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
public class Preference {
    @Id private UUID learnerId;
    @Column(nullable = false, length = 10) private String locale = "vi";
    @Column(nullable = false, length = 10) private String translationLocale = "vi";
    @Column(nullable = false, length = 80) private String timezone = "Asia/Ho_Chi_Minh";
    @Column(nullable = false, length = 2) private String cefr = "A2";
    @Column(nullable = false, length = 30) private String goal = "COMMUNICATION";
    @Column(nullable = false) private int dailyMinutes = 20;
    @Column(nullable = false) private boolean onboardingCompleted;
    @Version private Long version;
    @Column(nullable = false) private java.time.Instant updatedAt = java.time.Instant.now();
    protected Preference() {}
    public Preference(UUID learnerId) { this.learnerId = learnerId; }

    public String getLocale() { return locale; }
    public String getTranslationLocale() { return translationLocale; }
    public String getTimezone() { return timezone; }
    public String getCefr() { return cefr; }
    public String getGoal() { return goal; }
    public int getDailyMinutes() { return dailyMinutes; }
    public boolean isOnboardingCompleted() { return onboardingCompleted; }
    public Long getVersion() { return version; }

    public void setLocale(String locale) { this.locale = locale; }
    public void setTranslationLocale(String translationLocale) { this.translationLocale = translationLocale; }
    public void setTimezone(String timezone) { this.timezone = timezone; }
    public void setCefr(String cefr) { this.cefr = cefr; }
    public void setGoal(String goal) { this.goal = goal; }
    public void setDailyMinutes(int dailyMinutes) { this.dailyMinutes = dailyMinutes; }
    public void setOnboardingCompleted(boolean completed) { this.onboardingCompleted = completed; }
    public void touch() { updatedAt = java.time.Instant.now(); }
}
