import { Link } from 'react-router-dom'

export default function ListingCard({ listing }) {
  const isRent = listing.listing_type === 'rent'
  return (
    <article className="listing-card">
      <div className="listing-image-wrap">
        {listing.image_url ? (
          <img src={listing.image_url} alt={listing.title} className="listing-image" />
        ) : (
          <div className="listing-image listing-image-fallback">No image</div>
        )}
        <span className={`listing-badge ${isRent ? 'rent' : 'sell'}`}>
          {isRent ? 'Rent' : 'Sell'}
        </span>
      </div>

      <div className="listing-copy">
        <p className="listing-meta">{listing.categories?.name || 'Other'}</p>
        <h3>{listing.title}</h3>
        <p className="listing-price">INR {Number(listing.price).toLocaleString('en-IN')}</p>
        <p className="listing-owner">by {listing.users?.full_name || 'SRM Student'}</p>
        <Link to={`/listing/${listing.id}`} className="primary-link">
          View details
        </Link>
      </div>
    </article>
  )
}