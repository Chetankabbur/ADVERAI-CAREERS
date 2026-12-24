import mysql from 'mysql2/promise'
import type { Pool } from 'mysql2/promise'

declare global {
  var adveraiMysqlPool: Pool | undefined
  var adveraiSchemaPromise: Promise<void> | undefined
}

const schemaStatements = [
  `CREATE TABLE IF NOT EXISTS careers_applications (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL,
    interest VARCHAR(80) NOT NULL DEFAULT '',
    portfolio_url VARCHAR(500) NULL,
    message TEXT NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_careers_applications_created_at (created_at),
    KEY idx_careers_applications_email_created_at (email, created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS job_positions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    job_title VARCHAR(160) NOT NULL,
    department VARCHAR(120) NOT NULL,
    job_description TEXT NOT NULL,
    required_skills TEXT NOT NULL,
    experience_required VARCHAR(80) NOT NULL,
    employment_type VARCHAR(60) NOT NULL,
    job_location VARCHAR(160) NOT NULL,
    salary_range VARCHAR(120) NOT NULL,
    number_of_openings INT UNSIGNED NOT NULL,
    status ENUM('Open', 'Closed') NOT NULL DEFAULT 'Open',
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_job_positions_status_created_at (status, created_at),
    KEY idx_job_positions_department (department)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS hr_sessions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    token_hash CHAR(64) NOT NULL,
    hr_email VARCHAR(254) NOT NULL,
    expires_at DATETIME(3) NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_hr_sessions_token_hash (token_hash),
    KEY idx_hr_sessions_expires_at (expires_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS hr_users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    email VARCHAR(254) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_hr_users_email (email)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS job_applications (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    position_id BIGINT UNSIGNED NOT NULL,
    full_name VARCHAR(160) NOT NULL,
    email VARCHAR(254) NOT NULL,
    phone_number VARCHAR(40) NOT NULL,
    linkedin_url VARCHAR(500) NULL,
    total_experience VARCHAR(80) NOT NULL,
    current_location VARCHAR(160) NOT NULL,
    expected_salary VARCHAR(120) NULL,
    notice_period VARCHAR(120) NULL,
    additional_message TEXT NULL,
    resume_file_name VARCHAR(255) NOT NULL,
    resume_file_path VARCHAR(500) NOT NULL,
    application_status ENUM('Pending', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Selected', 'Rejected')
      NOT NULL DEFAULT 'Pending',
    hr_email_status ENUM('pending', 'sent', 'failed') NOT NULL DEFAULT 'pending',
    candidate_email_status ENUM('pending', 'sent', 'failed') NOT NULL DEFAULT 'pending',
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_job_applications_position_email (position_id, email),
    KEY idx_job_applications_status_created_at (application_status, created_at),
    KEY idx_job_applications_created_at (created_at),
    CONSTRAINT fk_job_applications_position
      FOREIGN KEY (position_id) REFERENCES job_positions (id)
      ON DELETE RESTRICT ON UPDATE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
]

function createPool() {
  const host = process.env.DB_HOST?.trim() || 'localhost'
  const database = process.env.DB_NAME?.trim() || 'adverai_db'
  const user = process.env.DB_USER?.trim() || 'root'
  const port = Number(process.env.DB_PORT || 3306)

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DB_PORT is invalid')
  }

  const isLocal = ['localhost', '127.0.0.1', '::1'].includes(host)

  return mysql.createPool({
    host,
    port,
    user,
    password: process.env.DB_PASSWORD ?? '',
    database,
    // MySQL 8 defaults to caching_sha2_password, which needs the server's RSA key when TLS is off.
    // Localhost is a trusted loopback link, so allow the key exchange there; remote hosts must use DB_SSL.
    allowPublicKeyRetrieval: isLocal,
    ssl: !isLocal && process.env.DB_SSL === 'true' ? { rejectUnauthorized: true } : undefined,
    waitForConnections: true,
    connectionLimit: 5,
    maxIdle: 2,
    idleTimeout: 60000,
    connectTimeout: 8000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    timezone: 'Z',
  })
}

export function getMysqlPool() {
  if (!globalThis.adveraiMysqlPool) {
    globalThis.adveraiMysqlPool = createPool()
  }
  return globalThis.adveraiMysqlPool
}

export function ensureDatabaseSchema() {
  if (!globalThis.adveraiSchemaPromise) {
    globalThis.adveraiSchemaPromise = (async () => {
      const connection = await getMysqlPool().getConnection()
      try {
        for (const statement of schemaStatements) {
          await connection.query(statement)
        }
      } finally {
        connection.release()
      }
    })().catch((error) => {
      globalThis.adveraiSchemaPromise = undefined
      throw error
    })
  }
  return globalThis.adveraiSchemaPromise
}
