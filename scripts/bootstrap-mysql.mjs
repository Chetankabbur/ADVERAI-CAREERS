import nextEnv from '@next/env'
import mysql from 'mysql2/promise'

nextEnv.loadEnvConfig(process.cwd(), true)

const socketPath = process.env.MYSQL_SOCKET || '/vercel/share/mysql-data/mysql.sock'
const password = process.env.DB_PASSWORD ?? ''
const database = process.env.DB_NAME?.trim() || 'adverai_db'

async function canConnect({ useSocket, withPassword }) {
  try {
    const connection = await mysql.createConnection({
      ...(useSocket ? { socketPath } : { host: process.env.DB_HOST?.trim() || '127.0.0.1', port: Number(process.env.DB_PORT || 3306) }),
      user: process.env.DB_USER?.trim() || 'root',
      password: withPassword ? password : '',
      database: useSocket ? undefined : database,
      connectTimeout: 4000,
    })
    await connection.end()
    return true
  } catch {
    return false
  }
}

if (await canConnect({ useSocket: false, withPassword: true })) {
  console.log('[bootstrap-mysql] Database and root credentials already configured.')
  process.exit(0)
}

const connection = await mysql.createConnection({ socketPath, user: 'root' })
try {
  if (password) {
    const escaped = connection.escape(password)
    for (const host of ['localhost', '127.0.0.1', '::1']) {
      await connection.query(`ALTER USER 'root'@'${host}' IDENTIFIED BY ${escaped}`)
    }
  }
  await connection.query(
    `CREATE DATABASE IF NOT EXISTS ${mysql.escapeId(database)} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  )
  await connection.query('FLUSH PRIVILEGES')
  console.log(`[bootstrap-mysql] Configured root credentials and database ${database}.`)
} finally {
  await connection.end()
}
