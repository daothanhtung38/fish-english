package vn.luma.services;

import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.luma.repositories.StudyRepository;
import vn.luma.repositories.WritingRepository;
import vn.luma.models.dtos.AssessmentModels.*;
import static vn.luma.services.LearningService.*;

@Service
@Transactional(readOnly=true)
public class WritingService {
    private final StudyRepository owners;
    private final WritingRepository repo;

    public WritingService(StudyRepository owners,WritingRepository repo) {
        this.owners=owners;
        this.repo=repo;
    }

    public List<WritingPrompt> prompts(UUID user,Map<String,String> filters) {
        return repo.prompts(user).stream().filter(p->{
            var values=Map.of("mode",p.mode(),"level",p.level(),"sourceLocale",p.sourceLocale(),
                "topic",p.topic(),"taskType",p.taskType(),"band",p.band());
            return values.entrySet().stream().allMatch(e->filters.getOrDefault(e.getKey(),"").isBlank()
                || e.getValue().equalsIgnoreCase(filters.get(e.getKey())));
        }).toList();
    }

    public WritingPrompt prompt(UUID user,String id) {
        return repo.prompts(user).stream().filter(p->p.id().equals(id)).findFirst().orElseThrow(LearningService::missing);
    }

    @Transactional
    public WritingPrompt create(UUID user,CustomPrompt p) { return prompt(user,repo.insert(user,p)); }

    public List<DraftVersion> history(UUID user,String id) {
        prompt(user,id);
        return repo.history(user,id);
    }

    @Transactional
    public DraftVersion save(UUID user,String id,DraftChange input) {
        owners.lock(user);
        var p=prompt(user,id);
        if (p.parts().stream().noneMatch(s->s.id().equals(input.sectionId()))) throw invalid("Phần viết không tồn tại.");
        var rows=repo.history(user,id);
        var current=rows.isEmpty()?null:rows.getFirst();
        if ((current==null?0:current.revision())!=input.baseRevision()) throw conflict();
        if (current!=null && current.body().equals(input.body()) && current.sectionId().equals(input.sectionId())) return current;
        repo.save(user,id,input);
        return repo.history(user,id).getFirst();
    }

    @Transactional
    public String freeze(UUID user,UUID id,SubmitWriting input) {
        var p=prompt(user,input.promptId());
        var draft=repo.history(user,p.id()).stream().filter(d->d.revision()==input.draftRevision())
            .findFirst().orElseThrow(LearningService::conflict);
        if (draft.body().isBlank()) throw invalid("Hãy viết câu trả lời trước khi nộp.");
        if (input.parentId()!=null && repo.snapshot(user,input.parentId()).filter(s->s.promptId().equals(p.id())).isEmpty())
            throw invalid("Bài nộp gốc không hợp lệ.");
        if (!Set.of("1","2").containsAll(input.hintIds()) || new HashSet<>(input.hintIds()).size()!=input.hintIds().size())
            throw invalid("Gợi ý không hợp lệ.");
        repo.submit(id,user,input,draft);
        return p.rubricVersion();
    }
}
