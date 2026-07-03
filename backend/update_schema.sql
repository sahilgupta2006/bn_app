-- Add is_primary if it doesn't exist (user might have added it already, this is safe)
ALTER TABLE owners_mobile_numbers ADD COLUMN IF NOT EXISTS is_primary BOOLEAN DEFAULT false;
ALTER TABLE doctors_mobile_numbers ADD COLUMN IF NOT EXISTS is_primary BOOLEAN DEFAULT false;

-- We need to ensure EXACTLY one phone number is primary per user.
-- First, reset all to false to avoid constraint violation during update.
UPDATE owners_mobile_numbers SET is_primary = false;
UPDATE doctors_mobile_numbers SET is_primary = false;

-- For each owner, set one phone number to primary (e.g. the one added first / min ctid)
UPDATE owners_mobile_numbers omn
SET is_primary = true
WHERE ctid = (
    SELECT ctid
    FROM owners_mobile_numbers
    WHERE owner_id = omn.owner_id
    ORDER BY mobile_number
    LIMIT 1
);

-- For each doctor, set one phone number to primary
UPDATE doctors_mobile_numbers dmn
SET is_primary = true
WHERE ctid = (
    SELECT ctid
    FROM doctors_mobile_numbers
    WHERE doctor_id = dmn.doctor_id
    ORDER BY mobile_number
    LIMIT 1
);

-- Now that exactly one is primary per user, add the unique indexes!
-- A partial unique index ensures only ONE row per owner_id can have is_primary = true
DROP INDEX IF EXISTS unique_primary_owner_phone;
CREATE UNIQUE INDEX unique_primary_owner_phone ON owners_mobile_numbers(owner_id) WHERE is_primary = true;

DROP INDEX IF EXISTS unique_primary_doctor_phone;
CREATE UNIQUE INDEX unique_primary_doctor_phone ON doctors_mobile_numbers(doctor_id) WHERE is_primary = true;
