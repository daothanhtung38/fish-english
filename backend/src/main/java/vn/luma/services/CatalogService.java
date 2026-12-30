package vn.luma.services;

import vn.luma.models.global.Page;

import java.net.URI;
import java.util.*;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.luma.exceptions.ApiException;
import vn.luma.models.dtos.CatalogModels.*;
import vn.luma.repositories.CatalogRepository;

/** Catalog use cases, access rules and transaction boundaries. */
@Service
public class CatalogService {
    private final CatalogRepository repository;

    public CatalogService(CatalogRepository repository) {
        this.repository = repository;
    }

    private static ApiException bad(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, "CATALOG_VALIDATION", message);
    }

    private static ApiException missing() {
        return new ApiException(HttpStatus.NOT_FOUND, "LESSON_NOT_FOUND",
                "Không tìm thấy bài học hoặc bài chưa được xuất bản.");
    }

    private static ApiException conflict() {
        return new ApiException(HttpStatus.CONFLICT, "REVISION_CONFLICT",
                "Bản này đã thay đổi hoặc đã xuất bản. Hãy tải lại trước khi sửa.");
    }

    private static String text(String value) {
        return value == null ? "" : value.strip();
    }

    public void validateUrl(String value, boolean media) {
        if (value.isBlank()) return;
        try {
            URI uri = URI.create(value);
            if (value.startsWith(media ? "/media/" : "/assets/")
                    && !value.contains("..") && !value.contains("\\")
                    && !value.contains("?") && !value.contains("#")) return;
            if ("https".equalsIgnoreCase(uri.getScheme())
                    && uri.getHost() != null && uri.getUserInfo() == null) return;
        } catch (IllegalArgumentException ignored) {
            // All unsupported URL forms use the same validation response below.
        }
        throw bad(media ? "Nguồn nghe phải là URL HTTPS hoặc tệp /media/ hợp lệ."
                : "Ảnh bìa phải là URL HTTPS hoặc tệp /assets/ hợp lệ.");
    }

    @Transactional(readOnly = true)
    public Page<Card> lessons(
            String q, String level, String topic, String tag, String mode, String tier,
            String sort, int cursor, int limit, String duration, String ids, boolean staff) {
        if (q.length() > 100 || cursor < 0 || cursor > 1000000 || limit < 1 || limit > 24) {
            throw bad("Bộ lọc hoặc phân trang chưa hợp lệ.");
        }
        if (!level.isBlank() && !Set.of("A1", "A2", "B1", "B2", "C1", "C2").contains(level)) {
            throw bad("Trình độ chưa hợp lệ.");
        }
        if (!mode.isBlank() && !Set.of("dictation", "shadowing").contains(mode)) {
            throw bad("Chế độ học chưa hợp lệ.");
        }
        if (!tier.isBlank() && !Set.of("FREE", "PLUS").contains(tier)) {
            throw bad("Quyền học chưa hợp lệ.");
        }
        if (!Set.of("newest", "shortest", "title").contains(sort)) {
            throw bad("Thứ tự sắp xếp chưa hợp lệ.");
        }
        if (!duration.isBlank() && !Set.of("under-5", "5-10", "over-10").contains(duration)) {
            throw bad("Khoảng thời lượng chưa hợp lệ.");
        }
        List<UUID> selected = List.of();
        if (!ids.isBlank()) {
            String[] values = ids.split(",", -1);
            if (values.length > 50 || ids.length() > 1900) throw bad("Chọn tối đa 50 bài đã lưu.");
            try {
                selected = Arrays.stream(values).map(UUID::fromString).distinct().toList();
            } catch (IllegalArgumentException e) {
                throw bad("Danh sách bài đã lưu chưa hợp lệ.");
            }
        }
        return repository.findPage(q, level, topic, tag, mode, tier, sort, cursor, limit, duration, selected, staff);
    }

    @Transactional(readOnly = true)
    public List<Taxon> taxonomy(String kind) {
        return repository.taxonomy(kind);
    }

    @Transactional
    public Taxon createTaxon(String kind, TaxonInput input) {
        if (!Set.of("topic", "tag").contains(kind)) throw bad("Danh mục chưa hợp lệ.");
        return repository.insertTaxon(kind, input);
    }

    @Transactional(readOnly = true)
    public Detail detail(String slug, boolean staff) {
        Card card = repository.findPublishedCard(slug, staff).orElseThrow(CatalogService::missing);
        return new Detail(card, repository.revisionNo(card.revisionId()),
                card.locked() ? null : repository.media(card.revisionId()),
                card.locked() ? List.of() : repository.segments(card.revisionId()),
                repository.related(card.revisionId(), "topic"), repository.related(card.revisionId(), "tag"),
                card.locked() ? "Nội dung dành cho gói Study Plus. Gói học sẽ được mở ở giai đoạn thanh toán." : null);
    }

    @Transactional(readOnly = true)
    public boolean canReadLocalMedia(String url, boolean staff) {
        return repository.canReadLocalMedia(url, staff);
    }

    private void validateDraft(DraftInput input) {
        if (input.title().isBlank()) throw bad("Vui lòng nhập tiêu đề bài học.");
        validateUrl(input.coverUrl(), false);
        validateUrl(input.media().url(), true);
        validateAssignments(input.topicSlugs(), "topic");
        validateAssignments(input.tagSlugs(), "tag");
    }

    private void validateAssignments(List<String> slugs, String kind) {
        for (String slug : new LinkedHashSet<>(slugs)) {
            if (!repository.containsTaxon(kind, slug)) {
                throw bad("Không tìm thấy " + (kind.equals("topic") ? "chủ đề " : "thẻ ") + slug);
            }
        }
    }

    @Transactional
    public EditorDetail create(DraftInput input, UUID actor) {
        if (input.slug() == null || input.slug().isBlank()) throw bad("Vui lòng nhập đường dẫn bài học.");
        validateDraft(input);
        UUID lesson = repository.insertLesson(input.slug(), actor);
        return preview(repository.insertRevision(lesson, 1, input));
    }

    @Transactional(readOnly = true)
    public List<EditorRow> editorLessons() {
        return repository.editorLessons();
    }

    @Transactional(readOnly = true)
    public EditorDetail preview(UUID revision) {
        return repository.findRevision(revision).orElseThrow(CatalogService::missing);
    }

    private void lockLesson(UUID lesson) {
        if (!repository.lockLesson(lesson)) throw missing();
    }

    @Transactional
    public EditorDetail update(UUID revision, DraftInput input) {
        EditorDetail before = preview(revision);
        lockLesson(before.lessonId());
        before = preview(revision);
        validateDraft(input);
        if (before.archived()) throw bad("Khôi phục bài đã lưu trữ trước khi chỉnh sửa.");
        if (!before.slug().equals(input.slug())) throw bad("Đường dẫn bài học được giữ cố định sau khi tạo.");
        if (!repository.updateDraft(revision, input)) throw conflict();
        return preview(revision);
    }

    private void ready(DraftInput input) {
        if (input.summary().isBlank() || input.coverUrl().isBlank() || input.topicSlugs().isEmpty()) {
            throw bad("Cần mô tả, ảnh bìa và ít nhất một chủ đề trước khi xuất bản.");
        }
        MediaInput media = input.media();
        if (media.url().isBlank() || media.durationMs() <= 0 || media.sourceNote().isBlank()) {
            throw bad("Cần nguồn nghe, thời lượng và ghi chú quyền sử dụng trước khi xuất bản.");
        }
        if (media.url().startsWith("/media/") && !new ClassPathResource("static" + media.url()).exists()) {
            throw bad("Không tìm thấy tệp nguồn nghe nội bộ. Kiểm tra nguồn trước khi xuất bản.");
        }
        if (input.segments().isEmpty()) throw bad("Bài cần có ít nhất một câu phụ đề.");
        int previous = 0;
        int number = 0;
        for (SegmentInput segment : input.segments()) {
            number++;
            if (segment.startMs() < previous || segment.startMs() >= segment.endMs()
                    || segment.endMs() > media.durationMs()) {
                throw bad("Mốc thời gian câu " + number + " bị chồng lấn, đảo thứ tự hoặc vượt thời lượng nguồn nghe.");
            }
            if (text(segment.translationVi()).isEmpty()) {
                throw bad("Câu " + number + " cần bản dịch tiếng Việt trước khi xuất bản.");
            }
            previous = segment.endMs();
        }
    }

    @Transactional
    public EditorDetail publish(UUID revision, long version) {
        EditorDetail detail = preview(revision);
        lockLesson(detail.lessonId());
        detail = preview(revision);
        if (!detail.status().equals("DRAFT") || detail.draft().version() != version) throw conflict();
        if (detail.archived()) throw bad("Khôi phục bài đã lưu trữ trước khi xuất bản.");
        ready(detail.draft());
        if (!repository.publishRevision(revision, version)) throw conflict();
        repository.setPublishedRevision(detail.lessonId(), revision);
        return preview(revision);
    }

    @Transactional
    public EditorDetail newRevision(UUID lesson, UUID base) {
        lockLesson(lesson);
        if (!repository.activePublishedRevision(lesson).filter(base::equals).isPresent()
                || repository.hasDraft(lesson)) throw conflict();
        EditorDetail prior = preview(base);
        validateDraft(prior.draft());
        return preview(repository.insertRevision(lesson, repository.nextRevisionNo(lesson), prior.draft()));
    }

    @Transactional
    public void archive(UUID lesson, long version, boolean archive) {
        lockLesson(lesson);
        if (!repository.setArchived(lesson, version, archive)) throw conflict();
    }
}
