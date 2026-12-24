'use client'

import { ArrowRight, ArrowUpRight, Plus, Sparkles } from 'lucide-react'
import type { Position } from '@/lib/position-constants'
import { formatPositionDate } from '@/lib/format'

type DashboardOverviewProps = {
  positions: Position[]
  onViewPositions: () => void
  onCreate: () => void
}

export function DashboardOverview({ positions, onViewPositions, onCreate }: DashboardOverviewProps) {
  const openPositions = positions.filter((position) => position.status === 'Open')
  const closedPositions = positions.length - openPositions.length
  const openOpenings = openPositions.reduce((total, position) => total + position.numberOfOpenings, 0)
  const departments = new Set(openPositions.map((position) => position.department)).size
  const recentPositions = positions.slice(0, 4)

  return (
    <>
      <div className="hr-page-heading">
        <div>
          <p className="eyebrow">Dashboard overview</p>
          <h1 id="hr-page-title">
            Keep the team
            <br />
            <span>moving forward.</span>
          </h1>
          <p className="hr-page-subtitle">
            Create roles, keep their details current, and control exactly what appears on the Adverai careers page.
          </p>
        </div>
        <button className="hr-button hr-button--primary" type="button" onClick={onCreate}>
          <Plus size={16} aria-hidden="true" />
          Create position
        </button>
      </div>

      <div className="hr-stats" aria-label="Hiring snapshot">
        <article className="hr-stat">
          <span>Open positions</span>
          <strong>{openPositions.length}</strong>
          <p>Visible to candidates</p>
        </article>
        <article className="hr-stat">
          <span>Closed positions</span>
          <strong>{closedPositions}</strong>
          <p>Kept privately in HR</p>
        </article>
        <article className="hr-stat">
          <span>Openings to fill</span>
          <strong>{openOpenings}</strong>
          <p>Across open roles</p>
        </article>
        <article className="hr-stat">
          <span>Teams hiring</span>
          <strong>{departments}</strong>
          <p>Departments with open roles</p>
        </article>
      </div>

      <div className="hr-overview-grid">
        <section className="hr-panel" aria-labelledby="recent-positions-title">
          <div className="hr-panel-head">
            <h2 id="recent-positions-title">Latest positions</h2>
            <button className="hr-text-button" type="button" onClick={onViewPositions}>
              View all
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>

          {recentPositions.length > 0 ? (
            <ul className="hr-recent-list">
              {recentPositions.map((position) => (
                <li className="hr-recent-item" key={position.id}>
                  <div>
                    <h3>{position.jobTitle}</h3>
                    <p>{position.department} · {position.jobLocation} · {formatPositionDate(position.createdAt)}</p>
                  </div>
                  <span className={`hr-status hr-status--${position.status.toLowerCase()}`}>{position.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="hr-panel-empty">
              <div className="hr-empty-icon" aria-hidden="true">
                <Sparkles size={18} />
              </div>
              <h3>Your first opening starts here.</h3>
              <p>Create a position and it will show up on the careers page as soon as its status is Open.</p>
              <button className="hr-button hr-button--primary" type="button" onClick={onCreate}>
                <Plus size={16} aria-hidden="true" />
                Create position
              </button>
            </div>
          )}
        </section>

        <aside className="hr-live-panel" aria-labelledby="live-panel-title">
          <p className="eyebrow" id="live-panel-title">Live on the careers page</p>
          <strong>{openPositions.length}</strong>
          <p>
            {openOpenings === 1 ? '1 opening' : `${openOpenings} openings`} across {departments}{' '}
            {departments === 1 ? 'department' : 'departments'} are visible to candidates right now.
          </p>
          <a className="hr-live-link" href="/#roles">
            Open careers page
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </aside>
      </div>
    </>
  )
}
