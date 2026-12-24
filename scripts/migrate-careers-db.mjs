import nextEnv from '@next/env'
import { randomBytes, scryptSync } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import mysql from 'mysql2/promise'

const { loadEnvConfig } = nextEnv
loadEnvConfig(process.cwd(), true)

const host = process.env.DB_HOST?.trim() || 'localhost'
const port = Number(process.env.DB_PORT || 3306)
const user = process.env.DB_USER?.trim() || 'root'
const database = process.env.DB_NAME?.trim() || 'adverai_db'
const password = process.env.DB_PASSWORD ?? ''

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('DB_PORT is invalid.')
}

const isLocal = ['localhost', '127.0.0.1', '::1'].includes(host)
const connection = await mysql.createConnection({
  host,
  port,
  user,
  password,
  database,
  // MySQL 8 defaults to caching_sha2_password, which needs the server's RSA key when TLS is off.
  // Localhost is a trusted loopback link, so allow the key exchange there; remote hosts must use DB_SSL.
  allowPublicKeyRetrieval: isLocal,
  ssl: !isLocal && process.env.DB_SSL === 'true' ? { rejectUnauthorized: true } : undefined,
  connectTimeout: 8000,
  timezone: 'Z',
})

try {
  for (const fileName of [
    'careers-applications.sql',
    'job-positions.sql',
    'hr-sessions.sql',
    'hr-users.sql',
    'job-applications.sql',
  ]) {
    const sql = await readFile(path.join(process.cwd(), 'data', fileName), 'utf8')
    await connection.query(sql)
    console.log(`Applied data/${fileName}`)
  }

  const hrEmail = process.env.HR_EMAIL?.trim().toLowerCase()
  const hrPassword = process.env.HR_PASSWORD
  const [hrCountRows] = await connection.query('SELECT COUNT(*) AS total FROM hr_users')
  if (Number(hrCountRows[0]?.total) === 0 && hrEmail && hrPassword) {
    const salt = randomBytes(16).toString('hex')
    const hash = scryptSync(hrPassword, salt, 64).toString('hex')
    await connection.execute('INSERT INTO hr_users (email, password_hash) VALUES (?, ?)', [
      hrEmail,
      `scrypt$${salt}$${hash}`,
    ])
    console.log(`Seeded HR login for ${hrEmail} in hr_users`)
  }

  console.log('Adverai database tables are ready.')
} finally {
  await connection.end()
}
