CREATE DATABASE bn_app;

\c bn_app;

-- 1. EXTENSION AND ENUM
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Define the ENUM type for feeding slot
CREATE TYPE feed_slot AS ENUM ('MORNING', 'EVENING');

-- Define the ENUM type for pregnancy status
CREATE TYPE preg_status AS ENUM ('INSEMINATED', 'CONFIRMED', 'CALVED', 'FAILED');

CREATE TYPE service_event AS ENUM ('ARTIFICIAL_INSEMINATION', 'MED_CONSULT', 'VACCINATION');

CREATE TYPE doctor_types AS ENUM ('AIT', 'VP', 'VD');

CREATE TYPE doctor_license_status AS ENUM ('VERIFIED', 'PENDING', 'REJECTED');

CREATE TYPE cattle_type AS ENUM ('COW', 'BUFFALO', 'BULL');

--- 2. CORE ENTITY TABLES (Owners, Doctors, Licenses)

CREATE TABLE IF NOT EXISTS "owners" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "profile_photo" TEXT NOT NULL,
    "gstin" VARCHAR(15),  -- if this is null, then its an individual else this owner is actually a company
    "email" VARCHAR(255), 
    "full_name" VARCHAR(255) NOT NULL,
    "dob" DATE NOT NULL,
    "sex" VARCHAR(15) NOT NULL,
    "shown_on_map" BOOLEAN NOT NULL DEFAULT FALSE,
    "language_pref" VARCHAR(2) NOT NULL DEFAULT 'en',
    -- Use GEOGRAPHY for accurate distance calculations
    "location" GEOGRAPHY(Point, 4326) NOT NULL, 
    "total_cattles" INTEGER NOT NULL DEFAULT 0,
    "in_milk" INTEGER NOT NULL DEFAULT 0,
    "village" TEXT NOT NULL,
    "aadhar" VARCHAR(12) NOT NULL,
    "facebook_id" TEXT,
    "instagram_id" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "doctors" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "profile_photo" TEXT NOT NULL,
    "email" VARCHAR(255), 
    "full_name" VARCHAR(255) NOT NULL,
    "dob" DATE NOT NULL,
    "sex" VARCHAR(15) NOT NULL,
    -- TRUE if licensed as a Veterinary Doctor
    "is_vd" BOOLEAN NOT NULL DEFAULT FALSE, 
    -- TRUE if licensed as an Artificial Inseminator Technician
    "is_ait" BOOLEAN NOT NULL DEFAULT FALSE,
    -- TRUE if licenses as a Veterinary Professional 
    "is_vp" BOOLEAN NOT NULL DEFAULT FALSE,
    "reviewed" BOOLEAN NOT NULL DEFAULT FALSE,
    "reviewed_by" UUID,
    "rating" DECIMAL(2,1) NOT NULL DEFAULT 0.0,
    "language_pref" VARCHAR(2) NOT NULL DEFAULT 'en',
    "location" GEOGRAPHY(Point, 4326),
    "aadhar" VARCHAR(12) NOT NULL,
    "facebook_id" TEXT,
    "instagram_id" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "owners_mobile_numbers" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "mobile_number" VARCHAR(15) UNIQUE NOT NULL,
    "firebase_uuid" TEXT NOT NULL UNIQUE,
    "owner_id" UUID NOT NULL REFERENCES "owners"("id") ON DELETE CASCADE
); 

CREATE TABLE IF NOT EXISTS "doctors_mobile_numbers" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "mobile_number" VARCHAR(15) UNIQUE NOT NULL,
    "firebase_uuid" TEXT NOT NULL UNIQUE,
    "doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE CASCADE
); 

COMMENT ON COLUMN "doctors"."is_vp" IS 'Boolean flag: TRUE if the doctor is a Veterinary Professional.';
COMMENT ON COLUMN "doctors"."is_ait" IS 'Boolean flag: TRUE if the doctor is an Artificial Inseminator Technician.';
COMMENT ON COLUMN "doctors"."is_vd" IS 'Boolean flag: TRUE if the doctor is an Veterinary Doctor.';

-- Index for fast map search
CREATE INDEX "idx_doctor_location" ON "doctors" USING GIST ("location");

CREATE TABLE IF NOT EXISTS "doctors_licenses" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- The actual government-issued license number is used for integrity check
    "license_id" VARCHAR(255) NOT NULL UNIQUE, 
    "license_photo" TEXT, 
    -- Values are restricted to 'PENDING', 'VERIFIED', 'REJECTED'
    "verification_status" VARCHAR(20) NOT NULL DEFAULT 'PENDING', 
    "verified_by" UUID, -- UID of admin who verified it
    "verified_on" TIMESTAMPTZ,
    -- Values are restricted to 'VD', 'AIT', or 'VP'
    "type" doctor_types NOT NULL,
    "doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE CASCADE,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE("doctor_id", "type"),
    UNIQUE("license_id", "type")
);

