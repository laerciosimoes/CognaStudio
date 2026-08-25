// src/App.test.tsx
// ou src/__tests__/App.test.tsx — ajuste os imports relativos

import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import App from '../App'
import type { Workspace } from '../lib/workspace'

const mocks = vi.hoisted(() => ({
    openDialog: vi.fn(),

    createWorkspace: vi.fn(),
    getLastWorkspace: vi.fn(),
    openWorkspace: vi.fn(),
    saveBrief: vi.fn(),
    saveStrategy: vi.fn(),
    saveOutline: vi.fn(),
    setLastWorkspace: vi.fn(),
    updateStatus: vi.fn(),
    updateTitle: vi.fn(),

    listChapters: vi.fn(),
    createChapter: vi.fn(),
    readChapter: vi.fn(),
    saveChapter: vi.fn(),
    publishBook: vi.fn(),
}))

vi.mock('@tauri-apps/plugin-dialog', () => ({
    open: mocks.openDialog,
}))

vi.mock('../lib/workspace', async (importOriginal) => {
    const original =
        await importOriginal<typeof import('../lib/workspace')>()

    return {
        ...original,
        createWorkspace: mocks.createWorkspace,
        getLastWorkspace: mocks.getLastWorkspace,
        openWorkspace: mocks.openWorkspace,
        saveBrief: mocks.saveBrief,
        saveStrategy: mocks.saveStrategy,
        saveOutline: mocks.saveOutline,
        setLastWorkspace: mocks.setLastWorkspace,
        updateStatus: mocks.updateStatus,
        updateTitle: mocks.updateTitle,
    }
})

vi.mock('../lib/chapters', async (importOriginal) => {
    const original =
        await importOriginal<typeof import('../lib/chapters')>()

    return {
        ...original,
        listChapters: mocks.listChapters,
        createChapter: mocks.createChapter,
        readChapter: mocks.readChapter,
        saveChapter: mocks.saveChapter,
        publishBook: mocks.publishBook,
    }
})

vi.mock('../components/Sidebar', () => ({
    default: ({
        workspace,
        onCreate,
        onOpen,
        onStatusChange,
    }: {
        workspace: Workspace | null
        onCreate: () => void
        onOpen: () => void
        onStatusChange: (status: string) => void
    }) => (
        <aside>
            <div data-testid="sidebar-workspace">
                {workspace?.metadata.title ?? 'No workspace'}
            </div>

            <button type="button" onClick={onCreate}>
                New book
            </button>

            <button type="button" onClick={onOpen}>
                Open workspace
            </button>

            <button
                type="button"
                onClick={() => onStatusChange('complete')}
            >
                Complete project
            </button>
        </aside>
    ),
}))

vi.mock('../components/Stepper', () => ({
    default: ({
        activePhase,
        strategyUnlocked,
        outlineUnlocked,
        chaptersUnlocked,
        publishUnlocked,
        disabled,
        onPhaseChange,
    }: {
        activePhase: string
        strategyUnlocked: boolean
        outlineUnlocked: boolean
        chaptersUnlocked: boolean
        publishUnlocked: boolean
        disabled: boolean
        onPhaseChange: (phase: 'brief' | 'strategy' | 'outline' | 'chapters' | 'publish') => void
    }) => (
        <div>
            <span data-testid="active-phase">{activePhase}</span>
            <span data-testid="strategy-unlocked">
                {String(strategyUnlocked)}
            </span>
            <span data-testid="outline-unlocked">
                {String(outlineUnlocked)}
            </span>
            <span data-testid="chapters-unlocked">
                {String(chaptersUnlocked)}
            </span>
            <span data-testid="publish-unlocked">
                {String(publishUnlocked)}
            </span>
            <span data-testid="stepper-disabled">
                {String(disabled)}
            </span>

            <button
                type="button"
                disabled={disabled}
                onClick={() => onPhaseChange('brief')}
            >
                Brief phase
            </button>

            <button
                type="button"
                disabled={disabled || !strategyUnlocked}
                onClick={() => onPhaseChange('strategy')}
            >
                Strategy phase
            </button>

            <button
                type="button"
                disabled={disabled || !outlineUnlocked}
                onClick={() => onPhaseChange('outline')}
            >
                Outline phase
            </button>

            <button
                type="button"
                disabled={disabled || !chaptersUnlocked}
                onClick={() => onPhaseChange('chapters')}
            >
                Chapters phase
            </button>

            <button
                type="button"
                disabled={disabled || !publishUnlocked}
                onClick={() => onPhaseChange('publish')}
            >
                Publish phase
            </button>
        </div>
    ),
}))

