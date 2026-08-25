import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { AiReviewState } from '../AiReviewPanel'
import ArtifactEditor from '../ArtifactEditor'

function noopReview(overrides: Partial<AiReviewState> = {}): AiReviewState {
  return {
    reviewing: false,
    result: null,
    error: null,
    onRequestReview: () => {},
    onDismiss: () => {},
    ...overrides,
  }
}

describe('ArtifactEditor', () => {
  it('renders the title and current value', () => {
    render(
      <ArtifactEditor
        title="Book brief"
        value="Hello"
        dirty={false}
        disabled={false}
        onChange={() => {}}
        review={noopReview()}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Book brief' })).toBeDefined()
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('Hello')
  })

  it('shows "Unsaved changes" when dirty', () => {
    render(
      <ArtifactEditor
        title="Book brief"
        value=""
        dirty
        disabled={false}
        onChange={() => {}}
        review={noopReview()}
      />,
    )

    expect(screen.getByText('Unsaved changes')).toBeDefined()
  })

  it('shows "Saved" when not dirty', () => {
    render(
      <ArtifactEditor
        title="Book brief"
        value=""
        dirty={false}
        disabled={false}
        onChange={() => {}}
        review={noopReview()}
      />,
    )

    expect(screen.getByText('Saved')).toBeDefined()
  })

  it('disables the textarea when disabled is true', () => {
    render(
      <ArtifactEditor
        title="Book brief"
        value=""
        dirty={false}
        disabled
        onChange={() => {}}
        review={noopReview()}
      />,
    )

    expect((screen.getByRole('textbox') as HTMLTextAreaElement).disabled).toBe(true)
  })

  it('enables the textarea when disabled is false', () => {
    render(
      <ArtifactEditor
        title="Book brief"
        value=""
        dirty={false}
        disabled={false}
        onChange={() => {}}
        review={noopReview()}
      />,
    )

    expect((screen.getByRole('textbox') as HTMLTextAreaElement).disabled).toBe(false)
  })

  it('calls onChange with the new value when edited', () => {
    const onChange = vi.fn()
    render(
      <ArtifactEditor
        title="Book brief"
        value=""
        dirty={false}
        disabled={false}
        onChange={onChange}
        review={noopReview()}
      />,
    )

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'New content' } })

    expect(onChange).toHaveBeenCalledWith('New content')
  })

  it('calls onRequestReview when the review button is clicked', () => {
    const onRequestReview = vi.fn()
    render(
      <ArtifactEditor
        title="Book brief"
        value=""
        dirty={false}
        disabled={false}
        onChange={() => {}}
        review={noopReview({ onRequestReview })}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Ask AI to review' }))

    expect(onRequestReview).toHaveBeenCalledOnce()
  })

  it('shows the review result when present', () => {
    render(
      <ArtifactEditor
        title="Book brief"
        value=""
        dirty={false}
        disabled={false}
        onChange={() => {}}
        review={noopReview({ result: 'Looks great.' })}
      />,
    )

    expect(screen.getByText('Looks great.')).toBeDefined()
  })
})
