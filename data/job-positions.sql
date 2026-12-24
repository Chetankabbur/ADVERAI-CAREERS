CREATE TABLE IF NOT EXISTS job_positions (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
