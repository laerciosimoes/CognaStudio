import { open } from '@tauri-apps/plugin-dialog'
import { Save } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import AiSettingsDialog from './components/AiSettingsDialog'
import ArtifactEditor from './components/ArtifactEditor'
import ChaptersPanel from './components/ChaptersPanel'
import NewBookDialog from './components/NewBookDialog'
import PublishPanel from './components/PublishPanel'
import Sidebar from './components/Sidebar'
import Stepper, { type Phase } from './components/Stepper'
import { useAiReview } from './hooks/useAiReview'
import {
  type ChapterSummary,
  createChapter,
  listChapters,
  publishBook,
  readChapter,
  saveChapter,
} from './lib/chapters'
import {
  createWorkspace,
  getLastWorkspace,
  openWorkspace,
  saveBrief,
  saveOutline,
  saveStrategy,
  setLastWorkspace,
  updateStatus,
  updateTitle,
  type Workspace,
} from './lib/workspace'

const initialBrief = `# Book Brief\n\n## Purpose\n\nDescribe why this book should exist.\n\n## Audience\n\nWho should read it?\n\n## Reader transformation\n\nWhat should change after reading it?\n`
const initialStrategy = '# Book Strategy\n'
const initialOutline = 'parts: []\n'

async function chooseFolder(): Promise<string | null> {
  const selected = await open({ directory: true, multiple: false, createDirectories: true })
  return typeof selected === 'string' ? selected : null
}

function isDocumentPhase(phase: Phase): phase is 'brief' | 'strategy' | 'outline' {
  return phase === 'brief' || phase === 'strategy' || phase === 'outline'
}

