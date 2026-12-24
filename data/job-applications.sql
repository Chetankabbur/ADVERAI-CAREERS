CREATE TABLE IF NOT EXISTS job_applications (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
