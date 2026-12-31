import { useState, type FormEvent } from 'react'
import { api } from '../../api/client'
import { useData, Waiting, type Schema } from '../learning/common'
import { message } from './Queue'

export default function Calibration() {
  const { data, error } = useData<Schema['Calibration'][]>('/editor/calibration')
  if (!data) return <Waiting error={error} />
  return (
    <div className="learn as-page">
      <header className="lr-heading">
        <h1>Đối chiếu mẫu chấm thử</h1>
        <p>
          Chấm từng mẫu theo thang 100. Chỉ công bố khi tất cả mẫu lệch tối đa 10 điểm. Việc xác nhận áp dụng
          cho đúng phiên bản tiêu chí và bộ chấm.
        </p>
      </header>
      <div className="as-calibration">
        {data.map((row) => (
          <Review row={row} key={row.rubricVersion} />
        ))}
      </div>
    </div>
  )
}
function Review({ row }: { row: Schema['Calibration'] }) {
  const [ok, setOk] = useState(row.reviewed),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    try {
      await api('/editor/calibration/' + row.rubricVersion, {
        method: 'POST',
        body: { providerVersion: row.providerVersion, marks: form.getAll('mark').map(Number) },
      })
      setOk(true)
      setError('')
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="lr-panel as-form" onSubmit={submit}>
      <h2>
        {row.rubricVersion} · {row.providerVersion}
      </h2>
      {row.samples.map((s, i) => (
        <article key={i}>
          <strong>{s.sample}</strong>
          <blockquote>{s.response}</blockquote>
          {ok ? (
            <p>Bộ chấm thử · {s.score}/100</p>
          ) : (
            <label>
              Điểm biên tập viên · Mẫu {i + 1}
              <input required type="number" min="0" max="100" name="mark" />
            </label>
          )}
        </article>
      ))}
      {error && <p role="alert">{error}</p>}
      {ok ? (
        <b>Đã duyệt điểm tham khảo</b>
      ) : (
        <button disabled={busy} className="lr-primary">
          Đối chiếu và công bố nếu đạt
        </button>
      )}
    </form>
  )
}
