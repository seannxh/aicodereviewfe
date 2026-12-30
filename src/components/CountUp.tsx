import { useEffect, useState } from 'react'

const still = () => typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches

/** Counts up to a number when it first appears or changes. */
export default function CountUp({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [shown, setShown] = useState(() => (still() ? value : 0))

  useEffect(() => {
    let frame = 0
    let start: number | undefined
    const tick = (time: number) => {
      start ??= time
      const progress = still() ? 1 : Math.min(1, (time - start) / 700)
      setShown(Math.round(value * (1 - (1 - progress) ** 3)))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])

  return <span className="tabular-nums">{shown}{suffix}</span>
}
