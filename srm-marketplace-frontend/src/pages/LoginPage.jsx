import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { gsap } from 'gsap'
import { useAuth } from '../context/AuthContext.jsx'

export default function LoginPage() {
  const { user, signInWithGoogle, loading } = useAuth()
  const panelRef = useRef(null)
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [error, setError] = useState('')
  const domainBlocked = searchParams.get('error') === 'domain'
  const blockedEmail = searchParams.get('blocked_email') || ''
  const blockedDomain = searchParams.get('blocked_domain') || ''
  const allowedDomains = searchParams.get('allowed_domains') || ''
  const callbackError = useMemo(() => {
    const fromQuery = new URLSearchParams(location.search)
    const hashValue = location.hash.startsWith('#') ? location.hash.slice(1) : location.hash
    const fromHash = new URLSearchParams(hashValue)

    const code = fromQuery.get('error_code') || fromHash.get('error_code')
    const description = fromQuery.get('error_description') || fromHash.get('error_description')

    if (!code && !description) {
      return ''
    }

    const prettyDescription = description ? decodeURIComponent(description.replace(/\+/g, ' ')) : ''
    return prettyDescription || code || 'Authentication callback failed.'
  }, [location.hash, location.search])

  useLayoutEffect(() => {
    if (!panelRef.current) {
      return
    }

    gsap.fromTo(
      panelRef.current,
      { y: 80, opacity: 0 },
      { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out' },
    )
  }, [])

  if (!loading && user) {
    const nextPath = location.state?.from || '/'
    return <Navigate to={nextPath} replace />
  }

  return (
    <section className="auth-layout" ref={panelRef}>
      <div className="auth-panel">
        <p className="eyebrow">Campus-only marketplace</p>
        <h1>Sign in with your SRM Google account</h1>
        <p>
          Access is restricted to <strong>@srmist.edu.in</strong> and <strong>@srm.edu.in</strong> accounts.
        </p>
        {domainBlocked ? (
          <>
            <p className="error-note">Login blocked: only SRM student domains are allowed.</p>
            {blockedEmail ? (
              <p className="muted">Detected account: {blockedEmail}</p>
            ) : null}
            {blockedDomain ? (
              <p className="muted">Detected domain: {blockedDomain}</p>
            ) : null}
            {allowedDomains ? (
              <p className="muted">Allowed domains: {allowedDomains}</p>
            ) : null}
          </>
        ) : null}
        {callbackError ? <p className="error-note">OAuth error: {callbackError}</p> : null}
        {error ? <p className="error-note">{error}</p> : null}
        <button
          type="button"
          className="cta-button"
          onClick={async () => {
            try {
              setError('')
              await signInWithGoogle()
            } catch (authError) {
              setError(authError.message || 'Unable to start Google login. Please check Supabase redirect URLs.')
            }
          }}
        >
          Continue with Google
        </button>
      </div>
    </section>
  )
}