'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import {
  AlertCircle,
  Download,
  LoaderCircle,
  RefreshCw,
  X,
} from 'lucide-react'
import {
  applicationStatuses,
  type ApplicationStatus,
  type EmailDeliveryStatus,
  type JobApplication,
} from '@/lib/application-constants'
import { formatApplicationDateTime } from '@/lib/format'

type ApplicationDetailProps = {
  application: JobApplication
  downloadingResume: boolean
  onClose: () => void
  onUpdated: (application: JobApplication) => void
  onDownload: (application: JobApplication) => void
  notify: (type: 'success' | 'error', message: string) => void
}

type DetailResponse = { application: JobApplication }

async function fetchApplicationDetail(url: string): Promise<DetailResponse> {
  const response = await fetch(url, { cache: 'no-store' })
  const result = (await response.json().catch(() => null)) as
    | { application?: JobApplication; error?: string }
    | null

  if (response.status === 401) {
    const error = new Error('Your HR session has expired. Please sign in again.') as Error & { status?: number }
    error.status = 401
    throw error
  }
  if (!response.ok || !result?.application) {
    throw new Error(result?.error || 'The application details could not be loaded.')
  }
  return { application: result.application }
}

function emailStatusLabel(status: EmailDeliveryStatus) {
  if (status === 'sent') return 'Sent'
  if (status === 'failed') return 'Failed'
  return 'Pending'
}

function statusSlug(status: string) {
  return status.toLowerCase().replace(/\s+/g, '-')
}

