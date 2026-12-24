import { NextResponse } from 'next/server'
import { getHrSession, isSameOriginRequest } from '@/lib/hr/session'
import { readJsonBody } from '@/lib/http'
import {
  deletePosition,
  firstValidationMessage,
  getPositionById,
  positionInputSchema,
  updatePosition,
} from '@/lib/positions'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type RouteContext = {
  params: Promise<{ id: string }>
}

function parsePositionId(value: string) {
  if (!/^[1-9]\d*$/.test(value)) return null
  const id = Number(value)
  return Number.isSafeInteger(id) ? id : null
}

function invalidIdResponse() {
  return NextResponse.json({ error: 'The position ID is invalid.' }, { status: 400 })
}

export async function GET(_request: Request, { params }: RouteContext) {
  const id = parsePositionId((await params).id)
  if (!id) return invalidIdResponse()

  const session = await getHrSession()

  try {
    const position = await getPositionById(id, { openOnly: !session })
    if (!position) {
      return NextResponse.json({ error: 'Position not found.' }, { status: 404 })
    }
    return NextResponse.json({ position })
  } catch (error) {
    console.error('[adverai] Unable to load position:', error instanceof Error ? error.message : error)
    return NextResponse.json(
      { error: 'The position could not be loaded right now. Check the MySQL connection and try again.' },
      { status: 503 },
    )
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'This request could not be verified.' }, { status: 403 })
  }

  const session = await getHrSession()
  if (!session) {
    return NextResponse.json({ error: 'HR authentication is required.' }, { status: 401 })
  }

  const id = parsePositionId((await params).id)
  if (!id) return invalidIdResponse()

  const body = await readJsonBody(request)
  if ('error' in body) return body.error

  const parsed = positionInputSchema.safeParse(body.data)
  if (!parsed.success) {
    return NextResponse.json({ error: firstValidationMessage(parsed.error) }, { status: 400 })
  }

  try {
    const position = await updatePosition(id, parsed.data)
    if (!position) {
      return NextResponse.json({ error: 'Position not found.' }, { status: 404 })
    }
    return NextResponse.json({ position })
  } catch (error) {
    console.error('[adverai] Unable to update position:', error instanceof Error ? error.message : error)
    return NextResponse.json(
      { error: 'The position could not be updated. Check the MySQL connection and try again.' },
      { status: 503 },
    )
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'This request could not be verified.' }, { status: 403 })
  }

  const session = await getHrSession()
  if (!session) {
    return NextResponse.json({ error: 'HR authentication is required.' }, { status: 401 })
  }

  const id = parsePositionId((await params).id)
  if (!id) return invalidIdResponse()

  try {
    const deleted = await deletePosition(id)
    if (!deleted) {
      return NextResponse.json({ error: 'Position not found.' }, { status: 404 })
    }
    return NextResponse.json({ success: true })
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? (error as { code?: string }).code : undefined
    if (code === 'ER_ROW_IS_REFERENCED_2' || code === 'ER_ROW_IS_REFERENCED') {
      return NextResponse.json(
        {
          error:
            'This position has applications and cannot be deleted. Set its status to Closed instead to stop accepting new applications.',
        },
        { status: 409 },
      )
    }
    console.error('[adverai] Unable to delete position:', error instanceof Error ? error.message : error)
    return NextResponse.json(
      { error: 'The position could not be deleted. Check the MySQL connection and try again.' },
      { status: 503 },
    )
  }
}
