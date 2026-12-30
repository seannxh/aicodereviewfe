import type { Rules } from '../types'

const key = (owner: string) => `reviewai-rules-draft:${owner}`

/** Rules that couldn't be saved because the sign-in had expired, kept in this tab for the same person. */
export const draft = {
  read: (owner: string): Rules | null => {
    try { return JSON.parse(sessionStorage.getItem(key(owner)) ?? 'null') } catch { return null }
  },
  keep: (owner: string, rules: Rules) => { try { sessionStorage.setItem(key(owner), JSON.stringify(rules)) } catch { /* storage is blocked */ } },
  drop: (owner: string) => { try { sessionStorage.removeItem(key(owner)) } catch { /* storage is blocked */ } },
}
