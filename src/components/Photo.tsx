import { useState } from 'react'
import { cn } from '../lib/cn'

// "A MacBook with lines of code on a busy desk" by Christopher Gower, free to use under the Unsplash licence
const PHOTO = 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&q=75&w='

/** The desk photo. A maroon panel takes its place if it can't load. */
export default function Photo({ className }: { className?: string }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={cn('overflow-hidden bg-bar', className)}>
      {!failed && (
        <img
          src={`${PHOTO}1400`} srcSet={`${PHOTO}700 700w, ${PHOTO}1400 1400w`} sizes="(min-width: 1024px) 50vw, 100vw"
          alt="A laptop with code on its screen, on a busy desk" onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  )
}
