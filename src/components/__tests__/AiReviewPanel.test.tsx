// AiReviewPanel.test.tsx

import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import AiReviewPanel, { type AiReviewState } from '../AiReviewPanel'

function renderPanel(overrides: Partial<AiReviewState> = {}, disabled = false) {
  const onRequestReview = vi.fn()
  const onDismiss = vi.fn()

  render(
    <AiReviewPanel
      disabled={disabled}
      review={{
        reviewing: false,
        result: null,
        error: null,
        onRequestReview,
        onDismiss,
        ...overrides,
      }}
    />,
  )

  return { onRequestReview, onDismiss }
}

describe('AiReviewPanel', () => {
  it('renders the trigger button when idle', () => {
    renderPanel()

    expect(screen.getByRole('button', { name: 'Ask AI to review' })).toBeEnabled()
  })

  it('calls onRequestReview when clicked', () => {
    const { onRequestReview } = renderPanel()

    fireEvent.click(screen.getByRole('button', { name: 'Ask AI to review' }))

    expect(onRequestReview).toHaveBeenCalledOnce()
  })

  it('shows a loading state while reviewing', () => {
    renderPanel({ reviewing: true })

    expect(screen.getByRole('button', { name: 'Reviewing…' })).toBeDisabled()
    expect(screen.getAllByText('Reviewing…')).toHaveLength(2)
  })

  it('disables the trigger button when disabled', () => {
    renderPanel({}, true)

    expect(screen.getByRole('button', { name: 'Ask AI to review' })).toBeDisabled()
  })

  it('shows the error message when present', () => {
    renderPanel({ error: 'No API key configured for anthropic. Add one in Settings.' })

    expect(
      screen.getByText('No API key configured for anthropic. Add one in Settings.'),
    ).toBeInTheDocument()
  })

  it('shows the result and calls onDismiss', () => {
    const { onDismiss } = renderPanel({ result: 'Looks great.' })

    expect(screen.getByText('Looks great.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))

    expect(onDismiss).toHaveBeenCalledOnce()
  })
})
