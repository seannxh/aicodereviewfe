import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import DemoSignIn from '../pages/DemoSignIn'
import DemoApp from '../pages/DemoApp'
import * as api from '../api/reviews'

vi.mock('../api/reviews')

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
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
})
