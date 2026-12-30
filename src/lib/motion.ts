/** True when the person asked for less motion, and where there is no way to tell. */
export const still = () => typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches

/** Shorter waits than this show nothing, so a quick click or page doesn't flash. */
export const PATIENCE_MS = 400

/** Long enough to see what is happening when the work itself takes no time. */
export const beat = () => new Promise<void>((done) => setTimeout(done, still() ? 0 : 800))
