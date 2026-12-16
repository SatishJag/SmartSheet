import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AccountMenu } from './AccountMenu'

describe('AccountMenu', () => {
  it('shows the email and Sign out for an email account', async () => {
    const onSignOut = vi.fn()
    render(<AccountMenu email="planner@example.com" onSignOut={onSignOut} />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Account: planner@example.com' }))
    expect(screen.getByText('planner@example.com')).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Sign out' }))
    expect(onSignOut).toHaveBeenCalledTimes(1)
  })

  it('shows a guest as a guest, with no Sign out (it would lose their sheets)', async () => {
    render(<AccountMenu email="" guest onSignOut={vi.fn()} />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Account: Guest' }))
    expect(screen.getByText('Guest in this browser')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument()
  })
})
