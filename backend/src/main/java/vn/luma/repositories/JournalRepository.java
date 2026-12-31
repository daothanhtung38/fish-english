package vn.luma.repositories;

import java.sql.*;
import java.time.Instant;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.luma.models.dtos.LearningModels.*;

@Repository
public class JournalRepository {
    private final JdbcTemplate db;
    public JournalRepository(JdbcTemplate db) { this.db=db; }

    private List<Contributor> authors() {
        return db.query("SELECT * FROM editorial_contributor ORDER BY duty DESC",
            (r,i)->new Contributor(r.getString("slug"),r.getString("name"),r.getString("duty"),r.getString("bio")));
    }

    private Article article(ResultSet r, boolean guest) throws SQLException {
        boolean locked=guest && r.getString("audience").equals("MEMBERS");
        Timestamp time=r.getTimestamp("published_at");
        return new Article(r.getString("slug"),r.getInt("revision"),r.getString("headline"),r.getString("category"),
            r.getString("author"),locked?"":r.getString("body"),r.getString("audience"),r.getString("state"),
            time==null?null:time.toInstant(),locked);
    }

    public Journal journal(boolean guest) {
        // Choose the latest effective revision before checking visibility. Withdrawing it must not revive an old copy.
        var articles=db.query("""
            SELECT a.* FROM editorial_article a JOIN (
                SELECT slug,MAX(revision) AS live FROM editorial_article
                WHERE state IN ('RELEASED','WITHDRAWN') AND published_at<=CURRENT_TIMESTAMP GROUP BY slug
            ) p ON a.slug=p.slug AND a.revision=p.live
            WHERE a.state='RELEASED' ORDER BY a.published_at DESC,a.slug
            """,(r,i)->article(r,guest));
        var faq=db.query("SELECT * FROM editorial_faq ORDER BY seq",
            (r,i)->new Faq(r.getString("question"),r.getString("answer")));
        return new Journal(articles,authors(),faq);
    }

    public Desk desk() {
        var articles=db.query("SELECT * FROM editorial_article ORDER BY slug,revision DESC",(r,i)->article(r,false));
        var history=db.query("""
            SELECT a.*,l.display_name FROM editorial_audit a JOIN learner l ON l.id=a.actor_id
            ORDER BY a.created_at DESC LIMIT 100
            """,(r,i)->new Audit(r.getString("target"),r.getInt("revision"),r.getString("action"),
                r.getString("display_name"),r.getTimestamp("created_at").toInstant()));
        return new Desk(articles,authors(),history);
    }

    public List<Article> lock(String slug) {
        return db.query("SELECT * FROM editorial_article WHERE slug=? ORDER BY revision DESC FOR UPDATE",
            (r,i)->article(r,false),slug);
    }

    public boolean authorExists(String slug) {
        return db.queryForObject("SELECT count(*) FROM editorial_contributor WHERE slug=?",Integer.class,slug)>0;
    }

    public void draft(Draft d,UUID actor) {
        db.update("""
            INSERT INTO editorial_article(slug,revision,headline,category,author,body,audience,state,creator)
            VALUES(?,?,?,?,?,?,?,'DRAFT',?)
            """,d.slug(),d.baseRevision()+1,d.headline().strip(),d.category().strip(),d.author(),
            d.body().strip(),d.audience(),actor);
    }

    public void transition(Article a,String state,Instant time) {
        db.update("UPDATE editorial_article SET state=?,published_at=? WHERE slug=? AND revision=?",
            state,time==null?null:Timestamp.from(time),a.slug(),a.revision());
    }

    public boolean updateChannel(String slug,ChannelForm form) {
        return db.update("""
            UPDATE reading_channel SET title=?,summary=?,youtube_handle=?,version=version+1
            WHERE slug=? AND version=?
            """,form.title().strip(),form.summary().strip(),form.youtube(),slug,form.version())==1;
    }

    public boolean withdraw(String id) {
        return db.update("""
            UPDATE reading_edition SET withdrawn_at=CURRENT_TIMESTAMP WHERE id=? AND withdrawn_at IS NULL
            """,id)>0;
    }

    public void log(UUID actor,String target,int revision,String action) {
        db.update("INSERT INTO editorial_audit(id,target,revision,action,actor_id) VALUES(?,?,?,?,?)",
                UUID.randomUUID(),target,revision,action,actor);
    }
}
