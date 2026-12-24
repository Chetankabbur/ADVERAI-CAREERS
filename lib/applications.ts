import { z } from 'zod'
import type { ResultSetHeader, RowDataPacket } from 'mysql2'
import { ensureDatabaseSchema, getMysqlPool } from '@/lib/mysql'
import {
  applicationStatuses,
  type ApplicationCounts,
  type ApplicationStatus,
  type EmailDeliveryStatus,
  type JobApplication,
} from '@/lib/application-constants'

const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required.`).max(max, `${label} is too long.`)

const optionalText = (label: string, max: number) =>
  z.string().trim().max(max, `${label} is too long.`).optional().default('')

const phoneNumberSchema = z
  .string()
  .trim()
  .min(1, 'Phone number is required.')
  .max(40, 'Phone number is too long.')
  .refine((value) => /^[+\d][\d\s().-]*$/.test(value), 'Enter a valid phone number.')
  .refine((value) => {
    const digits = value.replace(/\D/g, '')
    return digits.length >= 7 && digits.length <= 15
  }, 'Enter a valid phone number.')

export const jobApplicationInputSchema = z.object({
  positionId: z.coerce
    .number({ message: 'Select a job position.' })
    .int('Select a valid job position.')
    .positive('Select a valid job position.'),
  fullName: requiredText('Full name', 160),
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required.')
    .max(254, 'Email address is too long.')
    .email('Enter a valid email address.')
    .transform((value) => value.toLowerCase()),
  phoneNumber: phoneNumberSchema,
  linkedinUrl: z
    .union([
      z.literal(''),
      z.string().trim().url('Enter a valid LinkedIn profile URL.').max(500, 'LinkedIn profile URL is too long.'),
    ])
    .optional()
    .default(''),
  totalExperience: requiredText('Total experience', 80),
  currentLocation: requiredText('Current location', 160),
  expectedSalary: optionalText('Expected salary', 120),
  noticePeriod: optionalText('Notice period', 120),
  additionalMessage: optionalText('Additional message', 5000),
  website: z.string().max(200).optional().default(''),
})

export type JobApplicationInput = z.infer<typeof jobApplicationInputSchema>

type ApplicationRow = RowDataPacket & {
  id: number
  position_id: number
  position_title: string
  department: string
  job_location: string
  full_name: string
  email: string
  phone_number: string
  linkedin_url: string | null
  total_experience: string
  current_location: string
  expected_salary: string | null
  notice_period: string | null
  additional_message: string | null
  resume_file_name: string
  resume_file_path: string
  application_status: ApplicationStatus
  hr_email_status: EmailDeliveryStatus
  candidate_email_status: EmailDeliveryStatus
  created_at: Date | string
  updated_at: Date | string
}

export type JobApplicationRecord = JobApplication & {
  resumeFilePath: string
}

const applicationSelect = `
  SELECT a.id, a.position_id, p.job_title AS position_title, p.department, p.job_location,
         a.full_name, a.email, a.phone_number, a.linkedin_url, a.total_experience, a.current_location,
         a.expected_salary, a.notice_period, a.additional_message, a.resume_file_name, a.resume_file_path,
         a.application_status, a.hr_email_status, a.candidate_email_status, a.created_at, a.updated_at
  FROM job_applications a
  INNER JOIN job_positions p ON p.id = a.position_id
