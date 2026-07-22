import { useState } from 'react'
import { open } from '@tauri-apps/plugin-dialog'
import { BookOpen, FolderOpen, Save, Sparkles } from 'lucide-react'
import { createWorkspace, openWorkspace, saveBrief, type Workspace } from './lib/workspace'

const initialBrief = `# Book Brief\n\n## Purpose\n\nDescribe why this book should exist.\n\n## Audience\n\nWho should read it?\n\n## Reader transformation\n\nWhat should change after reading it?\n`

export default function App() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const [brief, setBrief] = useState(initialBrief)
  const [message, setMessage] = useState('Create or open a local book workspace.')

  async function chooseFolder(): Promise<string | null> {
    const selected = await open({ directory: true, multiple: false, createDirectories: true })
    return typeof selected === 'string' ? selected : null
  }

  async function handleCreate() {
    const root = await chooseFolder()
    if (!root) return

    const title = window.prompt('Book title', 'Untitled Book')?.trim()
    if (!title) return

    const result = await createWorkspace(root, {
      title,
      author: '',
      language: 'en',
      status: 'draft',
    })
    setWorkspace(result)
    setBrief(result.brief)
    setMessage(`Workspace created at ${result.root}`)
  }

  async function handleOpen() {
    const root = await chooseFolder()
    if (!root) return
    const result = await openWorkspace(root)
    setWorkspace(result)
    setBrief(result.brief)
    setMessage(`Opened ${result.metadata.title}`)
  }

  async function handleSave() {
    if (!workspace) return
    await saveBrief(workspace.root, brief)
    setMessage('brief.md saved.')
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><Sparkles size={22} /><strong>CognaStudio</strong></div>
        <p className="tagline">Where ideas become artifacts.</p>
        <nav>
          <button onClick={handleCreate}><BookOpen size={17} />New book</button>
          <button onClick={handleOpen}><FolderOpen size={17} />Open workspace</button>
        </nav>
        {workspace && (
          <section className="project-card">
            <span>Current project</span>
            <strong>{workspace.metadata.title}</strong>
            <small>{workspace.root}</small>
          </section>
        )}
      </aside>

      <section className="content">
        <header>
          <div>
            <span className="eyebrow">BOOK WORKSPACE</span>
            <h1>{workspace?.metadata.title ?? 'Start your next work'}</h1>
          </div>
          <button className="primary" onClick={handleSave} disabled={!workspace}>
            <Save size={17} />Save
          </button>
        </header>

        <div className="stepper">
          <span className="active">1 Brief</span><span>2 Strategy</span><span>3 Outline</span><span>4 Chapters</span><span>5 Publish</span>
        </div>

        <article className="editor-card">
          <div className="editor-header">
            <div><span className="eyebrow">ARTIFACT</span><h2>Book brief</h2></div>
            <span className="status">Draft</span>
          </div>
          <textarea value={brief} onChange={(event) => setBrief(event.target.value)} spellCheck />
        </article>

        <footer>{message}</footer>
      </section>
    </main>
  )
}