export function ApplicationDetail({
  application,
  downloadingResume,
  onClose,
  onUpdated,
  onDownload,
  notify,
}: ApplicationDetailProps) {
  const router = useRouter()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const idBase = useId()
  const titleId = `${idBase}-title`
  const fallbackData = useMemo(() => ({ application }), [application])

  const { data, error, mutate } = useSWR<DetailResponse>(
    `/api/applications/${application.id}`,
    fetchApplicationDetail,
    { fallbackData, revalidateOnFocus: false, shouldRetryOnError: false },
  )
  const current = data?.application || application

  const [savingStatus, setSavingStatus] = useState(false)
  const [retrying, setRetrying] = useState(false)
  const [emailNotice, setEmailNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null)
  const busy = savingStatus || retrying

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])

  useEffect(() => {
    if (error && (error as { status?: number }).status === 401) {
      router.replace('/hr/login')
      router.refresh()
    }
  }, [error, router])

  function closeDialog() {
    if (!busy) onClose()
  }

  async function handleStatusChange(status: ApplicationStatus) {
    if (status === current.applicationStatus || savingStatus) return
    setSavingStatus(true)

    try {
      const response = await fetch(`/api/applications/${current.id}/status`, {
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

      await mutate({ application: result.application }, { revalidate: false })
      onUpdated(result.application)
      notify('success', `${result.application.fullName}'s application is now ${status}.`)
    } catch (error) {
      notify(
        'error',
        error instanceof Error ? error.message : 'The application status could not be updated. Please try again.',
      )
    } finally {
      setSavingStatus(false)
    }
  }

  async function handleRetryEmails() {
    if (retrying) return
    setRetrying(true)
    setEmailNotice(null)

    try {
      const response = await fetch(`/api/applications/${current.id}/retry-email`, { method: 'POST' })
      const result = (await response.json().catch(() => null)) as
        | {
            application?: JobApplication
            error?: string
            message?: string
            hrEmailSent?: boolean
            candidateEmailSent?: boolean
          }
        | null

      if (response.status === 401) {
        router.replace('/hr/login')
        router.refresh()
        return
      }

      if (result?.application) {
        await mutate({ application: result.application }, { revalidate: false })
        onUpdated(result.application)
      }

      if (!response.ok) {
        throw new Error(result?.error || 'The email could not be retried. Please try again.')
      }

      const delivered = Boolean(result?.hrEmailSent) && Boolean(result?.candidateEmailSent)
      if (delivered) {
        setEmailNotice({
          tone: 'success',
          message: result?.message || 'Both emails were delivered successfully.',
        })
        notify('success', 'Both emails were delivered successfully.')
      } else {
        const message =
          result?.message ||
          'One or more emails could not be delivered. Check the SMTP credentials and try again.'
        setEmailNotice({ tone: 'error', message })
        notify('error', 'One or more emails could not be delivered.')
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'The email could not be retried. Please try again.'
      setEmailNotice({ tone: 'error', message })
      notify('error', message)
    } finally {
      setRetrying(false)
    }
  }

  const canRetryEmails = current.hrEmailStatus !== 'sent' || current.candidateEmailStatus !== 'sent'
  const linkedinHref = current.linkedinUrl
    ? /^https?:\/\//i.test(current.linkedinUrl)
      ? current.linkedinUrl
      : `https://${current.linkedinUrl}`
    : null

  return (
    <dialog
      ref={dialogRef}
      className="hr-dialog app-detail-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        closeDialog()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeDialog()
      }}
    >
      <div className="hr-dialog-header">
        <div>
          <p className="eyebrow">Application #{current.id}</p>
          <h2 id={titleId}>{current.fullName}</h2>
          <p className="app-detail-subtitle">
            {current.positionTitle} · {current.department} · {current.jobLocation}
          </p>
        </div>
        <button
          className="hr-dialog-close"
          type="button"
          onClick={closeDialog}
          aria-label="Close application details"
          disabled={busy}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="hr-dialog-body">
        {error && (error as { status?: number }).status !== 401 && (
          <div className="hr-login-error hr-form-error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{error.message}</span>
            <button className="hr-text-button" type="button" onClick={() => void mutate()}>
              Retry
            </button>
          </div>
        )}

        <div className="app-detail-status-row">
          <label className="apply-label" htmlFor={`${idBase}-status`}>
            Application status
          </label>
          <select
            id={`${idBase}-status`}
            className={`app-status-select app-status-select--${statusSlug(current.applicationStatus)}`}
            value={current.applicationStatus}
            onChange={(event) => void handleStatusChange(event.target.value as ApplicationStatus)}
            disabled={savingStatus}
          >
            {applicationStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <section className="app-detail-section" aria-labelledby={`${idBase}-candidate`}>
          <h3 id={`${idBase}-candidate`}>Candidate details</h3>
          <dl className="app-detail-grid">
            <div>
              <dt>Full name</dt>
              <dd>{current.fullName}</dd>
            </div>
            <div>
              <dt>Email address</dt>
              <dd>
                <a href={`mailto:${current.email}`}>{current.email}</a>
              </dd>
            </div>
            <div>
              <dt>Phone number</dt>
              <dd>
                <a href={`tel:${current.phoneNumber}`}>{current.phoneNumber}</a>
              </dd>
            </div>
            <div>
              <dt>LinkedIn profile</dt>
              <dd>
                {linkedinHref ? (
                  <a href={linkedinHref} target="_blank" rel="noreferrer noopener">
                    {current.linkedinUrl}
                  </a>
                ) : (
                  'Not provided'
                )}
              </dd>
            </div>
            <div>
              <dt>Total experience</dt>
              <dd>{current.totalExperience}</dd>
            </div>
            <div>
              <dt>Current location</dt>
              <dd>{current.currentLocation}</dd>
            </div>
            <div>
              <dt>Expected salary</dt>
              <dd>{current.expectedSalary || 'Not provided'}</dd>
            </div>
            <div>
              <dt>Notice period</dt>
              <dd>{current.noticePeriod || 'Not provided'}</dd>
            </div>
            <div>
              <dt>Application date</dt>
              <dd>{formatApplicationDateTime(current.createdAt)}</dd>
            </div>
            <div>
              <dt>Last updated</dt>
              <dd>{formatApplicationDateTime(current.updatedAt)}</dd>
            </div>
          </dl>

          <div className="app-detail-message-block">
            <p className="app-detail-label">Additional message</p>
            <p className="app-detail-message">{current.additionalMessage || 'No additional message provided.'}</p>
          </div>

          <div className="app-detail-resume">
            <div>
              <p className="app-detail-label">Resume</p>
              <p className="app-detail-file-name">{current.resumeFileName}</p>
            </div>
            <button
              className="hr-button hr-button--secondary"
              type="button"
              onClick={() => onDownload(current)}
              disabled={downloadingResume}
            >
              {downloadingResume ? (
                <LoaderCircle className="spin" size={15} aria-hidden="true" />
              ) : (
                <Download size={15} aria-hidden="true" />
              )}
              {downloadingResume ? 'Downloading' : 'Download resume'}
            </button>
          </div>
        </section>

        <section className="app-detail-section" aria-labelledby={`${idBase}-job`}>
          <h3 id={`${idBase}-job`}>Job details</h3>
          <dl className="app-detail-grid">
            <div>
              <dt>Job title</dt>
              <dd>{current.positionTitle}</dd>
            </div>
            <div>
              <dt>Department</dt>
              <dd>{current.department}</dd>
            </div>
            <div>
              <dt>Job location</dt>
              <dd>{current.jobLocation}</dd>
            </div>
          </dl>
        </section>

        <section className="app-detail-section" aria-labelledby={`${idBase}-emails`}>
          <h3 id={`${idBase}-emails`}>Email delivery</h3>
          <div className="app-email-list">
            <div className="app-email-row">
              <div>
                <strong>HR notification</strong>
                <small>Application details and resume sent to the HR team.</small>
              </div>
              <span className={`app-email-status app-email-status--${current.hrEmailStatus}`}>
                {emailStatusLabel(current.hrEmailStatus)}
              </span>
            </div>
            <div className="app-email-row">
              <div>
                <strong>Candidate confirmation</strong>
                <small>Confirmation sent to {current.email}.</small>
              </div>
              <span className={`app-email-status app-email-status--${current.candidateEmailStatus}`}>
                {emailStatusLabel(current.candidateEmailStatus)}
              </span>
            </div>
          </div>

          {canRetryEmails && (
            <button
              className="hr-button hr-button--secondary app-detail-retry"
              type="button"
              onClick={() => void handleRetryEmails()}
              disabled={retrying}
            >
              {retrying ? (
                <LoaderCircle className="spin" size={15} aria-hidden="true" />
              ) : (
                <RefreshCw size={15} aria-hidden="true" />
              )}
              {retrying ? 'Retrying email delivery' : 'Retry email delivery'}
            </button>
          )}

          {emailNotice && (
            <p
              className={`app-email-notice app-email-notice--${emailNotice.tone}`}
              role={emailNotice.tone === 'error' ? 'alert' : 'status'}
            >
              {emailNotice.message}
            </p>
          )}
        </section>
      </div>
    </dialog>
  )
}
