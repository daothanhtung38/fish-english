package vn.luma.services;

import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.springframework.stereotype.Component;

@Component
public class ReviewScheduler {
    public static final String VERSION = "srs-v1";
    private static final int DAY = 1440;
    private final Clock clock;

    public ReviewScheduler() { this(Clock.systemUTC()); }
    public ReviewScheduler(Clock clock) { this.clock = clock; }

    public enum Rating { HARD, NORMAL, EASY }
    public record Schedule(Instant reviewedAt,Instant dueAt,int minutes,int lapses) {}

    public Instant now() { return clock.instant().truncatedTo(ChronoUnit.MILLIS); }

    public Schedule next(int previousMinutes, int lapses, Rating rating) {
        int minutes = switch (rating) {
            case HARD -> 10;
            case NORMAL -> Math.max(DAY, previousMinutes * 2);
            case EASY -> Math.max(3 * DAY, previousMinutes * 3);
        };
        minutes = Math.min(365 * DAY, minutes);
        Instant now = now();
        return new Schedule(now, now.plus(minutes, ChronoUnit.MINUTES), minutes,
                lapses + (rating == Rating.HARD ? 1 : 0));
    }
}
