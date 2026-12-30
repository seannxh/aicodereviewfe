import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import html from '../../index.html?raw'
import App from '../App'
import { getMe } from '../api/auth'
import { ApiError, SIGNED_OUT } from '../api/http'
import { getReviewer, getRules, saveRules, setReviewer } from '../api/reviewer'
import { createReview, getReviews } from '../api/reviews'
import type { ReviewerState, Rules } from '../types'

vi.mock('../api/auth')
vi.mock('../api/reviews')
vi.mock('../api/reviewer')

const on: ReviewerState = { on: true, canChange: true, offBy: null, offSince: null, reviewsToday: 0, dailyLimit: 20, repositories: [] }
const rules: Rules = { instructions: '', minSeverity: 'suggestion' }

/** A request that ends when the test says so. */
function pending<T>() {
  let done!: (value: T) => void
  let fail!: (reason: Error) => void
  const promise = new Promise<T>((yes, no) => { done = yes; fail = no })
  return { promise, done, fail }
}

/** Lets answers arrive and the page react before the clock moves, and again after. */
const pass = async (ms: number) => {
  for (const step of [0, 0, 0, ms, 0]) await act(() => vi.advanceTimersByTimeAsync(step))
}

const openAt = async (path: string) => {
  window.history.replaceState(null, '', path)
  render(<App />)
  await pass(0)
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers()
  sessionStorage.clear()
  vi.mocked(getMe).mockResolvedValue({ githubUsername: 'octo', name: 'Octo', avatarUrl: '' })
  vi.mocked(getReviews).mockResolvedValue([])
  vi.mocked(getReviewer).mockResolvedValue(on)
  vi.mocked(getRules).mockResolvedValue(rules)
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('waiting for a button', () => {
  it('shows nothing for a quick answer', async () => {
    const answer = pending<ReviewerState>()
    vi.mocked(setReviewer).mockReturnValue(answer.promise)
    await openAt('/dashboard')
    fireEvent.click(screen.getByRole('switch', { name: 'Reviewer' }))
    await pass(300)
    expect(screen.queryByText('Turning the reviewer off')).not.toBeInTheDocument()
    answer.done({ ...on, on: false })
    await pass(2000)
    expect(screen.queryByText('Turning the reviewer off')).not.toBeInTheDocument()
    expect(screen.getByText('The reviewer is off')).toBeInTheDocument()
  })

  it('covers the page during a real wait, explains a long one, then goes away', async () => {
    const answer = pending<ReviewerState>()
    vi.mocked(setReviewer).mockReturnValue(answer.promise)
    await openAt('/dashboard')
    fireEvent.click(screen.getByRole('switch', { name: 'Reviewer' }))
    await pass(500)
    expect(screen.getByText('Turning the reviewer off')).toBeInTheDocument()
    await pass(3000)
    expect(screen.getByText(/may be waking up/)).toBeInTheDocument()
    answer.done({ ...on, on: false })
    await pass(1000)
    expect(screen.queryByText('Turning the reviewer off')).not.toBeInTheDocument()
  })

  it('goes back to the form with everything typed when starting a review fails', async () => {
    const answer = pending<never>()
    vi.mocked(createReview).mockReturnValue(answer.promise)
    await openAt('/reviews')
    fireEvent.click(screen.getByRole('button', { name: /new review/i }))
    fireEvent.change(screen.getByLabelText(/repository or pull request url/i), { target: { value: 'octo/mine' } })
    fireEvent.change(screen.getByLabelText(/pull request number/i), { target: { value: '7' } })
    fireEvent.click(screen.getByRole('button', { name: 'Start review' }))
    await pass(500)
    expect(screen.getByText('Starting the review')).toBeInTheDocument()
    answer.fail(new Error('GitHub is unreachable'))
    await pass(1000)
    expect(screen.queryByText('Starting the review')).not.toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('GitHub is unreachable')
    expect(screen.getByLabelText(/repository or pull request url/i)).toHaveValue('octo/mine')
    expect(screen.getByLabelText(/pull request number/i)).toHaveValue('7')
  })

  it('shows the wait inside a page that is slow to open', async () => {
    const answer = pending<Rules>()
    vi.mocked(getRules).mockReturnValue(answer.promise)
    await openAt('/rules')
    expect(screen.queryByText('Loading your rules')).not.toBeInTheDocument()
    await pass(500)
    expect(screen.getByText('Loading your rules')).toBeInTheDocument()
    answer.done(rules)
    await pass(0)
    expect(screen.queryByText('Loading your rules')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Instructions')).toBeInTheDocument()
  })

  it('tries again with a loading screen and shows the reviews', async () => {
    vi.mocked(getReviews).mockRejectedValueOnce(new Error('We can’t reach the server.'))
    await openAt('/reviews')
    const answer = pending<[]>()
    vi.mocked(getReviews).mockReturnValue(answer.promise)
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await pass(500)
    expect(screen.getByText('Trying again')).toBeInTheDocument()
    answer.done([])
    await pass(1000)
    expect(screen.queryByText('Trying again')).not.toBeInTheDocument()
    expect(screen.getByText('No reviews yet')).toBeInTheDocument()
  })
})

describe('opening a page', () => {
  it('shows the loading screen only when finding the session takes a moment', async () => {
    vi.spyOn(performance, 'now').mockReturnValue(100)
    vi.mocked(getMe).mockReturnValue(pending<never>().promise)
    await openAt('/dashboard')
    expect(screen.queryByText('Loading')).not.toBeInTheDocument()
    await pass(500)
    expect(screen.getByText('Loading')).toBeInTheDocument()
  })

  it('has a loading screen of its own until the app has arrived', () => {
    const page = new DOMParser().parseFromString(html, 'text/html')
    const boot = page.querySelector<HTMLElement>('#root #boot')
    expect(boot?.hidden).toBe(true)
    expect(boot?.textContent).toContain('Loading')
    expect(page.getElementById('boot-slow')?.hidden).toBe(true)
  })
})

describe('rules typed before the sign-in expired', () => {
  it('are still there after signing in again, until they are saved', async () => {
    vi.mocked(saveRules).mockImplementation(async () => {
      window.dispatchEvent(new Event(SIGNED_OUT))
      throw new ApiError('Sign in first', 401)
    })
    window.history.replaceState(null, '', '/rules')
    const { unmount } = render(<App />)
    await pass(0)
    fireEvent.change(screen.getByLabelText('Instructions'), { target: { value: 'Watch the money' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save rules' }))
    await pass(0)
    expect(screen.getByText('Your sign-in expired')).toBeInTheDocument()
    unmount()

    vi.mocked(saveRules).mockImplementation(async (next) => next)
    await openAt('/rules')
    expect(screen.getByLabelText('Instructions')).toHaveValue('Watch the money')
    fireEvent.click(screen.getByRole('button', { name: 'Save rules' }))
    await pass(0)
    expect(sessionStorage.length).toBe(0)
  })
})
