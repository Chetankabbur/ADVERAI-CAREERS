'use client'

import { useEffect, useId, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react'
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  Check,
  FileText,
  LoaderCircle,
  MapPin,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react'
import type { Position } from '@/lib/position-constants'
import type { ApplicationSubmission } from '@/components/jobs/types'

const MAX_RESUME_BYTES = 5 * 1024 * 1024

type FieldName =
  | 'fullName'
  | 'email'
  | 'phoneNumber'
  | 'linkedinUrl'
  | 'totalExperience'
  | 'currentLocation'
  | 'expectedSalary'
  | 'noticePeriod'
  | 'additionalMessage'

type AutoFilledField = 'fullName' | 'email' | 'phoneNumber'

type FormState = {
  values: Record<FieldName, string>
  autoFilled: Record<AutoFilledField, boolean>
}

const initialFormState: FormState = {
  values: {
    fullName: '',
    email: '',
    phoneNumber: '',
    linkedinUrl: '',
    totalExperience: '',
    currentLocation: '',
    expectedSalary: '',
    noticePeriod: '',
    additionalMessage: '',
  },
  autoFilled: { fullName: false, email: false, phoneNumber: false },
}

const autoFillFields: AutoFilledField[] = ['fullName', 'email', 'phoneNumber']

type ParseResponse = {
  extracted?: {
    fullName?: string | null
    email?: string | null
    phoneNumber?: string | null
  } | null
  message?: string
  error?: string
  code?: string
}

type ApplicationModalProps = {
  job: Position
  onClose: () => void
  onSubmitted: (result: ApplicationSubmission) => void
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function ApplicationModal({ job, onClose, onSubmitted }: ApplicationModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dropzoneRef = useRef<HTMLButtonElement>(null)
  const parseSequence = useRef(0)
  const baseId = useId()
  const titleId = `${baseId}-title`
  const resumeHelpId = `${baseId}-resume-help`
  const fieldId = (name: FieldName) => `${baseId}-${name}`

  const [form, setForm] = useState<FormState>(initialFormState)
  const [resume, setResume] = useState<{ file: File; name: string; size: number } | null>(null)
  const [parseState, setParseState] = useState<'idle' | 'parsing' | 'done' | 'error'>('idle')
  const [parseMessage, setParseMessage] = useState('')
  const [fileError, setFileError] = useState('')
  const [dragActive, setDragActive] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    return () => {
      parseSequence.current += 1
      if (dialog.open) dialog.close()
    }
  }, [])

  function closeDialog() {
    if (!submitting) onClose()
  }

  function updateField(name: FieldName, value: string) {
    setForm((previous) => ({
      values: { ...previous.values, [name]: value },
      autoFilled:
        name === 'fullName' || name === 'email' || name === 'phoneNumber'
          ? { ...previous.autoFilled, [name]: false }
          : previous.autoFilled,
    }))
    if (submitError) setSubmitError('')
  }

  function clearAutoFilledValues(previous: FormState) {
    const values = { ...previous.values }
    for (const field of autoFillFields) {
      if (previous.autoFilled[field]) values[field] = ''
    }
    return {
      values,
      autoFilled: { fullName: false, email: false, phoneNumber: false },
    }
  }

  async function handleResumeFile(file: File) {
    if (submitting) return
    setFileError('')
    setSubmitError('')

    const extension = file.name.toLowerCase().split('.').pop()
    if (extension !== 'pdf' && extension !== 'docx') {
      setFileError('Please upload your resume as a PDF or DOCX file.')
      return
    }
    if (file.size === 0) {
      setFileError('The resume file is empty. Please choose another file.')
      return
    }
    if (file.size > MAX_RESUME_BYTES) {
      setFileError('Your resume must be 5 MB or smaller.')
      return
    }

    const sequence = ++parseSequence.current
    setResume({ file, name: file.name, size: file.size })
    setParseState('parsing')
    setParseMessage('')
    setForm(clearAutoFilledValues)

    const body = new FormData()
    body.append('resume', file)

    try {
      const response = await fetch('/api/resume/parse', { method: 'POST', body })
      const result = (await response.json().catch(() => null)) as ParseResponse | null
      if (sequence !== parseSequence.current) return

      if (!response.ok) {
        setParseState('error')
        setParseMessage(
          result?.error ||
            'We could not read this resume automatically. Please enter your details manually and submit your application.',
        )
        return
      }

      const extracted = result?.extracted || null
      const foundAny = Boolean(extracted?.fullName || extracted?.email || extracted?.phoneNumber)

      if (foundAny) {
        setForm((previous) => {
          const values = { ...previous.values }
          const autoFilled = { ...previous.autoFilled }
          for (const field of autoFillFields) {
            const found = extracted?.[field]?.trim()
            if (found && (previous.autoFilled[field] || !previous.values[field].trim())) {
              values[field] = found
              autoFilled[field] = true
            }
          }
          return { values, autoFilled }
        })
        setParseMessage('We found contact details in your resume. Please check the fields below and edit anything that needs changing.')
      } else {
        setParseMessage(
          result?.message || 'We could not find contact details in this resume. Please enter your details manually.',
        )
      }
      setParseState('done')
    } catch {
      if (sequence !== parseSequence.current) return
      setParseState('error')
      setParseMessage(
        'We could not read this resume automatically. Please enter your details manually and submit your application.',
      )
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) void handleResumeFile(file)
  }

  function handleRemoveResume() {
    if (submitting) return
    parseSequence.current += 1
    setResume(null)
    setParseState('idle')
    setParseMessage('')
    setFileError('')
    setForm(clearAutoFilledValues)
  }

  function openFilePicker() {
    if (!submitting) fileInputRef.current?.click()
  }

  function handleDragOver(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault()
    if (!submitting) setDragActive(true)
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault()
    setDragActive(false)
    if (submitting) return
    const file = event.dataTransfer.files?.[0]
    if (file) void handleResumeFile(file)
  }

  function showValidationError(message: string, field?: FieldName) {
    setSubmitError(message)
    if (field) {
      window.requestAnimationFrame(() => document.getElementById(fieldId(field))?.focus())
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setSubmitError('')

    if (parseState === 'parsing') {
      showValidationError('Please wait a moment while we finish reading your resume.')
      return
    }
    if (!resume) {
      setSubmitError('')
      setFileError('Please attach your resume as a PDF or DOCX file.')
      window.requestAnimationFrame(() => dropzoneRef.current?.focus())
      return
    }

    const values = Object.fromEntries(
      Object.entries(form.values).map(([key, value]) => [key, value.trim()]),
    ) as Record<FieldName, string>

    const requiredFields: Array<[FieldName, string]> = [
      ['fullName', 'Full name is required.'],
      ['email', 'Email address is required.'],
      ['phoneNumber', 'Phone number is required.'],
      ['totalExperience', 'Total experience is required.'],
      ['currentLocation', 'Current location is required.'],
    ]
    for (const [field, message] of requiredFields) {
      if (!values[field]) {
        showValidationError(message, field)
        return
      }
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      showValidationError('Enter a valid email address.', 'email')
      return
    }

    const phoneDigits = values.phoneNumber.replace(/\D/g, '')
    if (
      !/^[+\d][\d\s().-]*$/.test(values.phoneNumber) ||
      phoneDigits.length < 7 ||
      phoneDigits.length > 15
    ) {
      showValidationError('Enter a valid phone number.', 'phoneNumber')
      return
    }

    let linkedinUrl = values.linkedinUrl
    if (linkedinUrl) {
      try {
        if (!/^https?:\/\//i.test(linkedinUrl)) linkedinUrl = `https://${linkedinUrl}`
        const parsedUrl = new URL(linkedinUrl)
        if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') throw new Error('Invalid protocol')
      } catch {
        showValidationError('Enter a valid LinkedIn profile URL.', 'linkedinUrl')
        return
      }
    }

    const payload = new FormData()
    payload.append('positionId', String(job.id))
    payload.append('fullName', values.fullName)
    payload.append('email', values.email)
    payload.append('phoneNumber', values.phoneNumber)
    payload.append('linkedinUrl', linkedinUrl ? linkedinUrl.slice(0, 500) : '')
    payload.append('totalExperience', values.totalExperience)
    payload.append('currentLocation', values.currentLocation)
    payload.append('expectedSalary', values.expectedSalary)
    payload.append('noticePeriod', values.noticePeriod)
    payload.append('additionalMessage', values.additionalMessage)
    payload.append('website', '')
    payload.append('resume', resume.file, resume.name)

    setSubmitting(true)
    try {
      const response = await fetch('/api/applications', { method: 'POST', body: payload })
      const result = (await response.json().catch(() => null)) as
        | { success?: boolean; error?: string; candidateEmailSent?: boolean }
        | null

      if (!response.ok || !result?.success) {
        setSubmitError(result?.error || 'Your application could not be submitted. Please try again.')
        setSubmitting(false)
        return
      }

      onSubmitted({
        jobTitle: job.jobTitle,
        candidateEmail: values.email,
        candidateEmailSent: Boolean(result.candidateEmailSent),
      })
    } catch {
      setSubmitError('Unable to reach the server. Check your connection and try again.')
      setSubmitting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="apply-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        closeDialog()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeDialog()
      }}
    >
      <div className="apply-dialog-header">
        <div className="apply-dialog-top">
          <div>
            <p className="eyebrow">Careers at Adverai</p>
            <h2 id={titleId}>Apply for this position</h2>
          </div>
          <button
            className="apply-close"
            type="button"
            onClick={closeDialog}
            aria-label="Close application form"
            disabled={submitting}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="apply-job">
          <span className="apply-job-title">{job.jobTitle}</span>
          <span className="apply-job-meta">
            <span>
              <Building2 size={14} aria-hidden="true" />
              {job.department}
            </span>
            <span>
              <MapPin size={14} aria-hidden="true" />
              {job.jobLocation}
            </span>
          </span>
        </div>
      </div>

      <form className="apply-dialog-body" onSubmit={handleSubmit} noValidate>
        <input
          ref={fileInputRef}
          id={`${baseId}-resume`}
          className="resume-native-input"
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={handleFileChange}
          tabIndex={-1}
          aria-hidden="true"
        />

        <div className="apply-resume">
          <div className="apply-field-head">
            <span className="apply-label">
              Resume <span className="hr-required" aria-hidden="true">*</span>
            </span>
            <span className="optional">FIRST STEP</span>
          </div>

          {resume ? (
            <div className="resume-file">
              <span className="resume-file-icon" aria-hidden="true">
                <FileText size={18} />
              </span>
              <span className="resume-file-info">
                <span className="resume-file-name">{resume.name}</span>
                <span className="resume-file-meta">
                  {formatFileSize(resume.size)} · {resume.name.toLowerCase().endsWith('.pdf') ? 'PDF' : 'DOCX'}
                </span>
              </span>
              <span className="resume-file-actions">
                <button
                  className="resume-replace"
                  type="button"
                  onClick={openFilePicker}
                  disabled={submitting}
                >
                  Replace
                </button>
                <button
                  className="resume-remove"
                  type="button"
                  onClick={handleRemoveResume}
                  disabled={submitting}
                  aria-label={`Remove ${resume.name}`}
                >
                  Remove
                </button>
              </span>
            </div>
          ) : (
            <button
              ref={dropzoneRef}
              className={`resume-drop ${dragActive ? 'resume-drop--active' : ''}`}
              type="button"
              onClick={openFilePicker}
              onDragEnter={handleDragOver}
              onDragOver={handleDragOver}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              disabled={submitting}
              aria-describedby={resumeHelpId}
            >
              <span className="resume-drop-icon" aria-hidden="true">
                <UploadCloud size={19} />
              </span>
              <strong>Drop your resume here or browse</strong>
              <span id={resumeHelpId}>PDF or DOCX · up to 5 MB</span>
            </button>
          )}

          {parseState === 'parsing' && (
            <p className="resume-status resume-status--loading" role="status" aria-live="polite">
              <LoaderCircle className="spin" size={13} aria-hidden="true" />
              Reading your resume and filling in your details...
            </p>
          )}
          {parseState === 'done' && parseMessage && (
            <p className="resume-status resume-status--done" role="status" aria-live="polite">
              <Check size={13} aria-hidden="true" />
              {parseMessage}
            </p>
          )}
          {parseState === 'error' && parseMessage && (
            <p className="resume-status resume-status--error" role="alert">
              <AlertCircle size={13} aria-hidden="true" />
              {parseMessage}
            </p>
          )}
          {fileError && (
            <p className="resume-status resume-status--error" role="alert">
              <AlertCircle size={13} aria-hidden="true" />
              {fileError}
            </p>
          )}
        </div>

        <div className="apply-fields">
          <label className="apply-field" htmlFor={fieldId('fullName')}>
            <span className="apply-field-head">
              <span>
                Full name <span className="hr-required" aria-hidden="true">*</span>
              </span>
              {form.autoFilled.fullName && (
                <span className="apply-autofill-flag">
                  <Sparkles size={11} aria-hidden="true" /> From resume
                </span>
              )}
            </span>
            <input
              className="apply-input"
              id={fieldId('fullName')}
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="e.g. Ananya Sharma"
              maxLength={160}
              value={form.values.fullName}
              onChange={(event) => updateField('fullName', event.target.value)}
              disabled={submitting}
            />
          </label>

          <label className="apply-field" htmlFor={fieldId('email')}>
            <span className="apply-field-head">
              <span>
                Email address <span className="hr-required" aria-hidden="true">*</span>
              </span>
              {form.autoFilled.email && (
                <span className="apply-autofill-flag">
                  <Sparkles size={11} aria-hidden="true" /> From resume
                </span>
              )}
            </span>
            <input
              className="apply-input"
              id={fieldId('email')}
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              maxLength={254}
              value={form.values.email}
              onChange={(event) => updateField('email', event.target.value)}
              disabled={submitting}
            />
          </label>

          <label className="apply-field" htmlFor={fieldId('phoneNumber')}>
            <span className="apply-field-head">
              <span>
                Phone number <span className="hr-required" aria-hidden="true">*</span>
              </span>
              {form.autoFilled.phoneNumber && (
                <span className="apply-autofill-flag">
                  <Sparkles size={11} aria-hidden="true" /> From resume
                </span>
              )}
            </span>
            <input
              className="apply-input"
              id={fieldId('phoneNumber')}
              name="phoneNumber"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              maxLength={40}
              value={form.values.phoneNumber}
              onChange={(event) => updateField('phoneNumber', event.target.value)}
              disabled={submitting}
            />
          </label>

          <label className="apply-field" htmlFor={fieldId('linkedinUrl')}>
            <span className="apply-field-head">
              <span>
                LinkedIn profile <span className="optional">OPTIONAL</span>
              </span>
            </span>
            <input
              className="apply-input"
              id={fieldId('linkedinUrl')}
              name="linkedinUrl"
              type="text"
              inputMode="url"
              autoComplete="url"
              placeholder="https://linkedin.com/in/your-profile"
              maxLength={480}
              value={form.values.linkedinUrl}
              onChange={(event) => updateField('linkedinUrl', event.target.value)}
              disabled={submitting}
            />
          </label>

          <label className="apply-field" htmlFor={fieldId('totalExperience')}>
            <span className="apply-field-head">
              <span>
                Total experience <span className="hr-required" aria-hidden="true">*</span>
              </span>
            </span>
            <input
              className="apply-input"
              id={fieldId('totalExperience')}
              name="totalExperience"
              type="text"
              placeholder="e.g. 3 years"
              maxLength={80}
              value={form.values.totalExperience}
              onChange={(event) => updateField('totalExperience', event.target.value)}
              disabled={submitting}
            />
          </label>

          <label className="apply-field" htmlFor={fieldId('currentLocation')}>
            <span className="apply-field-head">
              <span>
                Current location <span className="hr-required" aria-hidden="true">*</span>
              </span>
            </span>
            <input
              className="apply-input"
              id={fieldId('currentLocation')}
              name="currentLocation"
              type="text"
              autoComplete="address-level2"
              placeholder="e.g. Bengaluru, India"
              maxLength={160}
              value={form.values.currentLocation}
              onChange={(event) => updateField('currentLocation', event.target.value)}
              disabled={submitting}
            />
          </label>

          <label className="apply-field" htmlFor={fieldId('expectedSalary')}>
            <span className="apply-field-head">
              <span>
                Expected salary <span className="optional">OPTIONAL</span>
              </span>
            </span>
            <input
              className="apply-input"
              id={fieldId('expectedSalary')}
              name="expectedSalary"
              type="text"
              placeholder="e.g. ₹12 LPA"
              maxLength={120}
              value={form.values.expectedSalary}
              onChange={(event) => updateField('expectedSalary', event.target.value)}
              disabled={submitting}
            />
          </label>

          <label className="apply-field" htmlFor={fieldId('noticePeriod')}>
            <span className="apply-field-head">
              <span>
                Notice period <span className="optional">OPTIONAL</span>
              </span>
            </span>
            <input
              className="apply-input"
              id={fieldId('noticePeriod')}
              name="noticePeriod"
              type="text"
              placeholder="e.g. 30 days"
              maxLength={120}
              value={form.values.noticePeriod}
              onChange={(event) => updateField('noticePeriod', event.target.value)}
              disabled={submitting}
            />
          </label>

          <label className="apply-field apply-field--full" htmlFor={fieldId('additionalMessage')}>
            <span className="apply-field-head">
              <span>
                Additional message <span className="optional">OPTIONAL</span>
              </span>
            </span>
            <textarea
              className="apply-input apply-textarea"
              id={fieldId('additionalMessage')}
              name="additionalMessage"
              rows={3}
              placeholder="Anything else you would like us to know?"
              maxLength={5000}
              value={form.values.additionalMessage}
              onChange={(event) => updateField('additionalMessage', event.target.value)}
              disabled={submitting}
            />
          </label>
        </div>

        {submitError && (
          <div className="apply-error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="apply-actions">
          <p className="apply-privacy">We use your details only to review this application.</p>
          <button
            className="hr-button hr-button--secondary"
            type="button"
            onClick={closeDialog}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            className="hr-button hr-button--primary apply-submit"
            type="submit"
            disabled={submitting || parseState === 'parsing'}
          >
            {submitting ? (
              <>
                <LoaderCircle className="spin" size={16} aria-hidden="true" />
                Submitting
              </>
            ) : (
              <>
                Submit Application
                <ArrowUpRight size={16} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </dialog>
  )
}
