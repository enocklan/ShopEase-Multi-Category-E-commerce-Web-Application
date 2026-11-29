
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'

import ProtectedRoute from '../ProtectedRoute'
import { useAuth } from '../../context/AuthContext'

vi.mock('../../context/AuthContext', () => ({
  useAuth: vi.fn(),
}))

const LocationDisplay = () => {
  const location = useLocation()

  return (
    <div>
      Current path: {location.pathname}
      {location.state?.from && (
        <p>Redirected from: {location.state.from.pathname}</p>
      )}
    </div>
  )
}

const renderProtectedRoute = (initialEntry = '/profile') => {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/login" element={<LocationDisplay />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/profile" element={<h1>My Profile</h1>} />
          <Route path="/checkout" element={<h1>Checkout Page</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('displays a loading message while authentication is being checked', () => {
    useAuth.mockReturnValue({
      user: null,
      loading: true,
    })

    renderProtectedRoute()

    expect(
      screen.getByText('Checking your account...')
    ).toBeInTheDocument()

    expect(screen.queryByText('My Profile')).not.toBeInTheDocument()
  })

  it('redirects unauthenticated users to the login page', () => {
    useAuth.mockReturnValue({
      user: null,
      loading: false,
    })

    renderProtectedRoute()

    expect(screen.getByText('Current path: /login')).toBeInTheDocument()
  })

  it('preserves the requested page when redirecting to login', () => {
    useAuth.mockReturnValue({
      user: null,
      loading: false,
    })

    renderProtectedRoute('/checkout')

    expect(
      screen.getByText('Redirected from: /checkout')
    ).toBeInTheDocument()
  })

  it('allows authenticated users to access protected pages', () => {
    useAuth.mockReturnValue({
      user: { id: 'user-123', email: 'customer@example.com' },
      loading: false,
    })

    renderProtectedRoute()

    expect(screen.getByRole('heading', { name: 'My Profile' }))
      .toBeInTheDocument()
  })

  it('does not redirect authenticated users to login', () => {
    useAuth.mockReturnValue({
      user: { id: 'user-123' },
      loading: false,
    })

    renderProtectedRoute()

    expect(screen.queryByText('Current path: /login'))
      .not.toBeInTheDocument()
  })
})