vi.mock('../components/ArtifactEditor', () => ({
    default: ({
        title,
        value,
        dirty,
        disabled,
        onChange,
    }: {
        title: string
        value: string
        dirty: boolean
        disabled: boolean
        onChange: (value: string) => void
    }) => (
        <section>
            <h2>{title}</h2>

            <textarea
                aria-label={title}
                value={value}
                disabled={disabled}
                onChange={(event) => onChange(event.target.value)}
            />

            <span data-testid="editor-dirty">{String(dirty)}</span>
        </section>
    ),
}))

vi.mock('../components/NewBookDialog', () => ({
    default: ({
        open,
        onConfirm,
        onCancel,
    }: {
        open: boolean
        onConfirm: (title: string) => void
        onCancel: () => void
    }) =>
        open ? (
            <div role="dialog">
                <button
                    type="button"
                    onClick={() => onConfirm('My New Book')}
                >
                    Confirm title
                </button>

                <button type="button" onClick={onCancel}>
                    Cancel dialog
                </button>
            </div>
        ) : null,
}))

vi.mock('../components/ChaptersPanel', () => ({
    default: ({
        chapters,
        selected,
        content,
        dirty,
        disabled,
        onSelect,
        onCreate,
        onChange,
        onSave,
    }: {
        chapters: { filename: string; title: string; order: number }[]
        selected: string | null
        content: string
        dirty: boolean
        disabled: boolean
        onSelect: (filename: string) => void
        onCreate: (title: string) => void
        onChange: (value: string) => void
        onSave: () => void
    }) => (
        <div>
            <span data-testid="selected-chapter">{selected ?? ''}</span>
            <span data-testid="chapter-dirty">{String(dirty)}</span>

            <ul>
                {chapters.map((chapter) => (
                    <li key={chapter.filename}>
                        <button type="button" onClick={() => onSelect(chapter.filename)}>
                            {chapter.title}
                        </button>
                    </li>
                ))}
            </ul>

            <button type="button" onClick={() => onCreate('Test Chapter')}>
                Add chapter
            </button>

            <textarea
                aria-label="Chapter content"
                value={content}
                disabled={disabled}
                onChange={(event) => onChange(event.target.value)}
            />

            <button type="button" onClick={onSave}>
                Save chapter
            </button>
        </div>
    ),
}))

vi.mock('../components/PublishPanel', () => ({
    default: ({
        disabled,
        lastPublishPath,
        onPublish,
    }: {
        disabled: boolean
        lastPublishPath: string | null
        onPublish: () => void
    }) => (
        <div>
            <button type="button" disabled={disabled} onClick={onPublish}>
                Publish book
            </button>
            {lastPublishPath && (
                <span data-testid="last-publish-path">{lastPublishPath}</span>
            )}
        </div>
    ),
}))

const existingWorkspace: Workspace = {
    root: '/books/existing',
    metadata: {
        title: 'Existing Book',
        author: 'Laercio',
        language: 'en',
        status: 'draft',
    },
    brief: '# Existing brief',
    strategy: '# Existing strategy',
    outline: '# Existing outline',
}

const createdWorkspace: Workspace = {
    root: '/books/new',
    metadata: {
        title: 'My New Book',
        author: '',
        language: 'en',
        status: 'draft',
    },
    brief: '# New brief',
    strategy: '# Book Strategy',
    outline: 'parts: []\n',
}

