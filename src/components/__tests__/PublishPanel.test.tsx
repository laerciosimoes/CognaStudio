// PublishPanel.test.tsx

import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import PublishPanel from '../PublishPanel'

describe('PublishPanel', () => {
  it('renders the publish button enabled when not disabled', () => {
    render(<PublishPanel disabled={false} lastPublishPath={null} onPublish={() => {}} />)

    expect(screen.getByRole('button', { name: 'Publish book' })).toBeEnabled()
  })

  it('disables the publish button when disabled', () => {
    render(<PublishPanel disabled lastPublishPath={null} onPublish={() => {}} />)

    expect(screen.getByRole('button', { name: 'Publish book' })).toBeDisabled()
  })

  it('calls onPublish when clicked', () => {
    const onPublish = vi.fn()
    render(<PublishPanel disabled={false} lastPublishPath={null} onPublish={onPublish} />)

    fireEvent.click(screen.getByRole('button', { name: 'Publish book' }))

    expect(onPublish).toHaveBeenCalledOnce()
  })

  it('does not show a publish result before publishing', () => {
    render(<PublishPanel disabled={false} lastPublishPath={null} onPublish={() => {}} />)

    expect(screen.queryByText(/Published to/)).not.toBeInTheDocument()
  })

  it('shows the last publish path once available', () => {
    render(
      <PublishPanel
        disabled={false}
        lastPublishPath="/books/demo/exports/book.md"
        onPublish={() => {}}
      />,
    )

    expect(screen.getByText('Published to /books/demo/exports/book.md')).toBeInTheDocument()
  })
})
