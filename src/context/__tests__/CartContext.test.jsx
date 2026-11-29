
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'

import { CartProvider, useCart } from '../CartContext'

const wrapper = ({ children }) => (
  <CartProvider>{children}</CartProvider>
)

const product = {
  id: 'product-1',
  name: 'Wireless Headphones',
  price: 2500,
  stock_quantity: 10,
}

describe('CartContext', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('throws an error when useCart is used outside CartProvider', () => {
    expect(() => renderHook(() => useCart())).toThrow(
      'useCart must be used within CartProvider'
    )
  })

  it('starts with an empty cart when localStorage is empty', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    expect(result.current.cartItems).toEqual([])
    expect(result.current.cartCount).toBe(0)
    expect(result.current.cartTotal).toBe(0)
  })

  it('restores cart items from localStorage', () => {
    const savedCart = [
      { ...product, quantity: 2 },
    ]

    localStorage.setItem(
      'shopease_guest_cart',
      JSON.stringify(savedCart)
    )

    const { result } = renderHook(() => useCart(), { wrapper })

    expect(result.current.cartItems).toEqual(savedCart)
    expect(result.current.cartCount).toBe(2)
    expect(result.current.cartTotal).toBe(5000)
  })

  it('handles invalid JSON in localStorage', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    localStorage.setItem('shopease_guest_cart', '{invalid json')

    const { result } = renderHook(() => useCart(), { wrapper })

    expect(result.current.cartItems).toEqual([])
    expect(result.current.cartCount).toBe(0)
    expect(consoleSpy).toHaveBeenCalledWith(
      'Could not restore cart:',
      expect.any(Error)
    )
  })

  it('adds a product to the cart', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    act(() => {
      result.current.addToCart(product)
    })

    expect(result.current.cartItems).toHaveLength(1)
    expect(result.current.cartItems[0]).toEqual({
      ...product,
      quantity: 1,
    })
  })

  it('adds a product using the requested quantity', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    act(() => {
      result.current.addToCart(product, 3)
    })

    expect(result.current.cartItems[0].quantity).toBe(3)
  })

  it('does not add an invalid product', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    act(() => {
      result.current.addToCart(null)
      result.current.addToCart({ name: 'Missing ID' })
    })

    expect(result.current.cartItems).toEqual([])
  })

  it('does not exceed available stock when adding a product', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    act(() => {
      result.current.addToCart(product, 20)
    })

    expect(result.current.cartItems[0].quantity).toBe(10)
  })

  it('increases the quantity when adding an existing product', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    act(() => {
      result.current.addToCart(product, 2)
      result.current.addToCart(product, 3)
    })

    expect(result.current.cartItems).toHaveLength(1)
    expect(result.current.cartItems[0].quantity).toBe(5)
  })

  it('does not increase quantity beyond stock', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    act(() => {
      result.current.addToCart(product, 8)
      result.current.addToCart(product, 5)
    })

    expect(result.current.cartItems[0].quantity).toBe(10)
  })

  it('removes a product from the cart', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    act(() => {
      result.current.addToCart(product, 2)
    })

    act(() => {
      result.current.removeFromCart(product.id)
    })

    expect(result.current.cartItems).toEqual([])
    expect(result.current.cartCount).toBe(0)
  })

  it('updates the quantity of a product', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    act(() => {
      result.current.addToCart(product, 2)
    })

    act(() => {
      result.current.updateQuantity(product.id, 5)
    })

    expect(result.current.cartItems[0].quantity).toBe(5)
  })

  it('does not update quantity below one or to an invalid number', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    act(() => {
      result.current.addToCart(product, 3)
    })

    act(() => {
      result.current.updateQuantity(product.id, 0)
      result.current.updateQuantity(product.id, -2)
      result.current.updateQuantity(product.id, 'invalid')
    })

    expect(result.current.cartItems[0].quantity).toBe(3)
  })

  it('does not update quantity beyond available stock', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    act(() => {
      result.current.addToCart(product, 2)
      result.current.updateQuantity(product.id, 20)
    })

    expect(result.current.cartItems[0].quantity).toBe(10)
  })

  it('calculates total quantity and total price for multiple products', () => {
    const secondProduct = {
      id: 'product-2',
      name: 'Keyboard',
      price: 1500,
      stock_quantity: 5,
    }

    const { result } = renderHook(() => useCart(), { wrapper })

    act(() => {
      result.current.addToCart(product, 2)
      result.current.addToCart(secondProduct, 3)
    })

    expect(result.current.cartCount).toBe(5)
    expect(result.current.cartTotal).toBe(9500)
  })

  it('clears all cart items', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    act(() => {
      result.current.addToCart(product, 2)
    })

    act(() => {
      result.current.clearCart()
    })

    expect(result.current.cartItems).toEqual([])
    expect(result.current.cartCount).toBe(0)
    expect(result.current.cartTotal).toBe(0)
  })

  it('saves cart changes to localStorage', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    act(() => {
      result.current.addToCart(product, 2)
    })

    expect(
      JSON.parse(localStorage.getItem('shopease_guest_cart'))
    ).toEqual([
      { ...product, quantity: 2 },
    ])
  })
})
