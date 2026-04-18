import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { supabase } from '../lib/supabase.js'

export default function TransactionsPage() {
  const { listingId } = useParams()
  const { user } = useAuth()
  const [listing, setListing] = useState(null)
  const [transaction, setTransaction] = useState(null)
  const [message, setMessage] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    const fetchListing = async () => {
      const { data } = await supabase
        .from('listings')
        .select('id, user_id, title, price, users(full_name)')
        .eq('id', listingId)
        .single()
      setListing(data)
    }

    fetchListing()
  }, [listingId])

  useEffect(() => {
    const fetchTransaction = async () => {
      if (!listing || !user) {
        return
      }

      const { data, error } = await supabase
        .from('transactions')
        .select('id, listing_id, buyer_id, seller_id, price, status, created_at, updated_at')
        .eq('listing_id', Number(listingId))
        .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (error) {
        setMessage(error.message)
        return
      }

      setTransaction(data || null)
    }

    fetchTransaction()
  }, [listing, listingId, user])

  const isSeller = !!(listing && user && listing.user_id === user.id)
  const transactionStatus = transaction?.status || 'not_created'

  const createMockTransaction = async () => {
    if (!listing || !user) {
      return
    }

    if (user.id === listing.user_id) {
      setMessage('As seller, you cannot create a buyer transaction for your own listing.')
      return
    }

    setCreating(true)
    setMessage('')

    const payload = {
      listing_id: Number(listing.id),
      buyer_id: user.id,
      seller_id: listing.user_id,
      price: Number(listing.price),
      status: 'pending',
    }

    const { data, error } = await supabase
      .from('transactions')
      .insert(payload)
      .select('id, listing_id, buyer_id, seller_id, price, status, created_at, updated_at')
      .single()

    if (error) {
      setMessage(error.message)
      setCreating(false)
      return
    }

    setTransaction(data)
    setMessage('Mock transaction created successfully with pending status.')
    setCreating(false)
  }

  const updateStatus = async (nextStatus) => {
    if (!transaction?.id) {
      return
    }

    setCreating(true)
    setMessage('')

    const { data, error } = await supabase
      .from('transactions')
      .update({ status: nextStatus })
      .eq('id', transaction.id)
      .select('id, listing_id, buyer_id, seller_id, price, status, created_at, updated_at')
      .single()

    if (error) {
      setMessage(error.message)
      setCreating(false)
      return
    }

    setTransaction(data)
    setMessage(`Transaction moved to ${nextStatus}.`)
    setCreating(false)
  }

  if (!listing) {
    return <div className="state-panel">Loading transaction preview...</div>
  }

  return (
    <section className="transaction-layout">
      <article className="transaction-card">
        <p className="eyebrow">Phase 1 demo flow</p>
        <h1>Transaction status: {transactionStatus}</h1>
        <p>
          Item: <strong>{listing.title}</strong>
        </p>
        <p>
          Seller: <strong>{listing.users?.full_name || 'SRM Student'}</strong>
        </p>
        <p>
          Buyer: <strong>{user?.email}</strong>
        </p>
        <p>
          Amount: <strong>INR {Number(listing.price).toLocaleString('en-IN')}</strong>
        </p>

        {transactionStatus === 'not_created' ? (
          <button type="button" className="cta-button" onClick={createMockTransaction} disabled={creating || isSeller}>
            {creating ? 'Creating...' : 'Create pending transaction'}
          </button>
        ) : null}

        {transactionStatus === 'pending' && isSeller ? (
          <button type="button" className="cta-button" onClick={() => updateStatus('seller_completed')} disabled={creating}>
            {creating ? 'Updating...' : 'Mark completed (Seller)'}
          </button>
        ) : null}

        {transactionStatus === 'seller_completed' && !isSeller ? (
          <button type="button" className="cta-button" onClick={() => updateStatus('completed')} disabled={creating}>
            {creating ? 'Confirming...' : 'Confirm completion (Buyer)'}
          </button>
        ) : null}

        {transactionStatus === 'completed' ? (
          <p className="muted">Transaction is completed and locked.</p>
        ) : null}

        {transactionStatus === 'pending' && !isSeller ? (
          <p className="muted">Waiting for seller to mark completion.</p>
        ) : null}

        {transactionStatus === 'seller_completed' && isSeller ? (
          <p className="muted">Waiting for buyer confirmation.</p>
        ) : null}

        {transactionStatus === 'not_created' && isSeller ? (
          <p className="muted">Buyer must initiate this transaction.</p>
        ) : null}

        {message ? <p className="muted">{message}</p> : null}
      </article>
    </section>
  )
}