import type { RowDataPacket } from 'mysql2'
import { ensureDatabaseSchema, getMysqlPool } from '@/lib/mysql'
import { hashPassword, verifyPassword } from '@/lib/hr/password'

declare global {
  var adveraiHrSeedPromise: Promise<void> | undefined
}

export type HrCredentialResult =
  | { ok: true; email: string }
  | { ok: false; reason: 'unconfigured' | 'invalid' }

type HrUserRow = RowDataPacket & {
  email: string
  password_hash: string
}

type CountRow = RowDataPacket & { total: number }

async function seedHrUserFromEnv() {
  if (!globalThis.adveraiHrSeedPromise) {
    globalThis.adveraiHrSeedPromise = (async () => {
      const [rows] = await getMysqlPool().query<CountRow[]>('SELECT COUNT(*) AS total FROM hr_users')
      if (Number(rows[0]?.total) > 0) return

      const email = process.env.HR_EMAIL?.trim().toLowerCase()
      const password = process.env.HR_PASSWORD
      if (!email || !password) return

      await getMysqlPool().execute('INSERT IGNORE INTO hr_users (email, password_hash) VALUES (?, ?)', [
        email,
        hashPassword(password),
      ])
    })().catch((error) => {
      globalThis.adveraiHrSeedPromise = undefined
      throw error
    })
  }
  return globalThis.adveraiHrSeedPromise
}

export async function verifyHrCredentials(email: string, password: string): Promise<HrCredentialResult> {
  await ensureDatabaseSchema()
  await seedHrUserFromEnv()

  const normalizedEmail = email.trim().toLowerCase()
  const [rows] = await getMysqlPool().query<HrUserRow[]>(
    'SELECT email, password_hash FROM hr_users WHERE email = ? LIMIT 1',
    [normalizedEmail],
  )
  const user = rows[0]

  if (!user) {
    const [counts] = await getMysqlPool().query<CountRow[]>('SELECT COUNT(*) AS total FROM hr_users')
    return { ok: false, reason: Number(counts[0]?.total) > 0 ? 'invalid' : 'unconfigured' }
  }

  if (!verifyPassword(password, user.password_hash)) {
    return { ok: false, reason: 'invalid' }
  }

  return { ok: true, email: user.email }
}
