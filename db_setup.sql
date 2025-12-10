CREATE DATABASE bn_app;

\c bn_app;

-- 1. EXTENSION AND ENUM
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Define the ENUM type for feeding slot
CREATE TYPE feed_slot AS ENUM ('MORNING', 'EVENING');

-- Define the ENUM type for pregnancy status
CREATE TYPE preg_status AS ENUM ('INSEMINATED', 'CONFIRMED', 'CALVED', 'FAILED');

--- 2. CORE ENTITY TABLES (Owners, Doctors, Licenses)

CREATE TABLE IF NOT EXISTS "owners" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "full_name" VARCHAR(255) NOT NULL,
    "phone_number" VARCHAR(15) UNIQUE NOT NULL, -- Added UNIQUE constraint
    "dob" DATE,
    "sex" VARCHAR(15),
    "language_pref" VARCHAR(2) NOT NULL DEFAULT 'en',
    -- Use GEOGRAPHY for accurate distance calculations
    "location" GEOGRAPHY(Point, 4326), 
    "total_cattles" INTEGER NOT NULL DEFAULT 0,
    "in_milk" INTEGER NOT NULL DEFAULT 0,
    "village" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "doctors" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "full_name" VARCHAR(255) NOT NULL,
    "phone_number" VARCHAR(15) UNIQUE,
    "dob" DATE,
    "sex" VARCHAR(15),
    -- TRUE if licensed as a Veterinary Practitioner
    "is_vp" BOOLEAN NOT NULL DEFAULT FALSE, 
    -- TRUE if licensed as an Artificial Inseminator
    "is_ai" BOOLEAN NOT NULL DEFAULT FALSE, 
    "rating" DECIMAL(2,1) NOT NULL DEFAULT 0.0,
    "language_pref" VARCHAR(2) NOT NULL DEFAULT 'en',
    "location" GEOGRAPHY(Point, 4326),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN "doctors"."is_vp" IS 'Boolean flag: TRUE if the doctor is a Veterinary Practitioner.';
COMMENT ON COLUMN "doctors"."is_ai" IS 'Boolean flag: TRUE if the doctor is an Artificial Inseminator.';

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
    -- Values are restricted to 'VP', 'AI', or 'VP_AI'
    "type" VARCHAR(5) NOT NULL,
    "doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE CASCADE 
);

COMMENT ON COLUMN "doctors_licenses"."verification_status" IS 'Restricted values: PENDING, VERIFIED, REJECTED.';
COMMENT ON COLUMN "doctors_licenses"."type" IS 'Restricted values: VP (Vet Practitioner), AI (Artificial Inseminator), or VP_AI (Both).';

CREATE TABLE IF NOT EXISTS "cattles" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "owner_id" UUID NOT NULL REFERENCES "owners"("id") ON DELETE CASCADE, 
    "tag_id" TEXT NOT NULL UNIQUE,
    "age" INTEGER,
    "sex" VARCHAR(15),
    "breed" VARCHAR(100), 
    "in_milk" BOOLEAN NOT NULL DEFAULT FALSE,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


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
    -- Example values: 'Vaccination', 'Injury', 'Fever', 'Routine Check'
    "treatment_type" VARCHAR(100),
    "consultation_date" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON COLUMN "med_logs"."treatment_type" IS 'Example values: Vaccination, Injury, Fever, Routine Check.';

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