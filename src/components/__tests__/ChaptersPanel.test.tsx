// ChaptersPanel.test.tsx

import { fireEvent, render, screen } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import type { ChapterSummary } from '../../lib/chapters'
import ChaptersPanel from '../ChaptersPanel'

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.open = true
  })

  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false
  })
})

const chapters: ChapterSummary[] = [
  { filename: '01-intro.md', title: 'Introduction', order: 1 },
  { filename: '02-getting-started.md', title: 'Getting Started', order: 2 },
]

function renderPanel(overrides: Partial<Parameters<typeof ChaptersPanel>[0]> = {}) {
  const onSelect = vi.fn()
  const onCreate = vi.fn()
  const onChange = vi.fn()
  const onSave = vi.fn()

  render(
    <ChaptersPanel
      chapters={chapters}
      selected={null}
      content=""
      dirty={false}
      disabled={false}
      onSelect={onSelect}
      onCreate={onCreate}
      onChange={onChange}
      onSave={onSave}
      {...overrides}
    />,
  )

  return { onSelect, onCreate, onChange, onSave }
}

describe('ChaptersPanel', () => {
  it('renders every chapter with its order and title', () => {
    renderPanel()

    expect(screen.getByText('1. Introduction')).toBeInTheDocument()
    expect(screen.getByText('2. Getting Started')).toBeInTheDocument()
  })

  it('shows an empty state when there are no chapters', () => {
    renderPanel({ chapters: [] })

    expect(screen.getByText('No chapters yet.')).toBeInTheDocument()
  })

  it('calls onSelect when a chapter is clicked', () => {
    const { onSelect } = renderPanel()

    fireEvent.click(screen.getByText('1. Introduction'))

    expect(onSelect).toHaveBeenCalledWith('01-intro.md')
  })

  it('shows a placeholder when no chapter is selected', () => {
    renderPanel()

    expect(screen.getByText('Select a chapter to edit, or add a new one.')).toBeInTheDocument()
  })

  it('renders the editor for the selected chapter', () => {
    renderPanel({ selected: '01-intro.md', content: '# Introduction\n\nBody', dirty: true })

    expect(screen.getByRole('heading', { name: 'Introduction' })).toBeInTheDocument()
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('# Introduction\n\nBody')
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument()
  })

  it('disables the Save button when there is nothing to save', () => {
    renderPanel({ selected: '01-intro.md', dirty: false })

    expect(screen.getByRole('button', { name: 'Save chapter' })).toBeDisabled()
  })

  it('enables the Save button and calls onSave when dirty', () => {
    const { onSave } = renderPanel({ selected: '01-intro.md', dirty: true })

    const saveButton = screen.getByRole('button', { name: 'Save chapter' })
    expect(saveButton).toBeEnabled()

    fireEvent.click(saveButton)

    expect(onSave).toHaveBeenCalledOnce()
  })

  it('creates a chapter with the entered title', () => {
    const { onCreate } = renderPanel()

    fireEvent.click(screen.getByRole('button', { name: '+ Add chapter' }))
    fireEvent.change(screen.getByPlaceholderText('Untitled Chapter'), {
      target: { value: 'My New Chapter' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create' }))

    expect(onCreate).toHaveBeenCalledWith('My New Chapter')
  })

  it('does not create a chapter with a blank title', () => {
    const { onCreate } = renderPanel()

    fireEvent.click(screen.getByRole('button', { name: '+ Add chapter' }))
    fireEvent.change(screen.getByPlaceholderText('Untitled Chapter'), {
      target: { value: '   ' },
    })

    expect(screen.getByRole('button', { name: 'Create' })).toBeDisabled()
    expect(onCreate).not.toHaveBeenCalled()
  })

  it('disables the add-chapter control when disabled', () => {
    renderPanel({ disabled: true })

    expect(screen.getByRole('button', { name: '+ Add chapter' })).toBeDisabled()
  })
})
