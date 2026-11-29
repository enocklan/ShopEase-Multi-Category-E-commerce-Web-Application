
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  MemoryRouter,
  Routes,
  Route,
  useLocation,
} from 'react-router-dom'

import Sidebar from '../Sidebar'

const supabaseMocks = vi.hoisted(() => ({
  signOut: vi.fn(),
}))

vi.mock('../../../supabase/client', () => ({
  supabase: {
    auth: {
      signOut: supabaseMocks.signOut,
    },
  },
}))

const LocationDisplay = () => {
  const location = useLocation()

  return <p data-testid="current-path">{location.pathname}</p>
}

const renderSidebar = (initialPath = '/admin') => {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Sidebar />

      <Routes>
        <Route
          path="*"
          element={<LocationDisplay />}
        />
      </Routes>
    </MemoryRouter>
  )
}

describe('Sidebar', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    supabaseMocks.signOut.mockResolvedValue({ error: null })
  })

  it('renders the ShopEase brand', () => {
    renderSidebar()

    expect(screen.getByText('ShopEase')).toBeInTheDocument()
    expect(screen.getByText('Admin Panel')).toBeInTheDocument()
  })

  it('renders the Administration heading', () => {
    renderSidebar()

    expect(screen.getByText('Administration')).toBeInTheDocument()
  })

  it('renders all seven navigation links', () => {
    renderSidebar()

    expect(screen.getByRole('link', { name: /dashboard/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /manage products/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /add product/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /categories/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /orders/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /customers/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /payments/i })).toBeInTheDocument()
  })

  it('uses the correct navigation destinations', () => {
    renderSidebar()

    expect(screen.getByRole('link', { name: /dashboard/i })).toHaveAttribute('href', '/admin')
    expect(screen.getByRole('link', { name: /manage products/i })).toHaveAttribute('href', '/admin/products')
    expect(screen.getByRole('link', { name: /add product/i })).toHaveAttribute('href', '/admin/products/add')
    expect(screen.getByRole('link', { name: /categories/i })).toHaveAttribute('href', '/admin/categories')
    expect(screen.getByRole('link', { name: /orders/i })).toHaveAttribute('href', '/admin/orders')
    expect(screen.getByRole('link', { name: /customers/i })).toHaveAttribute('href', '/admin/customers')
    expect(screen.getByRole('link', { name: /payments/i })).toHaveAttribute('href', '/admin/payments')
  })

  it('highlights the active Dashboard link', () => {
    renderSidebar('/admin')

    expect(screen.getByRole('link', { name: /dashboard/i }))
      .toHaveClass('bg-green-500')
  })

  it('does not highlight Dashboard on another admin page', () => {
    renderSidebar('/admin/products')

    expect(screen.getByRole('link', { name: /dashboard/i }))
      .not.toHaveClass('bg-green-500')
  })

  it('navigates to the products page when clicked', async () => {
    const user = userEvent.setup()
    renderSidebar()

    await user.click(screen.getByRole('link', { name: /manage products/i }))

    expect(screen.getByTestId('current-path')).toHaveTextContent('/admin/products')
  })

  it('navigates back to the store', async () => {
    const user = userEvent.setup()
    renderSidebar('/admin')

    await user.click(screen.getByRole('button', { name: /back to store/i }))

    expect(screen.getByTestId('current-path')).toHaveTextContent('/')
  })

  it('calls Supabase signOut when Logout is clicked', async () => {
    const user = userEvent.setup()
    renderSidebar()

    await user.click(screen.getByRole('button', { name: /logout/i }))

    expect(supabaseMocks.signOut).toHaveBeenCalledTimes(1)
  })

  it('redirects to login after successful logout', async () => {
    const user = userEvent.setup()
    renderSidebar()

    await user.click(screen.getByRole('button', { name: /logout/i }))

    await waitFor(() => {
      expect(screen.getByTestId('current-path')).toHaveTextContent('/login')
    })
  })

  it('shows an alert when logout fails', async () => {
    const user = userEvent.setup()
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {})

    supabaseMocks.signOut.mockResolvedValue({
      error: { message: 'Logout failed' },
    })

    renderSidebar()

    await user.click(screen.getByRole('button', { name: /logout/i }))

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Logout failed')
    })

    expect(screen.getByTestId('current-path')).toHaveTextContent('/admin')

    alertSpy.mockRestore()
  })
})
