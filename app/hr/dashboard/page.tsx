import { redirect } from 'next/navigation'
import { HrDashboard } from '@/components/hr/hr-dashboard'
import { getHrSession } from '@/lib/hr/session'
import { listPositions } from '@/lib/positions'
import type { Position } from '@/lib/position-constants'
import type { ApplicationCounts, JobApplication } from '@/lib/application-constants'
import { getJobApplicationCounts, listApplications, toPublicApplication } from '@/lib/applications'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'HR Dashboard — Adverai',
  description: 'Manage Adverai job positions, applications, and hiring details.',
}

export default async function HrDashboardPage() {
  const session = await getHrSession()
  if (!session) redirect('/hr/login')

  let initialPositions: Position[] = []
  let initialError: string | null = null

  try {
    initialPositions = await listPositions()
  } catch (error) {
    console.error('[adverai] Unable to load positions for HR dashboard:', error instanceof Error ? error.message : error)
    initialError = 'Positions could not be loaded right now. Check the MySQL connection and try again.'
  }

  let initialApplications: JobApplication[] = []
  let initialApplicationCounts: ApplicationCounts = {}
  let initialApplicationsError: string | null = null

  try {
    const [records, counts] = await Promise.all([listApplications(), getJobApplicationCounts()])
    initialApplications = records.map(toPublicApplication)
    initialApplicationCounts = counts
  } catch (error) {
    console.error('[adverai] Unable to load applications for HR dashboard:', error instanceof Error ? error.message : error)
    initialApplicationsError = 'Applications could not be loaded right now. Check the MySQL connection and try again.'
  }

  return (
    <HrDashboard
      hrEmail={session.email}
      initialPositions={initialPositions}
      initialError={initialError}
      initialApplications={initialApplications}
      initialApplicationCounts={initialApplicationCounts}
      initialApplicationsError={initialApplicationsError}
    />
  )
}
