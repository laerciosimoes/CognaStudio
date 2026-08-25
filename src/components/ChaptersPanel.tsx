import { useEffect, useRef, useState } from 'react'
import { useAiReview } from '../hooks/useAiReview'
import type { ChapterSummary } from '../lib/chapters'
import ArtifactEditor from './ArtifactEditor'

interface ChaptersPanelProps {
  chapters: ChapterSummary[]
  selected: string | null
  content: string
  dirty: boolean
  disabled: boolean
  onSelect: (filename: string) => void
  onCreate: (title: string) => void
  onChange: (value: string) => void
  onSave: () => void
}

export default function ChaptersPanel({
  chapters,
  selected,
  content,
  dirty,
  disabled,
  onSelect,
  onCreate,
  onChange,
  onSave,
}: ChaptersPanelProps) {
  const [showNewChapterDialog, setShowNewChapterDialog] = useState(false)
  const [titleInput, setTitleInput] = useState('Untitled Chapter')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const chapterReview = useAiReview()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (showNewChapterDialog && !dialog.open) {
      setTitleInput('Untitled Chapter')
      dialog.showModal()
    }
    if (!showNewChapterDialog && dialog.open) dialog.close()
  }, [showNewChapterDialog])

  useEffect(() => {
    chapterReview.dismiss()
  }, [selected, chapterReview.dismiss])

  const selectedChapter = chapters.find((chapter) => chapter.filename === selected) ?? null

  return (
    <div className="chapters-layout">
      <aside className="chapter-list">
        <div className="chapter-list-header">
          <span className="eyebrow">CHAPTERS</span>
          <button type="button" onClick={() => setShowNewChapterDialog(true)} disabled={disabled}>
            + Add chapter
          </button>
        </div>
        {chapters.length === 0 ? (
          <p className="chapters-empty">No chapters yet.</p>
        ) : (
          <ul>
            {chapters.map((chapter) => (
              <li key={chapter.filename}>
                <button
                  type="button"
                  className={chapter.filename === selected ? 'active' : ''}
                  onClick={() => onSelect(chapter.filename)}
                >
                  {chapter.order}. {chapter.title}
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>

      <div className="chapter-editor">
        {selectedChapter ? (
          <>
            <ArtifactEditor
              title={selectedChapter.title}
              value={content}
              dirty={dirty}
              disabled={disabled}
              onChange={onChange}
              review={{
                reviewing: chapterReview.reviewing,
                result: chapterReview.result,
                error: chapterReview.error,
                onRequestReview: () => chapterReview.requestReview('chapter', content),
                onDismiss: chapterReview.dismiss,
              }}
            />
            <div className="chapter-actions">
              <button type="button" className="primary" onClick={onSave} disabled={disabled || !dirty}>
                Save chapter
              </button>
            </div>
          </>
        ) : (
          <p className="chapters-empty">Select a chapter to edit, or add a new one.</p>
        )}
      </div>

      <dialog ref={dialogRef} className="modal" onCancel={() => setShowNewChapterDialog(false)}>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const trimmed = titleInput.trim()
            if (!trimmed) return
            setShowNewChapterDialog(false)
            onCreate(trimmed)
          }}
        >
          <span className="eyebrow">NEW CHAPTER</span>
          <h2>Chapter title</h2>
          <input
            value={titleInput}
            onChange={(event) => setTitleInput(event.target.value)}
            placeholder="Untitled Chapter"
          />
          <div className="modal-actions">
            <button type="button" onClick={() => setShowNewChapterDialog(false)}>Cancel</button>
            <button type="submit" className="primary" disabled={!titleInput.trim()}>Create</button>
          </div>
        </form>
      </dialog>
    </div>
  )
}
