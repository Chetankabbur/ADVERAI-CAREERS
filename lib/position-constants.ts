export const positionStatuses = ['Open', 'Closed'] as const
export const employmentTypes = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Freelance'] as const

export type PositionStatus = (typeof positionStatuses)[number]
export type EmploymentType = (typeof employmentTypes)[number]

export type Position = {
  id: number
  jobTitle: string
  department: string
  jobDescription: string
  requiredSkills: string
  experienceRequired: string
  employmentType: EmploymentType
  jobLocation: string
  salaryRange: string
  numberOfOpenings: number
  status: PositionStatus
  createdAt: string
  updatedAt: string
}
