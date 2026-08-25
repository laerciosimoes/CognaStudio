import { BookOpen, FolderOpen, Settings, Sparkles } from 'lucide-react'
import type { Workspace } from '../lib/workspace'

const STATUS_OPTIONS = ['draft', 'in-progress', 'complete'] as const

interface SidebarProps {
  workspace: Workspace | null
  onCreate: () => void
  onOpen: () => void
  onStatusChange: (status: string) => void
  onOpenAiSettings: () => void
}

export default function Sidebar({ workspace, onCreate, onOpen, onStatusChange, onOpenAiSettings }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="brand"><Sparkles size={22} /><strong>CognaStudio</strong></div>
      <p className="tagline">Where ideas become artifacts.</p>
      <nav>
        <button type="button" onClick={onCreate}><BookOpen size={17} />New book</button>
        <button type="button" onClick={onOpen}><FolderOpen size={17} />Open workspace</button>
        <button type="button" onClick={onOpenAiSettings}><Settings size={17} />AI Settings</button>
      </nav>
      {workspace && (
        <section className="project-card">
          <span>Current project</span>
          <strong>{workspace.metadata.title}</strong>
          <small>{workspace.root}</small>
          <select
            className="status-select"
            value={workspace.metadata.status}
            onChange={(event) => onStatusChange(event.target.value)}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </section>
      )}
    </aside>
  )
}
