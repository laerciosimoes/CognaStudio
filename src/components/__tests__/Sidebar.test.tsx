// Sidebar.test.tsx

import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { Workspace } from '../../lib/workspace'
import Sidebar from '../Sidebar'

const workspace: Workspace = {
  root: '/projects/my-book',
  metadata: {
    title: 'My First Book',
    author: '',
    language: 'en',
    status: 'draft',
  },
  brief: '',
  strategy: '',
  outline: '',
}

function renderSidebar({
  currentWorkspace = workspace,
}: {
  currentWorkspace?: Workspace | null
} = {}) {
  const onCreate = vi.fn()
  const onOpen = vi.fn()
  const onStatusChange = vi.fn()
  const onOpenAiSettings = vi.fn()

  render(
    <Sidebar
      workspace={currentWorkspace}
      onCreate={onCreate}
      onOpen={onOpen}
      onStatusChange={onStatusChange}
      onOpenAiSettings={onOpenAiSettings}
    />,
  )

  return {
    onCreate,
    onOpen,
    onStatusChange,
    onOpenAiSettings,
  }
}

describe('Sidebar', () => {
  it('renders the brand and tagline', () => {
    renderSidebar()

    expect(screen.getByText('CognaStudio')).toBeInTheDocument()
    expect(screen.getByText('Where ideas become artifacts.')).toBeInTheDocument()
  })

  it('renders the workspace action buttons', () => {
    renderSidebar()

    expect(
      screen.getByRole('button', { name: /new book/i }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: /open workspace/i }),
    ).toBeInTheDocument()
  })

  it('calls onCreate when New book is clicked', () => {
    const { onCreate } = renderSidebar()

    fireEvent.click(screen.getByRole('button', { name: /new book/i }))

    expect(onCreate).toHaveBeenCalledOnce()
  })

  it('calls onOpen when Open workspace is clicked', () => {
    const { onOpen } = renderSidebar()

    fireEvent.click(screen.getByRole('button', { name: /open workspace/i }))

    expect(onOpen).toHaveBeenCalledOnce()
  })

  it('calls onOpenAiSettings when AI Settings is clicked', () => {
    const { onOpenAiSettings } = renderSidebar()

    fireEvent.click(screen.getByRole('button', { name: /ai settings/i }))

    expect(onOpenAiSettings).toHaveBeenCalledOnce()
  })

  it('does not render project information when workspace is null', () => {
    renderSidebar({ currentWorkspace: null })

    expect(screen.queryByText('Current project')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('renders the current workspace information', () => {
    renderSidebar()

    expect(screen.getByText('Current project')).toBeInTheDocument()
    expect(screen.getByText('My First Book')).toBeInTheDocument()
    expect(screen.getByText('/projects/my-book')).toBeInTheDocument()
  })

  it('renders the workspace status as the selected value', () => {
    renderSidebar()

    expect(screen.getByRole('combobox')).toHaveValue('draft')
  })

  it('renders all available status options', () => {
    renderSidebar()

    const options = screen.getAllByRole('option')

    expect(options).toHaveLength(3)
    expect(options[0]).toHaveValue('draft')
    expect(options[1]).toHaveValue('in-progress')
    expect(options[2]).toHaveValue('complete')
  })

  it('calls onStatusChange when the status changes', () => {
    const { onStatusChange } = renderSidebar()

    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: 'in-progress' },
    })

    expect(onStatusChange).toHaveBeenCalledOnce()
    expect(onStatusChange).toHaveBeenCalledWith('in-progress')
  })
})