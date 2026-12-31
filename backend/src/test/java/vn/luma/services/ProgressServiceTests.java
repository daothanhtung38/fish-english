package vn.luma.services;

import java.time.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import vn.luma.repositories.ProgressRepository.Span;
import static org.assertj.core.api.Assertions.assertThat;

class ProgressServiceTests {
    @Test void overlappingDevicesSplitAtLocalMidnightOnlyOnce() {
        Instant midnight=Instant.parse("2026-12-30T17:00:00Z");
        var spans=List.of(new Span(midnight.minusSeconds(30),midnight.plusSeconds(10)),
                new Span(midnight.minusSeconds(10),midnight.plusSeconds(5)),
                new Span(midnight,midnight.plusSeconds(20)));
        assertThat(ProgressService.union(spans,ZoneId.of("Asia/Ho_Chi_Minh")))
                .containsExactlyInAnyOrderEntriesOf(Map.of(LocalDate.of(2026,12,30),30000L,LocalDate.of(2026,12,31),20000L));
        assertThat(ProgressService.union(spans,ZoneOffset.UTC)).containsOnly(Map.entry(LocalDate.of(2026,12,30),50000L));
    }
}
