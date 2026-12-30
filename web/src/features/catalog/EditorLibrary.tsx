import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, FileJson, Search, Pencil, ExternalLink, Archive, RotateCcw, BookOpen } from 'lucide-react'
import { catalogApi } from '../../api/catalog'
import type { EditorRow } from '../../api/catalog'

export function EditorLibrary() {
  const query = useQuery({ queryKey: ['editor', 'lessons'], queryFn: catalogApi.editorLessons }),
    client = useQueryClient(),
    nav = useNavigate()
  const [search, setSearch] = useState(''),
    [status, setStatus] = useState('all'),
    [error, setError] = useState(''),
    [busy, setBusy] = useState('')
  async function edit(row: EditorRow) {
    if (row.draftRevisionId) {
      nav('/editor/revisions/' + row.draftRevisionId)
      return
    }
    if (!row.publishedRevisionId) return
    setBusy(row.id)
    setError('')
    try {
      const draft = await catalogApi.newRevision(row.id, row.publishedRevisionId)
      await client.invalidateQueries({ queryKey: ['editor'] })
      nav('/editor/revisions/' + draft.revisionId)
    } catch (e) {
      setError((e as Error).message)
      void query.refetch()
    } finally {
      setBusy('')
    }
  }
  async function archive(row: EditorRow) {
    if (
      !window.confirm(
        row.archived
          ? 'Khôi phục bài “' + row.title + '”?'
          : 'Ẩn bài “' + row.title + '” khỏi thư viện? Bạn có thể khôi phục sau.',
      )
    )
      return
    setBusy(row.id)
    setError('')
    try {
      await catalogApi.archive(row.id, row.version, row.archived)
      await Promise.all([
        client.invalidateQueries({ queryKey: ['editor'] }),
        client.invalidateQueries({ queryKey: ['catalog'] }),
      ])
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy('')
    }
  }
  const rows =
    query.data?.filter(
      (r) =>
        (r.title + ' ' + r.slug).toLowerCase().includes(search.toLowerCase()) &&
        (status === 'all' ||
          (status === 'archived' && r.archived) ||
          (status === 'draft' && !r.archived && r.draftRevisionId) ||
          (status === 'published' && !r.archived && r.publishedRevisionId)),
    ) || []
  return (
    <>
      <div className="page-heading catalog-heading">
        <div>
          <span className="eyebrow">GÓC BIÊN TẬP FISH ENGLISH</span>
          <h1>Quản lý học liệu</h1>
          <p className="muted">Mỗi bài học tốt bắt đầu từ một nội dung được chuẩn bị kỹ.</p>
        </div>
        <div className="editor-heading-actions">
          <Link className="btn secondary" to="/editor/lessons/new?import=1">
            <FileJson size={16} />
            Nhập JSON
          </Link>
          <Link className="btn primary" to="/editor/lessons/new">
            <Plus size={16} />
            Thêm bài học
          </Link>
        </div>
      </div>
      <div className="editor-summary">
        {[
          ['Đã xuất bản', query.data?.filter((r) => r.publishedRevisionId && !r.archived).length || 0],
          ['Bản nháp', query.data?.filter((r) => r.draftRevisionId && !r.archived).length || 0],
          ['Đã lưu trữ', query.data?.filter((r) => r.archived).length || 0],
        ].map(([label, total]) => (
          <div key={label}>
            <BookOpen size={20} />
            <span>
              <b>{total}</b>
              <small>{label}</small>
            </span>
          </div>
        ))}
      </div>
      <div className="editor-list-toolbar">
        <label>
          <Search size={18} />
          <input
            aria-label="Tìm học liệu quản trị"
            placeholder="Tìm theo tiêu đề hoặc đường dẫn…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <select aria-label="Trạng thái học liệu" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">Mọi trạng thái</option>
          <option value="draft">Có bản nháp</option>
          <option value="published">Đã xuất bản</option>
          <option value="archived">Đã lưu trữ</option>
        </select>
      </div>
      {error && (
        <p role="alert" className="error-box">
          {error}
        </p>
      )}
      {query.isPending ? (
        <p role="status">Đang tải học liệu…</p>
      ) : query.isError ? (
        <div className="catalog-empty" role="alert">
          <p>{query.error.message}</p>
          <button className="btn secondary" onClick={() => void query.refetch()}>
            Thử lại
          </button>
        </div>
      ) : (
        <div className="editor-table-wrap">
          <table className="editor-table">
            <thead>
              <tr>
                <th>Bài học</th>
                <th>Trình độ</th>
                <th>Trạng thái</th>
                <th>Phiên bản</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <b>{row.title}</b>
                    <small>/{row.slug}</small>
                  </td>
                  <td>
                    {row.cefr}
                    <small>{row.tier === 'PLUS' ? 'Fish Plus' : 'Miễn phí'}</small>
                  </td>
                  <td>
                    <span
                      className={
                        'editor-status ' +
                        (row.archived ? 'archived' : row.draftRevisionId ? 'draft' : 'published')
                      }
                    >
                      {row.archived
                        ? 'Lưu trữ'
                        : row.draftRevisionId
                          ? row.publishedRevisionId
                            ? 'Đã đăng · Có nháp'
                            : 'Bản nháp'
                          : 'Đã xuất bản'}
                    </span>
                  </td>
                  <td>v{row.revisionNo}</td>
                  <td>
                    <div className="editor-row-actions">
                      {!row.archived && (
                        <button
                          title="Chỉnh sửa bản nháp"
                          className="btn secondary"
                          disabled={busy === row.id}
                          onClick={() => void edit(row)}
                        >
                          <Pencil size={14} />
                          {row.draftRevisionId ? 'Mở nháp' : 'Tạo bản sửa'}
                        </button>
                      )}
                      {row.publishedRevisionId && !row.archived && (
                        <Link
                          className="icon-btn"
                          aria-label={'Xem ' + row.title}
                          title="Xem bản đã đăng"
                          to={'/lessons/' + row.slug}
                        >
                          <ExternalLink size={16} />
                        </Link>
                      )}
                      <button
                        disabled={busy === row.id}
                        className="icon-btn"
                        onClick={() => void archive(row)}
                        aria-label={(row.archived ? 'Khôi phục ' : 'Lưu trữ ') + row.title}
                        title={row.archived ? 'Khôi phục' : 'Lưu trữ'}
                      >
                        {row.archived ? <RotateCcw size={16} /> : <Archive size={16} />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && (
            <div className="catalog-empty">
              <h2>Chưa có bài học ở đây</h2>
              <p>Thêm bài đầu tiên hoặc thử đổi bộ lọc.</p>
              <Link className="btn primary" to="/editor/lessons/new">
                Thêm bài học
              </Link>
            </div>
          )}
        </div>
      )}
    </>
  )
}
