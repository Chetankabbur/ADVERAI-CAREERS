'use client'

import { useState, type FormEvent } from 'react'
import { ArrowUpRight, Check, LoaderCircle } from 'lucide-react'

export function ApplicationForm({ roles }: { roles: string[] }) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [message, setMessage] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'sending') return
    setStatus('sending')
    setMessage('')

    const form = event.currentTarget
    const formData = new FormData(form)
    const payload = Object.fromEntries(formData.entries())

    try {
      const response = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Your note could not be sent. Please try again.')
      form.reset()
      setStatus('sent')
      setMessage('Thanks for reaching out. Your introduction has been received.')
    } catch (error) {
      setStatus('error')
      setMessage(error instanceof Error ? error.message : 'Your note could not be sent. Please try again.')
    }
  }

  return (
    <form className="application-form" onSubmit={handleSubmit}>
      <div className="form-row">
        <label>Your name<input autoComplete="name" name="name" required maxLength={100} placeholder="Name" /></label>
        <label>Email address<input autoComplete="email" type="email" name="email" required maxLength={254} placeholder="you@example.com" /></label>
      </div>
      <label>What kind of work do you do?<select name="interest" defaultValue=""><option value="" disabled>Select an area</option>{roles.map((role) => <option key={role}>{role}</option>)}<option>Creative &amp; strategy</option><option>Engineering &amp; AI</option><option>Client partnerships</option><option>Operations</option><option>Something else</option></select></label>
      <label>A link to your work <span className="optional">OPTIONAL</span><input name="portfolio" type="url" maxLength={500} placeholder="https://" /></label>
      <label>A few words about you<textarea name="message" required minLength={20} maxLength={3000} rows={4} placeholder="What are you interested in making with us?" /></label>
      <div className="form-submit-row"><p>By sending this, you agree that we can use your details to respond to your message.</p><button className="submit-button" type="submit" disabled={status === 'sending'}>{status === 'sending' ? <><LoaderCircle className="spin" size={16} /> Sending</> : status === 'sent' ? <>Sent <Check size={16} /></> : <>Send introduction <ArrowUpRight size={16} /></>}</button></div>
      <p className={`form-feedback ${status}`} aria-live="polite">{message}</p>
      <label className="website-field" aria-hidden="true" tabIndex={-1}>Leave this field empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
    </form>
  )
}
