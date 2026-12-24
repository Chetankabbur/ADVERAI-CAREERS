import { NextResponse } from 'next/server'
import { getHrSession, isSameOriginRequest } from '@/lib/hr/session'
import { readJsonBody } from '@/lib/http'
import { createPosition, firstValidationMessage, listPositions, positionInputSchema } from '@/lib/positions'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const session = await getHrSession()

  try {
    const positions = await listPositions({ openOnly: !session })
    return NextResponse.json({ positions })
  } catch (error) {
    console.error('[adverai] Unable to load positions:', error instanceof Error ? error.message : error)
    return NextResponse.json(
      { error: 'Positions could not be loaded right now. Check the MySQL connection and try again.' },
      { status: 503 },
    )
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'This request could not be verified.' }, { status: 403 })
  }

  const session = await getHrSession()
  if (!session) {
    return NextResponse.json({ error: 'HR authentication is required.' }, { status: 401 })
  }

  const body = await readJsonBody(request)
  if ('error' in body) return body.error

  const parsed = positionInputSchema.safeParse(body.data)
  if (!parsed.success) {
    return NextResponse.json({ error: firstValidationMessage(parsed.error) }, { status: 400 })
  }

  try {
    const position = await createPosition(parsed.data)
    if (!position) {
      return NextResponse.json({ error: 'The position was saved but could not be reloaded.' }, { status: 500 })
    }
    return NextResponse.json({ position }, { status: 201 })
  } catch (error) {
    console.error('[adverai] Unable to create position:', error instanceof Error ? error.message : error)
    return NextResponse.json(
      { error: 'The position could not be saved. Check the MySQL connection and try again.' },
      { status: 503 },
    )
  }
}
