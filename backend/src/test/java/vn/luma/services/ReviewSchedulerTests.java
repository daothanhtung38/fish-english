package vn.luma.services;

import java.time.*;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.assertThat;
import static vn.luma.services.ReviewScheduler.Rating.*;

class ReviewSchedulerTests {
    private final Instant now=Instant.parse("2026-10-25T00:30:00Z");
    private final ReviewScheduler scheduler=new ReviewScheduler(Clock.fixed(now,ZoneId.of("Europe/London")));

    @Test void firstRatingUsesElapsedTimeThroughDaylightSavingChange() {
        assertThat(scheduler.next(0,0,HARD).dueAt()).isEqualTo(now.plusSeconds(600));
        assertThat(scheduler.next(0,0,NORMAL).dueAt()).isEqualTo(now.plus(Duration.ofDays(1)));
        assertThat(scheduler.next(0,0,EASY).dueAt()).isEqualTo(now.plus(Duration.ofDays(3)));
    }

    @Test void aLapseRestartsAndGrowthIsBounded() {
        assertThat(scheduler.next(4320,2,HARD).lapses()).isEqualTo(3);
        assertThat(scheduler.next(4320,2,HARD).minutes()).isEqualTo(10);
        assertThat(scheduler.next(1440,2,NORMAL).minutes()).isEqualTo(2880);
        assertThat(scheduler.next(4320,2,EASY).minutes()).isEqualTo(12960);
        assertThat(scheduler.next(365*1440,2,EASY).minutes()).isEqualTo(365*1440);
    }
}
