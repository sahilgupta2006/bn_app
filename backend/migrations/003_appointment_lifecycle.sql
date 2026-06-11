-- ============================================================
-- Migration 003: Appointment Lifecycle System
-- Adds NEGOTIATING, CONFIRMED, COMPLETED states and 
-- proposal/confirmation columns to doctors_appointments
-- ============================================================

-- 1. Extend the appointment_status ENUM with new values
--    (ALTER TYPE ... ADD VALUE cannot run inside a transaction on PG < 12,
--     but is safe on PG 12+ and is idempotent with IF NOT EXISTS)
ALTER TYPE appointment_status ADD VALUE IF NOT EXISTS 'NEGOTIATING';
ALTER TYPE appointment_status ADD VALUE IF NOT EXISTS 'CONFIRMED';
ALTER TYPE appointment_status ADD VALUE IF NOT EXISTS 'COMPLETED';

-- 2. Add new columns to doctors_appointments for the proposal/confirmation system
ALTER TABLE doctors_appointments
  ADD COLUMN IF NOT EXISTS contact_shared      BOOLEAN       NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS proposed_time        TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS proposed_location    TEXT,
  ADD COLUMN IF NOT EXISTS proposed_by          VARCHAR(10)   CHECK (proposed_by IN ('OWNER', 'DOCTOR')),
  ADD COLUMN IF NOT EXISTS confirmed_by_owner   BOOLEAN       NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS confirmed_by_doctor  BOOLEAN       NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS final_time           TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS final_location       TEXT;

-- 3. Add indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_appointments_status
  ON doctors_appointments (status);

CREATE INDEX IF NOT EXISTS idx_appointments_owner_status
  ON doctors_appointments (owner_id, status);