`

function toIsoDate(value: Date | string) {
  return new Date(value).toISOString()
}

function toRecord(row: ApplicationRow): JobApplicationRecord {
  return {
    id: Number(row.id),
    positionId: Number(row.position_id),
    positionTitle: row.position_title,
    department: row.department,
    jobLocation: row.job_location,
    fullName: row.full_name,
    email: row.email,
    phoneNumber: row.phone_number,
    linkedinUrl: row.linkedin_url,
    totalExperience: row.total_experience,
    currentLocation: row.current_location,
    expectedSalary: row.expected_salary,
    noticePeriod: row.notice_period,
    additionalMessage: row.additional_message,
    resumeFileName: row.resume_file_name,
    resumeFilePath: row.resume_file_path,
    applicationStatus: row.application_status,
    hrEmailStatus: row.hr_email_status,
    candidateEmailStatus: row.candidate_email_status,
    createdAt: toIsoDate(row.created_at),
    updatedAt: toIsoDate(row.updated_at),
  }
}

export function toPublicApplication(record: JobApplicationRecord): JobApplication {
  const application: JobApplication & { resumeFilePath?: string } = { ...record }
  delete application.resumeFilePath
  return application
}

function escapeLikeTerm(value: string) {
  return value.replace(/[\\%_]/g, '\\$&')
}

export type ApplicationFilters = {
  positionId?: number
  status?: ApplicationStatus
  search?: string
}

export async function listApplications(filters: ApplicationFilters = {}) {
  await ensureDatabaseSchema()
  const conditions: string[] = []
  const params: Array<string | number> = []

  if (filters.positionId) {
    conditions.push('a.position_id = ?')
    params.push(filters.positionId)
  }
  if (filters.status) {
    conditions.push('a.application_status = ?')
    params.push(filters.status)
  }
  if (filters.search) {
    const like = `%${escapeLikeTerm(filters.search)}%`
    conditions.push('(a.full_name LIKE ? OR a.email LIKE ?)')
    params.push(like, like)
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const [rows] = await getMysqlPool().execute<ApplicationRow[]>(
    `${applicationSelect} ${where} ORDER BY a.created_at DESC, a.id DESC LIMIT 500`,
    params,
  )
  return rows.map(toRecord)
}

export async function getJobApplicationCounts(): Promise<ApplicationCounts> {
  await ensureDatabaseSchema()
  const [rows] = await getMysqlPool().query<Array<RowDataPacket & { position_id: number; total: number }>>(
    'SELECT position_id, COUNT(*) AS total FROM job_applications GROUP BY position_id',
  )
  const counts: ApplicationCounts = {}
  for (const row of rows) counts[Number(row.position_id)] = Number(row.total)
  return counts
}

export async function getJobApplicationById(id: number) {
  const record = await getJobApplicationRecordById(id)
  return record ? toPublicApplication(record) : null
}

export async function getJobApplicationRecordById(id: number) {
  await ensureDatabaseSchema()
  const [rows] = await getMysqlPool().execute<ApplicationRow[]>(
    `${applicationSelect} WHERE a.id = ? LIMIT 1`,
    [id],
  )
  return rows[0] ? toRecord(rows[0]) : null
}

export async function isDuplicateApplication(positionId: number, email: string) {
  await ensureDatabaseSchema()
  const [rows] = await getMysqlPool().execute<Array<RowDataPacket & { id: number }>>(
    'SELECT id FROM job_applications WHERE position_id = ? AND email = ? LIMIT 1',
    [positionId, email],
  )
  return Boolean(rows[0])
}

export async function createJobApplication(
  input: JobApplicationInput,
  resume: { resumeFileName: string; resumeFilePath: string },
) {
  await ensureDatabaseSchema()
  const [result] = await getMysqlPool().execute<ResultSetHeader>(
    `INSERT INTO job_applications
      (position_id, full_name, email, phone_number, linkedin_url, total_experience, current_location,
       expected_salary, notice_period, additional_message, resume_file_name, resume_file_path)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.positionId,
      input.fullName,
      input.email,
      input.phoneNumber,
      input.linkedinUrl || null,
      input.totalExperience,
      input.currentLocation,
      input.expectedSalary || null,
      input.noticePeriod || null,
      input.additionalMessage || null,
      resume.resumeFileName,
      resume.resumeFilePath,
    ],
  )
  return Number(result.insertId)
}

export async function updateJobApplicationStatus(id: number, status: ApplicationStatus) {
  await ensureDatabaseSchema()
  await getMysqlPool().execute<ResultSetHeader>(
    'UPDATE job_applications SET application_status = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?',
    [status, id],
  )
  return getJobApplicationById(id)
}

export async function updateJobApplicationEmailStatuses(
  id: number,
  statuses: { hrEmailStatus?: EmailDeliveryStatus; candidateEmailStatus?: EmailDeliveryStatus },
) {
  await ensureDatabaseSchema()
  const assignments: string[] = []
  const params: Array<string | number> = []

  if (statuses.hrEmailStatus) {
    assignments.push('hr_email_status = ?')
    params.push(statuses.hrEmailStatus)
  }
  if (statuses.candidateEmailStatus) {
    assignments.push('candidate_email_status = ?')
    params.push(statuses.candidateEmailStatus)
  }
  if (!assignments.length) return

  params.push(id)
  await getMysqlPool().execute<ResultSetHeader>(
    `UPDATE job_applications SET ${assignments.join(', ')}, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?`,
    params,
  )
}

export async function retryApplicationEmailStatus(
  id: number,
  statuses: { hrEmailStatus?: EmailDeliveryStatus; candidateEmailStatus?: EmailDeliveryStatus },
) {
  await updateJobApplicationEmailStatuses(id, statuses)
  return getJobApplicationById(id)
}

export function getDatabaseErrorCode(error: unknown) {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: unknown }).code
    if (typeof code === 'string') return code
  }
  return null
}

export function isDuplicateEntryError(error: unknown) {
  return getDatabaseErrorCode(error) === 'ER_DUP_ENTRY'
}

export function firstApplicationValidationMessage(error: z.ZodError) {
  return error.issues[0]?.message || 'Please check the required fields and try again.'
}

export { applicationStatuses }