describe('App', () => {
    beforeEach(() => {
        vi.clearAllMocks()

        mocks.getLastWorkspace.mockResolvedValue(null)
        mocks.setLastWorkspace.mockResolvedValue(undefined)
        mocks.saveBrief.mockResolvedValue(undefined)
        mocks.saveStrategy.mockResolvedValue(undefined)
        mocks.saveOutline.mockResolvedValue(undefined)
        mocks.listChapters.mockResolvedValue([])
        mocks.saveChapter.mockResolvedValue(undefined)
    })

    it('renders the initial state without a workspace', async () => {
        render(<App />)

        expect(
            screen.getByRole('heading', {
                name: 'Start your next work',
            }),
        ).toBeInTheDocument()

        expect(
            screen.getByText('Create or open a local book workspace.'),
        ).toBeInTheDocument()

        expect(
            screen.getByRole('button', { name: /save/i }),
        ).toBeDisabled()

        expect(screen.getByTestId('stepper-disabled')).toHaveTextContent(
            'true',
        )

        await waitFor(() => {
            expect(mocks.getLastWorkspace).toHaveBeenCalledOnce()
        })
    })

    it('automatically opens the last workspace', async () => {
        mocks.getLastWorkspace.mockResolvedValue('/books/existing')
        mocks.openWorkspace.mockResolvedValue(existingWorkspace)

        render(<App />)

        expect(
            await screen.findByRole('heading', {
                name: 'Existing Book',
            }),
        ).toBeInTheDocument()

        expect(screen.getByText('Opened Existing Book')).toBeInTheDocument()

        expect(screen.getByLabelText('Book brief')).toHaveValue(
            '# Existing brief',
        )

        expect(mocks.openWorkspace).toHaveBeenCalledWith(
            '/books/existing',
        )

        expect(mocks.setLastWorkspace).toHaveBeenCalledWith(
            '/books/existing',
        )

        expect(screen.getByTestId('strategy-unlocked')).toHaveTextContent(
            'true',
        )
    })

    it('shows an error when the last workspace cannot be reopened', async () => {
        mocks.getLastWorkspace.mockResolvedValue('/books/missing')
        mocks.openWorkspace.mockRejectedValue(
            new Error('Workspace not found'),
        )

        render(<App />)

        expect(
            await screen.findByText(
                'Could not reopen the last workspace — it may have moved or been deleted.',
            ),
        ).toBeInTheDocument()
    })

    it('opens and cancels the new-book dialog', async () => {
        const user = userEvent.setup()

        render(<App />)

        await user.click(
            screen.getByRole('button', { name: 'New book' }),
        )

        expect(screen.getByRole('dialog')).toBeInTheDocument()

        await user.click(
            screen.getByRole('button', { name: 'Cancel dialog' }),
        )

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('creates a workspace after confirming a title and folder', async () => {
        const user = userEvent.setup()

        mocks.openDialog.mockResolvedValue('/books/new')
        mocks.createWorkspace.mockResolvedValue(createdWorkspace)

        render(<App />)

        await user.click(
            screen.getByRole('button', { name: 'New book' }),
        )

        await user.click(
            screen.getByRole('button', { name: 'Confirm title' }),
        )

        expect(mocks.openDialog).toHaveBeenCalledWith({
            directory: true,
            multiple: false,
            createDirectories: true,
        })

        await waitFor(() => {
            expect(mocks.createWorkspace).toHaveBeenCalledWith(
                '/books/new',
                {
                    title: 'My New Book',
                    author: '',
                    language: 'en',
                    status: 'draft',
                },
            )
        })

        expect(
            await screen.findByRole('heading', {
                name: 'My New Book',
            }),
        ).toBeInTheDocument()

        expect(screen.getByText('Workspace created at /books/new'))
            .toBeInTheDocument()

        expect(mocks.setLastWorkspace).toHaveBeenCalledWith('/books/new')

        expect(screen.getByTestId('strategy-unlocked')).toHaveTextContent(
            'false',
        )
    })

    it('does not create a workspace when folder selection is cancelled', async () => {
        const user = userEvent.setup()

        mocks.openDialog.mockResolvedValue(null)

        render(<App />)

        await user.click(
            screen.getByRole('button', { name: 'New book' }),
        )

        await user.click(
            screen.getByRole('button', { name: 'Confirm title' }),
        )

        await waitFor(() => {
            expect(mocks.openDialog).toHaveBeenCalled()
        })

        expect(mocks.createWorkspace).not.toHaveBeenCalled()
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('opens a selected workspace', async () => {
        const user = userEvent.setup()

        mocks.openDialog.mockResolvedValue('/books/existing')
        mocks.openWorkspace.mockResolvedValue(existingWorkspace)

        render(<App />)

        await user.click(
            screen.getByRole('button', { name: 'Open workspace' }),
        )

        expect(
            await screen.findByRole('heading', {
                name: 'Existing Book',
            }),
        ).toBeInTheDocument()

        expect(mocks.openWorkspace).toHaveBeenCalledWith(
            '/books/existing',
        )

        expect(screen.getByText('Opened Existing Book')).toBeInTheDocument()
    })

    it('shows an error when a selected folder is not a workspace', async () => {
        const user = userEvent.setup()

        mocks.openDialog.mockResolvedValue('/invalid-folder')
        mocks.openWorkspace.mockRejectedValue(
            new Error('Invalid workspace'),
        )

        render(<App />)

        await user.click(
            screen.getByRole('button', { name: 'Open workspace' }),
        )

        expect(
            await screen.findByText(
                'Could not open "/invalid-folder" — not a valid CognaStudio workspace.',
            ),
        ).toBeInTheDocument()
    })

    it('saves changes to the book brief', async () => {
        const user = userEvent.setup()

        mocks.getLastWorkspace.mockResolvedValue('/books/existing')
        mocks.openWorkspace.mockResolvedValue(existingWorkspace)

        render(<App />)

        const editor = await screen.findByLabelText('Book brief')
        const saveButton = screen.getByRole('button', { name: /save/i })

        expect(saveButton).toBeDisabled()

        await user.clear(editor)
        await user.type(editor, '# Updated brief')

        expect(saveButton).toBeEnabled()
        expect(screen.getByTestId('editor-dirty')).toHaveTextContent('true')

        await user.click(saveButton)

        await waitFor(() => {
            expect(mocks.saveBrief).toHaveBeenCalledWith(
                '/books/existing',
                '# Updated brief',
            )
        })

        expect(screen.getByText('brief.md saved.')).toBeInTheDocument()
        expect(saveButton).toBeDisabled()

        expect(screen.getByTestId('strategy-unlocked')).toHaveTextContent(
            'true',
        )
    })

    it('switches to strategy and saves strategy changes', async () => {
        const user = userEvent.setup()

        mocks.getLastWorkspace.mockResolvedValue('/books/existing')
        mocks.openWorkspace.mockResolvedValue(existingWorkspace)

        render(<App />)

        await screen.findByRole('heading', { name: 'Existing Book' })

        await user.click(
            screen.getByRole('button', { name: 'Strategy phase' }),
        )

        expect(screen.getByTestId('active-phase')).toHaveTextContent(
            'strategy',
        )

        const editor = screen.getByLabelText('Book strategy')

        await user.clear(editor)
        await user.type(editor, '# Updated strategy')

        await user.click(
            screen.getByRole('button', { name: /save/i }),
        )

        await waitFor(() => {
            expect(mocks.saveStrategy).toHaveBeenCalledWith(
                '/books/existing',
                '# Updated strategy',
            )
        })

        expect(screen.getByText('strategy.md saved.')).toBeInTheDocument()
    })

    it('updates the workspace status', async () => {
        const user = userEvent.setup()

        mocks.getLastWorkspace.mockResolvedValue('/books/existing')
        mocks.openWorkspace.mockResolvedValue(existingWorkspace)

        const updatedMetadata = {
            ...existingWorkspace.metadata,
            status: 'complete',
        }

        mocks.updateStatus.mockResolvedValue(updatedMetadata)

        render(<App />)

        await screen.findByRole('heading', { name: 'Existing Book' })

        await user.click(
            screen.getByRole('button', {
                name: 'Complete project',
            }),
        )

        await waitFor(() => {
            expect(mocks.updateStatus).toHaveBeenCalledWith(
                '/books/existing',
                'complete',
            )
        })
    })

    it('renames the workspace title on double-click', async () => {
        const user = userEvent.setup()

        mocks.getLastWorkspace.mockResolvedValue('/books/existing')
        mocks.openWorkspace.mockResolvedValue(existingWorkspace)

        const updatedMetadata = {
            ...existingWorkspace.metadata,
            title: 'Renamed Book',
        }

        mocks.updateTitle.mockResolvedValue(updatedMetadata)

        render(<App />)

        const heading = await screen.findByRole('heading', {
            name: 'Existing Book',
        })

        await user.dblClick(heading)

        const titleInput = screen.getByLabelText('Workspace title')

        expect(titleInput).toHaveValue('Existing Book')

        await user.clear(titleInput)
        await user.type(titleInput, 'Renamed Book{Enter}')

        await waitFor(() => {
            expect(mocks.updateTitle).toHaveBeenCalledWith(
                '/books/existing',
                'Renamed Book',
            )
        })

        expect(
            await screen.findByRole('heading', { name: 'Renamed Book' }),
        ).toBeInTheDocument()
    })

    it('cancels a title edit on Escape without saving', async () => {
        const user = userEvent.setup()

        mocks.getLastWorkspace.mockResolvedValue('/books/existing')
        mocks.openWorkspace.mockResolvedValue(existingWorkspace)

        render(<App />)

        const heading = await screen.findByRole('heading', {
            name: 'Existing Book',
        })

        await user.dblClick(heading)

        const titleInput = screen.getByLabelText('Workspace title')

        await user.clear(titleInput)
        await user.type(titleInput, 'Discarded Title{Escape}')

        expect(
            screen.getByRole('heading', { name: 'Existing Book' }),
        ).toBeInTheDocument()

        expect(mocks.updateTitle).not.toHaveBeenCalled()
    })

    it('switches to outline and saves outline changes', async () => {
        const user = userEvent.setup()

        mocks.getLastWorkspace.mockResolvedValue('/books/existing')
        mocks.openWorkspace.mockResolvedValue(existingWorkspace)

        render(<App />)

        await screen.findByRole('heading', { name: 'Existing Book' })

        await user.click(
            screen.getByRole('button', { name: 'Outline phase' }),
        )

        expect(screen.getByTestId('active-phase')).toHaveTextContent(
            'outline',
        )

        const editor = screen.getByLabelText('Book outline')

        await user.clear(editor)
        await user.type(editor, 'parts:\n  - Updated')

        await user.click(
            screen.getByRole('button', { name: /save/i }),
        )

        await waitFor(() => {
            expect(mocks.saveOutline).toHaveBeenCalledWith(
                '/books/existing',
                'parts:\n  - Updated',
            )
        })

        expect(screen.getByText('outline.yaml saved.')).toBeInTheDocument()
        expect(screen.getByTestId('chapters-unlocked')).toHaveTextContent(
            'true',
        )
    })

    it('creates a chapter and unlocks publish', async () => {
        const user = userEvent.setup()

        mocks.getLastWorkspace.mockResolvedValue('/books/existing')
        mocks.openWorkspace.mockResolvedValue(existingWorkspace)
        mocks.createChapter.mockResolvedValue({
            filename: '01-test-chapter.md',
            title: 'Test Chapter',
            order: 1,
        })
        mocks.readChapter.mockResolvedValue('# Test Chapter\n\n')

        render(<App />)

        await screen.findByRole('heading', { name: 'Existing Book' })

        await user.click(
            screen.getByRole('button', { name: 'Chapters phase' }),
        )

        expect(screen.getByTestId('publish-unlocked')).toHaveTextContent(
            'false',
        )

        await user.click(
            screen.getByRole('button', { name: 'Add chapter' }),
        )

        await waitFor(() => {
            expect(mocks.createChapter).toHaveBeenCalledWith(
                '/books/existing',
                'Test Chapter',
            )
        })

        expect(
            await screen.findByRole('button', { name: 'Test Chapter' }),
        ).toBeInTheDocument()

        expect(screen.getByTestId('publish-unlocked')).toHaveTextContent(
            'true',
        )

        const editor = screen.getByLabelText('Chapter content')

        await user.clear(editor)
        await user.type(editor, '# Test Chapter\n\nUpdated body')

        await user.click(
            screen.getByRole('button', { name: 'Save chapter' }),
        )

        await waitFor(() => {
            expect(mocks.saveChapter).toHaveBeenCalledWith(
                '/books/existing',
                '01-test-chapter.md',
                '# Test Chapter\n\nUpdated body',
            )
        })
    })

    it('publishes the book', async () => {
        const user = userEvent.setup()

        mocks.getLastWorkspace.mockResolvedValue('/books/existing')
        mocks.openWorkspace.mockResolvedValue(existingWorkspace)
        mocks.listChapters.mockResolvedValue([
            { filename: '01-intro.md', title: 'Intro', order: 1 },
        ])
        mocks.readChapter.mockResolvedValue('# Intro\n\n')
        mocks.publishBook.mockResolvedValue('/books/existing/exports/book.md')

        render(<App />)

        await screen.findByRole('heading', { name: 'Existing Book' })

        expect(screen.getByTestId('publish-unlocked')).toHaveTextContent(
            'true',
        )

        await user.click(
            screen.getByRole('button', { name: 'Publish phase' }),
        )

        await user.click(
            screen.getByRole('button', { name: 'Publish book' }),
        )

        await waitFor(() => {
            expect(mocks.publishBook).toHaveBeenCalledWith('/books/existing')
        })

        expect(screen.getByTestId('last-publish-path')).toHaveTextContent(
            '/books/existing/exports/book.md',
        )

        expect(
            screen.getByText(
                'Published to /books/existing/exports/book.md',
            ),
        ).toBeInTheDocument()
    })
})