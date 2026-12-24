import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getHrSession, isSameOriginRequest } from '@/lib/hr/session'
import { parsePositiveId, readJsonBody } from '@/lib/http'
import { applicationStatuses, updateJobApplicationStatus } from '@/lib/applications'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const statusSchema = z.object({
  status: z.enum(applicationStatuses, { message: 'Select a valid application status.' }),
})

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function PATCH(request: Request, { params }: RouteContext) {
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

  const body = await readJsonBody(request)
  if ('error' in body) return body.error

  const parsed = statusSchema.safeParse(body.data)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Select a valid application status.' },
      { status: 400 },
    )
  }

  try {
    const application = await updateJobApplicationStatus(id, parsed.data.status)
    if (!application) {
      return NextResponse.json({ error: 'Application not found.' }, { status: 404 })
    }
    return NextResponse.json({ application })
  } catch (error) {
    console.error('[adverai] Unable to update application status:', error instanceof Error ? error.message : error)
    return NextResponse.json(
      { error: 'The application status could not be updated. Check the MySQL connection and try again.' },
      { status: 503 },
    )
  }
}
