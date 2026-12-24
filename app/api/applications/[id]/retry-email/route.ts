import { NextResponse } from 'next/server'
import { getHrSession, isSameOriginRequest } from '@/lib/hr/session'
import { parsePositiveId } from '@/lib/http'
import {
  getJobApplicationById,
  getJobApplicationRecordById,
  toPublicApplication,
  updateJobApplicationEmailStatuses,
} from '@/lib/applications'
import { isSmtpConfigured, sendCandidateConfirmation, sendHrApplicationNotification } from '@/lib/email'
import { readStoredResume } from '@/lib/resumes'
import type { EmailDeliveryStatus } from '@/lib/application-constants'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(request: Request, { params }: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'This request could not be verified.' }, { status: 403 })
  }

  const session = await getHrSession()
  if (!session) {
    return NextResponse.json({ error: 'HR authentication is required.' }, { status: 401 })
  }

  const id = parsePositiveId((await params).id)
  if (!id) {
    return NextResponse.json({ error: 'The application ID is invalid.' }, { status: 400 })
  }

  if (!isSmtpConfigured()) {
    return NextResponse.json(
      { error: 'Email delivery is not configured on the server. Add the SMTP settings and try again.' },
      { status: 503 },
    )
  }

  try {
    const record = await getJobApplicationRecordById(id)
    if (!record) {
      return NextResponse.json({ error: 'Application not found.' }, { status: 404 })
    }

    const hrNeedsRetry = record.hrEmailStatus !== 'sent'
    const candidateNeedsRetry = record.candidateEmailStatus !== 'sent'
    const statusUpdates: { hrEmailStatus?: EmailDeliveryStatus; candidateEmailStatus?: EmailDeliveryStatus } = {}
    let hrEmailSent = record.hrEmailStatus === 'sent'
    let candidateEmailSent = record.candidateEmailStatus === 'sent'

    if (!hrNeedsRetry && !candidateNeedsRetry) {
      return NextResponse.json({
        application: toPublicApplication(record),
        hrEmailSent: true,
        candidateEmailSent: true,
        message: 'Both emails have already been delivered for this application.',
      })
    }

    if (hrNeedsRetry) {
      const resumeBuffer = await readStoredResume(record.resumeFilePath)
      hrEmailSent = await sendHrApplicationNotification(
        record,
        resumeBuffer ? { buffer: resumeBuffer, fileName: record.resumeFileName } : null,
      )
      statusUpdates.hrEmailStatus = hrEmailSent ? 'sent' : 'failed'
    }

    if (candidateNeedsRetry) {
      candidateEmailSent = await sendCandidateConfirmation(record)
      statusUpdates.candidateEmailStatus = candidateEmailSent ? 'sent' : 'failed'
    }

    await updateJobApplicationEmailStatuses(id, statusUpdates)
    const application = await getJobApplicationById(id)

    const failed = !hrEmailSent || !candidateEmailSent
    return NextResponse.json({
      application: application || toPublicApplication(record),
      hrEmailSent,
      candidateEmailSent,
      message: failed
        ? 'The application is saved, but one or more emails could not be delivered. Check the SMTP credentials and try again.'
        : 'The emails were delivered successfully.',
    })
  } catch (error) {
    console.error('[adverai] Unable to retry application email:', error instanceof Error ? error.message : error)
    return NextResponse.json(
      { error: 'The email could not be retried right now. The application is still saved. Please try again.' },
      { status: 503 },
    )
  }
}
