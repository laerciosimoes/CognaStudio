export interface AiReviewState {
  reviewing: boolean
  result: string | null
  error: string | null
  onRequestReview: () => void
  onDismiss: () => void
}

interface AiReviewPanelProps {
  review: AiReviewState
  disabled: boolean
}

export default function AiReviewPanel({ review, disabled }: AiReviewPanelProps) {
  const { reviewing, result, error, onRequestReview, onDismiss } = review

  return (
    <aside className="ai-review-panel">
      <div className="ai-review-header">
        <span className="eyebrow">AI REVIEW</span>
        <button type="button" onClick={onRequestReview} disabled={disabled || reviewing}>
          {reviewing ? 'Reviewing…' : 'Ask AI to review'}
        </button>
      </div>

      {reviewing && <p className="ai-review-status">Reviewing…</p>}

      {error && (
        <div className="ai-review-error">
          <p>{error}</p>
        </div>
      )}

      {result && (
        <div className="ai-review-result">
          <p>{result}</p>
          <button type="button" onClick={onDismiss}>Dismiss</button>
        </div>
      )}
    </aside>
  )
}
