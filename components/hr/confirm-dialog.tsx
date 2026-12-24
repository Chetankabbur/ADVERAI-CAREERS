'use client'

import { useEffect, useRef } from 'react'
import { LoaderCircle, Trash2, X } from 'lucide-react'
import type { Position } from '@/lib/position-constants'

type ConfirmDialogProps = {
  position: Position
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function ConfirmDialog({ position, busy, onCancel, onConfirm }: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="hr-dialog hr-dialog--confirm"
      aria-labelledby="delete-dialog-title"
      aria-describedby="delete-dialog-description"
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onCancel()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel()
      }}
    >
      <div className="hr-dialog-header">
        <div>
          <p className="eyebrow">Permanent action</p>
          <h2 id="delete-dialog-title">Delete position?</h2>
        </div>
        <button className="hr-dialog-close" type="button" onClick={onCancel} disabled={busy} aria-label="Close delete confirmation">
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="hr-confirm-body">
        <div className="hr-confirm-icon" aria-hidden="true">
          <Trash2 size={19} />
        </div>
        <p id="delete-dialog-description">
          <strong>{position.jobTitle}</strong> will be permanently removed from the HR dashboard and the public careers page. This cannot be undone.
        </p>
        <div className="hr-form-actions">
          <button className="hr-button hr-button--secondary" type="button" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button className="hr-button hr-button--danger" type="button" onClick={onConfirm} disabled={busy}>
            {busy ? (
              <>
                <LoaderCircle className="spin" size={16} aria-hidden="true" />
                Deleting
              </>
            ) : (
              'Delete position'
            )}
          </button>
        </div>
      </div>
    </dialog>
  )
}
