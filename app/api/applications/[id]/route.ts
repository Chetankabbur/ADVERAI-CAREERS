import { NextResponse } from 'next/server'
import { getHrSession } from '@/lib/hr/session'
import { parsePositiveId } from '@/lib/http'
import { getJobApplicationById } from '@/lib/applications'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function GET(_request: Request, { params }: RouteContext) {
  const session = await getHrSession()
  if (!session) {
    return NextResponse.json({ error: 'HR authentication is required.' }, { status: 401 })
  }

  const id = parsePositiveId((await params).id)
  if (!id) {
    return NextResponse.json({ error: 'The application ID is invalid.' }, { status: 400 })
  }

  try {
    const application = await getJobApplicationById(id)
    if (!application) {
      return NextResponse.json({ error: 'Application not found.' }, { status: 404 })
    }
    return NextResponse.json({ application })
  } catch (error) {
    console.error('[adverai] Unable to load application:', error instanceof Error ? error.message : error)
    return NextResponse.json(
      { error: 'The application could not be loaded right now. Check the MySQL connection and try again.' },
      { status: 503 },
    )
  }
}
