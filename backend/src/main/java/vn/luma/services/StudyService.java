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
        return v;
    }

    private boolean supports(Version version, String mode) {
        return "shadowing".equals(mode) ? version.shadowing() : version.dictation();
    }

    private Version supported(UUID revision, Actor actor, String mode) {
        Version v=version(revision,actor);
        if (!supports(v,mode))
            throw invalid("Bài này chưa hỗ trợ chế độ đã chọn.");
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
    public Lesson preview(Actor actor, String slug, String mode) {
        var card=catalog.findPublishedCard(slug,actor.staff()).orElseThrow(StudyService::missing);
        var live=version(card.revisionId(),actor);
        if (!supports(live,mode)) {
            // A newer publication may remove a mode that an existing learner is still using.
            var pinned=study.latest(actor.id(),live.lesson(),mode).flatMap(id->study.room(actor.id(),id));
            if (pinned.isPresent()) live=supported(pinned.get().revision(),actor,mode);
            else throw invalid("Bài này chưa hỗ trợ chế độ đã chọn.");
        }
        return describe(live,catalog.segments(live.id()));
    }

    public Session open(Actor actor, Open input) {
        study.lock(actor.id());
        var request=study.opened(actor.id(),input.clientKey());
        if (request.isPresent()) {
            var old=request.get();
            if (!old.mode().equals(input.mode()) || !old.revision().equals(input.revisionId()) || old.resume()!=input.resume()
                    || !version(old.revision(),actor).lesson().equals(input.lessonId())) throw conflict();
            return view(actor,old.id());
        }
        var requested=supported(input.revisionId(),actor,input.mode());
        if (!requested.lesson().equals(input.lessonId())) throw mismatch();
        var existing=input.resume() ? study.latest(actor.id(),input.lessonId(),input.mode()) : Optional.<UUID>empty();
        UUID session=existing.orElseGet(() -> {
            if (!requested.live().equals(requested.id())) throw mismatch();
            return study.create(actor.id(),requested.id(),input.mode());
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
        var v=supported(room.revision(),actor,room.mode());
        var segments=catalog.segments(v.id());
        var lesson=describe(v,segments);
        var scores=study.scores(id);
        var hints=study.hints(id).stream().map(t->hint(find(segments,t.segment()),t.index())).toList();
        boolean shadow=room.mode().equals("shadowing");
        var practiced=shadow ? study.practiced(id) : Set.<UUID>of();
        var lines=shadow ? segments.stream().map(s->new ShadowLine(s.id(),s.textEn(),
                s.translationVi(),practiced.contains(s.id()))).toList() : List.<ShadowLine>of();
        int done=shadow ? practiced.size() : scores.size();
        return new Session(id,lesson,room.mode(),room.cursor(),done,segments.size(),
                percent(done,segments.size()),scores,hints,study.notes(actor.id(),v.id()),lines,study.playback(actor.id()));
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

    public Session practice(Actor actor, UUID id, UUID segment) {
        Room room=writable(actor,id);
        if (!"shadowing".equals(room.mode())) throw invalid("Cần mở phòng Shadowing.");
        var segments=catalog.segments(room.revision());
        Segment current=find(segments,segment);
        var done=study.practiced(id);
        if (done.add(segment)) {
            int cursor=segments.stream().filter(s->!done.contains(s.id())).mapToInt(Segment::seq)
                    .findFirst().orElse(current.seq());
            study.practice(actor.id(),room,segment,cursor);
        }
        return view(actor,id);
    }

    public Playback playback(Actor actor, Playback input) {
        if (!Set.of(0.5,0.75,1.0,1.25,1.5,1.75,2.0).contains(input.speed()))
            throw invalid("Tốc độ phát không hợp lệ.");
        study.lock(actor.id());
        study.playback(actor.id(),input);
        return input;
    }

    public SavedNote editNote(Actor actor, UUID segment, EditNote input) {
        study.lock(actor.id());
        var revision=study.noteRevision(actor.id(),segment).orElseThrow(StudyService::missing);
        version(revision,actor);
        long current=study.saved(actor.id(),segment).map(SavedNote::version).orElse(0L);
        if (input.version()!=current) throw new ApiException(HttpStatus.CONFLICT,"STALE_NOTE",
                "Ghi chú đã thay đổi ở nơi khác. Hãy tải lại trước khi chỉnh sửa.");
        return study.saveNote(actor.id(),segment,input.text().strip(),current);
    }

    private Room dictation(Actor actor, UUID id) {
        Room room=writable(actor,id);
        if (!"dictation".equals(room.mode())) throw invalid("Cần mở phòng nghe chép.");
        return room;
    }

    public Hint reveal(Actor actor, UUID id, Reveal input) {
        var room=dictation(actor,id);
        var hint=hint(find(catalog.segments(room.revision()),input.segmentId()),input.index());
        study.reveal(id,input);
        return hint;
    }

    public Note note(Actor actor, UUID id, Note input) {
        var room=writable(actor,id);
        find(catalog.segments(room.revision()),input.segmentId());
        long version=input.version()==null
                ? study.saved(actor.id(),input.segmentId()).map(SavedNote::version).orElse(0L) : input.version();
        var saved=editNote(actor,input.segmentId(),new EditNote(input.body(),version));
        return new Note(saved.segmentId(),saved.body(),saved.version());
    }

    public Result submit(Actor actor, UUID id, Submit input) {
        var room=dictation(actor,id);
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
