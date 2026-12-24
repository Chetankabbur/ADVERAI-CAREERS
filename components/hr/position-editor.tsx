'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, LoaderCircle, X } from 'lucide-react'
import { employmentTypes, positionStatuses, type Position } from '@/lib/position-constants'

type PositionEditorProps = {
  position: Position | null
  onClose: () => void
  onSaved: (position: Position, wasEdit: boolean) => void
}

export function PositionEditor({ position, onClose, onSaved }: PositionEditorProps) {
  const router = useRouter()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const isEdit = Boolean(position)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    const titleInput = dialog.querySelector<HTMLInputElement>('[name="jobTitle"]')
    titleInput?.focus()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return

    setSaving(true)
    setError('')

    const formData = new FormData(event.currentTarget)
    const payload = {
      jobTitle: String(formData.get('jobTitle') ?? ''),
      department: String(formData.get('department') ?? ''),
      jobDescription: String(formData.get('jobDescription') ?? ''),
      requiredSkills: String(formData.get('requiredSkills') ?? ''),
      experienceRequired: String(formData.get('experienceRequired') ?? ''),
      employmentType: String(formData.get('employmentType') ?? ''),
      jobLocation: String(formData.get('jobLocation') ?? ''),
      salaryRange: String(formData.get('salaryRange') ?? ''),
      numberOfOpenings: Number(formData.get('numberOfOpenings')),
      status: String(formData.get('status') ?? ''),
    }

    try {
      const response = await fetch(isEdit && position ? `/api/positions/${position.id}` : '/api/positions', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = (await response.json().catch(() => null)) as
        | { position?: Position; error?: string }
        | null

      if (response.status === 401) {
        router.replace('/hr/login')
        router.refresh()
        return
      }
      if (!response.ok || !result?.position) {
        setError(result?.error || 'The position could not be saved. Please try again.')
        setSaving(false)
        return
      }

      onSaved(result.position, isEdit)
    } catch {
      setError('Unable to reach the server. Check your connection and try again.')
      setSaving(false)
    }
  }

  function closeDialog() {
    if (!saving) onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      className="hr-dialog"
      aria-labelledby="position-dialog-title"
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
          <p className="eyebrow">{isEdit ? 'Update hiring details' : 'Add a new opening'}</p>
          <h2 id="position-dialog-title">{isEdit ? 'Edit position' : 'Create position'}</h2>
        </div>
        <button className="hr-dialog-close" type="button" onClick={closeDialog} aria-label="Close position form" disabled={saving}>
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <form className="hr-dialog-body" onSubmit={handleSubmit}>
        {error && (
          <div className="hr-login-error hr-form-error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="hr-form-grid">
          <label className="hr-field" htmlFor="position-job-title">
            <span className="hr-field-label">Job title <span className="hr-required" aria-hidden="true">*</span></span>
            <input
              className="hr-input"
              id="position-job-title"
              name="jobTitle"
              defaultValue={position?.jobTitle ?? ''}
              required
              maxLength={160}
              placeholder="e.g. Senior Media Planner"
            />
          </label>

          <label className="hr-field" htmlFor="position-department">
            <span className="hr-field-label">Department <span className="hr-required" aria-hidden="true">*</span></span>
            <input
              className="hr-input"
              id="position-department"
              name="department"
              defaultValue={position?.department ?? ''}
              required
              maxLength={120}
              placeholder="e.g. Strategy"
            />
          </label>

          <label className="hr-field hr-field--full" htmlFor="position-description">
            <span className="hr-field-label">Job description <span className="hr-required" aria-hidden="true">*</span></span>
            <textarea
              className="hr-input hr-textarea"
              id="position-description"
              name="jobDescription"
              defaultValue={position?.jobDescription ?? ''}
              required
              minLength={20}
              maxLength={10000}
              rows={5}
              placeholder="Describe the role, the work, and what success looks like."
            />
          </label>

          <label className="hr-field hr-field--full" htmlFor="position-skills">
            <span className="hr-field-label">Required skills <span className="hr-required" aria-hidden="true">*</span></span>
            <textarea
              className="hr-input hr-textarea hr-textarea--short"
              id="position-skills"
              name="requiredSkills"
              defaultValue={position?.requiredSkills ?? ''}
              required
              maxLength={2000}
              rows={3}
              placeholder="e.g. Media planning, campaign strategy, client communication, analytics"
            />
          </label>

          <label className="hr-field" htmlFor="position-experience">
            <span className="hr-field-label">Experience required <span className="hr-required" aria-hidden="true">*</span></span>
            <input
              className="hr-input"
              id="position-experience"
              name="experienceRequired"
              defaultValue={position?.experienceRequired ?? ''}
              required
              maxLength={80}
              placeholder="e.g. 3–5 years"
            />
          </label>

          <label className="hr-field" htmlFor="position-employment-type">
            <span className="hr-field-label">Employment type <span className="hr-required" aria-hidden="true">*</span></span>
            <select
              className="hr-input hr-select"
              id="position-employment-type"
              name="employmentType"
              defaultValue={position?.employmentType ?? 'Full-time'}
              required
            >
              {employmentTypes.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </label>

          <label className="hr-field" htmlFor="position-location">
            <span className="hr-field-label">Job location <span className="hr-required" aria-hidden="true">*</span></span>
            <input
              className="hr-input"
              id="position-location"
              name="jobLocation"
              defaultValue={position?.jobLocation ?? ''}
              required
              maxLength={160}
              placeholder="e.g. Bengaluru (Hybrid)"
            />
          </label>

          <label className="hr-field" htmlFor="position-salary">
            <span className="hr-field-label">Salary range <span className="hr-required" aria-hidden="true">*</span></span>
            <input
              className="hr-input"
              id="position-salary"
              name="salaryRange"
              defaultValue={position?.salaryRange ?? ''}
              required
              maxLength={120}
              placeholder="e.g. ₹8–12 LPA"
            />
          </label>

          <label className="hr-field" htmlFor="position-openings">
            <span className="hr-field-label">Number of openings <span className="hr-required" aria-hidden="true">*</span></span>
            <input
              className="hr-input"
              id="position-openings"
              name="numberOfOpenings"
              type="number"
              inputMode="numeric"
              min={1}
              max={999}
              step={1}
              defaultValue={position?.numberOfOpenings ?? 1}
              required
            />
          </label>

          <label className="hr-field" htmlFor="position-status">
            <span className="hr-field-label">Position status <span className="hr-required" aria-hidden="true">*</span></span>
            <select
              className="hr-input hr-select"
              id="position-status"
              name="status"
              defaultValue={position?.status ?? 'Open'}
              required
            >
              {positionStatuses.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="hr-form-actions">
          <button className="hr-button hr-button--secondary" type="button" onClick={closeDialog} disabled={saving}>
            Cancel
          </button>
          <button className="hr-button hr-button--primary" type="submit" disabled={saving}>
            {saving ? (
              <>
                <LoaderCircle className="spin" size={16} aria-hidden="true" />
                Saving
              </>
            ) : isEdit ? (
              'Save changes'
            ) : (
              'Create position'
            )}
          </button>
        </div>
      </form>
    </dialog>
  )
}
