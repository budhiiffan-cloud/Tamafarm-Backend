import { createContext, useContext, useEffect, useState } from 'react'
import { useAuth } from './AuthContext'

const CartContext = createContext(null)

export function CartProvider({ children }) {
  const { user } = useAuth()
  const storageKey = user?.id_user ? `tamafarm_cart_${user.id_user}` : null

  const [items, setItems] = useState([])

  // Sinkronisasi keranjang saat status user berubah (login / logout / ganti akun)
  useEffect(() => {
    // Bersihkan legacy storage jika ada
    try {
      localStorage.removeItem('tamafarm_cart')
    } catch {
      // ignore
    }

    if (!user || !storageKey) {
      setItems([])
      return
    }

    try {
      const saved = localStorage.getItem(storageKey)
      setItems(saved ? JSON.parse(saved) : [])
    } catch {
      setItems([])
    }
  }, [user?.id_user, storageKey])

  // Simpan keranjang ke storage khusus akun ini setiap ada perubahan
  useEffect(() => {
    if (!user || !storageKey) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(items))
    } catch {
      // storage disabled/error
    }
  }, [items, storageKey, user])

  const addToCart = (product, quantity = 1) => {
    if (!user) return
    if (Number(product.stok) <= 0) return
    const qtyToAdd = Math.max(1, Number(quantity) || 1)
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.id_produk === product.id_produk)
      if (idx >= 0) {
        const copy = [...prev]
        const maxStok = Number(product.stok) || 9999
        const newQty = copy[idx].jumlah + qtyToAdd
        copy[idx] = {
          ...copy[idx],
          jumlah: Math.min(newQty, maxStok),
        }
        return copy
      }
      return [
        ...prev,
        {
          id_produk: product.id_produk,
          nama_produk: product.nama_produk,
          satuan: product.satuan || 'kg',
          ukuran: product.ukuran || '',
          harga: Number(product.harga) || 0,
          gambar_url: product.gambar_url || null,
          stok: Number(product.stok) || 0,
          moq_restoran: Number(product.moq_restoran) || 1,
          moq_luar_negeri: Number(product.moq_luar_negeri) || 1,
          jumlah: qtyToAdd,
        },
      ]
    })
  }

  const updateQuantity = (id_produk, newQty) => {
    if (!user) return
    const q = Number(newQty)
    if (q <= 0) {
      removeFromCart(id_produk)
      return
    }
    setItems((prev) =>
      prev.map((i) => {
        if (i.id_produk === id_produk) {
          const maxStok = i.stok || 9999
          return { ...i, jumlah: Math.min(q, maxStok) }
        }
        return i
      })
    )
  }

  const removeFromCart = (id_produk) => {
    if (!user) return
    setItems((prev) => prev.filter((i) => i.id_produk !== id_produk))
  }

  const clearCart = () => {
    setItems([])
    if (storageKey) {
      try {
        localStorage.removeItem(storageKey)
      } catch {
        // ignore
      }
    }
  }

  const totalCount = user ? items.reduce((sum, i) => sum + (Number(i.jumlah) || 1), 0) : 0
  const totalItemsCount = user ? items.length : 0
  const totalPrice = user ? items.reduce((sum, i) => sum + (Number(i.harga) || 0) * (Number(i.jumlah) || 1), 0) : 0

  return (
    <CartContext.Provider
      value={{
        items: user ? items : [],
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        totalCount,
        totalItemsCount,
        totalPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)
