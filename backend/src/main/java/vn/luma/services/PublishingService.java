package vn.luma.services;

import java.time.Instant;
import java.util.*;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.HtmlUtils;
import vn.luma.models.dtos.LearningModels.*;
import vn.luma.repositories.JournalRepository;
import static vn.luma.services.LearningService.*;

@Service
@Transactional(readOnly=true)
public class PublishingService {
    private final JournalRepository repo;
    public PublishingService(JournalRepository repo) { this.repo=repo; }

    public Journal journal(boolean guest) { return repo.journal(guest); }

    public Desk desk() { return repo.desk(); }

    @Transactional
    public Desk draft(UUID actor,Draft d) {
        var rows=repo.lock(d.slug());
        if (Set.of("category","blog").contains(d.slug()) || !repo.authorExists(d.author()))
            throw invalid("Đường dẫn hoặc tác giả không hợp lệ.");
        if ((rows.isEmpty()?0:rows.getFirst().revision())!=d.baseRevision()) throw conflict();
        try {
            repo.draft(d,actor);
        } catch (DuplicateKeyException ex) {
            throw conflict();
        }
        repo.log(actor,d.slug(),d.baseRevision()+1,"DRAFT");
        return repo.desk();
    }

    @Transactional
    public Desk decide(UUID actor,String slug,int revision,Decision d) {
        var rows=repo.lock(slug);
        var row=rows.stream().filter(a->a.revision()==revision).findFirst().orElseThrow(LearningService::missing);
        if (row!=rows.getFirst() && !d.action().equals("WITHDRAW")) throw conflict();
        String state=switch(row.state()+"/"+d.action()) {
            case "DRAFT/SUBMIT" -> "REVIEW";
            case "REVIEW/REJECT" -> "DRAFT";
            case "REVIEW/APPROVE" -> "APPROVED";
            case "APPROVED/PUBLISH" -> "RELEASED";
            case "RELEASED/WITHDRAW" -> "WITHDRAWN";
            default -> throw conflict();
        };
        Instant release=row.publishedAt();
        if (state.equals("RELEASED")) release=d.publishedAt()==null?Instant.now():d.publishedAt();
        if (state.equals("WITHDRAWN") && release.isAfter(Instant.now())) release=null;
        repo.transition(row,state,release);
        repo.log(actor,slug,revision,d.action());
        return repo.desk();
    }

    @Transactional
    public void updateChannel(UUID actor,String slug,ChannelForm form) {
        if (!repo.updateChannel(slug,form)) throw conflict();
        repo.log(actor,"channel/"+slug,form.version()+1,"CHANNEL");
    }

    @Transactional
    public void withdraw(UUID actor,String id) {
        if (!repo.withdraw(id)) throw missing();
        repo.log(actor,id,0,"HIDE_EDITION");
    }

    // Render only the public view even if the browser sent a session cookie.
    public String html(String slug) {
        var items=repo.journal(true).articles();
        var out=new StringBuilder("<article lang=\"vi\">");
        if ("blog".equals(slug) || "category".equals(slug)) {
            out.append("<h1>Góc học tiếng Anh</h1>");
            for (var a:items) if (!a.locked()) out.append("<p><a href=\"/blog/").append(HtmlUtils.htmlEscape(a.slug()))
                .append("\">").append(HtmlUtils.htmlEscape(a.headline())).append("</a></p>");
        } else {
            items.stream().filter(a->a.slug().equals(slug) && !a.locked()).findFirst().ifPresent(a->{
                out.append("<h1>").append(HtmlUtils.htmlEscape(a.headline())).append("</h1>");
                for (String line:a.body().split("\\R+"))
                    out.append("<p>").append(HtmlUtils.htmlEscape(line)).append("</p>");
            });
        }
        return out.append("</article>").toString();
    }
}
