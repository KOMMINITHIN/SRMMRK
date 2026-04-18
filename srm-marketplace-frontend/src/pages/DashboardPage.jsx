import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import ListingCard from '../components/ListingCard.jsx'
import { supabase } from '../lib/supabase.js'

export default function DashboardPage() {
  const [categories, setCategories] = useState([])
  const [listings, setListings] = useState([])
  const [activeCategory, setActiveCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const heroRef = useRef(null)

  useLayoutEffect(() => {
    if (!heroRef.current) {
      return
    }

    gsap.fromTo(
      heroRef.current.querySelectorAll('.hero-fade'),
      { y: 40, opacity: 0 },
      { y: 0, opacity: 1, stagger: 0.15, duration: 0.8, ease: 'expo.out' },
    )
  }, [])

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true)

      const [categoriesRes, listingsRes] = await Promise.all([
        supabase.from('categories').select('id, name').order('name', { ascending: true }),
        supabase
          .from('listings')
          .select('id, user_id, category_id, title, description, price, listing_type, image_url, created_at, categories(name), users(full_name, avatar_url)')
          .order('created_at', { ascending: false }),
      ])

      if (!categoriesRes.error) {
        setCategories(categoriesRes.data || [])
      }

      if (!listingsRes.error) {
        setListings(listingsRes.data || [])
      }

      setLoading(false)
    }

    fetchDashboardData()
  }, [])

  const filteredListings = useMemo(() => {
    return listings.filter((item) => {
      const matchesCategory = activeCategory === 'all' || item.category_id === activeCategory
      const haystack = `${item.title} ${item.description || ''} ${item.categories?.name || ''}`.toLowerCase()
      const matchesQuery = haystack.includes(query.toLowerCase().trim())
      return matchesCategory && matchesQuery
    })
  }, [activeCategory, listings, query])

  return (
    <section className="dashboard-layout" ref={heroRef}>
      <div className="dashboard-hero">
        <p className="eyebrow hero-fade">Trusted by SRM students</p>
        <h1 className="hero-fade">Buy, sell, and rent inside campus.</h1>
        <p className="hero-fade">
          Discover second-hand gems, share resources, and connect directly with verified peers.
        </p>
        <div className="hero-actions hero-fade">
          <Link to="/create" className="cta-button">
            Post a listing
          </Link>
        </div>
      </div>

      <div className="dashboard-filters">
        <input
          type="search"
          className="search-input"
          placeholder="Search items, books, gadgets..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />

        <div className="chips-wrap">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={activeCategory === 'all' ? 'chip chip-active' : 'chip'}
          >
            All
          </button>
          {categories.map((category) => (
            <button
              type="button"
              key={category.id}
              onClick={() => setActiveCategory(category.id)}
              className={activeCategory === category.id ? 'chip chip-active' : 'chip'}
            >
              {category.name}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="state-panel">Loading listings...</div>
      ) : filteredListings.length === 0 ? (
        <div className="state-panel">No listings match your filter yet.</div>
      ) : (
        <div className="listing-grid">
          {filteredListings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </section>
  )
}