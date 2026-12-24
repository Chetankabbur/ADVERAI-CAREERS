import Image from 'next/image'
import Script from 'next/script'
import { ArrowDown, ArrowUpRight, Menu, Sparkles, X } from 'lucide-react'
import { listPositions, type Position } from '@/lib/positions'
import { PaginatedJobRoles } from './paginated-job-roles'


export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Careers at Adverai — Ideas with impact',
  description: 'Join Adverai and help build advertising that blends human creativity with intelligent technology.',
}

// TODO: replace these with Adverai's real profile URLs
const socialLinks = [
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/',
    path: 'M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM10 9.5h3.8v1.6h.05c.53-.95 1.83-1.95 3.76-1.95 4.02 0 4.76 2.5 4.76 5.75V21h-4v-5.4c0-1.29-.02-2.95-1.9-2.95-1.9 0-2.19 1.41-2.19 2.86V21h-4z',
  },
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/',
    path: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3zm5 3.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zm5-3.75a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5z',
  },
  {
    label: 'X',
    href: 'https://x.com/',
    path: 'M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.19L2 3h6.33l4.37 5.78zm-1.08 16.17h1.7L7.41 4.74H5.58z',
  },
  {
    label: 'YouTube',
    href: 'https://www.youtube.com/',
    path: 'M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.28 5 12 5 12 5s-6.28 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2C2 8.76 2 12 2 12s0 3.24.4 4.8a2.5 2.5 0 0 0 1.76 1.77C5.72 19 12 19 12 19s6.28 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77C22 15.24 22 12 22 12s0-3.24-.4-4.8zM10 15V9l5.2 3z',
  },
]

const values = [
  { title: 'Own your ideas', text: 'Take a thought from rough sketch to real work, with teammates who help make it sharper.' },
  { title: 'Speak openly', text: 'Honest feedback, kindly given. Every point of view has a place at the table.' },
  { title: 'Keep learning', text: 'Try new tools, ask better questions and share what you discover along the way.' },
]

const navLinks = [
  { label: 'Home', href: '#top' },
  { label: 'What we do', href: '#work' },
  { label: 'Life here', href: '#culture' },
  { label: 'Open roles', href: '#roles' },
  { label: 'Perks', href: '#perks' },
  { label: 'How we hire', href: '#process' },
]

// TODO: confirm these match what Adverai actually offers
const perks = [
  { title: 'Flexible working', text: 'Plan your day around the work and your life, in step with your team.' },
  { title: 'Learning support', text: 'Time and backing for courses, tools and new skills.' },
  { title: 'Time to recharge', text: 'Paid leave and holidays, so you can switch off properly.' },
  { title: 'Clear growth', text: 'Regular feedback and honest conversations about where you are heading.' },
]

// TODO: confirm these match Adverai's real hiring process
const hiringSteps = [
  { title: 'Apply', text: 'Pick an open role and send us your application.' },
  { title: 'Technical round 1', text: 'A focused discussion on the core skills and fundamentals for your role.' },
  { title: 'Technical round 2', text: 'A deeper, hands-on round: solve a practical problem and walk us through your approach.' },
  { title: 'Offer', text: 'Meet the team, ask your questions and hear our decision.' },
]

// "!" is needed on link colours because globals.css sets `a { color: inherit }` outside a layer
const primaryButton =
  'inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground! transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/30'
// each section fills the screen below the sticky header
const fullScreen = 'min-h-[calc(100svh-77px)] scroll-mt-[77px]'
const eyebrowText = 'text-xs font-extrabold uppercase tracking-[0.15em] text-primary'
const headingText = 'mt-3 text-4xl font-bold leading-tight tracking-tight md:text-6xl'

