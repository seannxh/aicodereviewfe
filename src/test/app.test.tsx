import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Reviews from '../pages/Reviews'
import ReviewDetail from '../pages/ReviewDetail'
import { parsePullRequest } from '../lib/parsePullRequest'
import { reviewsToCsv } from '../lib/csv'
import { averageSeconds, byRepository, daily, inWindow } from '../lib/stats'
import { createReview, getCode, getReview, getReviews, resolveFinding } from '../api/reviews'
import type { Review } from '../types'

vi.mock('../api/reviews')

const review = (over: Partial<Review>): Review => ({
  id: '1', repoFullName: 'octo/mine', prNumber: 7, prTitle: 'Add login', prUrl: 'https://github.com/octo/mine/pull/7', headSha: 'abc1234def', requestedBy: null,
  status: 'complete', summary: 'Adds login.', errorMessage: null, createdAt: '2026-12-01T10:00:00Z', completedAt: null,
  counts: { error: 2, warning: 1, suggestion: 0 }, comments: null, ...over,
})

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/reviews" element={<Reviews />} />
        <Route path="/reviews/:id" element={<ReviewDetail />} />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(getCode).mockResolvedValue({})
})

describe('parsePullRequest', () => {
  it('accepts a pull request URL or a repository and number', () => {
    expect(parsePullRequest('https://github.com/octo/mine/pull/12', '')).toEqual({ repository: 'octo/mine', prNumber: 12 })
    expect(parsePullRequest('octo/mine', '#12')).toEqual({ repository: 'octo/mine', prNumber: 12 })
    expect(parsePullRequest(' octo/mine ', '3')).toEqual({ repository: 'octo/mine', prNumber: 3 })
  })
})

describe('Reviews', () => {
  it('lists reviews and filters them by search', async () => {
    vi.mocked(getReviews).mockResolvedValue([review({}), review({ id: '2', prTitle: 'Fix cache', prNumber: 8 })])
    renderAt('/reviews')

    expect(await screen.findByText('Add login')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Search reviews'), 'cache')

    expect(screen.queryByText('Add login')).not.toBeInTheDocument()
    expect(screen.getByText('Fix cache')).toBeInTheDocument()
  })

  it('keeps filters in the address so Back returns to the same list', async () => {
    vi.mocked(getReviews).mockResolvedValue([
      review({}),
      review({ id: '2', prTitle: 'Fix cache', status: 'failed', counts: { error: 0, warning: 0, suggestion: 0 } }),
    ])
    renderAt('/reviews?view=failed')
    expect(await screen.findByText('Fix cache')).toBeInTheDocument()
    expect(screen.queryByText('Add login')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'All 2' }))
    expect(screen.getByText('Add login')).toBeInTheDocument()
  })

  it('starts a manual review and shows server errors', async () => {
    vi.mocked(getReviews).mockResolvedValue([])
    vi.mocked(createReview).mockRejectedValue(new Error('Repository not found, or you don’t have write access'))
    renderAt('/reviews')

    await userEvent.click(await screen.findByRole('button', { name: /new review/i }))
    await userEvent.type(screen.getByLabelText(/repository or pull request url/i), 'octo/mine')
    await userEvent.type(screen.getByLabelText(/pull request number/i), '7')
    await userEvent.click(screen.getByRole('button', { name: 'Start review' }))

    expect(createReview).toHaveBeenCalledWith('octo/mine', 7)
    expect(await screen.findByRole('alert')).toHaveTextContent('write access')
  })
})

