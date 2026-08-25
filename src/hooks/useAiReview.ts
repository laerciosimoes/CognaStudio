import { useCallback, useState } from 'react'
import { reviewContent } from '../lib/ai'

export interface UseAiReview {
  reviewing: boolean
  result: string | null
  error: string | null
  requestReview: (artifactType: string, content: string) => void
  dismiss: () => void
}

export function useAiReview(): UseAiReview {
  const [reviewing, setReviewing] = useState(false)
  const [result, setResult] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const requestReview = useCallback((artifactType: string, content: string) => {
    setReviewing(true)
    setResult(null)
    setError(null)
    void (async () => {
      try {
        const text = await reviewContent(artifactType, content)
        setResult(text)
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err))
      } finally {
        setReviewing(false)
      }
    })()
  }, [])

  const dismiss = useCallback(() => {
    setResult(null)
    setError(null)
  }, [])

  return { reviewing, result, error, requestReview, dismiss }
}
