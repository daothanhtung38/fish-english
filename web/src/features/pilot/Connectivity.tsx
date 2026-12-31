import { useEffect, useState } from 'react'
export function Connectivity() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const change = () => setOnline(navigator.onLine)
    function resize() {
      const viewport = window.visualViewport
      document.documentElement.style.setProperty(
        '--keyboard-space',
        (viewport?.height ?? window.innerHeight) * 0.92 + 'px',
      )
      const el = document.activeElement
      if (
        el instanceof HTMLElement &&
        el.matches('input,textarea') &&
        viewport &&
        viewport.height < innerHeight - 60
      )
        el.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
    resize()
    window.addEventListener('online', change)
    window.addEventListener('offline', change)
    window.visualViewport?.addEventListener('resize', resize)
    return () => {
      window.removeEventListener('online', change)
      window.removeEventListener('offline', change)
      window.visualViewport?.removeEventListener('resize', resize)
    }
  }, [])
  return online ? null : (
    <div role="status" className="pf-offline">
      Mất kết nối. Hãy giữ trang này và thử lại khi có mạng.
    </div>
  )
}
