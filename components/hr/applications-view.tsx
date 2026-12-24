'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import {
  AlertCircle,
  Download,
  Eye,
  FileText,
  LoaderCircle,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import {
  applicationStatuses,
  type ApplicationCounts,
  type ApplicationStatus,
  type JobApplication,
} from '@/lib/application-constants'
import type { Position } from '@/lib/position-constants'
import { formatPositionDate } from '@/lib/format'
import { ApplicationDetail } from '@/components/hr/application-detail'

type ApplicationsResponse = {
  applications: JobApplication[]
  counts: ApplicationCounts
}

type StatusFilter = 'All' | ApplicationStatus

type ApplicationsViewProps = {
  positions: Position[]
  initialApplications: JobApplication[]
  initialCounts: ApplicationCounts
  initialError: string | null
  notify: (type: 'success' | 'error', message: string) => void
  onSummary: (summary: { total: number; counts: ApplicationCounts }) => void
}

async function fetchApplications(url: string): Promise<ApplicationsResponse> {
  const response = await fetch(url, { cache: 'no-store' })
  const result = (await response.json().catch(() => null)) as
    | (ApplicationsResponse & { error?: string })
    | null

  if (response.status === 401) {
    const error = new Error('Your HR session has expired. Please sign in again.') as Error & { status?: number }
    error.status = 401
    throw error
  }
  if (!response.ok || !result?.applications) {
    throw new Error(
      result?.error || 'Applications could not be loaded. Check the MySQL connection and try again.',
    )
  }
  return { applications: result.applications, counts: result.counts || {} }
}

function statusSlug(status: string) {
  return status.toLowerCase().replace(/\s+/g, '-')
}

function emailSummary(application: JobApplication) {
  const statuses = [application.hrEmailStatus, application.candidateEmailStatus]
  if (statuses.every((status) => status === 'sent')) {
    return { label: 'Sent', tone: 'sent' }
  }
  if (statuses.some((status) => status === 'failed')) {
    return { label: 'Failed', tone: 'failed' }
  }
  return { label: 'Pending', tone: 'pending' }
}