function Brand() {
  return (
    <a className="inline-flex items-center gap-2.5 text-sm font-extrabold tracking-widest" href="#top" aria-label="Adverai careers home">
      <Image src="/Adverai.jpg" alt="" width={36} height={36} className="size-9 object-contain" />
      <span>ADVERAI</span>
    </a>
  )
}
function SocialLinks() {
  return (
    <ul className="flex gap-2">
      {socialLinks.map((social) => (
        <li key={social.label}>
          <a
            className="grid size-9 place-items-center rounded-full border border-current/25 transition hover:border-primary hover:bg-primary hover:text-primary-foreground!"
            href={social.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Adverai on ${social.label}`}
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" fillRule="evenodd" aria-hidden="true">
              <path d={social.path} />
            </svg>
          </a>
        </li>
      ))}
    </ul>
  )
}

export default async function CareersPage() {
  let jobs: Position[] = []
  let rolesUnavailable = false

  try {
    jobs = await listPositions({ openOnly: true })
  } catch (error) {
    rolesUnavailable = true
    console.error('[adverai] Unable to load open positions:', error instanceof Error ? error.message : error)
  }

  return (
    <main className="bg-card">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-border bg-card/90 px-6 py-4 backdrop-blur md:px-[6vw]">
        <Brand />
        <nav className="hidden gap-5 whitespace-nowrap text-sm font-semibold xl:flex" aria-label="Main navigation">
          {navLinks.map((link) => (
            <a key={link.href} className="hover:text-primary!" href={link.href}>{link.label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-4">
          <a className="whitespace-nowrap text-sm font-semibold hover:text-primary!" href="/hr/login">HR Login</a>
          <a className={`${primaryButton} max-sm:hidden`} href="#roles">Apply now <ArrowUpRight size={15} aria-hidden="true" /></a>
          <details id="mobile-menu" className="group xl:hidden">
            <summary
              className="grid size-10 cursor-pointer list-none place-items-center rounded-full border border-border bg-card transition hover:border-primary hover:text-primary [&::-webkit-details-marker]:hidden"
              aria-label="Menu"
            >
              <Menu size={18} className="group-open:hidden" aria-hidden="true" />
              <X size={18} className="hidden group-open:block" aria-hidden="true" />
            </summary>
            <nav className="absolute inset-x-0 top-full max-h-[calc(100svh-77px)] overflow-y-auto border-b border-border bg-card px-6 py-3 shadow-xl md:px-[6vw]" aria-label="Mobile navigation">
              {navLinks.map((link) => (
                <a key={link.href} className="block border-b border-border py-3 text-base font-semibold last:border-b-0 hover:text-primary!" href={link.href}>
                  {link.label}
                </a>
              ))}
            </nav>
          </details>
        </div>
      </header>

      {/* closes the mobile menu after a link is tapped */}
      <Script id="close-mobile-menu">
        {`document.addEventListener('click', function (event) {
          if (event.target.closest('#mobile-menu a')) document.getElementById('mobile-menu').open = false
        })`}
      </Script>

      <section className={`${fullScreen} grid content-center items-center gap-12 bg-linear-to-br from-primary/15 via-card to-primary/5 px-6 py-14 md:px-[6vw] lg:grid-cols-2 lg:py-20`} id="top" aria-labelledby="hero-title">
        <div>
          <p className={eyebrowText}>Careers at Adverai</p>
          <h1 id="hero-title" className="mt-4 text-5xl font-extrabold leading-none tracking-tighter md:text-7xl xl:text-8xl">
            Big ideas.<br />Smart tools.<br /><span className="text-primary">Your move.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            We mix human creativity with useful AI to make advertising people actually want to notice. Come build it with us.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a className={primaryButton} href="#roles">Find your role <ArrowDown size={16} aria-hidden="true" /></a>
            <a className="rounded-full border border-foreground px-5 py-3 text-sm font-bold transition hover:bg-foreground hover:text-card!" href="#process">How we hire</a>
          </div>
        </div>
        <div className="relative min-h-80 overflow-hidden rounded-3xl shadow-2xl lg:min-h-[520px]">
          <Image src="/adverai-careers-studio.png" alt="Adverai teammates sharing ideas around a studio table" fill priority sizes="(max-width: 1023px) 100vw, 50vw" className="object-cover" />
        </div>
      </section>

      <section className={`${fullScreen} relative isolate flex flex-col justify-center overflow-hidden bg-black px-6 py-20 text-white md:px-[6vw]`} id="work">
        <Image src="/Advertising.jpeg" alt="" fill sizes="100vw" className="-z-20 object-cover" />
        <div className="absolute inset-0 -z-10 bg-black/75" aria-hidden="true" />
        <p className="text-xs font-extrabold uppercase tracking-[0.15em] text-white/60">What we do</p>
        <h2 className={headingText}>Advertising that earns attention.</h2>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/75">
          Technology handles the repetitive parts, so our people can focus on strategy, storytelling and the craft that makes a campaign stick.
        </p>
      </section>

      <section className={`${fullScreen} flex flex-col justify-center px-6 py-20 md:px-[6vw]`} id="culture">
        <p className={eyebrowText}>Life here</p>
        <h2 className={headingText}>How we like to <span className="text-primary">work.</span></h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {values.map((value, index) => (
            <article key={value.title} className="rounded-2xl border border-border bg-background p-7 transition hover:-translate-y-1.5 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/10">
              <span className="font-mono text-sm font-bold text-primary">{String(index + 1).padStart(2, '0')}</span>
              <h3 className="mt-6 text-xl font-bold">{value.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{value.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={`${fullScreen} flex flex-col justify-center bg-secondary px-6 py-20 md:px-[6vw]`} id="roles" aria-labelledby="roles-title">
        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className={eyebrowText}>Join the team</p>
            <h2 id="roles-title" className={headingText}>
              Open roles<sup className="ml-3 font-mono text-sm text-muted-foreground">{String(jobs.length).padStart(2, '0')}</sup>
            </h2>
          </div>
          <p className="max-w-xs text-muted-foreground">Find the role where your skills can make a real difference.</p>
        </div>
        {jobs.length > 0 ? (
          <PaginatedJobRoles jobs={jobs} />
        ) : (
          <div className="flex flex-col items-start gap-4 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center">
            <div className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Sparkles size={19} aria-hidden="true" /></div>
            <div>
              <h3 className="font-bold">{rolesUnavailable ? 'Open roles could not be loaded just now.' : 'No open positions just yet.'}</h3>
              <p className="text-sm text-muted-foreground">
                {rolesUnavailable
                  ? 'Please refresh the page or check back shortly.'
                  : 'New roles will appear here, so check back soon.'}
              </p>
            </div>
          </div>
        )}
      </section>

      <section className={`${fullScreen} flex flex-col justify-center bg-primary/5 px-6 py-20 md:px-[6vw]`} id="perks">
        <p className={eyebrowText}>Perks and benefits</p>
        <h2 className={headingText}>What you <span className="text-primary">get.</span></h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {perks.map((perk) => (
            <article key={perk.title} className="rounded-2xl border border-border bg-card p-6">
              <h3 className="text-lg font-bold">{perk.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{perk.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={`${fullScreen} flex flex-col justify-center px-6 py-20 md:px-[6vw]`} id="process">
        <p className={eyebrowText}>How we hire</p>
        <h2 className={headingText}>Four simple <span className="text-primary">steps.</span></h2>
        <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {hiringSteps.map((step, index) => (
            <li key={step.title} className="border-t-2 border-primary pt-5">
              <span className="font-mono text-sm font-bold text-primary">Step {index + 1}</span>
              <h3 className="mt-3 text-lg font-bold">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer className="border-t border-border bg-black px-6 pb-6 pt-14 text-white md:px-[6vw]">
        <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div>
            <Brand />
            <p className="mt-3 text-sm text-white/60">Human creativity. Useful intelligence.</p>
          </div>
          <nav className="flex flex-wrap gap-6 text-sm" aria-label="Footer navigation">
            {navLinks.map((link) => (
              <a key={link.href} className="hover:underline" href={link.href}>{link.label}</a>
            ))}
            <a className="hover:underline" href="/hr/login">HR Login</a>
          </nav>
          <SocialLinks />
        </div>
        <div className="mt-10 flex justify-between border-t border-white/15 pt-5 text-xs text-white/60">
          <span>© {new Date().getFullYear()} ADVERAI</span>
          <a href="#top">Back to top ↑</a>
        </div>
      </footer>
    </main>
  )
}