import { useContext } from 'react'
import { CartContext } from '../context/CartContext.js'

export default function useCart() {
  const cart = useContext(CartContext)
  if (!cart) throw new Error('useCart phải dùng bên trong <CartProvider>.')
  return cart
}
