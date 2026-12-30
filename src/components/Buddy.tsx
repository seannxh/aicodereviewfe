import { cn } from '../lib/cn'

export type Mood = 'awake' | 'busy' | 'happy' | 'worried' | 'asleep'

const MOUTH: Record<Mood, string> = {
  awake: 'M20 30c2.5 2 5.5 2 8 0',
  busy: 'M21.5 30.5h5',
  happy: 'M18 28.5c3 4.5 9 4.5 12 0',
  worried: 'M20 32c2.5-2.2 5.5-2.2 8 0',
  asleep: 'M22 31c1.3 .8 2.7 .8 4 0',
}

/** The logo and mascot: a review comment with eyes. Decorative, so hidden from screen readers. */
export default function Buddy({ mood = 'awake', className }: { mood?: Mood; className?: string }) {
  const ink = { fill: 'none', stroke: '#4e0b1b', strokeWidth: 2.6, strokeLinecap: 'round' as const }
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={cn('buddy', mood === 'busy' ? 'buddy-bounce' : 'buddy-enter', className)}>
      <g className="buddy-body">
        <path
          d="M24 4C12 4 4 11.5 4 21.5c0 6.2 3.2 11.3 8.3 14.3L11 44l9-5.6c1.3 .2 2.6 .3 4 .3 12 0 20-7.3 20-17.2S36 4 24 4Z"
          fill="#f7c948" stroke="#4e0b1b" strokeWidth="3" strokeLinejoin="round"
        />
        <path d="M12 14c2.5-3 6-4.5 10-4.8" {...ink} stroke="#fff" strokeOpacity=".75" />
        {mood === 'asleep' ? (
          <path d="M14 21.5c2 2 5 2 7 0M27 21.5c2 2 5 2 7 0" {...ink} />
        ) : (
          <g className="buddy-look" fill="#4e0b1b">
            <ellipse className="buddy-eye" cx="17.5" cy="21" rx="3.2" ry="4.6" />
            <ellipse className="buddy-eye" cx="30.5" cy="21" rx="3.2" ry="4.6" />
            <circle cx="18.7" cy="19.3" r="1.1" fill="#fff" />
            <circle cx="31.7" cy="19.3" r="1.1" fill="#fff" />
          </g>
        )}
        <path d={MOUTH[mood]} {...ink} />
      </g>
      {mood === 'asleep' && <text className="buddy-z" x="38" y="9" fontSize="12" fontWeight="800" fill="currentColor">z</text>}
    </svg>
  )
}
