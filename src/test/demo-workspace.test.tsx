import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import DemoSignIn from '../pages/DemoSignIn'
import DemoApp from '../pages/DemoApp'
import Landing from '../pages/Landing'
import * as api from '../api/reviews'
import * as reviewerApi from '../api/reviewer'

vi.mock('../api/reviews')
vi.mock('../api/reviewer')

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/demo" element={<DemoSignIn />} />
        <Route path="/demo/*" element={<DemoApp runMs={0} />} />
      </Routes>
    </MemoryRouter>,
  )

describe('demo workspace', () => {
  it('signs in with one click, browses a review and never calls the server', async () => {
    open('/demo')
    await userEvent.click(screen.getByRole('button', { name: /continue as demo user/i }))

    expect(await screen.findByRole('heading', { name: 'Recent reviews' })).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent('sample data only')
    expect(screen.getByRole('link', { name: 'Walkthrough' })).toHaveAttribute('href', '/demo/walkthrough')

    await userEvent.click(screen.getByRole('link', { name: 'Reviews' }))
    await userEvent.click(await screen.findByRole('link', { name: 'Add user lookup and audit logging' }))
    expect(await screen.findByText(/allows SQL injection/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /open on github/i })).not.toBeInTheDocument()
    expect(api.getReviews).not.toHaveBeenCalled()
    expect(api.getReview).not.toHaveBeenCalled()
  })

  it('turns the reviewer off everywhere, blocks new reviews, and turns it back on', async () => {
    open('/demo/dashboard')
    const main = await screen.findByRole('switch', { name: 'Reviewer' })
    expect(main).toBeChecked()
    await userEvent.click(main)
    expect(await screen.findByText('The reviewer is off')).toBeInTheDocument()
    expect(main).not.toBeChecked()
    expect(screen.getByRole('button', { name: /new review/i })).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: 'Turn it on' }))
    expect(main).toBeChecked()
    expect(screen.getByRole('button', { name: /new review/i })).toBeEnabled()
  })

  it('turns one repository off', async () => {
    open('/demo/repositories')
    const wallet = await screen.findByRole('switch', { name: 'Review acme/wallet' })
    await userEvent.click(wallet)
    expect(wallet).not.toBeChecked()
    expect(screen.getByRole('switch', { name: 'Review acme/payments-api' })).toBeChecked()
    expect(screen.getByRole('switch', { name: 'Reviewer' })).toBeChecked()
  })

  it('jumps to a review from the keyboard', async () => {
    open('/demo/dashboard')
    await screen.findByRole('switch', { name: 'Reviewer' })
    await userEvent.keyboard('{Control>}k{/Control}')
    await userEvent.type(screen.getByLabelText('Search pages and reviews'), 'transfer funds')
    await screen.findByRole('button', { name: /transfer funds/ })
    await userEvent.keyboard('{Enter}')
    expect(await screen.findByRole('heading', { level: 1, name: /transfer funds/ })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('saves review rules', async () => {
    open('/demo/rules')
    const save = await screen.findByRole('button', { name: 'Save rules' })
    expect(save).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Ask for tests' }))
    await userEvent.click(screen.getByRole('button', { name: 'Errors only' }))
    await userEvent.click(save)
    expect(await screen.findByText(/Saved/)).toBeInTheDocument()
    expect(screen.getByLabelText<HTMLTextAreaElement>('Instructions').value).toContain('no test')
    expect(save).toBeDisabled()
  })

  it('runs a new sample review', async () => {
    open('/demo/dashboard')

    await userEvent.click(await screen.findByRole('button', { name: /new review/i }))
    // pre-filled, so a visitor only has to click Start
    expect(screen.getByLabelText(/repository or pull request url/i)).toHaveValue('acme/wallet')
    await userEvent.click(screen.getByRole('button', { name: 'Start review' }))

    expect(await screen.findByText(/Sample result/, {}, { timeout: 6000 })).toBeInTheDocument()
    expect(api.createReview).not.toHaveBeenCalled()
  }, 10000)

  it('reviews a skipped pull request only after a click, without the server', async () => {
    open('/demo/reviews/demo-skipped')
    await userEvent.click(await screen.findByRole('button', { name: 'Review it now' }))

    expect(await screen.findByText(/Sample result/, {}, { timeout: 6000 })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: /Bump dependencies/ })).toBeInTheDocument()
    expect(api.createReview).not.toHaveBeenCalled()
  }, 10000)

  it('can’t retry while the reviewer is off', async () => {
    open('/demo/reviews/demo-5')
    expect(await screen.findByRole('button', { name: 'Retry review' })).toBeEnabled()
    await userEvent.click(screen.getByRole('switch', { name: 'Reviewer' }))
    expect(await screen.findByText(/turn it on first/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry review' })).toBeDisabled()
  })

  it('opens the filled dashboard from the home page with one tap', async () => {
    open('/')
    await userEvent.click(screen.getByRole('link', { name: 'Try the demo' }))
    expect(await screen.findByRole('heading', { name: 'Recent reviews' })).toBeInTheDocument()
  })

  it('never reaches the server or the real GitHub app, and starts fresh for the next visitor', async () => {
    open('/demo/repositories')
    await userEvent.click(await screen.findByRole('switch', { name: 'Review acme/wallet' }))
    await userEvent.click(screen.getByRole('switch', { name: 'Reviewer' }))
    expect(await screen.findByText('The reviewer is off')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /install/i })).not.toBeInTheDocument()
    for (const call of [...Object.values(api), ...Object.values(reviewerApi)]) expect(call).not.toHaveBeenCalled()

    cleanup()
    open('/demo/repositories')
    expect(await screen.findByRole('switch', { name: 'Review acme/wallet' })).toBeChecked()
    expect(screen.getByRole('switch', { name: 'Reviewer' })).toBeChecked()
  })
})
