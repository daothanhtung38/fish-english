package vn.luma.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import vn.luma.models.dtos.CatalogModels.*;

/** Maps catalog result sets and revision data without database or business logic. */
public final class CatalogMapper {
    private CatalogMapper() {}

    public static UUID uuid(ResultSet row, String column) throws SQLException {
        return row.getObject(column, UUID.class);
    }

    public static List<String> modes(boolean dictation, boolean shadowing) {
        List<String> result = new ArrayList<>();
        if (dictation) result.add("dictation");
        if (shadowing) result.add("shadowing");
        return result;
    }

    public static Card card(ResultSet row, boolean staff, List<String> topics) throws SQLException {
        return new Card(
                uuid(row, "id"), row.getString("slug"), uuid(row, "revision_id"),
                row.getString("title"), row.getString("summary"), row.getString("cefr"),
                row.getString("tier"), row.getString("cover_url"), row.getInt("duration_ms"),
                row.getInt("segment_count"), modes(row.getBoolean("dictation"), row.getBoolean("shadowing")),
                !staff && "PLUS".equals(row.getString("tier")), topics);
    }

    public static Taxon taxon(ResultSet row, long lessonCount) throws SQLException {
        return new Taxon(uuid(row, "id"), row.getString("slug"), row.getString("title"),
                row.getString("description"), lessonCount);
    }

    public static MediaInput media(ResultSet row) throws SQLException {
        return new MediaInput(row.getString("kind"), row.getString("url"),
                row.getInt("duration_ms"), row.getString("source_note"));
    }

    public static Segment segment(ResultSet row) throws SQLException {
        return new Segment(uuid(row, "id"), row.getInt("seq"), row.getInt("start_ms"),
                row.getInt("end_ms"), row.getString("text_en"), row.getString("vi"), row.getString("speaker"));
    }

    public static SegmentInput segmentInput(Segment segment) {
        return new SegmentInput(segment.startMs(), segment.endMs(), segment.textEn(),
                segment.translationVi(), segment.speaker());
    }

    public static EditorRow editorRow(ResultSet row) throws SQLException {
        return new EditorRow(uuid(row, "id"), row.getString("slug"), row.getString("title"),
                row.getString("cefr"), row.getString("tier"), row.getBoolean("archived"),
                uuid(row, "published_revision_id"), uuid(row, "draft_id"),
                row.getLong("version"), row.getInt("revision_no"));
    }

    public static EditorDetail editorDetail(
            ResultSet row, List<String> topics, List<String> tags,
            MediaInput media, List<Segment> segments) throws SQLException {
        DraftInput draft = new DraftInput(
                row.getString("slug"), row.getString("title"), row.getString("summary"),
                row.getString("cefr"), row.getString("tier"), row.getString("cover_url"),
                modes(row.getBoolean("dictation"), row.getBoolean("shadowing")), topics, tags,
                media, segments.stream().map(CatalogMapper::segmentInput).toList(), row.getLong("version"));
        return new EditorDetail(uuid(row, "lesson_id"), row.getString("slug"), uuid(row, "id"),
                row.getInt("revision_no"), row.getString("status"), row.getBoolean("archived"),
                row.getLong("lesson_version"), draft);
    }
}
