import { WordLine } from '../vocabulary/DictionaryPopover'
import { useState } from 'react'
import { ArrowRight, Check, Lightbulb, RotateCcw, Send, Undo2 } from 'lucide-react'
import type { Cue, Hint, Result } from '../../api/study'

type InputProps = {
  cue: Cue
  hints: Hint[]
  answer: string
  busy: boolean
  pending: boolean
  edit: (value: string) => void
  reveal: (index: number) => void
  submit: () => void
}
export function DictationInput({ cue, hints, answer, busy, pending, edit, reveal, submit }: InputProps) {
  const [level, setLevel] = useState('Dễ')
  return (
    <form
      className="ds-input"
      onSubmit={(e) => {
        e.preventDefault()
        if (answer.trim() && !busy) submit()
      }}
    >
      <div className="ds-row">
        <label htmlFor="ds-answer">Gõ lại câu bạn vừa nghe</label>
        <div role="group" aria-label="Độ khó" className="ds-choice">
          {['Dễ', 'Vừa', 'Khó'].map((value) => (
            <button type="button" key={value} aria-pressed={value === level} onClick={() => setLevel(value)}>
              {value}
            </button>
          ))}
        </div>
      </div>
      <textarea
        id="ds-answer"
        aria-label="Câu trả lời"
        lang="en"
        value={answer}
        disabled={busy}
        maxLength={3000}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        placeholder="Nhập câu tiếng Anh…"
        onChange={(e) => edit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            if (answer.trim() && !busy) submit()
          }
        }}
      />
      {level !== 'Khó' && (
        <div className="ds-hints" aria-label="Gợi ý theo từ">
          {cue.wordLengths.map((length, i) => {
            const shown = hints.find((h) => h.index === i)
            return (
              <button
                type="button"
                key={i}
                className={shown ? 'shown' : ''}
                disabled={busy || !!shown || pending}
                aria-label={shown ? shown.word : 'Mở từ ' + (i + 1)}
                title={'Từ ' + (i + 1)}
                onClick={() => reveal(i)}
              >
                {shown?.word ?? (level === 'Dễ' ? '•'.repeat(Math.min(length, 20)) : 'Từ ' + (i + 1))}
              </button>
            )
          })}
        </div>
      )}
      <p className="ds-help">
        <Lightbulb size={16} />
        {hints.length ? 'Đã mở ' + hints.length + ' từ. ' : ''}
        {level === 'Khó' ? 'Chế độ khó ẩn gợi ý.' : 'Mỗi từ mở gợi ý được tính là một lỗi.'}
      </p>
      <div className="ds-actions">
        <span>{pending ? 'Đã giữ bản nháp để gửi lại.' : cue.wordLengths.length + ' từ trong câu'}</span>
        <button type="submit" className="ds-primary" disabled={busy || !answer.trim()}>
          {busy ? 'Đang xử lý…' : pending ? 'Gửi lại' : 'Kiểm tra'} <Send size={16} />
        </button>
      </div>
    </form>
  )
}

const labels = { wrong: 'Sai', missing: 'Thiếu', extra: 'Thừa', hint: 'Gợi ý', correct: 'Đúng' }
export function AnswerDiff({
  pause,
  result,
  translation,
  redo,
  next,
  complete,
}: {
  pause: () => void
  result: Result
  translation: boolean
  redo: () => void
  next: () => void
  complete: boolean
}) {
  return (
    <section className="ds-feedback" aria-label="Chữa câu nghe">
      <div className="ds-row" role="status">
        <h2>{result.score === 100 ? 'Chính xác!' : 'Cùng xem lại câu này'}</h2>
        <strong className="ds-score">{result.score}%</strong>
      </div>
      <p className="ds-original" lang="en">
        {result.answer}
      </p>
      <div className="ds-diff">
        {result.diff.map((part, i) => (
          <span key={i} data-kind={part.kind}>
            {part.kind === 'correct' ? <Check size={14} /> : <small>{labels[part.kind]}</small>}
            {part.typed && part.typed !== part.word && <del>{part.typed}</del>}
            {part.word}
          </span>
        ))}
      </div>
      <div className="ds-solution">
        <strong lang="en">
          <WordLine
            key={result.segmentId}
            text={result.reference}
            segmentId={result.segmentId}
            onLookup={pause}
          />
        </strong>
        {translation && <p>{result.translationVi}</p>}
      </div>
      <div className="ds-actions">
        <button type="button" className="ds-secondary" onClick={redo}>
          {complete ? <Undo2 size={16} /> : <RotateCcw size={16} />} Làm lại
        </button>
        <button type="button" className="ds-primary" onClick={next}>
          {complete ? 'Xem kết quả' : 'Câu tiếp theo'} <ArrowRight size={16} />
        </button>
      </div>
    </section>
  )
}
