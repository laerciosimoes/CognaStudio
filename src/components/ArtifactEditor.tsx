import AiReviewPanel, { type AiReviewState } from './AiReviewPanel'

interface ArtifactEditorProps {
  title: string
  value: string
  dirty: boolean
  disabled: boolean
  onChange: (value: string) => void
  review: AiReviewState
}

export default function ArtifactEditor({ title, value, dirty, disabled, onChange, review }: ArtifactEditorProps) {
  return (
    <article className="editor-card">
      <div className="editor-header">
        <div><span className="eyebrow">ARTIFACT</span><h2>{title}</h2></div>
        <span className={`status ${dirty ? 'status--dirty' : 'status--saved'}`}>
          {dirty ? 'Unsaved changes' : 'Saved'}
        </span>
      </div>
      <div className="editor-body">
        <textarea value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled} spellCheck />
        <AiReviewPanel review={review} disabled={disabled} />
      </div>
    </article>
  )
}
