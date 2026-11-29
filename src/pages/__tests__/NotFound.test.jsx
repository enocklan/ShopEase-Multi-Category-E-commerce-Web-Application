
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import NotFound from '../NotFound'

describe('NotFound Page', () => {
  const renderPage = () => {
    return render(
      <MemoryRouter>
        <NotFound />
      </MemoryRouter>
    )
  }

  it('renders the 404 error code', () => {
    renderPage()

    expect(screen.getByText('404')).toBeInTheDocument()
  })

  it('renders the Page Not Found heading', () => {
    renderPage()

    expect(
      screen.getByRole('heading', { name: /page not found/i })
    ).toBeInTheDocument()
  })

  it('displays an explanatory message', () => {
    renderPage()

    expect(
      screen.getByText(/page you are looking for does not exist/i)
    ).toBeInTheDocument()
  })

  it('provides a link back to the homepage', () => {
    renderPage()

    const homeLink = screen.getByRole('link', {
      name: /back to home/i,
    })

    expect(homeLink).toHaveAttribute('href', '/')
  })

  it('displays the Go Back button', () => {
    renderPage()

    expect(
      screen.getByRole('button', { name: /go back/i })
    ).toBeInTheDocument()
  })

  it('calls browser history back when Go Back is clicked', async () => {
    const historyBack = vi.spyOn(window.history, 'back')

    const { default: userEvent } = await import('@testing-library/user-event')
    const user = userEvent.setup()

    renderPage()

    await user.click(screen.getByRole('button', { name: /go back/i }))

    expect(historyBack).toHaveBeenCalledOnce()

    historyBack.mockRestore()
  })
})
