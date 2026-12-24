'use client'

import { useEffect, useRef } from 'react'
import { CheckCircle2, Mail } from 'lucide-react'
import type { ApplicationSubmission } from '@/components/jobs/types'

type ApplicationSuccessModalProps = {
  result: ApplicationSubmission
  onDone: () => void
}

export function ApplicationSuccessModal({ result, onDone }: ApplicationSuccessModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    dialog.querySelector<HTMLButtonElement>('[data-success-done]')?.focus()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="apply-success-dialog"
      aria-labelledby="application-success-title"
      onCancel={(event) => {
        event.preventDefault()
        onDone()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDone()
      }}
    >
      <div className="apply-success-body">
        <span className="apply-success-icon" aria-hidden="true">
          <CheckCircle2 size={28} />
        </span>
        <p className="eyebrow">{result.jobTitle}</p>
        <h2 id="application-success-title">Application Submitted Successfully!</h2>
        <p>Thank you for applying to Adverai.</p>
        <p>
          Your application has been received successfully. Our recruitment team will review your profile and
          contact you if you are shortlisted.
        </p>
        {result.candidateEmailSent && (
          <p className="apply-success-note">
            <Mail size={15} aria-hidden="true" />
            <span>A confirmation email has been sent to your registered email address.</span>
          </p>
        )}
        <div className="apply-success-actions">
          <button className="hr-button hr-button--primary" type="button" onClick={onDone} data-success-done>
            Done
          </button>
        </div>
      </div>
    </dialog>
  )
}
