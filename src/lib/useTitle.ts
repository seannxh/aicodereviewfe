import { useEffect } from 'react'

/** The name comes first, because a narrow tab only shows the start. */
export function useTitle(page?: string) {
  useEffect(() => {
    document.title = page ? `ReviewAI | ${page}` : 'ReviewAI'
  }, [page])
}
