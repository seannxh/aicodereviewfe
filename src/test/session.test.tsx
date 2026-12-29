import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { getMe } from '../api/auth'
import { ApiError, SIGNED_OUT } from '../api/http'
import { getReviewer, setReviewer } from '../api/reviewer'
import { getReviews } from '../api/reviews'
import type { ReviewerState } from '../types'

vi.mock('../api/auth')
vi.mock('../api/reviews')
vi.mock('../api/reviewer')

const user = { githubUsername: 'octo', name: 'Octo', avatarUrl: '' }
const on: ReviewerState = { on: true, canChange: true, offBy: null, offSince: null, reviewsToday: 0, dailyLimit: 20, repositories: [] }

const openAt = (path: string) => {
  window.history.replaceState(null, '', path)
  render(<App />)
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(getMe).mockResolvedValue(user)
  vi.mocked(getReviews).mockResolvedValue([])
  vi.mocked(getReviewer).mockResolvedValue(on)
})

describe('session', () => {
  it('sends signed-out visitors to the home page', async () => {
    vi.mocked(getMe).mockRejectedValue(new ApiError('no', 401))
    openAt('/dashboard')
    expect(await screen.findByText('A second reviewer on every pull request')).toBeInTheDocument()
  })

  it('waits for a sleeping server instead of treating it as signed out', async () => {
    vi.mocked(getMe).mockRejectedValue(new ApiError('waking', 503))
    openAt('/dashboard')
    expect(await screen.findByText('Waking the server', {}, { timeout: 4000 })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/dashboard')
  })

  it('asks for a new sign-in when the session ends', async () => {
    openAt('/dashboard')
    expect(await screen.findByText('No reviews yet')).toBeInTheDocument()
    act(() => { window.dispatchEvent(new Event(SIGNED_OUT)) })
    expect(await screen.findByText('Your sign-in expired')).toBeInTheDocument()
  })

  it('says when a page does not exist', async () => {
    openAt('/nope')
    expect(await screen.findByText('Page not found')).toBeInTheDocument()
  })
})

describe('reviewer switch', () => {
  it('stays on and says why when the server refuses the change', async () => {
    vi.mocked(setReviewer).mockRejectedValue(new Error('Only the owner of this reviewer can turn it on or off'))
    openAt('/dashboard')
    const main = await screen.findByRole('switch', { name: 'Reviewer' })
    await userEvent.click(main)
    expect(setReviewer).toHaveBeenCalledWith(false)
    expect(await screen.findByRole('alert')).toHaveTextContent('Only the owner')
    expect(main).toBeChecked()
  })

  it('is hidden when the server does not have it yet', async () => {
    vi.mocked(getReviewer).mockRejectedValue(new ApiError('missing', 404))
    openAt('/dashboard')
    expect(await screen.findByText('No reviews yet')).toBeInTheDocument()
    expect(screen.queryByRole('switch')).not.toBeInTheDocument()
  })
})
