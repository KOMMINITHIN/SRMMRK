import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { supabase } from '../lib/supabase.js'

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function shortId(id = '') {
  if (!id) {
    return ''
  }
  return `${id.slice(0, 6)}...${id.slice(-4)}`
}

export default function ListingDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [listing, setListing] = useState(null)
  const [messages, setMessages] = useState([])
  const [messageInput, setMessageInput] = useState('')
  const [messageError, setMessageError] = useState('')
  const [sending, setSending] = useState(false)
  const [selectedPartnerId, setSelectedPartnerId] = useState('')
  const [partnerNames, setPartnerNames] = useState({})
  const [loading, setLoading] = useState(true)
  const chatLogRef = useRef(null)

  useEffect(() => {
    const loadListing = async () => {
      setLoading(true)

      const { data, error } = await supabase
        .from('listings')
        .select('id, user_id, title, description, price, listing_type, image_url, created_at, categories(name), users(full_name, avatar_url)')
        .eq('id', id)
        .single()

      if (!error) {
        setListing(data)
      }

      setLoading(false)
    }

    loadListing()
  }, [id])

  useEffect(() => {
    if (!listing || !user) {
      return
    }

    const loadMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('id, sender_id, receiver_id, listing_id, content, created_at')
        .eq('listing_id', id)
        .order('created_at', { ascending: true })

      if (error) {
        setMessageError(`Unable to load messages: ${error.message}`)
        return
      }

      const filtered = (data || []).filter(
        (row) => row.sender_id === user.id || row.receiver_id === user.id,
      )

      setMessages(filtered)
    }

    loadMessages()

    const channel = supabase
      .channel(`chat-${id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `listing_id=eq.${id}`,
        },
        (payload) => {
          const row = payload.new
          const relevantToCurrentUser = row.sender_id === user.id || row.receiver_id === user.id

          if (relevantToCurrentUser) {
            setMessages((prev) => {
              if (prev.some((item) => item.id === row.id)) {
                return prev
              }
              return [...prev, row]
            })
          }
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [id, listing, user])

  const isSeller = useMemo(() => !!(user && listing && user.id === listing.user_id), [listing, user])

  const partnerCandidates = useMemo(() => {
    if (!isSeller || !user) {
      return []
    }

    const map = new Map()
    messages.forEach((row) => {
      const partnerId = row.sender_id === user.id ? row.receiver_id : row.sender_id
      if (partnerId && partnerId !== user.id) {
        map.set(partnerId, partnerId)
      }
    })

    return Array.from(map.keys())
  }, [isSeller, messages, user])

  const activePartnerId = useMemo(() => {
    if (!isSeller) {
      return ''
    }

    if (selectedPartnerId && partnerCandidates.includes(selectedPartnerId)) {
      return selectedPartnerId
    }

    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const row = messages[i]
      const partnerId = row.sender_id === user.id ? row.receiver_id : row.sender_id
      if (partnerId && partnerId !== user.id) {
        return partnerId
      }
    }

    return partnerCandidates[0] || ''
  }, [isSeller, messages, partnerCandidates, selectedPartnerId, user])

  const activeMessages = useMemo(() => {
    if (!user) {
      return []
    }

    if (!isSeller) {
      return messages
    }

    if (!activePartnerId) {
      return []
    }

    return messages.filter((row) => {
      const directA = row.sender_id === user.id && row.receiver_id === activePartnerId
      const directB = row.sender_id === activePartnerId && row.receiver_id === user.id
      return directA || directB
    })
  }, [activePartnerId, isSeller, messages, user])

  useEffect(() => {
    if (!partnerCandidates.length) {
      return
    }

    const loadPartnerNames = async () => {
      const { data, error } = await supabase
        .from('users')
        .select('id, full_name')
        .in('id', partnerCandidates)

      if (error) {
        return
      }

      const map = {}
      ;(data || []).forEach((row) => {
        map[row.id] = row.full_name || `Buyer (${shortId(row.id)})`
      })

      setPartnerNames(map)
    }

    loadPartnerNames()
  }, [partnerCandidates])

  const canMessage = useMemo(() => {
    if (!user || !listing) {
      return false
    }

    if (isSeller) {
      return !!activePartnerId
    }

    return user.id !== listing.user_id
  }, [activePartnerId, isSeller, listing, user])

  const sendMessage = async () => {
    if (!messageInput.trim() || !canMessage || sending) {
      return
    }

    setMessageError('')
    setSending(true)

    const content = messageInput.trim()
    const receiverId = isSeller ? activePartnerId : listing.user_id

    if (!receiverId) {
      setMessageError('Select a buyer thread first.')
      setSending(false)
      return
    }

    const payload = {
      sender_id: user.id,
      receiver_id: receiverId,
      listing_id: Number(id),
      content,
    }

    const { data: inserted, error } = await supabase
      .from('messages')
      .insert(payload)
      .select('id, sender_id, receiver_id, listing_id, content, created_at')
      .single()

    if (error) {
      setMessageError(`Unable to send message: ${error.message}`)
      setSending(false)
      return
    }

    setMessages((prev) => {
      if (prev.some((item) => item.id === inserted.id)) {
        return prev
      }
      return [...prev, inserted]
    })
    setMessageInput('')
    setSending(false)
  }

  useEffect(() => {
    if (!chatLogRef.current) {
      return
    }

    chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight
  }, [activeMessages])

  if (loading) {
    return <div className="state-panel">Loading listing...</div>
  }

  if (!listing) {
    return <div className="state-panel">Listing not found.</div>
  }

  return (
    <section className="detail-layout">
      <article className="detail-card">
        <div className="detail-image-wrap">
          {listing.image_url ? <img src={listing.image_url} alt={listing.title} className="detail-image" /> : <div className="detail-image detail-fallback">No image</div>}
        </div>

        <div className="detail-copy">
          <p className="eyebrow">{listing.categories?.name || 'Category'}</p>
          <h1>{listing.title}</h1>
          <p className="detail-price">INR {Number(listing.price).toLocaleString('en-IN')}</p>
          <p>{listing.description || 'No description provided.'}</p>
          <p className="listing-owner">Seller: {listing.users?.full_name || 'SRM Student'}</p>
          <div className="inline-actions">
            {!user ? (
              <button type="button" className="cta-button" onClick={() => navigate('/login')}>
                Login to chat
              </button>
            ) : (
              <Link to={`/transaction/${listing.id}`} className="cta-button ghosted">
                Mock transaction
              </Link>
            )}
          </div>
        </div>
      </article>

      <article className="chat-card">
        <h2>Chat</h2>
        {isSeller && partnerCandidates.length > 0 ? (
          <select
            className="field-select chat-partner-select"
            value={activePartnerId}
            onChange={(event) => setSelectedPartnerId(event.target.value)}
          >
            {partnerCandidates.map((partnerId, index) => (
              <option key={partnerId} value={partnerId}>
                {(partnerNames[partnerId] || `Buyer ${index + 1}`)} ({shortId(partnerId)})
              </option>
            ))}
          </select>
        ) : null}

        <div className="chat-log" ref={chatLogRef}>
          {activeMessages.length === 0 ? (
            <p className="muted">No messages yet. Start the conversation.</p>
          ) : (
            activeMessages.map((message) => {
              const mine = message.sender_id === user?.id
              const partnerId = mine ? message.receiver_id : message.sender_id
              const incomingName = partnerNames[partnerId] || `Buyer (${shortId(partnerId)})`
              const authorLabel = mine
                ? 'You'
                : isSeller
                  ? incomingName
                  : (listing.users?.full_name || 'Seller')

              return (
                <div key={message.id} className={mine ? 'chat-row mine' : 'chat-row other'}>
                  <div className={mine ? 'chat-bubble mine' : 'chat-bubble other'}>
                    <p>{message.content}</p>
                    <div className="chat-meta">
                      <span className="chat-author">{authorLabel}</span>
                      <span>{formatTime(message.created_at)}</span>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {messageError ? <p className="error-note">{messageError}</p> : null}

        {canMessage ? (
          <div className="chat-input-row">
            <input
              value={messageInput}
              onChange={(event) => setMessageInput(event.target.value)}
              placeholder={isSeller ? 'Reply to buyer...' : 'Message seller...'}
              disabled={sending}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  sendMessage()
                }
              }}
            />
            <button type="button" className="cta-button" onClick={sendMessage} disabled={sending}>
              {sending ? 'Sending...' : 'Send'}
            </button>
          </div>
        ) : !user ? (
          <p className="muted">Login to chat with seller.</p>
        ) : (
          <p className="muted">
            {isSeller
              ? 'You are the seller. Wait for buyer messages, then select a buyer thread to reply.'
              : 'You cannot message your own listing.'}
          </p>
        )}
      </article>
    </section>
  )
}