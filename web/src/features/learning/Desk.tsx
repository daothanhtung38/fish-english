import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { FilePlus, Eye } from 'lucide-react'
import { api } from '../../api/client'
import { ArticleView, type Article } from './Journal'
import { useLibrary, useData, Waiting, type Schema } from './common'

const states: Record<string, string> = {
  CHANNEL: 'Sửa kênh',
  DRAFT: 'Bản nháp',
  REVIEW: 'Đang duyệt',
  APPROVED: 'Đã duyệt',
  RELEASED: 'Đã đặt lịch',
  WITHDRAWN: 'Đã gỡ',
  SUBMIT: 'Gửi duyệt',
  APPROVE: 'Duyệt bài',
  REJECT: 'Trả lại',
  PUBLISH: 'Xuất bản',
  WITHDRAW: 'Gỡ bài',
  HIDE_EDITION: 'Gỡ ấn bản',
}
const key = (a: Article) => a.slug + '#' + a.revision
const status = (a: Article) =>
  a.state === 'RELEASED' && a.publishedAt && Date.parse(a.publishedAt) <= Date.now()
    ? 'Đã đăng'
    : states[a.state]

export default function Desk() {
  const desk = useData<Schema['JournalDesk']>('/editor/articles'),
    library = useLibrary(),
    client = useQueryClient()
  const [id, pick] = useState(''),
    [editing, edit] = useState(false),
    [busy, wait] = useState(false),
    [notice, say] = useState('')
  const [when, schedule] = useState('')
  if (!desk.data || !library.data) return <Waiting error={desk.error || library.error} />
  const { articles, contributors, history } = desk.data
  const item = articles.find((a) => key(a) === id)
  const newest = item && articles.find((a) => a.slug === item.slug) === item
  function select(a?: Article) {
    pick(a ? key(a) : '')
    edit(false)
    say('')
    schedule('')
  }
  async function write(path: string, body?: Schema['JournalDraft'] | Schema['JournalDecision']) {
    wait(true)
    say('')
    try {
      await api(path, { method: body ? 'POST' : 'DELETE', body: body ? JSON.stringify(body) : undefined })
      await client.invalidateQueries({ queryKey: ['learning'] })
      if (body && 'slug' in body) {
        pick(body.slug + '#' + (body.baseRevision + 1))
        edit(false)
      }
      say('Đã cập nhật')
      schedule('')
    } catch (e) {
      say((e as Error).message)
    } finally {
      wait(false)
    }
  }
  function decide(action: string) {
    if (!item || (action === 'WITHDRAW' && !confirm('Gỡ bài viết này?'))) return
    void write('/editor/articles/' + item.slug + '/' + item.revision, {
      action,
      publishedAt: when && action === 'PUBLISH' ? new Date(when).toISOString() : null,
    })
  }
  return (
    <div className="learn">
      <header className="lr-heading lr-row">
        <div>
          <h1>Biên tập & xuất bản</h1>
          <p>Xem trước từng bản, duyệt nội dung và hẹn giờ đăng.</p>
        </div>
        <Link className="lr-back" to="/editor/lessons">
          Quản lý học liệu
        </Link>
      </header>
      <div className="lr-layout lr-desk">
        <aside>
          <button className="lr-primary" disabled={busy} onClick={() => select()}>
            <FilePlus />
            Tạo bài viết
          </button>
          <div className="lr-list">
            {articles.map((a) => (
              <button key={key(a)} disabled={busy} onClick={() => select(a)} aria-pressed={id === key(a)}>
                <div>
                  <h3>{a.headline}</h3>
                  <small>
                    Bản {a.revision} · {status(a)}
                  </small>
                </div>
                <Eye />
              </button>
            ))}
          </div>
        </aside>
        <section className="lr-panel">
          {notice && <p role="status">{notice}</p>}
          {!item || editing ? (
            <form
              key={id}
              onSubmit={(e) => {
                e.preventDefault()
                const form = new FormData(e.currentTarget)
                const field = (name: string) => String(form.get(name) || '')
                void write('/editor/articles', {
                  slug: field('slug'),
                  headline: field('headline'),
                  category: field('category'),
                  author: field('author'),
                  body: field('body'),
                  audience: field('audience'),
                  baseRevision: item?.revision ?? 0,
                })
              }}
            >
              <h2>{item ? 'Tạo phiên bản mới' : 'Soạn bài viết'}</h2>
              <fieldset disabled={busy}>
                <label>
                  Tiêu đề
                  <input name="headline" required maxLength={160} defaultValue={item?.headline} />
                </label>
                <div className="lr-fields">
                  <label>
                    Đường dẫn ngắn
                    <input
                      name="slug"
                      required
                      maxLength={80}
                      readOnly={!!item}
                      pattern="[a-z0-9]+(-[a-z0-9]+)*"
                      placeholder="hoc-tieng-anh"
                      defaultValue={item?.slug}
                    />
                  </label>
                  <label>
                    Chuyên mục
                    <input name="category" required maxLength={100} defaultValue={item?.category} />
                  </label>
                  <label>
                    Tác giả
                    <select name="author" defaultValue={item?.author}>
                      {contributors.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Người đọc
                    <select name="audience" defaultValue={item?.audience}>
                      <option value="PUBLIC">Công khai</option>
                      <option value="MEMBERS">Thành viên</option>
                    </select>
                  </label>
                </div>
                <label>
                  Nội dung
                  <textarea name="body" rows={9} required maxLength={30000} defaultValue={item?.body} />
                </label>
                <div className="lr-tools">
                  <button className="lr-primary">Lưu bản nháp</button>
                  {item && (
                    <button type="button" onClick={() => edit(false)}>
                      Hủy
                    </button>
                  )}
                </div>
              </fieldset>
            </form>
          ) : (
            <>
              <h2>
                Xem trước · Bản {item.revision} · {status(item)}
              </h2>
              <p>
                {item.audience === 'PUBLIC' ? 'Công khai' : 'Thành viên'}{' '}
                {item.publishedAt && ' · ' + new Date(item.publishedAt).toLocaleString('vi-VN')}
              </p>
              <fieldset disabled={busy} className="lr-tools">
                {newest && item.state === 'DRAFT' && (
                  <button className="lr-primary" onClick={() => decide('SUBMIT')}>
                    Gửi duyệt
                  </button>
                )}
                {newest && item.state === 'REVIEW' && (
                  <>
                    <button className="lr-primary" onClick={() => decide('APPROVE')}>
                      Duyệt bài
                    </button>
                    <button onClick={() => decide('REJECT')}>Trả lại</button>
                  </>
                )}
                {newest && item.state === 'APPROVED' && (
                  <>
                    <label>
                      Giờ đăng (để trống để đăng ngay)
                      <input type="datetime-local" value={when} onChange={(e) => schedule(e.target.value)} />
                    </label>
                    <button className="lr-primary" onClick={() => decide('PUBLISH')}>
                      {when ? 'Hẹn giờ' : 'Xuất bản'}
                    </button>
                  </>
                )}
                {item.state === 'RELEASED' && <button onClick={() => decide('WITHDRAW')}>Gỡ bài</button>}
                {newest && <button onClick={() => edit(true)}>Sửa thành bản mới</button>}
              </fieldset>
              <ArticleView item={item} authors={contributors} />
            </>
          )}
        </section>
      </div>
      <details>
        <summary>Quản lý kênh YouTube</summary>
        <p>
          Điền tên kênh bắt đầu bằng @ để mở YouTube từ trang kênh. Để trống nếu chỉ dùng học liệu trong thư
          viện.
        </p>
        {library.data.channels.map((c) => (
          <ChannelEditor key={c.slug} channel={c} />
        ))}
      </details>
      <details>
        <summary>Quản lý ấn bản truyện và podcast</summary>
        {library.data.editions
          .filter((e) => !e.withdrawn)
          .map((e) => (
            <div className="lr-row" key={e.id}>
              <span>
                {e.title} · Bản {e.edition}
              </span>
              <button
                disabled={busy}
                onClick={() => {
                  if (confirm('Gỡ khỏi thư viện? Người đã lưu vẫn có thể mở lại bản này.'))
                    void write('/editor/editions/' + e.id)
                }}
              >
                Gỡ ấn bản
              </button>
            </div>
          ))}
      </details>
      <details>
        <summary>Nhật ký sửa đổi</summary>
        {history.map((h, i) => (
          <p key={i}>
            {new Date(h.createdAt).toLocaleString('vi-VN')} · {h.actor} · {states[h.action]} · {h.target}{' '}
            {h.revision ? '#' + h.revision : ''}
          </p>
        ))}
      </details>
    </div>
  )
}

function ChannelEditor({ channel }: { channel: Schema['ReadingChannel'] }) {
  const [notice, say] = useState(''),
    [busy, wait] = useState(false)
  const client = useQueryClient()
  return (
    <form
      className="lr-panel"
      onSubmit={async (e) => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        const body: Schema['ReadingChannelForm'] = {
          title: String(form.get('title')),
          summary: String(form.get('summary')),
          youtube: String(form.get('youtube')).trim(),
          version: channel.version,
        }
        wait(true)
        try {
          await api('/editor/channels/' + channel.slug, { method: 'PUT', body: JSON.stringify(body) })
          await client.invalidateQueries({ queryKey: ['learning'] })
          say('Đã lưu kênh')
        } catch (e) {
          say((e as Error).message)
        } finally {
          wait(false)
        }
      }}
    >
      <div className="lr-fields">
        <label>
          Tên kênh
          <input name="title" maxLength={160} required defaultValue={channel.title} />
        </label>
        <label>
          Tên người dùng YouTube
          <input name="youtube" placeholder="@tenkenh" maxLength={31} defaultValue={channel.youtube} />
        </label>
      </div>
      <label>
        Giới thiệu kênh
        <input name="summary" maxLength={400} required defaultValue={channel.summary} />
      </label>
      <button className="lr-primary" disabled={busy}>
        Lưu kênh
      </button>{' '}
      <span role="status">{notice}</span>
    </form>
  )
}
