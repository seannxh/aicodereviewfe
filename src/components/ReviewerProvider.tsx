import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { WaitWhile } from './WaitScreen'
import { useDataSource } from '../lib/dataSource'
import { EVERYTHING, ReviewerContext } from '../lib/reviewer'
import type { ReviewerState } from '../types'

/** Holds the on/off state so the top bar and the pages always agree. */
export default function ReviewerProvider({ children }: { children: ReactNode }) {
  const { getReviewer, setReviewer, setRepositoryReviewer } = useDataSource()
  const [state, setState] = useState<ReviewerState | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [changing, setChanging] = useState<string | null>(null)
  const [turning, setTurning] = useState('')

  const refresh = useCallback(
    () => getReviewer()
      .then(setState)
      // keep the last known state: the pages show their own errors
      .catch(() => {})
      .finally(() => setLoading(false)),
    [getReviewer],
  )

  useEffect(() => { refresh() }, [refresh])

  const value = useMemo(() => {
    // the switch only moves once the server has said yes
    const change = async (scope: string, on: boolean, request: () => Promise<ReviewerState>) => {
      setChanging(scope)
      setTurning(`Turning ${scope === EVERYTHING ? 'the reviewer' : 'reviews'} ${on ? 'on' : 'off'}`)
      setError('')
      try {
        setState(await request())
      } catch (e) {
        setError(e instanceof Error ? e.message : 'The switch could not be changed.')
      } finally {
        setChanging(null)
      }
    }
    return {
      state, loading, error, changing, refresh,
      setMain: (on: boolean) => change(EVERYTHING, on, () => setReviewer(on)),
      setRepository: (repository: string, on: boolean) => change(repository, on, () => setRepositoryReviewer(repository, on)),
    }
  }, [state, loading, error, changing, refresh, setReviewer, setRepositoryReviewer])

  return (
    <ReviewerContext.Provider value={value}>
      {children}
      <WaitWhile on={changing !== null} title={turning} />
    </ReviewerContext.Provider>
  )
}
