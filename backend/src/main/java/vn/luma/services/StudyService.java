package vn.luma.services;

import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.luma.exceptions.ApiException;
import vn.luma.models.dtos.CatalogModels.Segment;
import vn.luma.models.dtos.StudyModels.*;
import vn.luma.repositories.CatalogRepository;
import vn.luma.repositories.StudyRepository;
import vn.luma.repositories.StudyRepository.Room;
import vn.luma.repositories.StudyRepository.Version;

@Service
@Transactional
public class StudyService {
    private final StudyRepository study;
    private final CatalogRepository catalog;
    public StudyService(StudyRepository study, CatalogRepository catalog) {
        this.study=study;
        this.catalog=catalog;
    }
    public record Actor(UUID id, boolean staff) {}

    private static ApiException missing() {
        return new ApiException(HttpStatus.NOT_FOUND,"STUDY_NOT_FOUND","Không tìm thấy bài hoặc phiên học.");
    }
    private static ApiException invalid(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST,"STUDY_INVALID",message);
    }
    private static ApiException conflict() {
        return new ApiException(HttpStatus.CONFLICT,"CLIENT_KEY_CONFLICT","Mã lần gửi đã dùng cho nội dung khác.");
    }
    private static ApiException mismatch() {
        return new ApiException(HttpStatus.CONFLICT,"SEGMENT_REVISION_MISMATCH",
                "Câu hoặc bài đã thay đổi phiên bản. Hãy mở lại phiên học.");
    }

    private Version version(UUID revision, Actor actor) {
        Version v=study.version(revision).orElseThrow(StudyService::missing);
        if (v.restricted() && !actor.staff())
            throw new ApiException(HttpStatus.FORBIDDEN,"LOCKED_LESSON","Bạn chưa có quyền học bài Plus này.");
        if (!v.dictation()) throw invalid("Bài này không hỗ trợ nghe chép.");
        return v;
    }

    private Lesson describe(Version v, List<Segment> segments) {
        var cues=segments.stream().map(s -> new Cue(s.id(),s.seq(),s.startMs(),s.endMs(),s.speaker(),
                DictationScorer.words(s.textEn()).stream().map(String::length).toList())).toList();
        if (cues.isEmpty() || cues.stream().anyMatch(c -> c.wordLengths().isEmpty()))
            throw invalid("Bài chưa có lời thoại phù hợp để chấm điểm.");
        return new Lesson(v.lesson(),v.id(),v.slug(),v.title(),v.cefr(),v.cover(),catalog.media(v.id()),cues);
    }

    @Transactional(readOnly=true)
    public Lesson preview(Actor actor, String slug) {
        var card=catalog.findPublishedCard(slug,actor.staff()).orElseThrow(StudyService::missing);
        return describe(version(card.revisionId(),actor),catalog.segments(card.revisionId()));
    }

    public Session open(Actor actor, Open input) {
        study.lock(actor.id());
        var request=study.opened(actor.id(),input.clientKey());
        if (request.isPresent()) {
            var old=request.get();
            if (!old.revision().equals(input.revisionId()) || old.resume()!=input.resume()
                    || !version(old.revision(),actor).lesson().equals(input.lessonId())) throw conflict();
            return view(actor,old.id());
        }
        var requested=version(input.revisionId(),actor);
        if (!requested.lesson().equals(input.lessonId())) throw mismatch();
        var existing=input.resume() ? study.latest(actor.id(),input.lessonId()) : Optional.<UUID>empty();
        UUID session=existing.orElseGet(() -> {
            if (!requested.live().equals(requested.id())) throw mismatch();
            return study.create(actor.id(),requested.id());
        });
        study.remember(actor.id(),input,session);
        return view(actor,session);
    }

    private Room owned(Actor actor, UUID id) {
        return study.room(actor.id(),id).orElseThrow(StudyService::missing);
    }

    @Transactional(readOnly=true)
    public Session view(Actor actor, UUID id) {
        var room=owned(actor,id);
        var v=version(room.revision(),actor);
        var segments=catalog.segments(v.id());
        var lesson=describe(v,segments);
        var scores=study.scores(id);
        var hints=study.hints(id).stream().map(t->hint(find(segments,t.segment()),t.index())).toList();
        return new Session(id,lesson,"dictation",room.cursor(),scores.size(),segments.size(),
                percent(scores.size(),segments.size()),scores,hints,study.notes(actor.id(),v.id()));
    }

    private static int percent(int done,int total) { return (int)Math.round(100.0*done/total); }
    private static Segment find(List<Segment> segments, UUID id) {
        return segments.stream().filter(s->s.id().equals(id)).findFirst().orElseThrow(StudyService::mismatch);
    }
    private static Hint hint(Segment segment,int index) {
        var words=DictationScorer.words(segment.textEn());
        if (index<0 || index>=words.size()) throw invalid("Vị trí gợi ý không hợp lệ.");
        return new Hint(segment.id(),index,words.get(index));
    }
    private Room writable(Actor actor, UUID id) {
        study.lock(actor.id());
        var room=owned(actor,id);
        version(room.revision(),actor);
        return room;
    }

    public Hint reveal(Actor actor, UUID id, Reveal input) {
        var room=writable(actor,id);
        var hint=hint(find(catalog.segments(room.revision()),input.segmentId()),input.index());
        study.reveal(id,input);
        return hint;
    }

    public Note note(Actor actor, UUID id, Note input) {
        var room=writable(actor,id);
        find(catalog.segments(room.revision()),input.segmentId());
        study.saveNote(actor.id(),input);
        return input;
    }

    public Result submit(Actor actor, UUID id, Submit input) {
        var room=writable(actor,id);
        var requested=new TreeSet<>(input.revealedIndices());
        var previous=study.attempt(id,input.clientKey());
        if (previous.isPresent()) {
            var old=previous.get();
            if (!old.result().segmentId().equals(input.segmentId()) || !old.result().answer().equals(input.answer())
                    || !old.requested().equals(requested.toString()) || old.duration()!=input.durationMs())
                throw conflict();
            return old.result();
        }
        var segments=catalog.segments(room.revision());
        var segment=find(segments,input.segmentId());
        if (DictationScorer.words(input.answer()).isEmpty()) throw invalid("Hãy nhập ít nhất một từ.");
        for (var t:study.hints(id)) if (t.segment().equals(segment.id())) requested.add(t.index());
        if (!requested.isEmpty() && requested.last()>=DictationScorer.words(segment.textEn()).size())
            throw invalid("Vị trí gợi ý không hợp lệ.");
        var grade=DictationScorer.grade(segment.textEn(),input.answer(),requested);
        var answered=study.answered(id);
        answered.add(segment.id());
        int cursor=segments.stream().filter(s->!answered.contains(s.id())).mapToInt(Segment::seq)
                .findFirst().orElse(segment.seq());
        var result=new Result(UUID.randomUUID(),segment.id(),grade.score(),DictationScorer.VERSION,
                input.answer(),segment.textEn(),segment.translationVi(),requested,grade.diff(),grade.missing(),
                answered.size(),segments.size(),percent(answered.size(),segments.size()));
        study.record(actor.id(),room,input,result,cursor);
        return result;
    }
}
