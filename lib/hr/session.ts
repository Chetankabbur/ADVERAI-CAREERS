import { createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import type { ResultSetHeader, RowDataPacket } from 'mysql2'
import { ensureDatabaseSchema, getMysqlPool } from '@/lib/mysql'

export const HR_SESSION_COOKIE = 'adverai_hr_session'
const SESSION_TTL_SECONDS = 60 * 60 * 12

type SessionRow = RowDataPacket & {
  email: string
  expires_at: Date
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export async function createHrSession(email: string, { secure = process.env.NODE_ENV === 'production' } = {}) {
  await ensureDatabaseSchema()
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000)

  await getMysqlPool().execute<ResultSetHeader>(
    'INSERT INTO hr_sessions (token_hash, hr_email, expires_at) VALUES (?, ?, ?)',
    [hashToken(token), email.toLowerCase(), expiresAt],
  )
  await getMysqlPool().query('DELETE FROM hr_sessions WHERE expires_at <= UTC_TIMESTAMP(3)')

  const cookieStore = await cookies()
  cookieStore.set(HR_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: secure ? 'none' : 'lax',
    secure,
    path: '/',
    expires: expiresAt,
  })
}

export async function getHrSession() {
  try {
    await ensureDatabaseSchema()
    const token = (await cookies()).get(HR_SESSION_COOKIE)?.value
    if (!token) return null

    const [rows] = await getMysqlPool().query<SessionRow[]>(
      `SELECT hr_email AS email, expires_at
       FROM hr_sessions
       WHERE token_hash = ? AND expires_at > UTC_TIMESTAMP(3)
       LIMIT 1`,
      [hashToken(token)],
    )

    const row = rows[0]
    if (!row) return null
    return { email: row.email, expiresAt: new Date(row.expires_at).toISOString() }
  } catch (error) {
    console.error('[adverai] Unable to load HR session:', error instanceof Error ? error.message : error)
    return null
  }
}

export async function destroyHrSession() {
  const cookieStore = await cookies()
  const token = cookieStore.get(HR_SESSION_COOKIE)?.value

  try {
    if (token) {
      await ensureDatabaseSchema()
      await getMysqlPool().execute<ResultSetHeader>('DELETE FROM hr_sessions WHERE token_hash = ?', [
        hashToken(token),
      ])
    }
  } finally {
    cookieStore.delete(HR_SESSION_COOKIE)
  }
}

export function isSameOriginRequest(request: Request) {
  const origin = request.headers.get('origin')
  if (!origin) return true

  // Reverse proxies such as the v0 preview gateway can rewrite Host to the internal upstream,
  // so trust the browser's own same-origin signal before falling back to host comparison.
  if (request.headers.get('sec-fetch-site') === 'same-origin') return true

  let originHost: string
  try {
    originHost = new URL(origin).host.toLowerCase()
  } catch {
    return false
  }

  const candidates = new Set<string>()
  const forwardedHost = request.headers.get('x-forwarded-host')
  if (forwardedHost) {
    for (const part of forwardedHost.split(',')) {
      const host = part.trim().toLowerCase()
      if (host) candidates.add(host)
    }
  }
  const host = request.headers.get('host')?.trim().toLowerCase()
  if (host) candidates.add(host)

  return candidates.has(originHost)
}
