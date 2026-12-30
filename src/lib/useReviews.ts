import { useCallback, useEffect, useState } from 'react'
import { useDataSource } from './dataSource'
import type { Review } from '../types'

export const isRunning = (r: Review) => r.status === 'pending' || r.status === 'processing'

/** All reviews, refreshed while any of them is still running. */
export function useReviews() {
  const { getReviews } = useDataSource()
  const [reviews, setReviews] = useState<Review[] | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(
    () => getReviews()
      .then((data) => { setReviews(data); setError('') })
      .catch((e: Error) => setError(e.message)),
    [getReviews],
  )

  useEffect(() => { load() }, [load])

  const running = reviews?.some(isRunning)
  useEffect(() => {
    if (!running) return
    const timer = setInterval(load, 5000)
    return () => clearInterval(timer)
  }, [running, load])

  return { reviews, error, load }
}
