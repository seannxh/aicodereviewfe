import { useState } from 'react'
import { Button, type Variant } from './ui'
import { WaitWhile } from './WaitScreen'

/** Loads something again. `load` keeps its own error, so it never rejects. */
export default function RetryButton({ load, variant }: { load: () => Promise<void>; variant?: Variant }) {
  const [busy, setBusy] = useState(false)

  const retry = async () => {
    setBusy(true)
    await load()
    setBusy(false)
  }

  return (
    <>
      <Button variant={variant} onClick={retry} loading={busy}>Try again</Button>
      <WaitWhile on={busy} title="Trying again" />
    </>
  )
}
