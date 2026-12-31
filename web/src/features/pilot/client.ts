import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { components } from '../../api/schema'
import { useAuth } from '../auth'
export type Schema = components['schemas']
export const send = <T = void>(path: string, data?: unknown) => api<T>(path, { method: 'POST', data })
export function usePlan() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['progress', user!.id, 'learning-path', user!.preferences.version],
    queryFn: () => api<Schema['LearningPath']>('/learning-path'),
    staleTime: 0,
  })
}
export const destinations = [
  ['/dashboard', 'Trang chủ'],
  ['/learning-path', 'Lộ trình'],
  ['/topics', 'Khám phá'],
  ['/dictation', 'Nghe chép'],
  ['/shadowing', 'Shadowing'],
  ['/vocabulary', 'Từ vựng'],
  ['/exams/toeic', 'Thi thử TOEIC'],
  ['/exams/ielts', 'Thi thử IELTS'],
  ['/writing', 'Luyện viết'],
  ['/imports', 'Tạo bài học'],
  ['/jobs', 'Lịch sử xử lý'],
  ['/grammar', 'Ngữ pháp'],
  ['/stories', 'Đọc & Podcast'],
  ['/community-lessons/channels', 'Kênh học tập'],
  ['/community-lessons/mine', 'Bài của tôi'],
  ['/podcasts', 'Podcast'],
  ['/shorts', 'Nghe liên tục'],
  ['/reading', 'Đọc hiểu'],
  ['/blog/blog', 'Góc học tiếng Anh'],
  ['/dictionary', 'Từ điển Anh – Việt'],
  ['/my-vocabulary', 'Sổ tay'],
  ['/review', 'Ôn tập'],
  ['/progress', 'Tiến bộ'],
  ['/history', 'Lịch sử'],
  ['/notes', 'Ghi chú'],
  ['/settings', 'Cài đặt'],
  ['/feedbacks', 'Góp ý'],
  ['/contact-us', 'Báo lỗi'],
  ['/privacy-policy', 'Quyền riêng tư'],
  ['/terms-of-service', 'Điều khoản sử dụng'],
]
