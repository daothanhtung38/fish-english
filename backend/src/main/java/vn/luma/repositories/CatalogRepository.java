package vn.luma.repositories;

import vn.luma.models.global.Page;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.luma.mapper.CatalogMapper;
import vn.luma.models.dtos.CatalogModels.*;
import static vn.luma.mapper.CatalogMapper.uuid;

/** Parameterized SQL and persistence for versioned lesson content. */
@Repository
public class CatalogRepository {
    private static final String CARD_FROM = """
             FROM catalog_lesson l
             JOIN catalog_revision r ON r.id=l.published_revision_id
             JOIN catalog_media m ON m.id=r.media_id
            """;
    private static final String CARD_FIELDS = """
            SELECT l.id,l.slug,r.id revision_id,r.title,r.summary,r.cefr,r.tier,
                   r.cover_url,m.duration_ms,r.dictation,r.shadowing,
                   (SELECT count(*) FROM catalog_segment s WHERE s.revision_id=r.id) segment_count
            """;
    private final JdbcTemplate db;

    public CatalogRepository(JdbcTemplate db) {
        this.db = db;
    }

    private static OffsetDateTime now() {
        return OffsetDateTime.now(ZoneOffset.UTC);
    }

    private static String text(String value) {
        return value == null ? "" : value.strip();
    }

    private static String taxonomyKind(String kind) {
        if (!Set.of("topic", "tag").contains(kind)) {
            throw new IllegalArgumentException("Unsupported catalog taxonomy: " + kind);
        }
        return kind;
    }

    private Card card(ResultSet row, boolean staff) throws SQLException {
        return CatalogMapper.card(row, staff, slugs(uuid(row, "revision_id"), "topic"));
    }

    public Page<Card> findPage(
            String q, String level, String topic, String tag, String mode, String tier,
            String sort, int cursor, int limit, String duration, List<UUID> selected, boolean staff) {
        String order = switch (sort) {
            case "newest" -> "r.published_at DESC,l.id";
            case "shortest" -> "m.duration_ms,l.id";
            case "title" -> "r.title,l.id";
            default -> throw new IllegalArgumentException("Unsupported catalog sort");
        };
        StringBuilder where = new StringBuilder(" WHERE l.archived=FALSE AND r.status='PUBLISHED'");
        List<Object> args = new ArrayList<>();
        if (!q.isBlank()) {
            where.append(" AND (lower(r.title) LIKE ? ESCAPE '!' OR lower(r.summary) LIKE ? ESCAPE '!')");
            String needle = "%" + q.strip().toLowerCase(Locale.ROOT)
                    .replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
            args.add(needle);
            args.add(needle);
        }
        if (!level.isBlank()) {
            where.append(" AND r.cefr=?");
            args.add(level);
        }
        if (!tier.isBlank()) {
            where.append(" AND r.tier=?");
            args.add(tier);
        }
        if (!topic.isBlank()) {
            where.append("""
                     AND EXISTS (SELECT 1 FROM catalog_revision_topic x
                        JOIN catalog_topic t ON t.id=x.topic_id WHERE x.revision_id=r.id AND t.slug=?)
                    """);
            args.add(topic);
        }
        if (!tag.isBlank()) {
            where.append("""
                     AND EXISTS (SELECT 1 FROM catalog_revision_tag x
                        JOIN catalog_tag t ON t.id=x.tag_id WHERE x.revision_id=r.id AND t.slug=?)
                    """);
            args.add(tag);
        }
        if (!mode.isBlank()) {
            where.append(mode.equals("dictation") ? " AND r.dictation=TRUE" : " AND r.shadowing=TRUE");
        }
        switch (duration) {
            case "under-5" -> where.append(" AND m.duration_ms<300000");
            case "5-10" -> where.append(" AND m.duration_ms>=300000 AND m.duration_ms<600000");
            case "over-10" -> where.append(" AND m.duration_ms>=600000");
            default -> { }
        }
        if (!selected.isEmpty()) {
            where.append(" AND l.id IN (").append(String.join(",", Collections.nCopies(selected.size(), "?"))).append(")");
            args.addAll(selected);
        }

        long total = db.queryForObject("SELECT count(*)" + CARD_FROM + where, Long.class, args.toArray());
        List<Object> pageArgs = new ArrayList<>(args);
        pageArgs.add(limit);
        pageArgs.add(cursor);
        List<Card> items = db.query(CARD_FIELDS + CARD_FROM + where + " ORDER BY " + order + " LIMIT ? OFFSET ?",
                (row, index) -> card(row, staff), pageArgs.toArray());
        boolean more = cursor + items.size() < total;
        return new Page<>(items, more ? String.valueOf(cursor + limit) : null, more, total);
    }

