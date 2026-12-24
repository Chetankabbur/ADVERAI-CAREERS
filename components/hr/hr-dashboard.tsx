'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react'
import type { Position } from '@/lib/position-constants'
import type { ApplicationCounts, JobApplication } from '@/lib/application-constants'
import { ConfirmDialog } from '@/components/hr/confirm-dialog'
import { DashboardOverview } from '@/components/hr/dashboard-overview'
import { PositionEditor } from '@/components/hr/position-editor'
import { PositionsTable } from '@/components/hr/positions-table'
import { ApplicationsView } from '@/components/hr/applications-view'
import type { HrToast } from '@/components/hr/types'

type View = 'overview' | 'positions' | 'applications'

type HrDashboardProps = {
  hrEmail: string
  initialPositions: Position[]
  initialError: string | null
  initialApplications: JobApplication[]
  initialApplicationCounts: ApplicationCounts
  initialApplicationsError: string | null
}

export function HrDashboard({
  hrEmail,
  initialPositions,
  initialError,
  initialApplications,
  initialApplicationCounts,
  initialApplicationsError,
}: HrDashboardProps) {
  const router = useRouter()
  const [view, setView] = useState<View>('overview')
  const [positions, setPositions] = useState<Position[]>(initialPositions)
  const [editorPosition, setEditorPosition] = useState<{ position: Position | null } | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Position | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [loadError, setLoadError] = useState(initialError || '')
  const [toast, setToast] = useState<HrToast | null>(null)
  const [totalApplications, setTotalApplications] = useState(() =>
    Object.values(initialApplicationCounts).reduce((sum, value) => sum + Number(value), 0),
  )

  const handleApplicationSummary = useCallback((summary: { total: number; counts: ApplicationCounts }) => {
    setTotalApplications(summary.total)
  }, [])

  const handleNotify = useCallback((type: HrToast['type'], message: string) => {
    setToast({ type, message })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4500)
    return () => window.clearTimeout(timer)
  }, [toast])

  function sendToLogin() {
    router.replace('/hr/login')
    router.refresh()
  }

  async function refreshPositions() {
    if (refreshing) return
    setRefreshing(true)

    try {
      const response = await fetch('/api/positions', { cache: 'no-store' })
      const result = (await response.json().catch(() => null)) as
        | { positions?: Position[]; error?: string }
        | null

      if (response.status === 401) {
        sendToLogin()
        return
      }
      if (!response.ok || !result?.positions) {
        setLoadError(result?.error || 'Positions could not be loaded. Check the MySQL connection and try again.')
        return
      }

      setPositions(result.positions)
      setLoadError('')
      setToast({ type: 'success', message: 'Positions refreshed from MySQL.' })
    } catch {
      setLoadError('Unable to reach the server. Check your connection and try again.')
    } finally {
      setRefreshing(false)
    }
  }

  async function handleLogout() {
    if (loggingOut) return
    setLoggingOut(true)

    try {
      const response = await fetch('/api/hr/logout', { method: 'POST' })
      if (!response.ok) throw new Error('Logout failed')
      sendToLogin()
    } catch {
      setToast({ type: 'error', message: 'Logout could not be completed. Please try again.' })
      setLoggingOut(false)
    }
  }

  function handleSaved(position: Position, wasEdit: boolean) {
    setPositions((current) => {
      if (wasEdit) {
        return current.map((item) => (item.id === position.id ? position : item))
      }
      return [position, ...current]
    })
    setEditorPosition(null)
    setView('positions')
    setLoadError('')
    setToast({
      type: 'success',
      message: wasEdit
        ? `"${position.jobTitle}" was updated in MySQL.`
        : `"${position.jobTitle}" was created and saved to MySQL.`,
    })
  }

  async function handleConfirmDelete() {
    if (!pendingDelete || deleteBusy) return
    setDeleteBusy(true)
    const position = pendingDelete

    try {
      const response = await fetch(`/api/positions/${position.id}`, { method: 'DELETE' })
      const result = (await response.json().catch(() => null)) as { error?: string } | null

      if (response.status === 401) {
        sendToLogin()
        return
      }
      if (!response.ok) {
        throw new Error(result?.error || 'The position could not be deleted. Please try again.')
      }

      setPositions((current) => current.filter((item) => item.id !== position.id))
      setPendingDelete(null)
      setToast({ type: 'success', message: `"${position.jobTitle}" was deleted.` })
    } catch (error) {
      setPendingDelete(null)
      setToast({
        type: 'error',
        message: error instanceof Error ? error.message : 'The position could not be deleted. Please try again.',
      })
    } finally {
      setDeleteBusy(false)
    }
  }

  return (
    <main className="hr-app">
      <header className="hr-topbar">
        <a className="wordmark" href="/" aria-label="Adverai careers home">
          <span className="wordmark-mark" aria-hidden="true">
            <img src="/Adverai.jpg" alt="" />
          </span>
          <span>
            ADVERAI<span className="wordmark-careers"> / CAREERS</span>
          </span>
        </a>
        <div className="hr-topbar-actions">
          <span className="hr-topbar-context">HR workspace</span>
          <a className="hr-topbar-link" href="/">
            View careers
            <ExternalLink size={13} aria-hidden="true" />
          </a>
          <button className="hr-button hr-button--quiet" type="button" onClick={handleLogout} disabled={loggingOut}>
            {loggingOut ? (
              <LoaderCircle className="spin" size={15} aria-hidden="true" />
            ) : (
              <LogOut size={15} aria-hidden="true" />
            )}
            {loggingOut ? 'Logging out' : 'Logout'}
          </button>
        </div>
      </header>

      <div className="hr-shell">
        <aside className="hr-sidebar" aria-label="HR workspace navigation">
          <div className="hr-sidebar-identity">
            <span className="hr-avatar" aria-hidden="true">{hrEmail.charAt(0).toUpperCase()}</span>
            <div>
              <span className="eyebrow">Signed in as</span>
              <p title={hrEmail}>{hrEmail}</p>
            </div>
          </div>

          <nav className="hr-nav">
            <button
              className="hr-nav-item"
              type="button"
              aria-current={view === 'overview' ? 'page' : undefined}
              onClick={() => setView('overview')}
            >
              <LayoutDashboard size={16} aria-hidden="true" />
              Overview
            </button>
            <button
              className="hr-nav-item"
              type="button"
              aria-current={view === 'positions' ? 'page' : undefined}
              onClick={() => setView('positions')}
            >
              <Briefcase size={16} aria-hidden="true" />
              Positions
              <span className="hr-nav-count">{positions.length}</span>
            </button>
            <button
              className="hr-nav-item"
              type="button"
              aria-current={view === 'applications' ? 'page' : undefined}
              onClick={() => setView('applications')}
            >
              <FileText size={16} aria-hidden="true" />
              Applications
              <span className="hr-nav-count">{totalApplications}</span>
            </button>
          </nav>

          <button
            className="hr-button hr-button--primary hr-create-button"
            type="button"
            onClick={() => setEditorPosition({ position: null })}
          >
            <Plus size={16} aria-hidden="true" />
            Create position
          </button>

          <p className="hr-sidebar-note">
            Positions and applications save directly to MySQL. Open roles appear on the careers page immediately; closed roles stay private here.
          </p>
        </aside>

        <section className="hr-main" aria-labelledby="hr-page-title">
          {loadError && (
            <div className="hr-banner" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{loadError}</span>
              <button
                className="hr-button hr-button--quiet"
                type="button"
                onClick={refreshPositions}
                disabled={refreshing}
              >
                <RefreshCw className={refreshing ? 'spin' : undefined} size={14} aria-hidden="true" />
                {refreshing ? 'Retrying' : 'Retry'}
              </button>
            </div>
          )}

          {view === 'overview' ? (
            <DashboardOverview
              positions={positions}
              onViewPositions={() => setView('positions')}
              onCreate={() => setEditorPosition({ position: null })}
            />
          ) : view === 'positions' ? (
            <PositionsTable
              positions={positions}
              onCreate={() => setEditorPosition({ position: null })}
              onEdit={(position) => setEditorPosition({ position })}
              onDelete={(position) => setPendingDelete(position)}
            />
          ) : (
            <ApplicationsView
              positions={positions}
              initialApplications={initialApplications}
              initialCounts={initialApplicationCounts}
              initialError={initialApplicationsError}
              notify={handleNotify}
              onSummary={handleApplicationSummary}
            />
          )}
        </section>
      </div>

      {editorPosition && (
        <PositionEditor
          key={editorPosition.position?.id ?? 'new-position'}
          position={editorPosition.position}
          onClose={() => setEditorPosition(null)}
          onSaved={handleSaved}
        />
      )}

      {pendingDelete && (
        <ConfirmDialog
          position={pendingDelete}
          busy={deleteBusy}
          onCancel={() => setPendingDelete(null)}
          onConfirm={handleConfirmDelete}
        />
      )}

      {toast && (
        <div
          className={`hr-toast ${toast.type === 'error' ? 'hr-toast--error' : ''}`}
          role={toast.type === 'error' ? 'alert' : 'status'}
          aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="hr-toast-icon" size={17} aria-hidden="true" />
          ) : (
            <CheckCircle2 className="hr-toast-icon" size={17} aria-hidden="true" />
          )}
          <span>{toast.message}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification">
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </main>
  )
}
