import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { supabase } from '../lib/supabase.js'

export default function MyListingsPage() {
  const { user, profile } = useAuth()
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)

  const listingCount = listings.length
  const sellCount = listings.filter((item) => item.listing_type === 'sell').length
  const rentCount = listings.filter((item) => item.listing_type === 'rent').length

  useEffect(() => {
    const loadMyListings = async () => {
      setLoading(true)
      const { data } = await supabase
        .from('listings')
        .select('id, title, price, listing_type, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      setListings(data || [])
      setLoading(false)
    }

    if (user?.id) {
      loadMyListings()
    }
  }, [user?.id])

  if (loading) {
    return <div className="state-panel">Loading your listings...</div>
  }

  return (
    <section className="dashboard-layout">
      <article className="form-card">
        <p className="eyebrow">My Listings</p>
        <h1>Your Posted Items</h1>
        <p className="muted">
          Seller: <strong>{profile?.full_name || user?.email}</strong>
        </p>
        <p className="muted">Account: {user?.email}</p>
        <p className="muted">
          Total: {listingCount} • Sell: {sellCount} • Rent: {rentCount}
        </p>

        {listings.length === 0 ? (
          <p className="muted">No listings yet. Create your first listing from Sell / Rent.</p>
        ) : (
          <div className="simple-list">
            {listings.map((listing) => (
              <Link key={listing.id} to={`/listing/${listing.id}`} className="simple-list-item">
                <span>{listing.title}</span>
                <span>
                  INR {Number(listing.price).toLocaleString('en-IN')} • {listing.listing_type}
                </span>
              </Link>
            ))}
          </div>
        )}
      </article>
    </section>
  )
}
