import type { CSSProperties } from 'react'

/** Position in a staggered entrance. */
export const step = (i: number) => ({ '--i': i }) as CSSProperties
