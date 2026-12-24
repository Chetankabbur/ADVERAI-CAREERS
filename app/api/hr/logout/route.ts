import { NextResponse } from 'next/server'
import { destroyHrSession, isSameOriginRequest } from '@/lib/hr/session'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'This request could not be verified.' }, { status: 403 })
  }

  try {
    await destroyHrSession()
  } catch (error) {
    console.error('[adverai] Unable to clear HR session:', error instanceof Error ? error.message : error)
  }

  return NextResponse.json({ success: true })
}
