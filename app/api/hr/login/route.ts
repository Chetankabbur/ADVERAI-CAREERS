import { NextResponse } from 'next/server'
import { z } from 'zod'
import { verifyHrCredentials } from '@/lib/hr/auth'
import { createHrSession, isSameOriginRequest } from '@/lib/hr/session'
import { readJsonBody } from '@/lib/http'

export const runtime = 'nodejs'

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').max(254),
  password: z.string().min(1, 'Enter your password.').max(256),
})

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'This request could not be verified.' }, { status: 403 })
  }

  const body = await readJsonBody(request, 8_000)
  if ('error' in body) return body.error

  const parsed = loginSchema.safeParse(body.data)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Enter your email and password.' },
      { status: 400 },
    )
  }

  let credentials: Awaited<ReturnType<typeof verifyHrCredentials>>
  try {
    credentials = await verifyHrCredentials(parsed.data.email, parsed.data.password)
  } catch (error) {
    console.error('[adverai] Unable to verify HR credentials:', error instanceof Error ? error.message : error)
    return NextResponse.json(
      { error: 'HR login is temporarily unavailable. Check the MySQL connection and try again.' },
      { status: 503 },
    )
  }

  if (!credentials.ok) {
    if (credentials.reason === 'unconfigured') {
      return NextResponse.json(
        { error: 'HR login is not configured. Add the HR account to the hr_users table.' },
        { status: 503 },
      )
    }
    return NextResponse.json({ error: 'Invalid email or password. Please try again.' }, { status: 401 })
  }

  try {
    const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim()
    const secure = forwardedProto === 'https' || request.url.startsWith('https://')
    await createHrSession(credentials.email, { secure })
  } catch (error) {
    console.error('[adverai] Unable to create HR session:', error instanceof Error ? error.message : error)
    return NextResponse.json(
      { error: 'HR login is temporarily unavailable. Check the MySQL connection and try again.' },
      { status: 503 },
    )
  }

  return NextResponse.json({ success: true })
}
