package vn.luma.services;

import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.luma.exceptions.ApiException;
import vn.luma.models.dtos.ProgressModels.*;
import vn.luma.repositories.ProgressRepository;
import vn.luma.repositories.ProgressRepository.Span;
import vn.luma.repositories.StudyRepository;
import vn.luma.repositories.ReviewRepository;
import vn.luma.services.StudyService.Actor;

@Service
@Transactional(readOnly=true)
public class ProgressService {
    private static final int XP_PER_SEGMENT=10;
    private final ProgressRepository progress;
    private final StudyRepository study;

    private final ReviewRepository reviews;
    private final ReviewScheduler scheduler;

    public ProgressService(ProgressRepository progress, StudyRepository study,
                           ReviewRepository reviews, ReviewScheduler scheduler) {
        this.reviews=reviews;
        this.scheduler=scheduler;
        this.progress=progress;
        this.study=study;
    }

    private static ApiException invalid(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST,"INVALID_PROGRESS",message);
    }

    // Input is sorted by UTC start. Merge overlaps before rounding, and split at actual
    // local midnights (a local day can be shorter or longer than 24 hours).
    static Map<LocalDate,Long> union(List<Span> spans, ZoneId zone) {
        Map<LocalDate,Long> days=new HashMap<>();
        Instant previous=Instant.MIN;
        for (var span:spans) {
            Instant cursor=span.start().isBefore(previous) ? previous : span.start();
            while (cursor.isBefore(span.end())) {
                LocalDate date=cursor.atZone(zone).toLocalDate();
                Instant next=date.plusDays(1).atStartOfDay(zone).toInstant();
                Instant stop=span.end().isBefore(next) ? span.end() : next;
                days.merge(date,Duration.between(cursor,stop).toMillis(),Long::sum);
                cursor=stop;
            }
            previous=cursor;
        }
        return days;
    }

    @Transactional
    public void record(Actor actor, UUID session, Activity input) {
        UUID user=actor.id();
        study.lock(user);
        var room=study.room(user,session).orElseThrow(()->new ApiException(HttpStatus.NOT_FOUND,
                "UNKNOWN_SESSION","Không tìm thấy phiên học."));
        var version=study.version(room.revision());
        if (version.isEmpty() || (version.get().restricted() && !actor.staff()))
            throw invalid("Phiên học không còn khả dụng.");
        var now=Instant.now();
        if (input.start().isBefore(now.minusSeconds(86400)) || input.end().isAfter(now.plusSeconds(5))
                || !input.start().isBefore(input.end()) || input.start().plusSeconds(60).isBefore(input.end())
                || input.start().getNano()%1000000!=0 || input.end().getNano()%1000000!=0)
            throw invalid("Khoảng học phải kéo dài tối đa 60 giây và thuộc 24 giờ qua.");
        var existing=progress.event(user,input.eventId());
        if (existing.isPresent()) {
            var event=existing.get();
            if (!event.session().equals(session) || !event.span().equals(new Span(input.start(),input.end())))
                throw new ApiException(HttpStatus.CONFLICT,"ACTIVITY_CONFLICT","Mã khoảng học bị trùng.");
            return;
        }
        var prefs=progress.preferences(user);
        var zone=prefs.zone();
        progress.append(user,session,input,zone);
        var first=input.start().atZone(zone).toLocalDate();
        var last=input.end().minusNanos(1).atZone(zone).toLocalDate();
        var totals=union(progress.intervals(user,first.atStartOfDay(zone).toInstant(),
                last.plusDays(1).atStartOfDay(zone).toInstant()),zone);
        first.datesUntil(last.plusDays(1)).forEach(day->progress.updateDay(user,prefs,day,totals.getOrDefault(day,0L)));
    }

    public List<Memo> notes(Actor actor) { return progress.notes(actor.id(),actor.staff()); }
    public List<Entry> history(Actor actor) { return progress.history(actor.id(),actor.staff()); }

    public Dashboard dashboard(Actor actor, LocalDate from, LocalDate to, String tz) {
        UUID user=actor.id();
        var prefs=progress.preferences(user);
        ZoneId zone;
        try { zone=tz==null ? prefs.zone() : ZoneId.of(tz); }
        catch (DateTimeException ex) { throw invalid("Múi giờ không hợp lệ."); }
        LocalDate today=LocalDate.now(zone);
        LocalDate end=to==null ? today : to;
        LocalDate start=from==null ? end.minusDays(83) : from;
        if (end.isBefore(start) || ChronoUnit.DAYS.between(start,end)>365 || end.getYear()>9999 || start.getYear()<1)
            throw invalid("Hãy chọn khoảng thời gian từ 1 đến 366 ngày.");
        // A changed timezone requires projecting the immutable instants again.
        var totals=progress.differentZone(user,zone)
                ? union(progress.intervals(user,Instant.EPOCH,Instant.now().plusSeconds(60)),zone)
                : progress.totals(user,zone);
        var completed=progress.completions(user,zone);
        var heatmap=start.datesUntil(end.plusDays(1)).map(day->{
            long sec=totals.getOrDefault(day,0L)/1000;
            int count=completed.getOrDefault(day,0);
            return new Day(day,sec,count,count*XP_PER_SEGMENT,sec>=prefs.goal()*60L);
        }).toList();
        Set<LocalDate> days=new HashSet<>(completed.keySet());
        totals.forEach((date,ms)->{ if(ms>=1000) days.add(date); });
        int streak=0;
        LocalDate cursor=days.contains(today) ? today : today.minusDays(1);
        while (days.contains(cursor)) { streak++; cursor=cursor.minusDays(1); }
        var entries=history(actor);
        var unfinished=entries.stream().filter(e->e.latest() && e.done()<e.total()).toList();
        return new Dashboard(today,zone.getId(),prefs.goal(),totals.getOrDefault(today,0L)/1000,streak,
                completed.values().stream().mapToInt(Integer::intValue).sum()*XP_PER_SEGMENT,heatmap,
                unfinished,entries.stream().limit(10).toList(),reviews.dueIds(user,scheduler.now()));
    }
}
