import { NextResponse } from 'next/server'
import nodemailer from 'nodemailer'
import type { ResultSetHeader } from 'mysql2'
import { z } from 'zod'
import { ensureDatabaseSchema, getMysqlPool } from '@/lib/mysql'
import { getHrSession, isSameOriginRequest } from '@/lib/hr/session'
import { parsePositiveId } from '@/lib/http'
import { getPositionById } from '@/lib/positions'
import {
  applicationStatuses,
  createJobApplication,
  firstApplicationValidationMessage,
  getJobApplicationById,
  getJobApplicationCounts,
  isDuplicateApplication,
  isDuplicateEntryError,
  jobApplicationInputSchema,
  listApplications,
  toPublicApplication,
  updateJobApplicationEmailStatuses,
  type ApplicationFilters,
} from '@/lib/applications'
import { deliverApplicationEmails, type ApplicationEmailResult } from '@/lib/email'
import {
  deleteStoredResume,
  inspectResumeFile,
  isFileValue,
  MAX_RESUME_BYTES,
  sanitizeFileName,
  saveResumeFile,
} from '@/lib/resumes'
import type { ApplicationStatus, JobApplication } from '@/lib/application-constants'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const introductionSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  interest: z.string().trim().max(80).optional().default(''),
  portfolio: z.union([z.literal(''), z.string().url().max(500)]).optional().default(''),
  message: z.string().trim().min(20).max(3000),
  website: z.string().max(200).optional().default(''),
})