    public List<Taxon> taxonomy(String kind) {
        String join = taxonomyKind(kind);
        return db.query("""
                SELECT t.*,(SELECT count(*) FROM catalog_revision_%1$s x
                    JOIN catalog_lesson l ON l.published_revision_id=x.revision_id
                    WHERE x.%1$s_id=t.id AND l.archived=FALSE) lesson_count
                FROM catalog_%1$s t ORDER BY t.title
                """.formatted(join), (row, index) -> CatalogMapper.taxon(row, row.getLong("lesson_count")));
    }

    public Taxon insertTaxon(String kind, TaxonInput input) {
        UUID id = UUID.randomUUID();
        db.update("INSERT INTO catalog_" + taxonomyKind(kind) + "(id,slug,title,description) VALUES(?,?,?,?)",
                id, input.slug(), input.title().strip(), text(input.description()));
        return new Taxon(id, input.slug(), input.title().strip(), text(input.description()), 0);
    }

    public boolean containsTaxon(String kind, String slug) {
        return db.queryForObject("SELECT count(*) FROM catalog_" + taxonomyKind(kind) + " WHERE slug=?",
                Integer.class, slug) > 0;
    }

    public List<String> slugs(UUID revision, String kind) {
        return db.queryForList("""
                SELECT t.slug FROM catalog_%1$s t JOIN catalog_revision_%1$s x ON x.%1$s_id=t.id
                WHERE x.revision_id=? ORDER BY t.slug
                """.formatted(taxonomyKind(kind)), String.class, revision);
    }

    public List<Taxon> related(UUID revision, String kind) {
        return db.query("""
                SELECT t.* FROM catalog_%1$s t JOIN catalog_revision_%1$s x ON x.%1$s_id=t.id
                WHERE x.revision_id=? ORDER BY t.title
                """.formatted(taxonomyKind(kind)), (row, index) -> CatalogMapper.taxon(row, 0), revision);
    }

    public List<Segment> segments(UUID revision) {
        return db.query("""
                SELECT s.*,coalesce(t.body,'') vi FROM catalog_segment s
                LEFT JOIN catalog_translation t ON t.segment_id=s.id AND t.locale='vi'
                WHERE s.revision_id=? ORDER BY s.seq
                """, (row, index) -> CatalogMapper.segment(row), revision);
    }

    public MediaInput media(UUID revision) {
        return db.queryForObject("""
                SELECT m.* FROM catalog_media m JOIN catalog_revision r ON r.media_id=m.id WHERE r.id=?
                """, (row, index) -> CatalogMapper.media(row), revision);
    }

    public Optional<Card> findPublishedCard(String slug, boolean staff) {
        return db.query(CARD_FIELDS + CARD_FROM + " WHERE l.slug=? AND l.archived=FALSE AND r.status='PUBLISHED'",
                (row, index) -> card(row, staff), slug).stream().findFirst();
    }

    public int revisionNo(UUID revision) {
        return db.queryForObject("SELECT revision_no FROM catalog_revision WHERE id=?", Integer.class, revision);
    }

    public boolean canReadLocalMedia(String url, boolean staff) {
        String access = staff ? "" : " AND l.published_revision_id=r.id AND r.status='PUBLISHED' AND r.tier='FREE'";
        return db.queryForObject("""
                SELECT count(*) FROM catalog_media m JOIN catalog_revision r ON r.media_id=m.id
                JOIN catalog_lesson l ON l.id=r.lesson_id WHERE m.url=? AND l.archived=FALSE
                """ + access, Integer.class, url) > 0;
    }

    public boolean existsBySlug(String slug) {
        return db.queryForObject("SELECT count(*) FROM catalog_lesson WHERE slug=?", Integer.class, slug) > 0;
    }

    public UUID insertLesson(String slug, UUID actor) {
        UUID lesson = UUID.randomUUID();
        db.update("""
                INSERT INTO catalog_lesson(id,slug,created_by,created_at,archived,version)
                VALUES(?,?,?,?,FALSE,0)
                """, lesson, slug, actor, now());
        return lesson;
    }

    private void assignments(UUID revision, List<String> values, String kind) {
        String join = taxonomyKind(kind);
        db.update("DELETE FROM catalog_revision_" + join + " WHERE revision_id=?", revision);
        for (String slug : new LinkedHashSet<>(values)) {
            UUID id = db.queryForObject("SELECT id FROM catalog_" + join + " WHERE slug=?", UUID.class, slug);
            db.update("INSERT INTO catalog_revision_" + join + "(revision_id," + join + "_id) VALUES(?,?)",
                    revision, id);
        }
    }

    private void replaceChildren(UUID revision, DraftInput input) {
        assignments(revision, input.topicSlugs(), "topic");
        assignments(revision, input.tagSlugs(), "tag");
        db.update("DELETE FROM catalog_segment WHERE revision_id=?", revision);
        int seq = 0;
        for (SegmentInput segment : input.segments()) {
            UUID id = UUID.randomUUID();
            db.update("""
                    INSERT INTO catalog_segment(id,revision_id,seq,start_ms,end_ms,text_en,speaker)
                    VALUES(?,?,?,?,?,?,?)
                    """, id, revision, ++seq, segment.startMs(), segment.endMs(),
                    segment.textEn().strip(), text(segment.speaker()));
            if (!text(segment.translationVi()).isEmpty()) {
                db.update("INSERT INTO catalog_translation(segment_id,locale,body) VALUES(?,'vi',?)",
                        id, segment.translationVi().strip());
            }
        }
    }

