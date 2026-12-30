import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import NewReviewDialog from './NewReviewDialog'
import { Button, type Variant } from './ui'
import { useDataSource } from '../lib/dataSource'
import { useReviewer } from '../lib/reviewer'

export default function NewReviewButton({ variant }: { variant?: Variant }) {
  const { base } = useDataSource()
  const { state, refresh } = useReviewer()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const off = state?.on === false

  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)} disabled={off} title={off ? 'Turn the reviewer on to start a review' : undefined}>
        <Plus className="h-5 w-5" strokeWidth={3} aria-hidden /> New review
      </Button>
      {open && (
        <NewReviewDialog
          onClose={() => setOpen(false)}
          onCreated={(r) => { refresh(); navigate(`${base}/reviews/${r.id}`) }}
        />
      )}
    </>
  )
}
