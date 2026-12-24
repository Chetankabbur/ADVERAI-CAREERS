'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, ArrowRight, Eye, EyeOff, LoaderCircle, Lock } from 'lucide-react'

type LoginStatus = 'idle' | 'submitting'

export function HrLoginForm() {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [status, setStatus] = useState<LoginStatus>('idle')
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'submitting') return

    setStatus('submitting')
    setError('')

    const formData = new FormData(event.currentTarget)
    const payload = {
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
    }

    try {
      const response = await fetch('/api/hr/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = (await response.json().catch(() => null)) as { error?: string } | null

      if (!response.ok) {
        setError(result?.error || 'Invalid email or password. Please try again.')
        setStatus('idle')
        return
      }

      router.replace('/hr/dashboard')
      router.refresh()
    } catch {
      setError('Unable to reach the server. Check your connection and try again.')
      setStatus('idle')
    }
  }

  return (
    <div className="hr-login-card">
      <p className="eyebrow">HR sign in</p>
      <h2 id="hr-login-title">Welcome back.</h2>
      <p className="hr-login-sub">Use your authorized HR credentials to manage open positions and hiring details.</p>

      <form className="hr-login-form" onSubmit={handleSubmit}>
        {error && (
          <div className="hr-login-error" id="hr-login-error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="hr-field">
          <label htmlFor="hr-email">Email address</label>
          <input
            className="hr-input"
            id="hr-email"
            name="email"
            type="email"
            autoComplete="username"
            inputMode="email"
            spellCheck={false}
            required
            maxLength={254}
            placeholder="you@adverai.com"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'hr-login-error' : undefined}
          />
        </div>

        <div className="hr-field">
          <label htmlFor="hr-password">Password</label>
          <div className="hr-input-wrap">
            <input
              className="hr-input hr-input--password"
              id="hr-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              maxLength={256}
              placeholder="Enter your password"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'hr-login-error' : undefined}
            />
            <button
              className="hr-password-toggle"
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              aria-controls="hr-password"
            >
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <button className="hr-button hr-button--primary hr-button--full" type="submit" disabled={status === 'submitting'}>
          {status === 'submitting' ? (
            <>
              <LoaderCircle className="spin" size={16} aria-hidden="true" />
              Signing in
            </>
          ) : (
            <>
              Sign in to dashboard
              <ArrowRight size={16} aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <div className="hr-login-security">
        <Lock size={14} aria-hidden="true" />
        <span>Protected by a server-side session. Authorized HR users only.</span>
      </div>
    </div>
  )
}
