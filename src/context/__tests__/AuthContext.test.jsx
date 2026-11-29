
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'

import { AuthProvider, useAuth } from '../AuthContext'

const supabaseMocks = vi.hoisted(() => ({
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  maybeSingle: vi.fn(),
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  unsubscribe: vi.fn(),
}))

vi.mock('../../supabase/client', () => ({
  supabase: {
    from: supabaseMocks.from,
    auth: {
      getSession: supabaseMocks.getSession,
      onAuthStateChange: supabaseMocks.onAuthStateChange,
    },
  },
}))

const wrapper = ({ children }) => (
  <AuthProvider>{children}</AuthProvider>
)

let authCallback

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    authCallback = null

    supabaseMocks.select.mockReturnThis()
    supabaseMocks.eq.mockReturnThis()

    supabaseMocks.from.mockReturnValue({
      select: supabaseMocks.select,
      eq: supabaseMocks.eq,
      maybeSingle: supabaseMocks.maybeSingle,
    })

    supabaseMocks.getSession.mockResolvedValue({
      data: { session: null },
    })

    supabaseMocks.maybeSingle.mockResolvedValue({
      data: null,
      error: null,
    })

    supabaseMocks.onAuthStateChange.mockImplementation((callback) => {
      authCallback = callback

      return {
        data: {
          subscription: {
            unsubscribe: supabaseMocks.unsubscribe,
          },
        },
      }
    })
  })

  it('throws an error when useAuth is used outside AuthProvider', () => {
    expect(() => renderHook(() => useAuth())).toThrow(
      'useAuth must be used within AuthProvider'
    )
  })

  it('starts with loading set to true', () => {
    const { result } = renderHook(() => useAuth(), { wrapper })

    expect(result.current.loading).toBe(true)
    expect(result.current.user).toBe(null)
    expect(result.current.profile).toBe(null)
  })

  it('sets loading to false when there is no active session', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    expect(result.current.user).toBe(null)
    expect(result.current.isAuthenticated).toBe(false)
    expect(result.current.isAdmin).toBe(false)
  })

  it('fetches the user profile when a session exists', async () => {
    const user = { id: 'user-123', email: 'customer@example.com' }
    const profile = {
      id: 'user-123',
      full_name: 'Test Customer',
      role: 'customer',
    }

    supabaseMocks.getSession.mockResolvedValue({
      data: { session: { user } },
    })

    supabaseMocks.maybeSingle.mockResolvedValue({
      data: profile,
      error: null,
    })

    const { result } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
      expect(result.current.profile).toEqual(profile)
    })

    expect(result.current.user).toEqual(user)
    expect(result.current.isAuthenticated).toBe(true)
    expect(result.current.isAdmin).toBe(false)

    expect(supabaseMocks.from).toHaveBeenCalledWith('profiles')
    expect(supabaseMocks.select).toHaveBeenCalledWith('*')
    expect(supabaseMocks.eq).toHaveBeenCalledWith('id', user.id)
  })

  it('identifies an admin user', async () => {
    const user = { id: 'admin-123' }
    const profile = { id: 'admin-123', role: 'admin' }

    supabaseMocks.getSession.mockResolvedValue({
      data: { session: { user } },
    })

    supabaseMocks.maybeSingle.mockResolvedValue({
      data: profile,
      error: null,
    })

    const { result } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => {
      expect(result.current.isAdmin).toBe(true)
    })

    expect(result.current.isAuthenticated).toBe(true)
  })

  it('handles a profile fetching error', async () => {
    const user = { id: 'user-123' }
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    supabaseMocks.getSession.mockResolvedValue({
      data: { session: { user } },
    })

    supabaseMocks.maybeSingle.mockResolvedValue({
      data: null,
      error: { message: 'Profile fetch failed' },
    })

    const { result } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    expect(result.current.user).toEqual(user)
    expect(result.current.profile).toBe(null)
    expect(consoleSpy).toHaveBeenCalledWith(
      'Error fetching profile:',
      'Profile fetch failed'
    )

    consoleSpy.mockRestore()
  })

  it('updates the user and profile when an auth event signs in a user', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    const user = { id: 'new-user-123' }
    const profile = { id: 'new-user-123', role: 'admin' }

    supabaseMocks.maybeSingle.mockResolvedValue({
      data: profile,
      error: null,
    })

    authCallback('SIGNED_IN', { user })

    await waitFor(() => {
      expect(result.current.user).toEqual(user)
      expect(result.current.profile).toEqual(profile)
      expect(result.current.isAuthenticated).toBe(true)
      expect(result.current.isAdmin).toBe(true)
    })
  })

  it('clears the user and profile when an auth event signs out', async () => {
    const user = { id: 'user-123' }

    supabaseMocks.getSession.mockResolvedValue({
      data: { session: { user } },
    })

    supabaseMocks.maybeSingle.mockResolvedValue({
      data: { id: 'user-123', role: 'admin' },
      error: null,
    })

    const { result } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => {
      expect(result.current.isAdmin).toBe(true)
    })

    authCallback('SIGNED_OUT', null)

    await waitFor(() => {
      expect(result.current.user).toBe(null)
      expect(result.current.profile).toBe(null)
      expect(result.current.isAuthenticated).toBe(false)
      expect(result.current.isAdmin).toBe(false)
    })
  })

  it('unsubscribes from auth changes when unmounted', async () => {
    const { result, unmount } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    unmount()

    expect(supabaseMocks.unsubscribe).toHaveBeenCalledTimes(1)
  })
})
