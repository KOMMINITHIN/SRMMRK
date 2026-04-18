/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getEmailDomain, isSrmEmail, SRM_ALLOWED_DOMAINS, supabase } from '../lib/supabase.js'

const AuthContext = createContext(null)
const PROFILE_FETCH_TIMEOUT_MS = 6000

function withTimeout(promise, timeoutMs) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Request timed out')), timeoutMs)
    }),
  ])
}

export function AuthProvider({ children }) {
    const resolveUserEmail = useCallback((activeUser) => {
      return (
        activeUser?.email ||
        activeUser?.user_metadata?.email ||
        activeUser?.identities?.[0]?.identity_data?.email ||
        ''
      )
        .toLowerCase()
        .trim()
    }, [])

  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const ensureProfile = useCallback(async (activeUser) => {
    if (!activeUser) {
      setProfile(null)
      return
    }

    let existingProfile = null
    let error = null

    try {
      const response = await withTimeout(
        supabase
          .from('users')
          .select('id, full_name, avatar_url, created_at')
          .eq('id', activeUser.id)
          .maybeSingle(),
        PROFILE_FETCH_TIMEOUT_MS,
      )
      existingProfile = response.data
      error = response.error
    } catch {
      return
    }

    if (!error && existingProfile) {
      setProfile(existingProfile)
      return
    }

    const fallbackName = activeUser.user_metadata?.full_name || activeUser.email?.split('@')[0] || 'SRM Student'
    const fallbackAvatar = activeUser.user_metadata?.avatar_url || null

    let insertedProfile = null
    try {
      const response = await withTimeout(
        supabase
          .from('users')
          .upsert({ id: activeUser.id, full_name: fallbackName, avatar_url: fallbackAvatar }, { onConflict: 'id' })
          .select('id, full_name, avatar_url, created_at')
          .single(),
        PROFILE_FETCH_TIMEOUT_MS,
      )
      insertedProfile = response.data
    } catch {
      return
    }

    setProfile(insertedProfile || null)
  }, [])

  const enforceDomain = useCallback(async (activeUser) => {
    const email = resolveUserEmail(activeUser)

    // During some OAuth callbacks, email can be briefly unavailable.
    // Avoid false blocks and let session finalize first.
    if (activeUser && !email) {
      return true
    }

    if (!activeUser || isSrmEmail(email)) {
      return true
    }

    await supabase.auth.signOut()
    setUser(null)
    setProfile(null)

    const params = new URLSearchParams()
    params.set('error', 'domain')
    params.set('blocked_email', email)
    params.set('blocked_domain', getEmailDomain(email))
    params.set('allowed_domains', SRM_ALLOWED_DOMAINS.join(','))
    window.location.assign(`/login?${params.toString()}`)
    return false
  }, [resolveUserEmail])

  useEffect(() => {
    let isMounted = true

    const bootstrap = async () => {
      const { data } = await supabase.auth.getSession()
      const activeUser = data.session?.user || null
      const isAllowed = await enforceDomain(activeUser)

      if (!isMounted) {
        return
      }

      if (isAllowed) {
        setUser(activeUser)
        setLoading(false)
        void ensureProfile(activeUser)
        return
      }

      if (isMounted) {
        setLoading(false)
      }
    }

    bootstrap()

    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const activeUser = session?.user || null
      const isAllowed = await enforceDomain(activeUser)

      if (!isMounted) {
        return
      }

      if (isAllowed) {
        setUser(activeUser)
        setLoading(false)
        void ensureProfile(activeUser)
        return
      }

      if (isMounted) {
        setLoading(false)
      }
    })

    return () => {
      isMounted = false
      authListener.subscription.unsubscribe()
    }
  }, [enforceDomain, ensureProfile])

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      signInWithGoogle: async () => {
        const baseUrl = import.meta.env.VITE_APP_URL || window.location.origin
        const redirectTo = `${baseUrl.replace(/\/$/, '')}/login`
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo,
            queryParams: {
              prompt: 'select_account',
            },
          },
        })

        if (error) {
          throw error
        }
      },
      signOut: async () => {
        await supabase.auth.signOut()
        setUser(null)
        setProfile(null)
      },
    }),
    [loading, profile, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}