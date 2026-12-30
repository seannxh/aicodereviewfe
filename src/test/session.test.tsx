import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { getMe, logout } from '../api/auth'
import { ApiError, SIGNED_OUT } from '../api/http'
import { getReviewer, setReviewer } from '../api/reviewer'
import { getReviews } from '../api/reviews'
import { signingIn } from '../api/session'
import { leave } from '../lib/leave'
import type { ReviewerState } from '../types'

vi.mock('../api/auth')
vi.mock('../api/reviews')
vi.mock('../api/reviewer')
vi.mock('../lib/leave')

const user = { githubUsername: 'octo', name: 'Octo', avatarUrl: '' }
const on: ReviewerState = { on: true, canChange: true, offBy: null, offSince: null, reviewsToday: 0, dailyLimit: 20, repositories: [] }

const openAt = (path: string) => {
  window.history.replaceState(null, '', path)
  render(<App />)
}

beforeEach(() => {
  vi.resetAllMocks()
  signingIn.end()
  vi.mocked(getMe).mockResolvedValue(user)
  vi.mocked(getReviews).mockResolvedValue([])
  vi.mocked(getReviewer).mockResolvedValue(on)
})

describe('session', () => {
  it('sends signed-out visitors to the home page', async () => {
    vi.mocked(getMe).mockRejectedValue(new ApiError('no', 401))
    openAt('/dashboard')
    expect(await screen.findByText('One last look before your code ships')).toBeInTheDocument()
    expect(document.title).toBe('ReviewAI')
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
    expect(document.title).toBe('ReviewAI | Page not found')
  })
})

describe('signing in', () => {
  const signedOut = () => vi.mocked(getMe).mockRejectedValue(new ApiError('no', 401))

  it('shows a loading screen on the way to GitHub, which can be cancelled', async () => {
    signedOut()
    openAt('/')
    await userEvent.click(screen.getByRole('link', { name: 'Sign in with GitHub' }))
    expect(await screen.findByText('Taking you to GitHub')).toBeInTheDocument()
    expect(leave).toHaveBeenCalledWith('/oauth2/authorization/github')
    expect(signingIn.underWay()).toBe(true)

    // Back from GitHub restores the page as it was left
    act(() => { window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true })) })
    expect(screen.queryByText('Taking you to GitHub')).not.toBeInTheDocument()
  })

  it('waits for a sleeping server before going to GitHub', async () => {
    vi.mocked(getMe).mockRejectedValue(new ApiError('waking', 503))
    openAt('/')
    await userEvent.click(screen.getByRole('link', { name: 'Sign in with GitHub' }))
    expect(await screen.findByText('Waking the server', {}, { timeout: 4000 })).toBeInTheDocument()
    expect(leave).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByText('Waking the server')).not.toBeInTheDocument()
  })

  it('says it is signing in on the way back, then opens the overview', async () => {
    signingIn.start()
    openAt('/dashboard')
    expect(screen.getByText('Signing you in')).toBeInTheDocument()
    expect(await screen.findByText('No reviews yet')).toBeInTheDocument()
    expect(signingIn.underWay()).toBe(false)
  })

  it('offers another try when GitHub sends someone back without a session', async () => {
    signedOut()
    signingIn.start()
    openAt('/dashboard')
    expect(await screen.findByRole('alert')).toHaveTextContent('cancelled or didn’t go through')
    expect(screen.getByRole('link', { name: 'Try again' })).toBeInTheDocument()
  })
})

describe('signing out', () => {
  it('shows a loading screen until the session has ended', async () => {
    let finish = () => {}
    vi.mocked(logout).mockReturnValue(new Promise((done) => { finish = done }))
    openAt('/dashboard')
    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }))
    expect(await screen.findByText('Signing you out')).toBeInTheDocument()
    expect(leave).not.toHaveBeenCalled()
    finish()
    await waitFor(() => expect(leave).toHaveBeenCalledWith('/'))
  })

  it('says so when signing out fails, instead of pretending', async () => {
    vi.mocked(logout).mockRejectedValue(new ApiError('down', 503))
    openAt('/dashboard')
    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }))
    expect(await screen.findByText('You’re still signed in')).toBeInTheDocument()
    expect(leave).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Stay signed in' }))
    expect(screen.getByText('No reviews yet')).toBeInTheDocument()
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
