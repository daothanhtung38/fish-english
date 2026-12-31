package vn.luma.services;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;
import vn.luma.models.dtos.AssessmentModels.*;
import vn.luma.models.dtos.CatalogModels.SegmentInput;
import vn.luma.repositories.CatalogRepository;
import static vn.luma.services.LearningService.*;

interface SubtitleAdapter {
    List<SegmentInput> align(String transcript);
}

@Service
class LineSubtitleAdapter implements SubtitleAdapter {
    public List<SegmentInput> align(String transcript) {
        var lines=new ArrayList<SegmentInput>();
        int start=0;
        for(String line:transcript.lines().map(String::strip).filter(l->!l.isEmpty()).toList()){
            String[] pair=line.split("\\|",2);
            int end=start+Math.max(1500,pair[0].strip().split("\\s+").length*450);
            lines.add(new SegmentInput(start,end,pair[0].strip(),pair.length>1?pair[1].strip():"",""));
            start=end;
        }
        return lines;
    }
}

@Service
public class ImportService {
    private final JdbcTemplate db;
    private final CatalogService catalog;
    private final CatalogRepository sources;
    private final SubtitleAdapter adapter;
    private final JsonMapper json;

    public ImportService(JdbcTemplate db,CatalogService catalog,CatalogRepository sources,SubtitleAdapter adapter,JsonMapper json) {
        this.db=db;
        this.catalog=catalog;
        this.sources=sources;
        this.adapter=adapter;
        this.json=json;
    }

    void prepare(UUID user,UUID id,SubmitImport input) {
        if(!input.consent())throw invalid("Vui lòng xác nhận quyền sử dụng nguồn.");
        UUID revision=null;
        String source=input.sourceRef();
        if(source.matches("youtube:[a-zA-Z0-9_-]{11}")){
            if(input.transcript().isBlank())throw invalid("Hãy dán phụ đề bạn được phép sử dụng.");
        }else{
            if(!source.matches("[a-z0-9-]{1,120}") || !input.transcript().isBlank())throw invalid("Nguồn không hợp lệ.");
            var detail=catalog.detail(source,false);
            if(detail.lesson().locked() || !"PRIVATE".equals(input.visibility()))
                throw invalid("Chỉ có thể dùng bài miễn phí trong thư viện để tự học riêng tư.");
            revision=detail.lesson().revisionId();
        }
        db.update("""
            INSERT INTO lesson_import(id,learner_id,source_ref,revision_id,title,visibility,transcript,consent_at)
            VALUES(?,?,?,?,?,?,?,CURRENT_TIMESTAMP)
            """,id,user,source,revision,input.title().strip(),input.visibility(),input.transcript());
    }

    private void check(List<SegmentInput> segments,int duration) {
        if(segments.isEmpty() || segments.size()>300)throw invalid("Cần từ 1 đến 300 câu.");
        int last=0;
        for(var s:segments){
            if(s.startMs()<last || s.endMs()<=s.startMs() || s.endMs()>(duration==0?14400000:duration)
                || s.textEn().isBlank() || s.textEn().length()>3000 || s.translationVi()==null
                || s.translationVi().length()>3000 || s.speaker()==null || s.speaker().length()>100)
                throw invalid("Kiểm tra nội dung và mốc thời gian. Các câu phải đúng thứ tự và không chồng nhau.");
            last=s.endMs();
        }
    }

    // The preview is committed by the worker only while it still owns this job's lease.
    String process(UUID user,UUID id) {
        return db.queryForObject("SELECT revision_id,transcript FROM lesson_import WHERE id=? AND learner_id=?",(r,i)->{
            UUID rev=r.getObject(1,UUID.class);
            var parts=rev==null?adapter.align(r.getString(2)):sources.segments(rev).stream().map(s->
                new SegmentInput(s.startMs(),s.endMs(),s.textEn(),Objects.toString(s.translationVi(),""),
                    Objects.toString(s.speaker(),""))).toList();
            check(parts,rev==null?0:sources.media(rev).durationMs());
            return json.writeValueAsString(parts);
        },id,user);
    }

    private static final String ACCESS="""
        FROM lesson_import l JOIN learning_job j ON l.id=j.import_id
        WHERE j.state='SUCCEEDED' AND (l.learner_id=? OR (l.visibility='COMMUNITY' AND l.published_at IS NOT NULL))
        """;

    public List<ImportedLesson> list(UUID user){
        return db.query("SELECT l.id,l.title,l.source_ref,l.visibility,l.version,l.published_at,l.learner_id "+ACCESS+
            " ORDER BY j.created_at DESC LIMIT 100",(r,i)->new ImportedLesson(r.getObject(1,UUID.class),
            r.getString(2),r.getString(3),r.getString(4),r.getInt(5),r.getTimestamp(6)!=null,
            user.equals(r.getObject(7,UUID.class)),null,0,List.of()),user);
    }

    public ImportedLesson get(UUID user,UUID id){
        return db.query("SELECT l.*,j.result_data "+ACCESS+" AND l.id=?",(r,i)->{
            UUID rev=r.getObject("revision_id",UUID.class);
            var media=rev==null?null:sources.media(rev);
            if(rev!=null && !rev.equals(catalog.detail(r.getString("source_ref"),false).lesson().revisionId()))throw missing();
            String raw=Objects.requireNonNullElse(r.getString("subtitles"),r.getString("result_data"));
            return new ImportedLesson(id,r.getString("title"),r.getString("source_ref"),r.getString("visibility"),
                r.getInt("version"),r.getTimestamp("published_at")!=null,user.equals(r.getObject("learner_id",UUID.class)),
                media==null?null:media.url(),media==null?0:media.durationMs(),List.of(json.readValue(raw,SegmentInput[].class)));
        },user,id).stream().findFirst().orElseThrow(LearningService::missing);
    }

    @Transactional
    public ImportedLesson publish(UUID user,UUID id,PublishImport change) {
        var lesson=get(user,id);
        if(!lesson.owner())throw missing();
        check(change.segments(),lesson.durationMs());
        if(db.update("""
            UPDATE lesson_import SET subtitles=?,version=version+1,published_at=CURRENT_TIMESTAMP
            WHERE id=? AND learner_id=? AND version=?
            """,json.writeValueAsString(change.segments()),id,user,change.version())!=1)throw conflict();
        return get(user,id);
    }
}