export function ApplicationsView({
  positions,
  initialApplications,
  initialCounts,
  initialError,
  notify,
  onSummary,
}: ApplicationsViewProps) {
  const router = useRouter()
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [positionFilter, setPositionFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [downloadingId, setDownloadingId] = useState<number | null>(null)
  const [selectedApplication, setSelectedApplication] = useState<JobApplication | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const initialData = useMemo<ApplicationsResponse>(
    () => ({ applications: initialApplications, counts: initialCounts }),
    [initialApplications, initialCounts],
  )

  const params = new URLSearchParams()
  if (positionFilter) params.set('positionId', positionFilter)
  if (statusFilter !== 'All') params.set('status', statusFilter)
  if (debouncedSearch) params.set('search', debouncedSearch)
  const query = params.toString()
  const key = query ? `/api/applications?${query}` : '/api/applications'

  const { data, error, isValidating, mutate } = useSWR<ApplicationsResponse>(key, fetchApplications, {
    fallbackData: !query && !initialError ? initialData : undefined,
    keepPreviousData: true,
    shouldRetryOnError: false,
  })

  useEffect(() => {
    if (error && (error as { status?: number }).status === 401) {
      router.replace('/hr/login')
      router.refresh()
    }
  }, [error, router])

  useEffect(() => {
    if (!data) return
    const counts = data.counts || {}
    const total = Object.values(counts).reduce((sum, value) => sum + Number(value), 0)
    onSummary({ total, counts })
  }, [data, onSummary])

  const applications = data?.applications || []
  const counts = data?.counts || initialCounts
  const totalApplications = Object.values(counts).reduce((sum, value) => sum + Number(value), 0)
  const loadError = error?.message || (!data && initialError) || ''
  const hasFilters = searchInput.trim().length > 0 || positionFilter !== '' || statusFilter !== 'All'

  function clearFilters() {
    setSearchInput('')
    setDebouncedSearch('')
    setPositionFilter('')
    setStatusFilter('All')
  }

  async function handleStatusChange(application: JobApplication, status: ApplicationStatus) {
    if (status === application.applicationStatus || updatingId !== null) return
    setUpdatingId(application.id)
    const previousData = data

    if (data) {
      void mutate(
        {
          ...data,
          applications: data.applications.map((item) =>
            item.id === application.id ? { ...item, applicationStatus: status } : item,
          ),
        },
        { revalidate: false },
      )
    }

    try {
      const response = await fetch(`/api/applications/${application.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      const result = (await response.json().catch(() => null)) as
        | { application?: JobApplication; error?: string }
        | null

      if (response.status === 401) {
        router.replace('/hr/login')
        router.refresh()
        return
      }
      if (!response.ok || !result?.application) {
        throw new Error(result?.error || 'The application status could not be updated. Please try again.')
      }

      notify('success', `${result.application.fullName}'s application is now ${status}.`)
      await mutate()
    } catch (error) {
      if (previousData) await mutate(previousData, { revalidate: false })
      notify(
        'error',
        error instanceof Error ? error.message : 'The application status could not be updated. Please try again.',
      )
    } finally {
      setUpdatingId(null)
    }
  }

  async function handleDownload(application: JobApplication) {
    if (downloadingId !== null) return
    setDownloadingId(application.id)

    try {
      const response = await fetch(`/api/applications/${application.id}/resume`)
      if (response.status === 401) {
        router.replace('/hr/login')
        router.refresh()
        return
      }
      if (!response.ok) {
        const result = (await response.json().catch(() => null)) as { error?: string } | null
        throw new Error(result?.error || 'The resume could not be downloaded. Please try again.')
      }

      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = application.resumeFileName
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1500)
    } catch (error) {
      notify(
        'error',
        error instanceof Error ? error.message : 'The resume could not be downloaded. Please try again.',
      )
    } finally {
      setDownloadingId(null)
    }
  }

  function handleUpdated(application: JobApplication) {
    setSelectedApplication(application)
    void mutate()
  }

  return (
    <>
      <div className="hr-page-heading">
        <div>
          <p className="eyebrow">Hiring workspace</p>
          <h1 id="hr-page-title">Applications</h1>
          <p className="hr-page-subtitle">
            Review every candidate who applied through the careers page, download resumes, and keep each
            application moving.
          </p>
        </div>
        <button
          className="hr-button hr-button--secondary"
          type="button"
          onClick={() => void mutate()}
          disabled={isValidating}
        >
          <RefreshCw className={isValidating ? 'spin' : undefined} size={15} aria-hidden="true" />
          {isValidating ? 'Refreshing' : 'Refresh'}
        </button>
      </div>

      {positions.length > 0 && (
        <section className="app-positions" aria-labelledby="applications-by-position-title">
          <div className="app-positions-head">
            <p className="eyebrow" id="applications-by-position-title">Applications by position</p>
            <span className="app-positions-total">
              {totalApplications} {totalApplications === 1 ? 'application' : 'applications'} in total
            </span>
          </div>
          <div className="app-position-cards">
            {positions.map((position) => {
              const count = Number(counts[position.id] || 0)
              const active = positionFilter === String(position.id)
              return (
                <button
                  key={position.id}
                  className="app-position-card"
                  type="button"
                  aria-pressed={active}
                  title={active ? `Show applications for all positions` : `Show applications for ${position.jobTitle}`}
                  onClick={() => setPositionFilter(active ? '' : String(position.id))}
                >
                  <span className="app-position-card-label">
                    <span>{position.jobTitle}</span>
                    <small>
                      {position.department} · {position.status}
                    </small>
                  </span>
                  <strong>{count}</strong>
                </button>
              )
            })}
          </div>
        </section>
      )}

      {loadError && (
        <div className="hr-banner" role="alert">
          <AlertCircle size={17} aria-hidden="true" />
          <span>{loadError}</span>
          <button
            className="hr-button hr-button--quiet"
            type="button"
            onClick={() => void mutate()}
            disabled={isValidating}
          >
            <RefreshCw className={isValidating ? 'spin' : undefined} size={14} aria-hidden="true" />
            {isValidating ? 'Retrying' : 'Retry'}
          </button>
        </div>
      )}

      {!data && !error && (
        <div className="hr-empty" role="status" aria-live="polite">
          <div className="hr-empty-icon" aria-hidden="true">
            <LoaderCircle className="spin" size={19} />
          </div>
          <h2>Loading applications</h2>
          <p>Fetching the latest candidate submissions from MySQL.</p>
        </div>
      )}

      {!data && error && !loadError.includes('HR session') && (
        <div className="hr-empty">
          <div className="hr-empty-icon" aria-hidden="true">
            <AlertCircle size={19} />
          </div>
          <h2>Applications could not be loaded</h2>
          <p>{error.message}</p>
          <button className="hr-button hr-button--primary" type="button" onClick={() => void mutate()}>
            <RefreshCw size={15} aria-hidden="true" />
            Try again
          </button>
        </div>
      )}

      {data && (
        <>
          <div className="hr-toolbar">
            <label className="hr-search">
              <span className="sr-only">Search candidates</span>
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search candidates by name or email"
                maxLength={120}
              />
            </label>

            <label className="hr-filter app-filter-position">
              <span className="sr-only">Filter by position</span>
              <select value={positionFilter} onChange={(event) => setPositionFilter(event.target.value)}>
                <option value="">All positions</option>
                {positions.map((position) => (
                  <option key={position.id} value={String(position.id)}>
                    {position.jobTitle} ({Number(counts[position.id] || 0)})
                  </option>
                ))}
              </select>
            </label>

            <label className="hr-filter">
              <span className="sr-only">Filter by application status</span>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              >
                <option value="All">All statuses</option>
                {applicationStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            <span className="hr-result-count" aria-live="polite">
              {hasFilters
                ? `${applications.length} of ${totalApplications} ${totalApplications === 1 ? 'application' : 'applications'}`
                : `${totalApplications} ${totalApplications === 1 ? 'application' : 'applications'}`}
            </span>
          </div>

          {applications.length === 0 ? (
            <div className="hr-empty">
              <div className="hr-empty-icon" aria-hidden="true">
                {hasFilters ? <Search size={18} /> : <FileText size={19} />}
              </div>
              <h2>{hasFilters ? 'No matching applications' : 'No applications yet'}</h2>
              <p>
                {hasFilters
                  ? 'Try a different search term, position, or status filter to find the candidate you are looking for.'
                  : 'When candidates apply through the careers page, their details and resumes will appear here.'}
              </p>
              {hasFilters ? (
                <button className="hr-button hr-button--secondary" type="button" onClick={clearFilters}>
                  <X size={15} aria-hidden="true" />
                  Clear filters
                </button>
              ) : (
                <a className="hr-button hr-button--secondary" href="/#roles">
                  View careers page
                </a>
              )}
            </div>
          ) : (
            <div className="hr-table-card" aria-busy={isValidating}>
              <div
                className="hr-table-wrap"
                role="region"
                aria-label="Job applications. Scroll horizontally to see every column."
                tabIndex={0}
              >
                <table className="hr-table app-table">
                  <caption className="sr-only">Job applications submitted through the Adverai careers page</caption>
                  <thead>
                    <tr>
                      <th scope="col">Candidate</th>
                      <th scope="col">Position</th>
                      <th scope="col">Experience</th>
                      <th scope="col">Applied</th>
                      <th scope="col">Emails</th>
                      <th scope="col">Status</th>
                      <th scope="col">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((application) => {
                      const email = emailSummary(application)
                      return (
                        <tr key={application.id}>
                          <th scope="row">
                            <span className="app-candidate">
                              <strong>{application.fullName}</strong>
                              <a href={`mailto:${application.email}`}>{application.email}</a>
                              <span>{application.phoneNumber}</span>
                            </span>
                          </th>
                          <td>
                            <span className="app-position-cell">
                              <strong>{application.positionTitle}</strong>
                              <span>{application.department}</span>
                            </span>
                          </td>
                          <td>{application.totalExperience}</td>
                          <td>{formatPositionDate(application.createdAt)}</td>
                          <td>
                            <span
                              className={`app-email-status app-email-status--${email.tone}`}
                              title={`HR notification: ${application.hrEmailStatus} · Candidate confirmation: ${application.candidateEmailStatus}`}
                            >
                              {email.label}
                            </span>
                          </td>
                          <td>
                            <label className="sr-only" htmlFor={`application-status-${application.id}`}>
                              Application status for {application.fullName}
                            </label>
                            <select
                              id={`application-status-${application.id}`}
                              className={`app-status-select app-status-select--${statusSlug(application.applicationStatus)}`}
                              value={application.applicationStatus}
                              onChange={(event) =>
                                void handleStatusChange(application, event.target.value as ApplicationStatus)
                              }
                              disabled={updatingId !== null}
                            >
                              {applicationStatuses.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <div className="hr-row-actions">
                              <button
                                className="hr-icon-button"
                                type="button"
                                onClick={() => setSelectedApplication(application)}
                                aria-label={`View application from ${application.fullName}`}
                                title="View application"
                              >
                                <Eye size={15} aria-hidden="true" />
                              </button>
                              <button
                                className="hr-icon-button"
                                type="button"
                                onClick={() => void handleDownload(application)}
                                disabled={downloadingId !== null}
                                aria-label={`Download resume for ${application.fullName}`}
                                title="Download resume"
                              >
                                {downloadingId === application.id ? (
                                  <LoaderCircle className="spin" size={15} aria-hidden="true" />
                                ) : (
                                  <Download size={15} aria-hidden="true" />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {selectedApplication && (
        <ApplicationDetail
          key={selectedApplication.id}
          application={selectedApplication}
          downloadingResume={downloadingId === selectedApplication.id}
          onClose={() => setSelectedApplication(null)}
          onUpdated={handleUpdated}
          onDownload={(application) => void handleDownload(application)}
          notify={notify}
        />
      )}
    </>
  )
}
