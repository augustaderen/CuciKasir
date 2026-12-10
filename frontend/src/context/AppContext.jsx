
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback,
} from 'react'

import { svc } from '../services'

// ==========================================
// CONTEXT
// ==========================================

const Ctx = createContext(null)

export const useApp = () => useContext(Ctx)

export function AppProvider({ children }) {

  // ==========================================
  // STATE
  // ==========================================

  const [session, setSession] = useState(null)
  const [catalog, setCatalog] = useState(null)
  const [catalogFailed, setCatalogFailed] = useState(false)
  const [orders, setOrders] = useState([])
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [loginOpen, setLoginOpen] = useState(false)

  const lock = useRef(false)

  // ==========================================
  // RESTORE SESSION
  // ==========================================

  useEffect(() => {
    (async () => {
      setSession(await svc.restore())
      setReady(true)
    })()
  }, [])

  // ==========================================
  // LOAD CATALOG & ORDERS
  // ==========================================

  // Katalog dimuat walau belum login (mode pratinjau).
  // Data transaksi hanya dimuat setelah login.

  useEffect(() => {
    if (!ready) return

    // Hapus data outlet sebelumnya dari tampilan.
    setOrders([])
    setCatalogFailed(false)

    svc.catalog()
      .then(setCatalog)
      .catch((e) => {
        setCatalogFailed(true)

        if (session) {
          setError('Gagal memuat katalog: ' + e.message)
        }
      })

    if (session) {
      svc.listOrders(session.outlet.id)
        .then(setOrders)
        .catch((e) => {
          setError('Gagal memuat transaksi: ' + e.message)
        })
    }
  }, [session, ready])

  // ==========================================
  // REFRESH ORDERS
  // ==========================================

  const refresh = useCallback(async () => {
    if (!session) return

    try {
      setOrders(
        await svc.listOrders(session.outlet.id)
      )
    } catch (e) {
      setError('Gagal menyegarkan data: ' + e.message)
    }
  }, [session])

  // ==========================================
  // LOGIN & LOGOUT
  // ==========================================

  const login = async (code) => {
    const s = await svc.login(code)


    setSession(s)
    setLoginOpen(false)
  }

  const logout = async () => {
    await svc.logout()

    setSession(null)
    setOrders([])
  }

  // ==========================================
  // CREATE ORDER
  // ==========================================

  const createOrder = async (order) => {
    if (!session) {
      throw new Error(
        'Silakan masuk dengan kode kasir terlebih dahulu.'
      )
    }

    if (lock.current) {
      throw new Error('Transaksi sedang diproses.')
    }

    lock.current = true

    try {
      const invoice = order.invoice ||
        svc.nextInvoice(session.outlet.id, orders)

      const saved = await svc.createOrder({
        ...order,
        invoice,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        cashier: session.cashier.name,
        outlet: session.outlet,
      })

      setOrders((o) => [saved, ...o])

      return saved

    } finally {
      lock.current = false
    }
  }

  // ==========================================
  // PATCH / UPDATE ORDER
  // ==========================================

  const patchOrder = async (id, patch) => {
    if (!session) {
      throw new Error('Silakan masuk terlebih dahulu.')
    }

    try {
      const updatedOrders = await svc.updateOrder(
        session.outlet.id,
        id,
        patch
      )

      setOrders(updatedOrders)
      setError('')

      return updatedOrders

    } catch (error) {
      setError(
        'Gagal menyimpan perubahan: ' + error.message
      )

      throw error
    }
  }

  // ==========================================
  // ORDER PERMISSIONS
  // ==========================================

  const canMove = (o, to) =>
    !!catalog?.permissions.transitions[o.status]?.includes(to)

  const canCancel = (o) =>
    !!catalog?.permissions.cancel.includes(o.status)

  // ==========================================
  // UPDATE ORDER STATUS
  // ==========================================

  const setStatus = (o, status) => {
    const ok = status === 'batal'
      ? canCancel(o)
      : canMove(o, status)

    if (!ok) {
      return setError('Perubahan status tidak diizinkan.')
    }

    return patchOrder(o.id, { status })
  }

  // ==========================================
  // MARK ORDER AS PAID
  // ==========================================

  const markPaid = (o) =>
    patchOrder(o.id, {
      payment: {
        ...o.payment,
        status: 'lunas',
        paid: o.totals.total,
        method: o.payment.method === 'nanti'
          ? 'tunai'
          : o.payment.method,
      },
    })

  // ==========================================
  // DELIVERY MANAGEMENT
  // ==========================================

  // order.dispatch = {
  //   courierId,
  //   status: 'belum' | 'dikirim' | 'diantar',
  //   sentAt?,
  //   deliveredAt?
  // }

  // ------------------------------------------
  // ASSIGN COURIER
  // ------------------------------------------

  const assignCourier = (o, courierId) =>
    patchOrder(o.id, {
      dispatch: {
        ...(o.dispatch || {}),
        courierId,
        status: o.dispatch?.status || 'belum',
      },
    })

  // ------------------------------------------
  // SEND ORDER TO COURIER
  // ------------------------------------------

  const sendToCourier = (o) => {
    if (o.status !== 'siap') {
      return setError('Pesanan belum siap diantar.')
    }

    if (!o.dispatch?.courierId) {
      return setError('Pilih kurir terlebih dahulu.')
    }

    return patchOrder(o.id, {
      dispatch: {
        ...o.dispatch,
        status: 'dikirim',
        sentAt: new Date().toISOString(),
      },
    })
  }

  // ------------------------------------------
  // FINISH DELIVERY
  // ------------------------------------------

  // proof = {
  //   receivedBy,
  //   photoReceipt,
  //   photoPayment
  // }
  //
  // Foto dalam bentuk Data URL.
  // Melempar error bila gagal agar modal tetap terbuka.

  const finishDelivery = async (o, { cod, proof } = {}) => {
    if (
      o.dispatch?.status !== 'dikirim' ||
      !canMove(o, 'selesai')
    ) {
      return setError('Pesanan belum dikirim ke kurir.')
    }

    let saved = null

try {
  // FILE UPLOAD SECURITY - SKD

  // Foto penerima wajib tersedia
  if (!proof?.photoReceipt) {
    throw new Error(
      'Foto bukti penerima wajib diunggah.'
    )
  }

  // Foto pembayaran wajib untuk pesanan COD
  if (
    o.payment?.status !== 'lunas' &&
    !proof.photoPayment
  ) {
    throw new Error(
      'Foto bukti pembayaran wajib diunggah untuk pesanan COD.'
    )
  }

  // Upload bukti melalui service
  saved = await svc.uploadProof(o.id, proof)

  if (!saved?.photoReceipt) {
    throw new Error(
      'Foto bukti gagal disimpan.'
    )
  }

} catch (e) {
  setError('Gagal mengunggah bukti: ' + e.message)
  throw e
}

    const now = new Date().toISOString()

    const patch = {
      status: 'selesai',
      dispatch: {
        ...o.dispatch,
        status: 'diantar',
        deliveredAt: now,
        proof: saved
          ? {
              ...saved,
              receivedBy: proof.receivedBy,
              cod: !!cod,
              at: now,
            }
          : o.dispatch.proof,
      },
    }

    if (cod && o.payment.status !== 'lunas') {
      patch.payment = {
        ...o.payment,
        status: 'lunas',
        paid: o.totals.total,
        method: 'tunai',
      }
    }

    return patchOrder(o.id, patch)
  }

  // ==========================================
  // EDIT ORDER
  // ==========================================

  // Edit pesanan hanya boleh dilakukan
  // selama berada pada status Antrean Masuk.
  //
  // Backend wajib memvalidasi ulang status
  // dan menghitung ulang total pembayaran.

  const editOrder = (o, patch) => {
    if (o.status !== 'masuk') {
      return setError(
        'Pesanan hanya bisa diedit saat masih di Antrean Masuk.'
      )
    }

    return patchOrder(o.id, patch)
  }

  // ==========================================
  // PROVIDER
  // ==========================================

  return (
    <Ctx.Provider
      value={{
        // Error handling
        error,
        clearError: () => setError(''),
        notify: svc.notify,

        // Session
        session,
        ready,
        loginOpen,
        openLogin: () => setLoginOpen(true),
        closeLogin: () => setLoginOpen(false),
        login,
        logout,

        // Data
        catalog,
        catalogFailed,
        orders,
        refresh,

        // Orders
        createOrder,
        setStatus,
        markPaid,
        canMove,
        canCancel,
        editOrder,

        // Delivery
        assignCourier,
        sendToCourier,
        finishDelivery,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}
