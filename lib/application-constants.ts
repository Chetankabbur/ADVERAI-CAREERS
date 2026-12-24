export const applicationStatuses = [
  'Pending',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
] as const

export type ApplicationStatus = (typeof applicationStatuses)[number]

export const emailDeliveryStatuses = ['pending', 'sent', 'failed'] as const

export type EmailDeliveryStatus = (typeof emailDeliveryStatuses)[number]

export type JobApplication = {
  id: number
  positionId: number
  positionTitle: string
  department: string
  jobLocation: string
  fullName: string
  email: string
  phoneNumber: string
  linkedinUrl: string | null
  totalExperience: string
  currentLocation: string
  expectedSalary: string | null
  noticePeriod: string | null
  additionalMessage: string | null
  resumeFileName: string
  applicationStatus: ApplicationStatus
  hrEmailStatus: EmailDeliveryStatus
  candidateEmailStatus: EmailDeliveryStatus
  createdAt: string
  updatedAt: string
}

export type ApplicationCounts = Record<number, number>
