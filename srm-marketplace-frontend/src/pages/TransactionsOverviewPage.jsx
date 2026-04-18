import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { supabase } from '../lib/supabase.js'

export default function TransactionsOverviewPage() {
  const { user } = useAuth()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadTransactions = async () => {
      setLoading(true)
      setError('')
      const { data, error: fetchError } = await supabase
        .from('transactions')
        .select('id, listing_id, price, status, created_at')
        .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
        .order('created_at', { ascending: false })

      if (fetchError) {
        setError(fetchError.message)
      }

      setRows(data || [])
      setLoading(false)
    }

    if (user?.id) {
      loadTransactions()
    }
  }, [user?.id])

  if (loading) {
    return <div className="state-panel">Loading transactions...</div>
  }

  return (
    <section className="dashboard-layout">
      <article className="form-card">
        <p className="eyebrow">Transactions</p>
        <h1>Your Transaction History</h1>
        {error ? <p className="error-note">Unable to load transactions: {error}</p> : null}

        {rows.length === 0 ? (
          <p className="muted">No transactions yet.</p>
        ) : (
          <div className="simple-list">
            {rows.map((item) => (
              <Link key={item.id} to={`/transaction/${item.listing_id}`} className="simple-list-item">
                <span>Listing #{item.listing_id}</span>
                <span>
                  INR {Number(item.price).toLocaleString('en-IN')} • {item.status}
                </span>
              </Link>
            ))}
          </div>
        )}
      </article>
    </section>
  )
}
