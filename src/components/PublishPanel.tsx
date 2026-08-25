interface PublishPanelProps {
  disabled: boolean
  lastPublishPath: string | null
  onPublish: () => void
}

export default function PublishPanel({ disabled, lastPublishPath, onPublish }: PublishPanelProps) {
  return (
    <article className="publish-panel">
      <div>
        <span className="eyebrow">ARTIFACT</span>
        <h2>Publish</h2>
      </div>
      <p>Combines the brief, strategy, outline, and every chapter into a single exported document.</p>
      <button type="button" className="primary" onClick={onPublish} disabled={disabled}>
        Publish book
      </button>
      {lastPublishPath && <p>Published to {lastPublishPath}</p>}
    </article>
  )
}
