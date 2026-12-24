import { z } from 'zod'
import type { ResultSetHeader, RowDataPacket } from 'mysql2'
import { ensureDatabaseSchema, getMysqlPool } from '@/lib/mysql'
import {
  employmentTypes,
  positionStatuses,
  type EmploymentType,
  type Position,
  type PositionStatus,
} from '@/lib/position-constants'

export { employmentTypes, positionStatuses, type EmploymentType, type Position, type PositionStatus } from '@/lib/position-constants'

const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required.`).max(max, `${label} is too long.`)

export const positionInputSchema = z.object({
  jobTitle: requiredText('Job title', 160),
  department: requiredText('Department', 120),
  jobDescription: z
    .string()
    .trim()
    .min(20, 'Job description must be at least 20 characters.')
    .max(10000, 'Job description is too long.'),
  requiredSkills: requiredText('Required skills', 2000),
  experienceRequired: requiredText('Experience required', 80),
  employmentType: z.enum(employmentTypes, { message: 'Select a valid employment type.' }),
  jobLocation: requiredText('Job location', 160),
  salaryRange: requiredText('Salary range', 120),
  numberOfOpenings: z.coerce
    .number({ message: 'Number of openings must be a number.' })
    .int('Number of openings must be a whole number.')
    .min(1, 'Number of openings must be at least 1.')
    .max(999, 'Number of openings cannot exceed 999.'),
  status: z.enum(positionStatuses, { message: 'Select a valid position status.' }),
})

export type PositionInput = z.infer<typeof positionInputSchema>

type PositionRow = RowDataPacket & {
  id: number
  job_title: string
  department: string
  job_description: string
  required_skills: string
  experience_required: string
  employment_type: EmploymentType
  job_location: string
  salary_range: string
  number_of_openings: number
  status: PositionStatus
  created_at: Date | string
  updated_at: Date | string
}

const positionColumns = `id, job_title, department, job_description, required_skills, experience_required,
  employment_type, job_location, salary_range, number_of_openings, status, created_at, updated_at`

function toIsoDate(value: Date | string) {
  return new Date(value).toISOString()
}

function toPosition(row: PositionRow): Position {
  return {
    id: Number(row.id),
    jobTitle: row.job_title,
    department: row.department,
    jobDescription: row.job_description,
    requiredSkills: row.required_skills,
    experienceRequired: row.experience_required,
    employmentType: row.employment_type,
    jobLocation: row.job_location,
    salaryRange: row.salary_range,
    numberOfOpenings: Number(row.number_of_openings),
    status: row.status,
    createdAt: toIsoDate(row.created_at),
    updatedAt: toIsoDate(row.updated_at),
  }
}

export async function listPositions({ openOnly = false }: { openOnly?: boolean } = {}) {
  await ensureDatabaseSchema()
  const query = openOnly
    ? `SELECT ${positionColumns} FROM job_positions WHERE status = 'Open' ORDER BY created_at DESC, id DESC`
    : `SELECT ${positionColumns} FROM job_positions ORDER BY created_at DESC, id DESC`
  const [rows] = await getMysqlPool().query<PositionRow[]>(query)
  return rows.map(toPosition)
}

export async function getPositionById(id: number, { openOnly = false }: { openOnly?: boolean } = {}) {
  await ensureDatabaseSchema()
  const [rows] = await getMysqlPool().query<PositionRow[]>(
    `SELECT ${positionColumns} FROM job_positions WHERE id = ?${openOnly ? ` AND status = 'Open'` : ''} LIMIT 1`,
    [id],
  )
  return rows[0] ? toPosition(rows[0]) : null
}

export async function createPosition(input: PositionInput) {
  await ensureDatabaseSchema()
  const [result] = await getMysqlPool().execute<ResultSetHeader>(
    `INSERT INTO job_positions
      (job_title, department, job_description, required_skills, experience_required,
       employment_type, job_location, salary_range, number_of_openings, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.jobTitle,
      input.department,
      input.jobDescription,
      input.requiredSkills,
      input.experienceRequired,
      input.employmentType,
      input.jobLocation,
      input.salaryRange,
      input.numberOfOpenings,
      input.status,
    ],
  )
  return getPositionById(Number(result.insertId))
}

export async function updatePosition(id: number, input: PositionInput) {
  await ensureDatabaseSchema()
  await getMysqlPool().execute<ResultSetHeader>(
    `UPDATE job_positions
     SET job_title = ?, department = ?, job_description = ?, required_skills = ?,
         experience_required = ?, employment_type = ?, job_location = ?, salary_range = ?,
         number_of_openings = ?, status = ?, updated_at = CURRENT_TIMESTAMP(3)
     WHERE id = ?`,
    [
      input.jobTitle,
      input.department,
      input.jobDescription,
      input.requiredSkills,
      input.experienceRequired,
      input.employmentType,
      input.jobLocation,
      input.salaryRange,
      input.numberOfOpenings,
      input.status,
      id,
    ],
  )
  return getPositionById(id)
}

export async function deletePosition(id: number) {
  await ensureDatabaseSchema()
  const [result] = await getMysqlPool().execute<ResultSetHeader>('DELETE FROM job_positions WHERE id = ?', [id])
  return result.affectedRows > 0
}

export function firstValidationMessage(error: z.ZodError) {
  return error.issues[0]?.message || 'Please check the required fields and try again.'
}
