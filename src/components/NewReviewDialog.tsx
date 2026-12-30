import { useState, type FormEvent } from 'react'
import { Button, Dialog, Notice } from './ui'
import { WaitWhile } from './WaitScreen'
import { useDataSource } from '../lib/dataSource'
import { fromPullRequestUrl, parsePullRequest } from '../lib/parsePullRequest'
import type { Review } from '../types'

export default function NewReviewDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (r: Review) => void }) {
  const { createReview, example } = useDataSource()
  const [repository, setRepository] = useState(example?.repository ?? '')
  const [number, setNumber] = useState(example?.prNumber ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // a pasted URL fills both fields
  const changeRepository = (value: string) => {
    const url = fromPullRequestUrl(value)
    setRepository(url ? url.repository : value)
    if (url) setNumber(url.number)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const target = parsePullRequest(repository, number)
    if (!target.repository || !Number.isInteger(target.prNumber) || target.prNumber < 1) {
      setError('Enter a repository and pull request number, or paste a pull request URL.')
      return
    }
    setSaving(true)
    setError('')
    try {
      onCreated(await createReview(target.repository, target.prNumber))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start the review.')
      setSaving(false)
    }
  }

  // closing mid-request would hide a review that still starts
  const close = () => { if (!saving) onClose() }

  return (
    <Dialog title="New review" onClose={close}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <label className="block font-bold">
          Repository or pull request URL
          <input value={repository} onChange={(e) => changeRepository(e.target.value)} placeholder="owner/name" autoComplete="off" spellCheck={false} className="field mt-1.5 w-full" />
        </label>
        <label className="block font-bold">
          Pull request number
          <input value={number} onChange={(e) => setNumber(e.target.value)} inputMode="numeric" placeholder="42" autoComplete="off" className="field mt-1.5 w-full" />
        </label>
        <p className="text-sm font-semibold text-muted">You need write access to the repository. Findings are posted on the pull request.</p>
        {error && <Notice>{error}</Notice>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={close} disabled={saving}>Cancel</Button>
          <Button type="submit" loading={saving}>Start review</Button>
        </div>
      </form>
      <WaitWhile on={saving} title="Starting the review" />
    </Dialog>
  )
}
