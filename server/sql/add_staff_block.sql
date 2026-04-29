-- Add staff_block column to users table for staff block assignment
ALTER TABLE users ADD COLUMN staff_block VARCHAR(50) NULL AFTER specialty;
