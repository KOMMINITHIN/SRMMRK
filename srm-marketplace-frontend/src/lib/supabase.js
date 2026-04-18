import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  // Keep this explicit so setup issues fail fast in development.
  throw new Error('Missing Supabase env config. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

const configuredDomains = (import.meta.env.VITE_ALLOWED_EMAIL_DOMAINS || 'srmist.edu.in,srm.edu.in')
  .split(',')
  .map((value) => value.trim().toLowerCase().replace(/^@/, ''))
  .filter(Boolean)

export const SRM_ALLOWED_DOMAINS = configuredDomains

export function getEmailDomain(email = '') {
  const normalized = email.toLowerCase().trim()
  const atIndex = normalized.lastIndexOf('@')
  if (atIndex === -1 || atIndex === normalized.length - 1) {
    return ''
  }
  return normalized.slice(atIndex + 1)
}

export function isSrmEmail(email = '') {
  const domain = getEmailDomain(email)
  if (!domain) {
    return false
  }

  return SRM_ALLOWED_DOMAINS.some((allowed) => domain === allowed || domain.endsWith(`.${allowed}`))
}