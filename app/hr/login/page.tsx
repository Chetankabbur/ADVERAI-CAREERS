import { redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { HrLoginForm } from '@/components/hr/hr-login-form'
import { getHrSession } from '@/lib/hr/session'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'HR Login — Adverai',
  description: 'Sign in to the Adverai HR workspace to manage job positions.',
}

export default async function HrLoginPage() {
  const session = await getHrSession()
  if (session) redirect('/hr/dashboard')

  return (
    <main className="hr-auth-page">
      <header className="site-header">
        <a className="wordmark" href="/" aria-label="Adverai careers home">
          <span className="wordmark-mark" aria-hidden="true">a.</span>
          <span>ADVERAI<span className="wordmark-careers"> / CAREERS</span></span>
        </a>
        <nav className="header-nav" aria-label="Main navigation">
          <a className="hr-back-link" href="/">
            <ArrowLeft size={14} aria-hidden="true" />
            Back to careers
          </a>
          <a className="nav-cta" href="/#roles">View open roles</a>
        </nav>
      </header>

      <section className="hr-auth-shell" aria-labelledby="hr-login-title">
        <div className="hr-auth-intro">
          <p className="eyebrow">Adverai / People operations</p>
          <h1>
            Shape the team
            <br />
            behind the <span>work.</span>
          </h1>
          <p>
            Sign in to publish open roles, keep every detail current, and close a position the moment it is filled.
          </p>
          <div className="hr-auth-note">
            <span className="status-dot" aria-hidden="true" />
            Secure HR workspace
          </div>
        </div>

        <div className="hr-auth-form-panel">
          <HrLoginForm />
        </div>
      </section>

      <footer className="hr-auth-footer">
        <span>© {new Date().getFullYear()} ADVERAI</span>
        <span>Thoughtful ideas. Useful intelligence.</span>
      </footer>
    </main>
  )
}
