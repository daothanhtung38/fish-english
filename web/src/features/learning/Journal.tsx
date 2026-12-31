import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowLeft, LockKeyhole } from 'lucide-react'
import { PublicShell } from '../professional/PublicShell'
import { cover, useData, Waiting, type Schema } from './common'

export type Article = Schema['JournalArticle']
const images: Record<string, string> = {
  'luyen-nghe': 'p3',
  'doc-truyen': 'woods',
  'nghe-podcast': 'coffee',
  'ghi-nho': 'books',
}
const image = (a: Article) => cover(images[a.slug] || 'library')
export function ArticleView({ item, authors }: { item: Article; authors: Schema['JournalAuthor'][] }) {
  const author = authors.find((x) => x.slug === item.author)
  return (
    <article className="lr-article">
      <Link to={'/blog/category?topic=' + encodeURIComponent(item.category)}>{item.category}</Link>
      <h1>{item.headline}</h1>
      <Link className="lr-back" to={'/authors?author=' + item.author}>
        {author?.name}
      </Link>
      {item.publishedAt && <small> · {new Date(item.publishedAt).toLocaleDateString('vi-VN')}</small>}
      <img src={image(item)} alt="" />
      {item.locked ? (
        <section className="lr-panel">
          <h2>Bài viết dành cho thành viên</h2>
          <Link className="lr-primary" to="/login">
            Đăng nhập để đọc
          </Link>
        </section>
      ) : (
        item.body.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)
      )}
    </article>
  )
}
export default function Journal() {
  return (
    <PublicShell>
      <div className="learn lr-blog">
        <Content />
      </div>
    </PublicShell>
  )
}
function Content() {
  const { data, error } = useData<Schema['JournalData']>('/journal')
  const { slug } = useParams(),
    { pathname } = useLocation(),
    [params] = useSearchParams()
  if (!data) return <Waiting error={error} />
  const { articles, contributors, faq } = data
  const article = articles.find((a) => a.slug === slug)
  const about = pathname === '/about-us',
    people = pathname === '/authors' || pathname === '/about-us/advisors'
  const category = slug === 'category' ? params.get('topic') || 'Phương pháp luyện nghe' : ''
  const author = pathname.includes('advisors') ? 'advisors' : params.get('author') || 'fish'
  const rows = articles.filter(
    (a) => (!category || a.category === category) && (!people || a.author === author),
  )
  return (
    <>
      <div role="navigation" aria-label="Giới thiệu và tác giả" className="lr-tools lr-tabs">
        <Link to="/blog/blog">Góc học tiếng Anh</Link>
        <Link to="/about-us">Về Fish English</Link>
        <Link to="/authors">Ban biên tập</Link>
        <Link to="/about-us/advisors">Cố vấn chuyên môn</Link>
      </div>
      {about ? (
        <article className="lr-article">
          <h1>Về Fish English</h1>
          <p>
            Fish English giúp bạn luyện tiếng Anh bằng những đoạn hội thoại, câu chuyện và bài nghe ngắn. Bạn
            có thể bắt đầu từ chủ đề quen thuộc, nghe theo câu rồi tự kiểm tra bằng bài tập.
          </p>
          <img src={cover('library')} alt="" />
          <h2>Câu hỏi thường gặp</h2>
          {faq.map((f) => (
            <details key={f.question}>
              <summary>{f.question}</summary>
              <p>{f.answer}</p>
            </details>
          ))}
          <Link className="lr-back" to="/contact-us">
            Liên hệ với chúng tôi <ArrowRight />
          </Link>
        </article>
      ) : slug && slug !== 'blog' && slug !== 'category' ? (
        <>
          <Link className="lr-back" to="/blog/blog">
            <ArrowLeft />
            Tất cả bài viết
          </Link>
          {article ? (
            <ArticleView item={article} authors={contributors} />
          ) : (
            <p>Bài viết chưa được xuất bản hoặc đã gỡ.</p>
          )}
        </>
      ) : (
        <>
          {people ? (
            contributors
              .filter((c) => c.slug === author)
              .map((c) => (
                <header className="lr-heading" key={c.slug}>
                  <small>{c.duty === 'ADVISOR' ? 'Cố vấn chuyên môn' : 'Tác giả'}</small>
                  <h1>{c.name}</h1>
                  <p>{c.bio}</p>
                </header>
              ))
          ) : (
            <>
              <header className="lr-heading">
                <h1>{category || 'Góc học tiếng Anh'}</h1>
                <p>Gợi ý nhỏ để luyện nghe, đọc và ghi nhớ từ mỗi ngày.</p>
              </header>
              <div className="lr-tools">
                {Array.from(new Set(articles.map((a) => a.category))).map((c) => (
                  <Link
                    key={c}
                    className={category === c ? 'lr-primary' : ''}
                    to={'/blog/category?topic=' + encodeURIComponent(c)}
                  >
                    {c}
                  </Link>
                ))}
              </div>
            </>
          )}
          <div className="lr-grid">
            {rows.map((a) => (
              <Link className="lr-card" to={'/blog/' + a.slug} key={a.slug}>
                <div>
                  <img src={image(a)} alt="" />
                  {a.locked && (
                    <span>
                      <LockKeyhole />
                      Thành viên
                    </span>
                  )}
                </div>
                <section>
                  <small>{a.category}</small>
                  <h2>{a.headline}</h2>
                  <p>
                    {contributors.find((c) => c.slug === a.author)?.name}
                    <ArrowRight />
                  </p>
                </section>
              </Link>
            ))}
          </div>
        </>
      )}
    </>
  )
}
