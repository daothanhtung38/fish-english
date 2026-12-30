import { Link } from 'react-router-dom'
export function Brand({ to = '/' }: { to?: string } = {}) {
  return (
    <Link to={to} className="brand" aria-label="Fish English — Trang chủ">
      <img className="brand-mascot" src="/assets/fish-logo.png" width={40} height={40} alt="" />
      <span className="brand-copy" aria-hidden="true">
        <span className="brand-name">
          <span className="brand-fish">Fish</span> <span className="brand-english">English</span>
        </span>
        <span className="brand-tagline">Learn English with fun!</span>
      </span>
    </Link>
  )
}
