import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, Save, Upload, Eye, FileJson, Plus, Trash2, Check, ExternalLink } from 'lucide-react'
import { catalogApi } from '../../api/catalog'
import type { Draft, EditorDetail } from '../../api/catalog'
import { LearningContent } from './LessonDetail'

const schema = z.object({
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Đường dẫn dùng chữ thường, số và dấu gạch nối.')
    .max(120),
  title: z.string().trim().min(1, 'Cần nhập tiêu đề.').max(160),
  summary: z.string().max(1200),
  cefr: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  tier: z.enum(['FREE', 'PLUS']),
  coverUrl: z.string().max(2000),
  modes: z
    .array(z.enum(['dictation', 'shadowing']))
    .min(1, 'Chọn ít nhất một chế độ.')
    .max(2),
  topicSlugs: z.array(z.string()).max(20),
  tagSlugs: z.array(z.string()).max(30),
  media: z.object({
    kind: z.enum(['audio', 'video']),
    url: z.string().max(2000),
    durationMs: z.number().int().min(0).max(14400000),
    sourceNote: z.string().max(1500),
  }),
  segments: z
    .array(
      z.object({
        startMs: z.number().int().min(0),
        endMs: z.number().int().min(0),
        textEn: z.string().trim().min(1, 'Câu tiếng Anh không được trống.').max(3000),
        translationVi: z.string().max(3000),
        speaker: z.string().max(100),
      }),
    )
    .max(500),
  version: z.number().int().min(0),
})
export const emptyDraft: Draft = {
  slug: '',
  title: '',
  summary: '',
  cefr: 'A2',
  tier: 'FREE',
  coverUrl: '/assets/study.jpg',
  modes: ['dictation', 'shadowing'],
  topicSlugs: [],
  tagSlugs: [],
  media: { kind: 'audio', url: '', durationMs: 0, sourceNote: '' },
  segments: [],
  version: 0,
}
export function RevisionEditor() {
  const { id } = useParams(),
    [params] = useSearchParams(),
    nav = useNavigate(),
    client = useQueryClient()
  const query = useQuery({
    queryKey: ['editor', 'revision', id],
    queryFn: () => catalogApi.revision(id!),
    enabled: !!id,
  })
  const topics = useQuery({ queryKey: ['catalog', 'topics'], queryFn: catalogApi.topics }),
    tags = useQuery({ queryKey: ['catalog', 'tags'], queryFn: catalogApi.tags })
  const form = useForm<Draft>({
    resolver: zodResolver(schema),
    defaultValues:
      params.get('source') === 'video'
        ? { ...emptyDraft, media: { ...emptyDraft.media, kind: 'video' } }
        : emptyDraft,
  })
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'segments' })
  const loaded = useRef(''),
    fileInput = useRef<HTMLInputElement>(null)
  const [tab, setTab] = useState<'edit' | 'preview'>('edit'),
    [json, setJson] = useState(''),
    [message, setMessage] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const [taxonomyKind, setTaxonomyKind] = useState<'topics' | 'tags'>('topics'),
    [newTitle, setNewTitle] = useState(''),
    [newSlug, setNewSlug] = useState('')
  useEffect(() => {
    if (query.data && loaded.current !== query.data.revisionId + ':' + query.data.draft.version) {
      form.reset(query.data.draft)
      loaded.current = query.data.revisionId + ':' + query.data.draft.version
    }
  }, [query.data, form])
  const editor = query.data,
    published = editor?.status === 'PUBLISHED',
    readonly = !!published || !!editor?.archived
  const data = form.watch(),
    errors = form.formState.errors
  function accept(saved: EditorDetail) {
    loaded.current = saved.revisionId + ':' + saved.draft.version
    client.setQueryData(['editor', 'revision', saved.revisionId], saved)
    form.reset(saved.draft)
  }
  async function save(draft: Draft) {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const saved = id ? await catalogApi.save(id, draft) : await catalogApi.create(draft)
      accept(saved)
      await client.invalidateQueries({ queryKey: ['editor', 'lessons'] })
      if (!id) nav('/editor/revisions/' + saved.revisionId, { replace: true })
      setMessage('Đã lưu bản nháp. Bạn có thể xem trước và xuất bản.')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  async function publish() {
    if (!editor) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const saved = await catalogApi.publish(editor.revisionId, editor.draft.version)
      accept(saved)
      await Promise.all([
        client.invalidateQueries({ queryKey: ['catalog'] }),
        client.invalidateQueries({ queryKey: ['editor', 'lessons'] }),
      ])
      setMessage('Đã xuất bản. Bài học đã xuất hiện trong thư viện.')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  async function newRevision() {
    if (!editor) return
    setBusy(true)
    setError('')
    try {
      const saved = await catalogApi.newRevision(editor.lessonId, editor.revisionId)
      nav('/editor/revisions/' + saved.revisionId)
      setTab('edit')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  function importJson(value: string) {
    setError('')
    setMessage('')
    try {
      const parsed = schema.parse(JSON.parse(value))
      form.reset(
        { ...parsed, slug: editor?.slug || parsed.slug, version: editor?.draft.version || 0 },
        { keepDefaultValues: true },
      )
      setMessage('Đã đưa JSON vào biểu mẫu. Kiểm tra và lưu bản nháp để ghi vào hệ thống.')
    } catch (e) {
      setError(
        e instanceof z.ZodError
          ? 'JSON chưa đúng mẫu. Kiểm tra tiêu đề, media và danh sách segments.'
          : 'Không đọc được JSON. Vui lòng kiểm tra cú pháp.',
      )
    }
  }
  async function fileChanged(file?: File) {
    if (!file) return
    if (file.size > 1500000) {
      setError('Tệp JSON tối đa 1,5 MB.')
      return
    }
    const text = await file.text()
    setJson(text)
    importJson(text)
  }
  async function addTaxon() {
    if (!newTitle.trim() || !newSlug.trim()) return
    setBusy(true)
    setError('')
    try {
      const created = await catalogApi.taxon(taxonomyKind, {
        title: newTitle.trim(),
        slug: newSlug.trim(),
        description: '',
      })
      await client.invalidateQueries({ queryKey: ['catalog', taxonomyKind] })
      const field = taxonomyKind === 'topics' ? 'topicSlugs' : 'tagSlugs'
      form.setValue(field, [...form.getValues(field), created.slug], { shouldDirty: true })
      setNewTitle('')
      setNewSlug('')
      setMessage('Đã thêm ' + (taxonomyKind === 'topics' ? 'chủ đề' : 'thẻ') + '.')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  if (id && query.isPending) return <p role="status">Đang tải bản biên tập…</p>
  if (id && query.isError)
    return (
      <div role="alert" className="catalog-empty">
        <h1>Chưa mở được bản biên tập</h1>
        <p>{query.error.message}</p>
        <Link to="/editor/lessons">Về quản lý học liệu</Link>
      </div>
    )
  return (
    <>
      <Link className="back-link editor-back" to="/editor/lessons">
        <ArrowLeft size={15} />
        Quản lý học liệu
      </Link>
      <div className="page-heading catalog-heading">
        <div>
          <span className="eyebrow">{id ? 'PHIÊN BẢN ' + editor?.revisionNo : 'MỘT BÀI HỌC MỚI'}</span>
          <h1>{id ? 'Biên tập bài học' : 'Thêm bài học'}</h1>
          <p className="muted">Lưu nháp, kiểm tra mốc phụ đề và xem trước trước khi xuất bản.</p>
        </div>
        <span className={'editor-status ' + (published ? 'published' : 'draft')}>
          {published ? 'Đã xuất bản' : form.formState.isDirty ? 'Chưa lưu' : 'Bản nháp'}
        </span>
      </div>
      {message && (
        <p className="success-box" role="status">
          <Check size={16} />
          {message}
        </p>
      )}
      {error && (
        <p className="error-box" role="alert">
          {error}
        </p>
      )}
      {published && (
        <div className="editor-published-note">
          <b>Phiên bản đã xuất bản được giữ nguyên.</b>
          <span>Tạo một bản sửa mới để thay đổi nội dung.</span>
          <button className="btn secondary" onClick={() => void newRevision()} disabled={busy}>
            Tạo bản sửa
          </button>
          <Link to={'/lessons/' + editor?.slug} className="btn secondary">
            Xem bản đăng
            <ExternalLink size={14} />
          </Link>
        </div>
      )}
      {editor?.archived && (
        <p className="hint-box">
          Bài đang lưu trữ. Khôi phục tại danh sách học liệu trước khi chỉnh sửa hoặc xuất bản.
        </p>
      )}
      <div className="editor-tabs">
        <button className={tab === 'edit' ? 'selected' : ''} onClick={() => setTab('edit')}>
          Biên soạn
        </button>
        <button className={tab === 'preview' ? 'selected' : ''} onClick={() => setTab('preview')}>
          <Eye size={15} />
          Xem trước
        </button>
        <a href="/examples/lesson-template.json" download>
          <FileJson size={15} />
          Tải JSON mẫu
        </a>
      </div>
      <div hidden={tab !== 'preview'} className="editor-preview">
        <h2>{data.title || 'Tiêu đề bài học'}</h2>
        <p className="muted">{data.summary}</p>
        <LearningContent media={data.media} segments={data.segments} />
      </div>
      <form
        onSubmit={form.handleSubmit(save, () => {
          setTab('edit')
          setError('Có trường chưa hợp lệ. Kiểm tra đường dẫn, tiêu đề và các câu phụ đề.')
        })}
        hidden={tab !== 'edit'}
        className="editor-form"
      >
        <fieldset disabled={busy || readonly}>
          <details className="json-import" open={params.get('import') === '1' || undefined}>
            <summary>
              <FileJson size={17} />
              Nhập từ JSON
            </summary>
            <p>Dùng tệp mẫu hoặc dán JSON vào đây. Nội dung chỉ được ghi khi bạn bấm Lưu bản nháp.</p>
            <input
              hidden
              type="file"
              accept=".json,application/json"
              ref={fileInput}
              onChange={(e) => void fileChanged(e.target.files?.[0])}
            />
            <textarea
              aria-label="Nội dung JSON"
              rows={7}
              value={json}
              onChange={(e) => setJson(e.target.value)}
              placeholder="Dán nội dung JSON theo mẫu…"
            />
            <div>
              <button type="button" className="btn secondary" onClick={() => fileInput.current?.click()}>
                <Upload size={15} />
                Chọn tệp JSON
              </button>
              <button type="button" className="btn secondary" onClick={() => importJson(json)}>
                Áp dụng JSON
              </button>
            </div>
          </details>
          <div className="editor-form-grid">
            <section className="editor-panel">
              <h2>Thông tin bài học</h2>
              <label>
                Tiêu đề
                <input
                  {...form.register('title')}
                  maxLength={160}
                  placeholder="Ví dụ: A walk in the park"
                  aria-invalid={!!errors.title}
                />
                {errors.title && <small className="field-error">{errors.title.message}</small>}
              </label>
              <label>
                Đường dẫn
                <input
                  {...form.register('slug')}
                  readOnly={!!id}
                  placeholder="a-walk-in-the-park"
                  aria-invalid={!!errors.slug}
                />
                <small>
                  {errors.slug ? (
                    <span className="field-error">{errors.slug.message}</span>
                  ) : (
                    'Dùng chữ thường và dấu gạch nối. Giữ cố định sau khi tạo.'
                  )}
                </small>
              </label>
              <label>
                Mô tả
                <textarea {...form.register('summary')} rows={3} maxLength={1200} />
              </label>
              <div className="form-columns">
                <label>
                  Trình độ
                  <select {...form.register('cefr')}>
                    {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Quyền học
                  <select {...form.register('tier')}>
                    <option value="FREE">Miễn phí</option>
                    <option value="PLUS">Fish Plus</option>
                  </select>
                </label>
              </div>
              <label>
                Ảnh bìa
                <input {...form.register('coverUrl')} placeholder="/assets/study.jpg hoặc https://…" />
                <small>Dùng URL ảnh HTTPS hoặc tài nguyên /assets/ đã có.</small>
              </label>
              <div>
                <b className="field-label">Chế độ hỗ trợ</b>
                <div className="editor-checks">
                  <label>
                    <input type="checkbox" value="dictation" {...form.register('modes')} />
                    Nghe chép
                  </label>
                  <label>
                    <input type="checkbox" value="shadowing" {...form.register('modes')} />
                    Shadowing
                  </label>
                </div>
                {errors.modes && <small className="field-error">{errors.modes.message}</small>}
              </div>
            </section>
            <section className="editor-panel">
              <h2>Nguồn nghe và phân loại</h2>
              <div className="form-columns">
                <label>
                  Loại nguồn
                  <select {...form.register('media.kind')}>
                    <option value="audio">Audio</option>
                    <option value="video">Video</option>
                  </select>
                </label>
                <label>
                  Thời lượng (ms)
                  <input
                    type="number"
                    min={0}
                    max={14400000}
                    {...form.register('media.durationMs', { valueAsNumber: true })}
                  />
                </label>
              </div>
              <label>
                URL nguồn nghe
                <input
                  {...form.register('media.url')}
                  placeholder="/media/coffee-with-a-friend.wav hoặc https://…"
                />
              </label>
              <label>
                Nguồn và quyền sử dụng
                <textarea
                  rows={3}
                  {...form.register('media.sourceNote')}
                  placeholder="Nguồn do ai tạo? Bạn được sử dụng theo quyền nào?"
                />
              </label>
              <div>
                <b className="field-label">Chủ đề</b>
                <div className="editor-checks">
                  {topics.data?.map((t) => (
                    <label key={t.id}>
                      <input type="checkbox" value={t.slug} {...form.register('topicSlugs')} />
                      {t.title}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <b className="field-label">Thẻ</b>
                <div className="editor-checks">
                  {tags.data?.map((t) => (
                    <label key={t.id}>
                      <input type="checkbox" value={t.slug} {...form.register('tagSlugs')} />
                      {t.title}
                    </label>
                  ))}
                </div>
              </div>
              <details className="inline-taxonomy">
                <summary>Thêm chủ đề hoặc thẻ mới</summary>
                <select
                  aria-label="Loại danh mục mới"
                  value={taxonomyKind}
                  onChange={(e) => setTaxonomyKind(e.target.value as 'topics' | 'tags')}
                >
                  <option value="topics">Chủ đề</option>
                  <option value="tags">Thẻ</option>
                </select>
                <input
                  aria-label="Tên danh mục mới"
                  placeholder="Tên hiển thị"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  maxLength={100}
                />
                <input
                  aria-label="Đường dẫn danh mục mới"
                  placeholder="duong-dan"
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value)}
                  maxLength={100}
                />
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => void addTaxon()}
                  disabled={!newTitle.trim() || !newSlug.trim()}
                >
                  <Plus size={14} />
                  Thêm danh mục
                </button>
              </details>
            </section>
          </div>
          <section className="editor-panel editor-segments">
            <div className="section-title">
              <div>
                <h2>Phụ đề từng câu</h2>
                <p className="muted">
                  Thời gian tính bằng mili giây. Câu sau bắt đầu sau hoặc bằng lúc câu trước kết thúc.
                </p>
              </div>
              <button
                type="button"
                className="btn secondary"
                onClick={() =>
                  append({
                    startMs: data.segments.at(-1)?.endMs || 0,
                    endMs: Math.min((data.segments.at(-1)?.endMs || 0) + 2000, data.media.durationMs || 2000),
                    textEn: '',
                    translationVi: '',
                    speaker: '',
                  })
                }
              >
                <Plus size={15} />
                Thêm câu
              </button>
            </div>
            {fields.length ? (
              fields.map((field, i) => (
                <article className="editor-segment" key={field.id}>
                  <div className="segment-counter">{String(i + 1).padStart(2, '0')}</div>
                  <div className="segment-inputs">
                    <div className="segment-time-inputs">
                      <label>
                        Bắt đầu (ms)
                        <input
                          type="number"
                          min={0}
                          {...form.register(`segments.${i}.startMs` as const, { valueAsNumber: true })}
                        />
                      </label>
                      <label>
                        Kết thúc (ms)
                        <input
                          type="number"
                          min={0}
                          {...form.register(`segments.${i}.endMs` as const, { valueAsNumber: true })}
                        />
                      </label>
                      <label>
                        Người nói
                        <input {...form.register(`segments.${i}.speaker` as const)} />
                      </label>
                    </div>
                    <label>
                      Tiếng Anh
                      <textarea
                        rows={2}
                        {...form.register(`segments.${i}.textEn` as const)}
                        aria-invalid={!!errors.segments?.[i]?.textEn}
                      />
                      {errors.segments?.[i]?.textEn && (
                        <small className="field-error">{errors.segments[i]?.textEn?.message}</small>
                      )}
                    </label>
                    <label>
                      Bản dịch tiếng Việt
                      <textarea rows={2} {...form.register(`segments.${i}.translationVi` as const)} />
                    </label>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => remove(i)}
                    aria-label={'Xóa câu ' + (i + 1)}
                  >
                    <Trash2 size={16} />
                  </button>
                </article>
              ))
            ) : (
              <p className="muted">Chưa có câu nào. Thêm câu đầu tiên hoặc nhập JSON mẫu.</p>
            )}
          </section>
        </fieldset>
        <div className="editor-savebar">
          {!readonly && (
            <button type="submit" className="btn primary" disabled={busy}>
              <Save size={16} />
              {busy ? 'Đang xử lý…' : 'Lưu bản nháp'}
            </button>
          )}
          {id && !readonly && (
            <button
              type="button"
              className="btn secondary"
              disabled={busy || form.formState.isDirty}
              onClick={() => void publish()}
            >
              <Upload size={16} />
              Xuất bản
            </button>
          )}
          <span>
            {form.formState.isDirty
              ? 'Lưu thay đổi trước khi xuất bản.'
              : published
                ? 'Đang xem phiên bản đã xuất bản.'
                : 'Xuất bản sẽ kiểm tra thời gian, bản dịch và nguồn học liệu.'}
          </span>
        </div>
      </form>
    </>
  )
}
