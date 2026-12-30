import { useEffect, useRef } from 'react'
import { Check, X } from 'lucide-react'
export function PreviewDialog({ title, onClose }: { title: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="preview-dialog"
      aria-labelledby="preview-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <section>
        <button className="icon-btn modal-close" autoFocus onClick={onClose} aria-label="Đóng">
          <X size={20} />
        </button>
        <span className="eyebrow">THƯ VIỆN ĐANG ĐƯỢC CHUẨN BỊ</span>
        <h2 id="preview-title">{title}</h2>
        <p>
          Đây là thẻ xem trước từ thiết kế Fish English. Nội dung bài học và phòng nghe chép sẽ được kết nối
          trong giai đoạn 2 và 3.
        </p>
        <p className="mt-3 text-sm text-slate-600">Tài khoản, mục tiêu và cài đặt của bạn đã được lưu.</p>
        <button className="btn primary" onClick={onClose}>
          Đã hiểu <Check size={16} />
        </button>
      </section>
    </dialog>
  )
}
