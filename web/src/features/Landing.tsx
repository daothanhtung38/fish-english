import { Link } from 'react-router-dom'
import { ArrowUpRight, BookOpen, Headphones, Layers, Mic, Play } from 'lucide-react'
import { PublicHero, PublicShell } from './professional/PublicShell'
import { pathFor } from './professional/screens'
const skills = [
  { id: 'listen', label: 'Nghe chép', sub: 'Phát hiện những từ còn thiếu.', icon: Headphones },
  { id: 'shadow', label: 'Shadowing', sub: 'So sánh giọng đọc với bản gốc.', icon: Mic },
  { id: 'vocab', label: 'Từ vựng', sub: 'Học qua mẫu câu và ngữ cảnh.', icon: Layers },
  { id: 'exams', label: 'Luyện thi', sub: 'Làm đề IELTS và TOEIC.', icon: BookOpen },
]
const featured = [
  ['coffee-with-a-friend', 'tea', 'A2', '03:42', 'Coffee with a friend', 'Giao tiếp hằng ngày'],
  ['small-talk-at-work', 'room', 'B1', '06:10', 'Small talk at work', 'Tiếng Anh công sở'],
  ['the-power-of-a-pause', 'microphone', 'B2', '12:08', 'The power of a pause', 'Podcast'],
]
export function Landing() {
  return (
    <PublicShell>
      <PublicHero />
      <section className="public-section">
        <div>
          <h2>Chọn kỹ năng bạn muốn cải thiện</h2>
          <Link to="/learning-path">
            Xem lộ trình <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className="skill-grid">
          {skills.map(({ id, label, sub, icon: Icon }) => (
            <Link to={pathFor(id)} key={id}>
              <span className="symbol">
                <Icon size={25} />
              </span>
              <h3>{label}</h3>
              <p>{sub}</p>
              <ArrowUpRight size={19} />
            </Link>
          ))}
        </div>
      </section>
      <section className="public-section">
        <div>
          <h2>Bài học nổi bật</h2>
          <Link to="/topics">
            Khám phá tất cả <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className="public-lessons">
          {featured.map(([slug, photo, level, time, title, category]) => (
            <Link key={slug} to={'/lessons/' + slug}>
              <div>
                <img src={'/assets/' + photo + '.jpg'} alt="" loading="lazy" />
                <b>{level}</b>
                <small>
                  <Play size={13} />
                  {time}
                </small>
              </div>
              <h3>{title}</h3>
              <p>{category}</p>
            </Link>
          ))}
        </div>
      </section>
      <div className="public-goal">
        <h2>Tìm lộ trình dành cho bạn</h2>
        <Link className="btn primary" to="/onboarding">
          Chọn trình độ <ArrowUpRight size={17} />
        </Link>
      </div>
    </PublicShell>
  )
}