    public UUID insertRevision(UUID lesson, int number, DraftInput input) {
        UUID media = UUID.randomUUID();
        UUID revision = UUID.randomUUID();
        db.update("INSERT INTO catalog_media(id,kind,url,duration_ms,source_note) VALUES(?,?,?,?,?)",
                media, input.media().kind(), input.media().url().strip(),
                input.media().durationMs(), input.media().sourceNote().strip());
        db.update("""
                INSERT INTO catalog_revision(id,lesson_id,revision_no,title,summary,cefr,tier,
                    cover_url,media_id,dictation,shadowing,status,draft_slot,version,created_at)
                VALUES(?,?,?,?,?,?,?,?,?,?,?,'DRAFT',1,0,?)
                """, revision, lesson, number, input.title().strip(), input.summary().strip(),
                input.cefr(), input.tier(), input.coverUrl().strip(), media,
                input.modes().contains("dictation"), input.modes().contains("shadowing"), now());
        replaceChildren(revision, input);
        return revision;
    }

    public List<EditorRow> editorLessons() {
        return db.query("""
                SELECT l.*,r.title,r.cefr,r.tier,r.revision_no,
                    (SELECT d.id FROM catalog_revision d WHERE d.lesson_id=l.id AND d.status='DRAFT') draft_id
                FROM catalog_lesson l JOIN catalog_revision r ON r.lesson_id=l.id
                    AND r.revision_no=(SELECT max(x.revision_no) FROM catalog_revision x WHERE x.lesson_id=l.id)
                ORDER BY l.created_at DESC,l.id
                """, (row, index) -> CatalogMapper.editorRow(row));
    }

    public Optional<EditorDetail> findRevision(UUID revision) {
        return db.query("""
                SELECT r.*,l.slug,l.archived,l.version lesson_version
                FROM catalog_revision r JOIN catalog_lesson l ON l.id=r.lesson_id WHERE r.id=?
                """, (row, index) -> CatalogMapper.editorDetail(row, slugs(revision, "topic"),
                slugs(revision, "tag"), media(revision), segments(revision)), revision).stream().findFirst();
    }

    public boolean lockLesson(UUID lesson) {
        return !db.queryForList("SELECT id FROM catalog_lesson WHERE id=? FOR UPDATE", UUID.class, lesson).isEmpty();
    }

    public boolean updateDraft(UUID revision, DraftInput input) {
        int changed = db.update("""
                UPDATE catalog_revision SET title=?,summary=?,cefr=?,tier=?,cover_url=?,
                    dictation=?,shadowing=?,version=version+1 WHERE id=? AND status='DRAFT' AND version=?
                """, input.title().strip(), input.summary().strip(), input.cefr(), input.tier(),
                input.coverUrl().strip(), input.modes().contains("dictation"),
                input.modes().contains("shadowing"), revision, input.version());
        if (changed != 1) return false;
        db.update("""
                UPDATE catalog_media SET kind=?,url=?,duration_ms=?,source_note=?
                WHERE id=(SELECT media_id FROM catalog_revision WHERE id=?)
                """, input.media().kind(), input.media().url().strip(), input.media().durationMs(),
                input.media().sourceNote().strip(), revision);
        replaceChildren(revision, input);
        return true;
    }

    public boolean publishRevision(UUID revision, long version) {
        return db.update("""
                UPDATE catalog_revision SET status='PUBLISHED',draft_slot=NULL,published_at=?,version=version+1
                WHERE id=? AND status='DRAFT' AND version=?
                """, now(), revision, version) == 1;
    }

    public void setPublishedRevision(UUID lesson, UUID revision) {
        db.update("UPDATE catalog_lesson SET published_revision_id=?,version=version+1 WHERE id=?", revision, lesson);
    }

    public Optional<UUID> activePublishedRevision(UUID lesson) {
        return db.queryForList("SELECT published_revision_id FROM catalog_lesson WHERE id=? AND archived=FALSE",
                UUID.class, lesson).stream().filter(Objects::nonNull).findFirst();
    }

    public boolean hasDraft(UUID lesson) {
        return db.queryForObject("SELECT count(*) FROM catalog_revision WHERE lesson_id=? AND status='DRAFT'",
                Integer.class, lesson) > 0;
    }

    public int nextRevisionNo(UUID lesson) {
        return db.queryForObject("SELECT max(revision_no)+1 FROM catalog_revision WHERE lesson_id=?",
                Integer.class, lesson);
    }

    public boolean setArchived(UUID lesson, long version, boolean archived) {
        return db.update("UPDATE catalog_lesson SET archived=?,version=version+1 WHERE id=? AND version=?",
                archived, lesson, version) == 1;
    }
}
