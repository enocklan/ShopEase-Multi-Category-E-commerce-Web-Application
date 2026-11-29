
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'

import AdminRoute from '../AdminRoute'
import { useAuth } from '../../context/AuthContext'

vi.mock('../../context/AuthContext', () => ({
  useAuth: vi.fn(),
}))

const LocationDisplay = () => {
  const location = useLocation()

  return <p>Current path: {location.pathname}</p>
}

const renderAdminRoute = (initialEntry = '/admin') => {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/login" element={<LocationDisplay />} />
        <Route path="/" element={<LocationDisplay />} />

        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<h1>Admin Dashboard</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

describe('AdminRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('displays a loading message while checking administrator access', () => {
    useAuth.mockReturnValue({
      user: null,
      isAdmin: false,
      loading: true,
    })

    renderAdminRoute()

    expect(
      screen.getByText('Checking administrator access...')
    ).toBeInTheDocument()

    expect(
      screen.queryByRole('heading', { name: 'Admin Dashboard' })
    ).not.toBeInTheDocument()
  })

  it('redirects unauthenticated users to the login page', () => {
    useAuth.mockReturnValue({
      user: null,
      isAdmin: false,
      loading: false,
    })

    renderAdminRoute()

    expect(screen.getByText('Current path: /login')).toBeInTheDocument()
  })

  it('redirects authenticated customers to the homepage', () => {
    useAuth.mockReturnValue({
      user: { id: 'customer-123' },
      isAdmin: false,
      loading: false,
    })

    renderAdminRoute()

    expect(screen.getByText('Current path: /')).toBeInTheDocument()
  })

  it('allows administrators to access the admin dashboard', () => {
    useAuth.mockReturnValue({
      user: { id: 'admin-123' },
      isAdmin: true,
      loading: false,
    })

    renderAdminRoute()

    expect(
      screen.getByRole('heading', { name: 'Admin Dashboard' })
    ).toBeInTheDocument()
  })

  it('does not redirect administrators to login or homepage', () => {
    useAuth.mockReturnValue({
      user: { id: 'admin-123' },
      isAdmin: true,
      loading: false,
    })

    renderAdminRoute()

    expect(screen.queryByText('Current path: /login')).not.toBeInTheDocument()
    expect(screen.queryByText('Current path: /')).not.toBeInTheDocument()
  })
})
