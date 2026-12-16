import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import type { Session, SupabaseClient } from '@supabase/supabase-js'

interface AuthGateProps {
  client: SupabaseClient
  children: (session: Session) => ReactNode
  /** MVP guest mode: a visitor with no session is signed in as a guest. Defaults to GUEST_MODE. */
  guest?: boolean
}

/**
 * Guest mode is on unless the build sets VITE_GUEST_MODE=off (the e2e build does, to sign up with email).
 * Needs "Allow anonymous sign-ins" in the Supabase project.
 */
export const GUEST_MODE = import.meta.env.VITE_GUEST_MODE !== 'off'

/**
 * Signs the visitor in. In guest mode (the MVP) there is no sign-in screen: a visitor with no session gets a
 * guest (anonymous) account kept in this browser, so row-level security still keeps visitors' sheets apart.
 * The email form shows only if a guest session cannot start, or after someone signs out. Email accounts
 * still work, and a guest can keep their sheets by adding an email (KeepSheetsBanner).
 */
export function AuthGate({ client, children, guest = GUEST_MODE }: AuthGateProps) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [guestError, setGuestError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const { data } = client.auth.onAuthStateChange((_event, next) => {
      if (active) setSession(next)
    })
    void (async () => {
      const { data: { session: initial } } = await client.auth.getSession()
      if (!active) return
      // Do not clobber a session already delivered by the subscription.
      setSession((current) => current ?? initial)
      if (!initial && guest) {
        const problem = await startGuest(client)
        if (!active) return
        setGuestError(problem)
      }
      setLoading(false)
    })()
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [client, guest])

  if (session) return <>{children(session)}</>
  if (loading) return <p className="auth-status">Loading...</p>
  return (
    <SignInForm
      client={client}
      problem={guestError ? `Could not start a guest session: ${guestError}` : null}
      onGuest={guest ? async () => setGuestError(await startGuest(client)) : undefined}
    />
  )
}

/** Signs in as a new guest; the session arrives through onAuthStateChange. Returns the problem, if any. */
async function startGuest(client: SupabaseClient): Promise<string | null> {
  try {
    const { error } = await client.auth.signInAnonymously()
    return error ? error.message : null
  } catch (err) {
    return err instanceof Error ? err.message : 'Something went wrong'
  }
}

function SignInForm({ client, problem, onGuest }: { client: SupabaseClient; problem: string | null; onGuest?: () => Promise<void> }) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submitLabel = mode === 'signin' ? 'Sign in' : 'Create account'

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    setBusy(true)
    try {
      if (mode === 'signin') {
        const { error: err } = await client.auth.signInWithPassword({ email, password })
        if (err) setError(err.message)
      } else {
        const { data, error: err } = await client.auth.signUp({ email, password })
        if (err) setError(err.message)
        else if (!data.session) setNotice('Check your email to confirm your account')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  function toggleMode() {
    setMode(mode === 'signin' ? 'signup' : 'signin')
    setError(null)
    setNotice(null)
  }

  return (
    <form className="auth-form" onSubmit={onSubmit}>
      <h1>{mode === 'signin' ? 'Sign in' : 'Create account'}</h1>
      <label>
        Email
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input"
          autoComplete="email"
          required
        />
      </label>
      <label>
        Password
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="input"
          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
          required
        />
      </label>
      {(error ?? problem) && <p role="alert">{error ?? problem}</p>}
      {notice && <p role="status">{notice}</p>}
      <button type="submit" className="btn-primary" disabled={busy}>
        {submitLabel}
      </button>
      <button type="button" className="link-button" onClick={toggleMode}>
        {mode === 'signin' ? 'Create account' : 'Have an account? Sign in'}
      </button>
      {onGuest && (
        <button type="button" className="link-button" onClick={() => void onGuest()}>
          Continue as guest
        </button>
      )}
    </form>
  )
}