export async function GET(request: Request) {
  const session = await getHrSession()
  if (!session) {
    return NextResponse.json({ error: 'HR authentication is required.' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const filters: ApplicationFilters = {}

  const positionParam = searchParams.get('positionId')
  if (positionParam && positionParam !== 'all') {
    const positionId = parsePositiveId(positionParam)
    if (!positionId) {
      return NextResponse.json({ error: 'Select a valid position filter.' }, { status: 400 })
    }
    filters.positionId = positionId
  }

  const statusParam = searchParams.get('status')
  if (statusParam && statusParam !== 'all') {
    if (!applicationStatuses.includes(statusParam as ApplicationStatus)) {
      return NextResponse.json({ error: 'Select a valid status filter.' }, { status: 400 })
    }
    filters.status = statusParam as ApplicationStatus
  }

  const search = (searchParams.get('search') || '').trim()
  if (search) {
    if (search.length > 120) {
      return NextResponse.json({ error: 'Search term is too long.' }, { status: 400 })
    }
    filters.search = search
  }

  try {
    const [records, counts] = await Promise.all([listApplications(filters), getJobApplicationCounts()])
    return NextResponse.json({
      applications: records.map(toPublicApplication),
      counts,
    })
  } catch (error) {
    console.error('[adverai] Unable to load applications:', error instanceof Error ? error.message : error)
    return NextResponse.json(
      { error: 'Applications could not be loaded right now. Check the MySQL connection and try again.' },
      { status: 503 },
    )
  }
}

export async function POST(request: Request) {
  const contentType = (request.headers.get('content-type') || '').toLowerCase()
  if (contentType.startsWith('multipart/form-data')) {
    return handleJobApplication(request)
  }
  return handleIntroduction(request)
}

function formText(formData: FormData, key: string) {
  const value = formData.get(key)
  return typeof value === 'string' ? value : ''
}

async function handleJobApplication(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'This request could not be verified.' }, { status: 403 })
  }

  const contentLength = Number(request.headers.get('content-length') || 0)
  if (contentLength > MAX_RESUME_BYTES + 2 * 1024 * 1024) {
    return NextResponse.json({ error: 'Your resume must be 5 MB or smaller.' }, { status: 413 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Please check the application details and try again.' }, { status: 400 })
  }

  if (formText(formData, 'website').trim()) {
    return NextResponse.json(
      { success: true, applicationId: null, hrEmailSent: false, candidateEmailSent: false },
      { status: 201 },
    )
  }

  const parsed = jobApplicationInputSchema.safeParse({
    positionId: formText(formData, 'positionId'),
    fullName: formText(formData, 'fullName'),
    email: formText(formData, 'email'),
    phoneNumber: formText(formData, 'phoneNumber'),
    linkedinUrl: formText(formData, 'linkedinUrl'),
    totalExperience: formText(formData, 'totalExperience'),
    currentLocation: formText(formData, 'currentLocation'),
    expectedSalary: formText(formData, 'expectedSalary'),
    noticePeriod: formText(formData, 'noticePeriod'),
    additionalMessage: formText(formData, 'additionalMessage'),
  })

  if (!parsed.success) {
    return NextResponse.json({ error: firstApplicationValidationMessage(parsed.error) }, { status: 400 })
  }

  const resumeValue = formData.get('resume')
  if (!isFileValue(resumeValue)) {
    return NextResponse.json({ error: 'Please attach your resume as a PDF or DOCX file.' }, { status: 400 })
  }

  const inspected = await inspectResumeFile(resumeValue)
  if (!inspected.ok) {
    return NextResponse.json(
      { error: inspected.error, code: inspected.code },
      { status: inspected.code === 'TOO_LARGE' ? 413 : 400 },
    )
  }

  const input = parsed.data

  let position
  try {
    position = await getPositionById(input.positionId)
  } catch (error) {
    console.error('[adverai] Unable to load position for application:', error instanceof Error ? error.message : error)
    return NextResponse.json(
      { error: 'We could not save your application right now because the database is unavailable. Please try again shortly.' },
      { status: 503 },
    )
  }

  if (!position) {
    return NextResponse.json({ error: 'This job position could not be found.' }, { status: 404 })
  }
  if (position.status !== 'Open') {
    return NextResponse.json(
      { error: 'This position is closed and is no longer accepting applications.' },
      { status: 409 },
    )
  }

  try {
    if (await isDuplicateApplication(input.positionId, input.email)) {
      return NextResponse.json(
        { error: 'You have already applied for this position using this email address.' },
        { status: 409 },
      )
    }
  } catch (error) {
    console.error('[adverai] Unable to check for duplicate application:', error instanceof Error ? error.message : error)
    return NextResponse.json(
      { error: 'We could not save your application right now because the database is unavailable. Please try again shortly.' },
      { status: 503 },
    )
  }

  let stored: { relativePath: string }
  try {
    stored = await saveResumeFile(inspected.buffer, inspected.extension)
  } catch (error) {
    console.error('[adverai] Unable to store resume:', error instanceof Error ? error.message : error)
    return NextResponse.json(
      { error: 'Your resume could not be saved right now. Please try again.' },
      { status: 500 },
    )
  }

  let applicationId: number
  try {
    applicationId = await createJobApplication(input, {
      resumeFileName: sanitizeFileName(resumeValue.name, inspected.extension),
      resumeFilePath: stored.relativePath,
    })
  } catch (error) {
    await deleteStoredResume(stored.relativePath).catch(() => undefined)
    if (isDuplicateEntryError(error)) {
      return NextResponse.json(
        { error: 'You have already applied for this position using this email address.' },
        { status: 409 },
      )
    }
    console.error('[adverai] Unable to save application:', error instanceof Error ? error.message : error)
    return NextResponse.json(
      { error: 'We could not save your application right now. Please try again shortly.' },
      { status: 503 },
    )
  }

  let application: JobApplication | null = null
  try {
    application = await getJobApplicationById(applicationId)
  } catch (error) {
    console.error('[adverai] Application saved but could not be reloaded:', error instanceof Error ? error.message : error)
  }

  let emailResult: ApplicationEmailResult = { hr: 'failed', candidate: 'failed' }
  if (application) {
    try {
      emailResult = await deliverApplicationEmails(application, {
        buffer: inspected.buffer,
        fileName: application.resumeFileName,
      })
      await updateJobApplicationEmailStatuses(applicationId, {
        hrEmailStatus: emailResult.hr,
        candidateEmailStatus: emailResult.candidate,
      })
    } catch (error) {
      console.error('[adverai] Application saved but email handling failed:', error instanceof Error ? error.message : error)
    }
  }

  return NextResponse.json(
    {
      success: true,
      applicationId,
      hrEmailSent: emailResult.hr === 'sent',
      candidateEmailSent: emailResult.candidate === 'sent',
    },
    { status: 201 },
  )
}

async function handleIntroduction(request: Request) {
  const contentLength = Number(request.headers.get('content-length') || 0)
  if (contentLength > 16_000) {
    return NextResponse.json({ error: 'Your message is too large. Please shorten it and try again.' }, { status: 413 })
  }

  let input: unknown
  try {
    const body = await request.text()
    if (Buffer.byteLength(body, 'utf8') > 16_000) {
      return NextResponse.json({ error: 'Your message is too large. Please shorten it and try again.' }, { status: 413 })
    }
    input = JSON.parse(body)
  } catch {
    return NextResponse.json({ error: 'Please check the information and try again.' }, { status: 400 })
  }

  const parsed = introductionSchema.safeParse(input)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please check the required fields and try again.' }, { status: 400 })
  }
  if (parsed.data.website) return NextResponse.json({ success: true })

  try {
    await ensureDatabaseSchema()
    const pool = getMysqlPool()
    await pool.execute<ResultSetHeader>(
      `INSERT INTO careers_applications (name, email, interest, portfolio_url, message)
       VALUES (?, ?, ?, ?, ?)`,
      [
        parsed.data.name,
        parsed.data.email,
        parsed.data.interest,
        parsed.data.portfolio || null,
        parsed.data.message,
      ],
    )
  } catch {
    return NextResponse.json({ error: 'We could not save your introduction right now. Please try again later.' }, { status: 503 })
  }

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM, CAREERS_EMAIL } = process.env
  const port = Number(SMTP_PORT)
  if (SMTP_HOST && SMTP_PORT && SMTP_USER && SMTP_PASSWORD && SMTP_FROM && CAREERS_EMAIL && Number.isInteger(port) && port > 0 && port <= 65535) {
    try {
      const transporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port,
        secure: port === 465,
        auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 8000,
      })

      await transporter.sendMail({
        from: SMTP_FROM,
        to: CAREERS_EMAIL,
        replyTo: parsed.data.email,
        subject: `Careers introduction — ${parsed.data.name}`,
        text: [
          `Name: ${parsed.data.name}`,
          `Email: ${parsed.data.email}`,
          `Area of interest: ${parsed.data.interest || 'Not specified'}`,
          `Portfolio: ${parsed.data.portfolio || 'Not provided'}`,
          '',
          parsed.data.message,
        ].join('\n'),
      })
    } catch {
      console.warn('[careers] Submission saved, but email notification could not be delivered.')
    }
  }

  return NextResponse.json({ success: true })
}
