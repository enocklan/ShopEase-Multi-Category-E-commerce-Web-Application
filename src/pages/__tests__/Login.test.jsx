
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from 'vitest'

import {
  render,
  screen,
  waitFor,
  fireEvent,
} from '@testing-library/react'

import userEvent from '@testing-library/user-event'
import {
  MemoryRouter,
  useLocation,
} from 'react-router-dom'

import Login from '../Login'
import {
  loginUser,
  loginWithGoogle,
} from '../../services/authService'

// Mock authentication services
vi.mock('../../services/authService', () => ({
  loginUser: vi.fn(),
  loginWithGoogle: vi.fn(),
}))

// Mock Navbar
vi.mock('../../components/layout/Navbar', () => ({
  default: () => <nav>Navbar</nav>,
}))

// Mock Footer
vi.mock('../../components/layout/Footer', () => ({
  default: () => <footer>Footer</footer>,
}))

// Displays the current route for navigation tests
const LocationDisplay = () => {
  const location = useLocation()

  return (
    <div data-testid="current-location">
      {location.pathname}
    </div>
  )
}

// Render Login inside MemoryRouter
const renderLogin = (initialEntries = ['/login']) => {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Login />
      <LocationDisplay />
    </MemoryRouter>
  )
}

describe('Login Page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the login page correctly', () => {
    renderLogin()

    expect(
      screen.getByRole('heading', { name: /welcome back/i })
    ).toBeInTheDocument()

    expect(
      screen.getByText(/sign in to continue shopping/i)
    ).toBeInTheDocument()

    expect(screen.getByText('Navbar')).toBeInTheDocument()
    expect(screen.getByText('Footer')).toBeInTheDocument()
  })

  it('renders email and password fields', () => {
    renderLogin()

    expect(
      screen.getByLabelText('Email Address')
    ).toBeInTheDocument()

    expect(
      screen.getByLabelText('Password', { exact: true })
    ).toBeInTheDocument()
  })

  it('renders forgot password and registration links', () => {
    renderLogin()

    expect(
      screen.getByRole('link', { name: /forgot password/i })
    ).toHaveAttribute('href', '/forgot-password')

    expect(
      screen.getByRole('link', { name: /create account/i })
    ).toHaveAttribute('href', '/register')
  })

  it('toggles password visibility', async () => {
    const user = userEvent.setup()

    renderLogin()

    const passwordInput = screen.getByLabelText(
      'Password',
      { exact: true }
    )

    expect(passwordInput).toHaveAttribute('type', 'password')

    await user.click(
      screen.getByRole('button', { name: /show password/i })
    )

    expect(passwordInput).toHaveAttribute('type', 'text')

    await user.click(
      screen.getByRole('button', { name: /hide password/i })
    )

    expect(passwordInput).toHaveAttribute('type', 'password')
  })

  it('shows an error when email and password are empty', () => {
    renderLogin()

    fireEvent.submit(document.querySelector('form'))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please enter your email and password.'
    )

    expect(loginUser).not.toHaveBeenCalled()
  })

  it('shows an error when the email address is invalid', async () => {
    const user = userEvent.setup()

    renderLogin()

    await user.type(
      screen.getByLabelText('Email Address'),
      'invalid-email'
    )

    await user.type(
      screen.getByLabelText('Password', { exact: true }),
      'password123'
    )

    fireEvent.submit(document.querySelector('form'))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please enter a valid email address.'
    )

    expect(loginUser).not.toHaveBeenCalled()
  })

  it('logs in successfully and navigates to the homepage', async () => {
    const user = userEvent.setup()

    loginUser.mockResolvedValue({
      user: { id: 'user-123' },
    })

    renderLogin()

    await user.type(
      screen.getByLabelText('Email Address'),
      'customer@example.com'
    )

    await user.type(
      screen.getByLabelText('Password', { exact: true }),
      'password123'
    )

    await user.click(
      screen.getByRole('button', { name: 'Sign In' })
    )

    await waitFor(() => {
      expect(loginUser).toHaveBeenCalledWith(
        'customer@example.com',
        'password123'
      )

      expect(
        screen.getByTestId('current-location')
      ).toHaveTextContent('/')
    })
  })

  it('redirects to the originally requested page after login', async () => {
    const user = userEvent.setup()

    loginUser.mockResolvedValue({
      user: { id: 'user-123' },
    })

    renderLogin([
      {
        pathname: '/login',
        state: {
          from: {
            pathname: '/checkout',
          },
        },
      },
    ])

    await user.type(
      screen.getByLabelText('Email Address'),
      'customer@example.com'
    )

    await user.type(
      screen.getByLabelText('Password', { exact: true }),
      'password123'
    )

    await user.click(
      screen.getByRole('button', { name: 'Sign In' })
    )

    await waitFor(() => {
      expect(
        screen.getByTestId('current-location')
      ).toHaveTextContent('/checkout')
    })
  })

  it('displays an error when login fails', async () => {
    const user = userEvent.setup()

    loginUser.mockRejectedValue(
      new Error('Invalid login credentials')
    )

    renderLogin()

    await user.type(
      screen.getByLabelText('Email Address'),
      'customer@example.com'
    )

    await user.type(
      screen.getByLabelText('Password', { exact: true }),
      'wrongpassword'
    )

    await user.click(
      screen.getByRole('button', { name: 'Sign In' })
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid login credentials'
    )
  })

  it('shows a loading state while signing in', async () => {
    const user = userEvent.setup()

    let resolveLogin

    loginUser.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveLogin = resolve
        })
    )

    renderLogin()

    await user.type(
      screen.getByLabelText('Email Address'),
      'customer@example.com'
    )

    await user.type(
      screen.getByLabelText('Password', { exact: true }),
      'password123'
    )

    await user.click(
      screen.getByRole('button', { name: 'Sign In' })
    )

    expect(
      screen.getByRole('button', { name: /signing in/i })
    ).toBeDisabled()

    resolveLogin({ user: { id: 'user-123' } })
  })

  it('calls the Google login service', async () => {
    const user = userEvent.setup()

    loginWithGoogle.mockResolvedValue({})

    renderLogin()

    await user.click(
      screen.getByRole('button', {
        name: /continue with google/i,
      })
    )

    await waitFor(() => {
      expect(loginWithGoogle).toHaveBeenCalledTimes(1)
    })
  })

  it('displays an error when Google login fails', async () => {
    const user = userEvent.setup()

    loginWithGoogle.mockRejectedValue(
      new Error('Google sign-in failed.')
    )

    renderLogin()

    await user.click(
      screen.getByRole('button', {
        name: /continue with google/i,
      })
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Google sign-in failed.'
    )
  })
})
