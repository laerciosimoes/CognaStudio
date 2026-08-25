// useAiReview.test.ts

import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  reviewContent: vi.fn(),
}))

vi.mock('../../lib/ai', () => ({
  reviewContent: mocks.reviewContent,
}))

import { useAiReview } from '../useAiReview'

describe('useAiReview', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('starts idle', () => {
    const { result } = renderHook(() => useAiReview())

    expect(result.current.reviewing).toBe(false)
    expect(result.current.result).toBeNull()
    expect(result.current.error).toBeNull()
  })

  it('sets reviewing while the request is in flight, then the result', async () => {
    let resolveReview: (value: string) => void = () => {}
    mocks.reviewContent.mockReturnValue(
      new Promise<string>((resolve) => {
        resolveReview = resolve
      }),
    )

    const { result } = renderHook(() => useAiReview())

    act(() => {
      result.current.requestReview('brief', 'Some content')
    })

    expect(result.current.reviewing).toBe(true)
    expect(mocks.reviewContent).toHaveBeenCalledWith('brief', 'Some content')

    await act(async () => {
      resolveReview('Looks great.')
      await Promise.resolve()
    })

    await waitFor(() => expect(result.current.reviewing).toBe(false))
    expect(result.current.result).toBe('Looks great.')
    expect(result.current.error).toBeNull()
  })

  it('sets an error message when the review fails', async () => {
    mocks.reviewContent.mockRejectedValue('No API key configured for anthropic. Add one in Settings.')

    const { result } = renderHook(() => useAiReview())

    act(() => {
      result.current.requestReview('brief', 'Some content')
    })

    await waitFor(() => expect(result.current.reviewing).toBe(false))
    expect(result.current.error).toBe('No API key configured for anthropic. Add one in Settings.')
    expect(result.current.result).toBeNull()
  })

  it('dismiss clears the result and error', async () => {
    mocks.reviewContent.mockResolvedValue('Looks great.')

    const { result } = renderHook(() => useAiReview())

    act(() => {
      result.current.requestReview('brief', 'Some content')
    })

    await waitFor(() => expect(result.current.result).toBe('Looks great.'))

    act(() => {
      result.current.dismiss()
    })

    expect(result.current.result).toBeNull()
    expect(result.current.error).toBeNull()
  })
})