export default function App() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const [brief, setBrief] = useState(initialBrief)
  const [briefDirty, setBriefDirty] = useState(false)
  const [strategy, setStrategy] = useState(initialStrategy)
  const [strategyDirty, setStrategyDirty] = useState(false)
  const [strategyUnlocked, setStrategyUnlocked] = useState(false)
  const [outline, setOutline] = useState(initialOutline)
  const [outlineDirty, setOutlineDirty] = useState(false)
  const [outlineUnlocked, setOutlineUnlocked] = useState(false)
  const [chapters, setChapters] = useState<ChapterSummary[]>([])
  const [chaptersUnlocked, setChaptersUnlocked] = useState(false)
  const [selectedChapter, setSelectedChapter] = useState<string | null>(null)
  const [chapterContent, setChapterContent] = useState('')
  const [chapterDirty, setChapterDirty] = useState(false)
  const [publishUnlocked, setPublishUnlocked] = useState(false)
  const [lastPublishPath, setLastPublishPath] = useState<string | null>(null)
  const [activePhase, setActivePhase] = useState<Phase>('brief')
  const [message, setMessage] = useState('Create or open a local book workspace.')
  const [showTitleDialog, setShowTitleDialog] = useState(false)
  const [showAiSettingsDialog, setShowAiSettingsDialog] = useState(false)
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState('')
  const autoLoadAttempted = useRef(false)
  const documentReview = useAiReview()

  const loadWorkspace = useCallback(async (root: string) => {
    const result = await openWorkspace(root)
    setWorkspace(result)
    setBrief(result.brief)
    setBriefDirty(false)
    setStrategy(result.strategy)
    setStrategyDirty(false)
    setStrategyUnlocked(true)
    setOutline(result.outline)
    setOutlineDirty(false)
    setOutlineUnlocked(true)
    setLastPublishPath(null)
    setActivePhase('brief')
    documentReview.dismiss()

    const chapterList = await listChapters(root)
    setChapters(chapterList)
    setChaptersUnlocked(true)
    setPublishUnlocked(chapterList.length > 0)

    if (chapterList.length > 0) {
      const firstChapter = chapterList[0]
      const firstChapterContent = await readChapter(root, firstChapter.filename)
      setSelectedChapter(firstChapter.filename)
      setChapterContent(firstChapterContent)
    } else {
      setSelectedChapter(null)
      setChapterContent('')
    }
    setChapterDirty(false)

    setMessage(`Opened ${result.metadata.title}`)
    await setLastWorkspace(root)
  }, [documentReview.dismiss])

  useEffect(() => {
    if (autoLoadAttempted.current) return
    autoLoadAttempted.current = true
    void (async () => {
      const lastRoot = await getLastWorkspace()
      if (!lastRoot) return
      try {
        await loadWorkspace(lastRoot)
      } catch {
        setMessage('Could not reopen the last workspace — it may have moved or been deleted.')
      }
    })()
  }, [loadWorkspace])

  function handleCreate() {
    setShowTitleDialog(true)
  }

  async function confirmCreate(title: string) {
    const root = await chooseFolder()
    if (!root) return

    const result = await createWorkspace(root, {
      title,
      author: '',
      language: 'en',
      status: 'draft',
    })
    setWorkspace(result)
    setBrief(result.brief)
    setBriefDirty(false)
    setStrategy(result.strategy)
    setStrategyDirty(false)
    setStrategyUnlocked(false)
    setOutline(result.outline)
    setOutlineDirty(false)
    setOutlineUnlocked(false)
    setChapters([])
    setChaptersUnlocked(false)
    setSelectedChapter(null)
    setChapterContent('')
    setChapterDirty(false)
    setPublishUnlocked(false)
    setLastPublishPath(null)
    setActivePhase('brief')
    documentReview.dismiss()
    setMessage(`Workspace created at ${result.root}`)
    await setLastWorkspace(result.root)
  }

  async function handleOpen() {
    const root = await chooseFolder()
    if (!root) return
    try {
      await loadWorkspace(root)
    } catch {
      setMessage(`Could not open "${root}" — not a valid CognaStudio workspace.`)
    }
  }

  async function handleSaveBrief() {
    if (!workspace) return
    await saveBrief(workspace.root, brief)
    setWorkspace((current) => (current ? { ...current, brief } : current))
    setBriefDirty(false)
    setStrategyUnlocked(true)
    setMessage('brief.md saved.')
  }

  async function handleSaveStrategy() {
    if (!workspace) return
    await saveStrategy(workspace.root, strategy)
    setWorkspace((current) => (current ? { ...current, strategy } : current))
    setStrategyDirty(false)
    setOutlineUnlocked(true)
    setMessage('strategy.md saved.')
  }

  async function handleSaveOutline() {
    if (!workspace) return
    await saveOutline(workspace.root, outline)
    setWorkspace((current) => (current ? { ...current, outline } : current))
    setOutlineDirty(false)
    setChaptersUnlocked(true)
    setMessage('outline.yaml saved.')
  }

  function handleSaveActive() {
    if (activePhase === 'brief') void handleSaveBrief()
    else if (activePhase === 'strategy') void handleSaveStrategy()
    else if (activePhase === 'outline') void handleSaveOutline()
  }

  async function handleStatusChange(status: string) {
    if (!workspace) return
    const metadata = await updateStatus(workspace.root, status)
    setWorkspace((current) => (current ? { ...current, metadata } : current))
  }

  function handleStartEditTitle() {
    if (!workspace) return
    setTitleDraft(workspace.metadata.title)
    setIsEditingTitle(true)
  }

  async function handleCommitTitle() {
    setIsEditingTitle(false)
    if (!workspace) return
    const trimmed = titleDraft.trim()
    if (!trimmed || trimmed === workspace.metadata.title) return
    try {
      const metadata = await updateTitle(workspace.root, trimmed)
      setWorkspace((current) => (current ? { ...current, metadata } : current))
    } catch {
      setMessage('Could not rename the workspace title.')
    }
  }


  async function handleSelectChapter(filename: string) {
    if (!workspace) return
    const content = await readChapter(workspace.root, filename)
    setSelectedChapter(filename)
    setChapterContent(content)
    setChapterDirty(false)
  }

  async function handleCreateChapter(title: string) {
    if (!workspace) return
    const summary = await createChapter(workspace.root, title)
    setChapters((current) => [...current, summary].sort((a, b) => a.order - b.order))
    setPublishUnlocked(true)
    const content = await readChapter(workspace.root, summary.filename)
    setSelectedChapter(summary.filename)
    setChapterContent(content)
    setChapterDirty(false)
    setMessage(`Chapter "${title}" created.`)
  }

  async function handleSaveChapter() {
    if (!workspace || !selectedChapter) return
    await saveChapter(workspace.root, selectedChapter, chapterContent)
    setChapterDirty(false)
    setMessage(`${selectedChapter} saved.`)
  }

  async function handlePublish() {
    if (!workspace) return
    const path = await publishBook(workspace.root)
    setLastPublishPath(path)
    setMessage(`Published to ${path}`)
  }

  let activeDirty = outlineDirty
  if (activePhase === 'brief') activeDirty = briefDirty
  else if (activePhase === 'strategy') activeDirty = strategyDirty

  function buildDocumentReview(artifactType: string, value: string) {
    return {
      reviewing: documentReview.reviewing,
      result: documentReview.result,
      error: documentReview.error,
      onRequestReview: () => documentReview.requestReview(artifactType, value),
      onDismiss: documentReview.dismiss,
    }
  }

  function handlePhaseChange(phase: Phase) {
    setActivePhase(phase)
    documentReview.dismiss()
  }

  return (
    <main className="app-shell">
      <Sidebar
        workspace={workspace}
        onCreate={handleCreate}
        onOpen={handleOpen}
        onStatusChange={(status) => void handleStatusChange(status)}
        onOpenAiSettings={() => setShowAiSettingsDialog(true)}
      />

      <section className="content">
        <header>
          <div>
            <span className="eyebrow">BOOK WORKSPACE</span>
            {isEditingTitle ? (
              <input
                ref={(el) => el?.focus()}
                aria-label="Workspace title"
                className="title-input"
                value={titleDraft}
                onChange={(event) => setTitleDraft(event.target.value)}
                onBlur={() => void handleCommitTitle()}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') event.currentTarget.blur()
                  else if (event.key === 'Escape') setIsEditingTitle(false)
                }}
              />
            ) : (
              <h1 onDoubleClick={handleStartEditTitle}>
                {workspace?.metadata.title ?? 'Start your next work'}
              </h1>
            )}
          </div>
          {isDocumentPhase(activePhase) && (
            <button
              type="button"
              className="primary"
              onClick={handleSaveActive}
              disabled={!workspace || !activeDirty}
            >
              <Save size={17} />Save
            </button>
          )}
        </header>

        <Stepper
          activePhase={activePhase}
          strategyUnlocked={strategyUnlocked}
          outlineUnlocked={outlineUnlocked}
          chaptersUnlocked={chaptersUnlocked}
          publishUnlocked={publishUnlocked}
          disabled={!workspace}
          onPhaseChange={handlePhaseChange}
        />

        {activePhase === 'brief' && (
          <ArtifactEditor
            title="Book brief"
            value={brief}
            dirty={briefDirty}
            disabled={!workspace}
            onChange={(value) => {
              setBrief(value)
              setBriefDirty(true)
            }}
            review={buildDocumentReview('brief', brief)}
          />
        )}

        {activePhase === 'strategy' && (
          <ArtifactEditor
            title="Book strategy"
            value={strategy}
            dirty={strategyDirty}
            disabled={!workspace}
            onChange={(value) => {
              setStrategy(value)
              setStrategyDirty(true)
            }}
            review={buildDocumentReview('strategy', strategy)}
          />
        )}

        {activePhase === 'outline' && (
          <ArtifactEditor
            title="Book outline"
            value={outline}
            dirty={outlineDirty}
            disabled={!workspace}
            onChange={(value) => {
              setOutline(value)
              setOutlineDirty(true)
            }}
            review={buildDocumentReview('outline', outline)}
          />
        )}

        {activePhase === 'chapters' && (
          <ChaptersPanel
            chapters={chapters}
            selected={selectedChapter}
            content={chapterContent}
            dirty={chapterDirty}
            disabled={!workspace}
            onSelect={(filename) => void handleSelectChapter(filename)}
            onCreate={(title) => void handleCreateChapter(title)}
            onChange={(value) => {
              setChapterContent(value)
              setChapterDirty(true)
            }}
            onSave={() => void handleSaveChapter()}
          />
        )}

        {activePhase === 'publish' && (
          <PublishPanel
            disabled={!workspace}
            lastPublishPath={lastPublishPath}
            onPublish={() => void handlePublish()}
          />
        )}

        <footer>{message}</footer>
      </section>

      <NewBookDialog
        open={showTitleDialog}
        onConfirm={(title) => {
          setShowTitleDialog(false)
          void confirmCreate(title)
        }}
        onCancel={() => setShowTitleDialog(false)}
      />

      <AiSettingsDialog open={showAiSettingsDialog} onClose={() => setShowAiSettingsDialog(false)} />
    </main>
  )
}
