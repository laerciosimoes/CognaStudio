import { useEffect, useRef, useState } from 'react'

interface NewBookDialogProps {
  open: boolean
  onConfirm: (title: string) => void
  onCancel: () => void
}

export default function NewBookDialog({ open, onConfirm, onCancel }: NewBookDialogProps) {
  const [titleInput, setTitleInput] = useState('Untitled Book')
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      setTitleInput('Untitled Book')
      dialog.showModal()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog ref={dialogRef} className="modal" onCancel={onCancel}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const trimmed = titleInput.trim()
          if (!trimmed) return
          onConfirm(trimmed)
        }}
      >
        <span className="eyebrow">NEW BOOK</span>
        <h2>Book title</h2>
        <input
          value={titleInput}
          onChange={(event) => setTitleInput(event.target.value)}
          placeholder="Untitled Book"
        />
        <div className="modal-actions">
          <button type="button" onClick={onCancel}>Cancel</button>
          <button type="submit" className="primary" disabled={!titleInput.trim()}>Continue</button>
        </div>
      </form>
    </dialog>
  )
}
