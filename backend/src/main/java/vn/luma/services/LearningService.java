package vn.luma.services;

import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.luma.exceptions.ApiException;
import vn.luma.models.dtos.LearningModels.*;
import vn.luma.repositories.LearningRepository;
import vn.luma.repositories.StudyRepository;

@Service
@Transactional(readOnly=true)
public class LearningService {
    private final LearningRepository repo;
    private final StudyRepository owners;
    private final CatalogService catalog;

    public LearningService(LearningRepository repo, StudyRepository owners, CatalogService catalog) {
        this.repo=repo;
        this.owners=owners;
        this.catalog=catalog;
    }

    static ApiException missing() {
        return new ApiException(HttpStatus.NOT_FOUND,"LEARNING_NOT_FOUND","Không tìm thấy học liệu này.");
    }
    static ApiException conflict() {
        return new ApiException(HttpStatus.CONFLICT,"STALE_CONTENT","Dữ liệu đã thay đổi. Hãy tải lại trước khi tiếp tục.");
    }
    static ApiException invalid(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST,"INVALID_CONTENT",message);
    }

    public List<Point> points(UUID user) { return repo.points(user); }

    public Grammar grammar(UUID user,String slug) {
        var points=repo.points(user);
        var point=points.stream().filter(p->p.slug().equals(slug)).findFirst().orElseThrow(LearningService::missing);
        return repo.grammar(user,point,points);
    }

    @Transactional
    public Receipt check(UUID user,String id,Answer answer) {
        owners.lock(user);
        var prior=repo.prior(user,answer.clientKey());
        if (prior.isPresent()) {
            var result=prior.get();
            if (!result.id().equals(id) || !result.answer().equals(answer.response())) throw conflict();
            return result.receipt();
        }
        var key=repo.key(id).orElseThrow(LearningService::missing);
        if (key.edition()!=null) edition(user,key.edition());
        String value=answer.response().strip();
        boolean correct;
        if ("FILL".equals(key.kind())) {
            correct=key.accepted().equalsIgnoreCase(value);
        } else {
            var ids=Arrays.asList(value.split(",",-1));
            int count="ORDER".equals(key.kind())?key.options().size():1;
            if (ids.size()!=count || new HashSet<>(ids).size()!=count ||
                    !key.options().stream().map(Option::id).toList().containsAll(ids))
                throw invalid("Đáp án không thuộc câu hỏi.");
            correct=key.accepted().equals(value);
        }
        return repo.record(user,id,answer,key,correct);
    }

    public CollectionData library(UUID user) { return repo.library(user); }

    private Edition edition(UUID user,String id) {
        return repo.editions(user).stream().filter(e->e.id().equals(id)).findFirst().orElseThrow(LearningService::missing);
    }

    public Reader reader(UUID user,String slug,String requested) {
        var work=repo.editions(user).stream().filter(e->e.slug().equals(slug))
            .filter(e->requested==null ? !e.withdrawn() : e.id().equals(requested))
            .findFirst().orElseThrow(LearningService::missing);
        return new Reader(work,repo.paragraphs(work.id()),repo.questions(user,null,work.id()));
    }

    public String audio(UUID user,String id) {
        return repo.audio(edition(user,id).id());
    }

    @Transactional
    public Bookmark mark(UUID user,String id,Bookmark input) {
        owners.lock(user);
        var work=edition(user,id);
        long version=work.bookmark()==null?0:work.bookmark().version();
        if (input.version()!=version) throw conflict();
        var valid=repo.paragraphs(id).stream().anyMatch(p->p.id()==input.paragraphId()
            && input.positionMs()>=p.startMs() && (input.positionMs()<p.endMs()
            || (input.positionMs()==p.endMs() && p.endMs()==work.durationMs())));
        if (!valid) throw invalid("Vị trí nằm ngoài đoạn đã chọn.");
        var mark=new Bookmark(input.paragraphId(),input.positionMs(),version+1);
        repo.bookmark(user,id,mark);
        return mark;
    }

    public MySubtitles subtitles(UUID user,String slug) {
        var detail=catalog.detail(slug,false);
        if (detail.lesson().locked()) throw missing();
        return repo.subtitles(user,slug).orElseGet(()->new MySubtitles(detail.lesson().revisionId(),0L,
            detail.segments().stream().map(s->new vn.luma.models.dtos.CatalogModels.SegmentInput(
                s.startMs(),s.endMs(),s.textEn(),s.translationVi(),s.speaker())).toList()));
    }

    @Transactional
    public MySubtitles save(UUID user,String slug,MySubtitles input) {
        owners.lock(user);
        var detail=catalog.detail(slug,false);
        if (detail.lesson().locked()) throw missing();
        long version=repo.subtitles(user,slug).map(MySubtitles::version).orElse(0L);
        if (version!=input.version() || !detail.lesson().revisionId().equals(input.revisionId())) throw conflict();
        int last=0;
        for (var line:input.segments()) {
            if (line.startMs()<last || line.endMs()<=line.startMs() || line.endMs()>detail.media().durationMs())
                throw invalid("Các câu phải đúng thứ tự, không chồng lấn và nằm trong thời lượng bài.");
            last=line.endMs();
        }
        var data=new MySubtitles(input.revisionId(),version+1,input.segments());
        repo.save(user,slug,data);
        return data;
    }
}
