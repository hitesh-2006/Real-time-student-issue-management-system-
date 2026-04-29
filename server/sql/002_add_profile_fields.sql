-- Add profile and settings fields to users table

ALTER TABLE users
  ADD COLUMN profile_photo VARCHAR(255) NULL AFTER role,
  ADD COLUMN full_name VARCHAR(100) NULL AFTER profile_photo,
  ADD COLUMN date_of_birth DATE NULL AFTER full_name,
  ADD COLUMN student_id VARCHAR(50) NULL AFTER date_of_birth,
  ADD COLUMN department VARCHAR(100) NULL AFTER student_id,
  ADD COLUMN year_semester VARCHAR(50) NULL AFTER department,
  ADD COLUMN hostel_block VARCHAR(100) NULL AFTER year_semester,
  ADD COLUMN college_email VARCHAR(150) NULL AFTER hostel_block,
  ADD COLUMN notify_email TINYINT(1) NOT NULL DEFAULT 1 AFTER college_email,
  ADD COLUMN theme ENUM('light', 'dark') NOT NULL DEFAULT 'light' AFTER notify_email;

-- Add index on student_id for lookups
ALTER TABLE users ADD INDEX idx_users_student_id (student_id);