describe('ReviewDetail', () => {
  it('groups findings and filters by severity', async () => {
    vi.mocked(getReview).mockResolvedValue(review({
      comments: [
        { id: 'a', filePath: 'A.java', lineNumber: 4, severity: 'error', comment: 'SQL injection', suggestion: 'Bind it', postedToGithub: true, resolution: null },
        { id: 'b', filePath: 'B.java', lineNumber: 9, severity: 'warning', comment: 'Leaked stream', suggestion: null, postedToGithub: true, resolution: null },
      ],
    }))
    renderAt('/reviews/1')

    expect(await screen.findByText('SQL injection')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Warning 1' }))

    expect(screen.queryByText('SQL injection')).not.toBeInTheDocument()
    expect(screen.getByText('Leaked stream')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'B.java:9' })).toHaveAttribute('href', 'https://github.com/octo/mine/blob/abc1234def/B.java#L9')
  })

  it('keeps findings visible when they could not be posted', async () => {
    vi.mocked(getReview).mockResolvedValue(review({
      errorMessage: 'The findings are only shown here. Posting them failed: GitHub is unreachable',
      comments: [{ id: 'a', filePath: 'A.java', lineNumber: 4, severity: 'error', comment: 'SQL injection', suggestion: null, postedToGithub: false, resolution: null }],
    }))
    renderAt('/reviews/1')
    expect(await screen.findByText('SQL injection')).toBeInTheDocument()
    expect(screen.getByText(/only shown here/)).toBeInTheDocument()
  })

  it('shows the code around a finding and marks the finding fixed', async () => {
    const open = { id: 'a', filePath: 'A.java', lineNumber: 4, severity: 'error' as const, comment: 'SQL injection', suggestion: null, postedToGithub: true, resolution: null }
    vi.mocked(getReview).mockResolvedValue(review({ comments: [open] }))
    vi.mocked(getCode).mockResolvedValue({ a: { firstLine: 3, lines: ['String sql =', '  "WHERE id = " + id;'] } })
    vi.mocked(resolveFinding).mockResolvedValue(review({ comments: [{ ...open, resolution: 'fixed' }] }))
    renderAt('/reviews/1')

    expect(await screen.findByText(/WHERE id =/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Mark fixed' }))
    expect(resolveFinding).toHaveBeenCalledWith('1', 'a', 'fixed')
    expect(await screen.findByRole('button', { name: 'Reopen' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '1 of 1 findings handled' })).toBeInTheDocument()
  })

  it('shows why a review failed', async () => {
    vi.mocked(getReview).mockResolvedValue(review({ status: 'failed', errorMessage: 'The AI service rejected the API key' }))
    renderAt('/reviews/1')

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('rejected the API key'))
    expect(createReview).not.toHaveBeenCalled()
  })

  it('retries a failed review once, however often the button is pressed', async () => {
    const failed = review({ status: 'failed', errorMessage: 'The AI service could not be reached' })
    vi.mocked(getReview).mockImplementation(async (id) => (id === '1' ? failed : review({ id: '2', prTitle: 'Second try' })))
    let answer: (made: Review) => void = () => {}
    vi.mocked(createReview).mockReturnValue(new Promise((done) => { answer = done }))
    renderAt('/reviews/1')

    const retry = await screen.findByRole('button', { name: 'Retry review' })
    await userEvent.dblClick(retry)
    expect(retry).toBeDisabled()
    expect(createReview).toHaveBeenCalledTimes(1)
    expect(createReview).toHaveBeenCalledWith('octo/mine', 7)

    answer(review({ id: '2' }))
    expect(await screen.findByRole('heading', { name: 'Second try' })).toBeInTheDocument()
  })

  it('says why a retry could not start and lets you press it again', async () => {
    vi.mocked(getReview).mockResolvedValue(review({ status: 'failed', errorMessage: 'It was cut off.' }))
    vi.mocked(createReview).mockRejectedValue(new Error('The daily review limit has been reached'))
    renderAt('/reviews/1')

    await userEvent.click(await screen.findByRole('button', { name: 'Retry review' }))
    expect(await screen.findByText('The daily review limit has been reached')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry review' })).toBeEnabled()
  })

  it('lists skipped pull requests apart from failed ones', async () => {
    vi.mocked(getReviews).mockResolvedValue([
      review({ prTitle: 'Broken', status: 'failed' }),
      review({ id: '2', prTitle: 'Bump deps', status: 'failed', skipped: true }),
    ])
    renderAt('/reviews?view=skipped')

    expect(await screen.findByText('Bump deps')).toBeInTheDocument()
    expect(screen.getByText('Skipped')).toBeInTheDocument()
    expect(screen.queryByText('Broken')).not.toBeInTheDocument()
  })
})

describe('numbers', () => {
  const now = new Date(2026, 11, 29, 15).getTime()
  const at = (day: number, over: Partial<Review> = {}) => review({ createdAt: new Date(2026, 11, day, 9).toISOString(), ...over })

  it('splits reviews into this period and the one before', () => {
    const all = [at(29), at(23), at(22), at(16), at(15)]
    expect(inWindow(all, 7, 0, now)).toEqual([all[0], all[1]])
    expect(inWindow(all, 7, 1, now)).toEqual([all[2], all[3]])
  })

  it('counts findings per day, with empty days kept', () => {
    const days = daily([at(29), at(29), at(27)], 3, now)
    expect(days.map((d) => d.reviews)).toEqual([1, 0, 2])
    expect(days.map((d) => d.error)).toEqual([2, 0, 4])
  })

  it('averages finished reviews only and ranks repositories', () => {
    const start = '2026-12-01T10:00:00Z'
    const done = review({ createdAt: start, completedAt: '2026-12-01T10:00:30Z' })
    expect(averageSeconds([done, review({ status: 'failed', completedAt: '2026-12-01T11:00:00Z' })])).toBe(30)
    expect(averageSeconds([])).toBeNull()
    expect(byRepository([done, review({ repoFullName: 'octo/big', counts: { error: 9, warning: 0, suggestion: 0 } })])[0]).toEqual({ repository: 'octo/big', findings: 9 })
  })

  it('exports a CSV that a spreadsheet reads as plain text', () => {
    const row = reviewsToCsv([review({ prTitle: '=SUM(A1), "quoted"' })]).split('\n')[1]
    expect(row).toContain('"\'=SUM(A1), ""quoted"""')
  })
})