COMMENT ON COLUMN "doctors_licenses"."verification_status" IS 'Restricted values: PENDING, VERIFIED, REJECTED.';
COMMENT ON COLUMN "doctors_licenses"."type" IS 'Restricted values: VP (Vet Professional), AI (Artificial Inseminator Technician), or VP (Veterinary Professional).';

CREATE TABLE IF NOT EXISTS "cattles" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "owner_id" UUID REFERENCES "owners"("id") ON DELETE SET NULL, 
    "photo" TEXT NOT NULL,
    "tag_id" TEXT NOT NULL UNIQUE,
    "type" cattle_type NOT NULL,
    "dob" DATE NOT NULL,  
    "sex" VARCHAR(15) NOT NULL,
    "breed" VARCHAR(100) NOT NULL, 
    "in_milk" BOOLEAN NOT NULL DEFAULT FALSE,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX "idx_cattle_type" ON "cattles" ("type");

--- 3. LOG TABLES (Children tables)

CREATE TABLE IF NOT EXISTS "feeding_logs" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "cattle_id" UUID NOT NULL REFERENCES "cattles"("id") ON DELETE CASCADE, 
    "log_date" DATE NOT NULL,
    -- Uses feed_slot ENUM (MORNING, EVENING)
    "feed_slot" feed_slot NOT NULL, 
    "green_fodder_kg" DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    "dry_fodder_kg" DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    "concentrates_g" DECIMAL(5,2) NOT NULL DEFAULT 0.0, 
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON COLUMN "feeding_logs"."feed_slot" IS 'Restricted values from feed_slot ENUM: MORNING, EVENING.';

-- Index for fast daily lookups
CREATE INDEX "idx_feeding_cattle" ON "feeding_logs" ("log_date" DESC, "cattle_id");

CREATE TABLE IF NOT EXISTS "med_logs" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "cattle_id" UUID NOT NULL REFERENCES "cattles"("id") ON DELETE CASCADE, 
    "doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE RESTRICT, 
    "symptoms" TEXT,
    "diagnosis" TEXT,
    "prescription_url" TEXT,
    -- Example values: 'Injury', 'Fever', 'Routine Check'
    "treatment_type" VARCHAR(100),
    "consultation_date" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON COLUMN "med_logs"."treatment_type" IS 'Example values: Injury, Fever, Routine Check.';

CREATE TABLE IF NOT EXISTS "preg_logs" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "cattle_id" UUID NOT NULL REFERENCES "cattles"("id") ON DELETE CASCADE, 
    "ai_tech_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE RESTRICT, 
    "bull_id" UUID NOT NULL REFERENCES "cattles"("id") ON DELETE RESTRICT,
    -- Uses preg_status ENUM (INSEMINATED, CONFIRMED, CALVED, FAILED)
    "status" preg_status NOT NULL, 
    "insemination_date" DATE,
    "pregnancy_check_date" DATE,
    "expected_calving_date" DATE,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN "preg_logs"."status" IS 'Restricted values from preg_status ENUM: INSEMINATED, CONFIRMED, CALVED, FAILED.';

CREATE TABLE IF NOT EXISTS "vaccination_logs" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "cattle_id" UUID NOT NULL REFERENCES "cattles"("id") ON DELETE CASCADE,
    "doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE RESTRICT,
    "vaccine_name" VARCHAR(255) NOT NULL,
    "vaccination_cert" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW() 
);

CREATE TABLE IF NOT EXISTS "doctor_ratings" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE CASCADE,
    "owner_id" UUID REFERENCES "owners"("id") ON DELETE SET NULL,
    "service_event" service_event NOT NULL, 
    "comment" VARCHAR(255),
    "rating" SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE("doctor_id", "owner_id", "service_event")
);

CREATE TABLE IF NOT EXISTS "doctors_qualifications" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE CASCADE,
    "proof_document" TEXT NOT NULL,
    "degree_qualification" VARCHAR(255) NOT NULL,
    "institution" VARCHAR(255) NOT NULL,
    "verification_status" doctor_license_status DEFAULT 'PENDING',
    "verified_by" UUID, -- uuid of the admin who verified.
    "verified_on" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE("doctor_id", "degree_qualification", "institution")
);

CREATE INDEX "idx_doctor_qualifications_doctor" ON "doctors_qualifications" ("doctor_id");
