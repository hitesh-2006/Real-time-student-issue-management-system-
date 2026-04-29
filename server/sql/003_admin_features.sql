-- Add phone and specialty to users table for staff
ALTER TABLE users
  ADD COLUMN phone VARCHAR(20) NULL AFTER college_email,
  ADD COLUMN specialty VARCHAR(100) NULL AFTER phone;

-- Categories table for configurable issue categories
CREATE TABLE IF NOT EXISTS categories (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_categories_name (name)
) ENGINE=InnoDB;

-- Hostels table for configurable hostels
CREATE TABLE IF NOT EXISTS hostels (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  blocks VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_hostels_name (name)
) ENGINE=InnoDB;

-- System settings table
CREATE TABLE IF NOT EXISTS system_settings (
  setting_key VARCHAR(100) NOT NULL,
  setting_value TEXT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB;

-- Insert default categories
INSERT INTO categories (name, description) VALUES
  ('Electrical', 'Electrical issues like wiring, switches, lights'),
  ('Plumbing', 'Water supply, drainage, leakage issues'),
  ('Carpentry', 'Furniture, doors, windows repairs'),
  ('Cleaning', 'Room/common area cleaning requests'),
  ('Internet', 'WiFi and network connectivity issues'),
  ('Security', 'Security concerns and access issues'),
  ('Maintenance', 'General maintenance requests'),
  ('Other', 'Other miscellaneous issues');

-- Insert default hostels
INSERT INTO hostels (name, blocks) VALUES
  ('Hostel A', 'A,B,C,D'),
  ('Hostel B', 'A,B,C'),
  ('Hostel C', 'A,B,C,D,E'),
  ('Girls Hostel', 'A,B');

-- Insert default system settings
INSERT INTO system_settings (setting_key, setting_value) VALUES
  ('email_notifications_enabled', 'true'),
  ('sms_notifications_enabled', 'false'),
  ('maintenance_mode', 'false'),
  ('max_photos_per_issue', '6');

-- Update existing staff users with specialties
UPDATE users SET specialty = 'General' WHERE role = 'staff' AND specialty IS NULL;
