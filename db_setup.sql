-- CREATE DATABASE bn_app;

-- \c bn_app;


CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Define the ENUM type for feeding slot
CREATE TYPE slot AS ENUM ('MORNING', 'EVENING');

-- Define the ENUM type for pregnancy status
CREATE TYPE preg_status AS ENUM ('INSEMINATED', 'CONFIRMED', 'CALVED', 'FAILED');

CREATE TYPE service_event AS ENUM ('ARTIFICIAL_INSEMINATION', 'MED_CONSULT', 'VACCINATION');

CREATE TYPE doctor_types AS ENUM ('AIT', 'VP', 'VD');

CREATE TYPE doctor_license_status AS ENUM ('VERIFIED', 'PENDING', 'REJECTED');

CREATE TYPE cattle_type AS ENUM ('COW', 'BUFFALO', 'BULL');

CREATE TYPE appointment_status AS ENUM ('PENDING', 'ACCEPTED', 'NEGOTIATING', 'CONFIRMED', 'COMPLETED', 'REJECTED', 'CANCELLED');

CREATE TYPE appointment_type AS ENUM ('GEN_MED', 'VACCINATION', 'PREGNANCY', 'TBD');


--- 2. CORE ENTITY TABLES (Admins, Owners, Doctors, Licenses)

CREATE TABLE IF NOT EXISTS "admins" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "email" VARCHAR(255) UNIQUE NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "full_name" VARCHAR(255),
    "dob" DATE,
    "sex" VARCHAR(15),
    "address" TEXT,
    "last_login" TIMESTAMPTZ,
    "last_logout" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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
    "address" TEXT NOT NULL,
    "aadhar" VARCHAR(12) NOT NULL,
    "facebook_id" TEXT,
    "instagram_id" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_owners_full_name_trgm ON owners USING gin (full_name gin_trgm_ops);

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
    "rating_sum" INTEGER NOT NULL DEFAULT 0,
    "rating_count" INTEGER NOT NULL DEFAULT 0,
    "completed_appointments_count" INTEGER NOT NULL DEFAULT 0,
    "fees_schedule" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "language_pref" VARCHAR(2) NOT NULL DEFAULT 'en',
    "location" GEOGRAPHY(Point, 4326),
    "address" VARCHAR(255) NOT NULL,
    "aadhar" VARCHAR(12) NOT NULL,
    "facebook_id" TEXT,
    "instagram_id" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE "doctors"
ADD COLUMN "search_vector_name" "tsvector";

UPDATE "doctors"
SET "search_vector_name" =
    "to_tsvector"('english', coalesce("full_name", ''));

CREATE OR REPLACE FUNCTION doctors_search_vector_name_update()
RETURNS trigger AS $$
BEGIN
  NEW.search_vector_name :=
    to_tsvector('english', coalesce(NEW.full_name, ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER doctors_search_vector_name_trigger
BEFORE INSERT OR UPDATE ON doctors
FOR EACH ROW
EXECUTE FUNCTION doctors_search_vector_name_update();

CREATE INDEX idx_doctors_search_vector_name
ON doctors
USING GIN (search_vector_name);

CREATE INDEX IF NOT EXISTS idx_doctors_full_name_trgm ON doctors USING gin (full_name gin_trgm_ops);


CREATE INDEX doctors_location_gix ON doctors USING GIST (location);

CREATE TABLE IF NOT EXISTS "owners_mobile_numbers" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "mobile_number" VARCHAR(15) UNIQUE NOT NULL,
    "firebase_uuid" TEXT NOT NULL UNIQUE,
    "owner_id" UUID NOT NULL REFERENCES "owners"("id") ON DELETE CASCADE,
    "is_primary" BOOLEAN DEFAULT false
); 

CREATE TABLE IF NOT EXISTS "doctors_mobile_numbers" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "mobile_number" VARCHAR(15) UNIQUE NOT NULL,
    "firebase_uuid" TEXT NOT NULL UNIQUE,
    "doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE CASCADE,
    "is_primary" BOOLEAN DEFAULT false
); 

CREATE TABLE IF NOT EXISTS "doctors_email_numbers" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(), 
    "email_id" VARCHAR(255) UNIQUE NOT NULL,
    "firebase_uuid" TEXT NOT NULL UNIQUE,
    "doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "owners_email_numbers" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(), 
    "email_id" VARCHAR(255) UNIQUE NOT NULL,
    "firebase_uuid" TEXT NOT NULL UNIQUE,
    "owner_id" UUID NOT NULL REFERENCES "owners"("id") ON DELETE CASCADE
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
    "name" VARCHAR(255),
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

-- CREATE TABLE IF NOT EXISTS "feeding_logs" (
--     "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
--     "cattle_id" UUID NOT NULL REFERENCES "cattles"("id") ON DELETE CASCADE, 
--     "log_date" DATE NOT NULL,
--     -- Uses slot ENUM (MORNING, EVENING)
--     "slot" slot NOT NULL, 
--     "green_fodder_kg" DECIMAL(5,2) NOT NULL DEFAULT 0.0,
--     "dry_fodder_kg" DECIMAL(5,2) NOT NULL DEFAULT 0.0,
--     "concentrates_g" DECIMAL(5,2) NOT NULL DEFAULT 0.0, 
--     "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
-- );

CREATE TABLE IF NOT EXISTS "nutrients" (
    "id" SERIAL PRIMARY KEY,
    "name" VARCHAR(50) UNIQUE NOT NULL
);

-- Filling the above table with nutrients decided in the diet till now.
INSERT INTO "nutrients" ("name")
VALUES ('Fibre');
INSERT INTO "nutrients" ("name")
VALUES ('Energy & Consumption');
INSERT INTO "nutrients" ("name")
VALUES ('Protein');
INSERT INTO "nutrients" ("name")
VALUES ('Other Essentials');
INSERT INTO "nutrients" ("name")
VALUES ('Cattle Feed');

CREATE TABLE IF NOT EXISTS "feed_categories" (
    "id" BIGSERIAL PRIMARY KEY,
    "nutrient_id" BIGINT REFERENCES "nutrients"("id") ON DELETE RESTRICT,
    "name" VARCHAR(50) NOT NULL
);

-- Filling the feed_categories with the categories planned till now
INSERT INTO "feed_categories" ("nutrient_id", "name")
VALUES ('1', 'Grass');
INSERT INTO "feed_categories" ("nutrient_id", "name")
VALUES ('1', 'Hay');
INSERT INTO "feed_categories" ("nutrient_id", "name")
VALUES ('1', 'Straw');
INSERT INTO "feed_categories" ("nutrient_id", "name")
VALUES ('1', 'Silage');

INSERT INTO "feed_categories" ("nutrient_id", "name")
VALUES ('2', 'Grains');
INSERT INTO "feed_categories" ("nutrient_id", "name")
VALUES ('2', 'Maize');
INSERT INTO "feed_categories" ("nutrient_id", "name")
VALUES ('2', 'Sorghum');

INSERT INTO "feed_categories" ("nutrient_id", "name")
VALUES ('3', 'Soybean');
INSERT INTO "feed_categories" ("nutrient_id", "name")
VALUES ('3', 'Groundnut Cake');
INSERT INTO "feed_categories" ("nutrient_id", "name")
VALUES ('3', 'Rice Bran');
INSERT INTO "feed_categories" ("nutrient_id", "name")
VALUES ('3', 'Molasses');

INSERT INTO "feed_categories" ("nutrient_id", "name")
VALUES ('4', 'Water');
INSERT INTO "feed_categories" ("nutrient_id", "name")
VALUES ('4', 'Minerals Concentrate');

INSERT INTO "feed_categories" ("nutrient_id", "name")
VALUES ('5', 'Cattle Feed');

CREATE TABLE IF NOT EXISTS "feeding_logs" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "cattle_id" UUID NOT NULL REFERENCES "cattles"("id") ON DELETE CASCADE,
    "feed_category_id" BIGINT NOT NULL REFERENCES "feed_categories"("id") ON DELETE RESTRICT,
    "quantity_g" INTEGER NOT NULL DEFAULT 0,
    "time_of_day" slot NOT NULL,
    "log_date" DATE NOT NULL DEFAULT NOW(),
    UNIQUE ("cattle_id", "feed_category_id", "time_of_day", "log_date")
);

CREATE TABLE IF NOT EXISTS "diet_plans" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "owner_id" UUID NOT NULL REFERENCES "owners"("id") ON DELETE CASCADE,
    "name" VARCHAR(50) NOT NULL DEFAULT 'Unnamed',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "diet_constituents" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "diet_plan_id" UUID NOT NULL REFERENCES "diet_plans"("id") ON DELETE CASCADE,
    "feed_category_id" BIGINT NOT NULL REFERENCES "feed_categories"("id") ON DELETE RESTRICT,
    "quantity_g" INTEGER NOT NULL DEFAULT 0
);

COMMENT ON COLUMN "feeding_logs"."time_of_day" IS 'Restricted values from slot ENUM: MORNING, EVENING.';

-- Index for fast daily lookups
CREATE INDEX "idx_feeding_cattle" ON "feeding_logs" ("log_date" DESC, "cattle_id");

CREATE TABLE IF NOT EXISTS "milk_extraction_logs" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "cattle_id" UUID NOT NULL REFERENCES "cattles"("id") ON DELETE CASCADE,
    "quantity_ml" INTEGER NOT NULL,
    "time_of_day" slot NOT NULL,
    "log_date" DATE NOT NULL DEFAULT NOW(),

    UNIQUE ("cattle_id", "time_of_day", "log_date") 
);

CREATE INDEX "idx_milk_extraction_logs" ON "milk_extraction_logs" ("log_date" DESC, "cattle_id");

CREATE TABLE IF NOT EXISTS "doctors_appointments" (
    "id" UUID PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
    "doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE RESTRICT,
    "owner_id" UUID NOT NULL REFERENCES "owners"("id") ON DELETE RESTRICT,
    -- "appointment_type" appointment_type DEFAULT 'TBD',
    "description_text" TEXT,
    "status" appointment_status DEFAULT 'PENDING',
    "contact_shared" BOOLEAN NOT NULL DEFAULT false,

    -- proposal system
    "proposed_time" TIMESTAMPTZ,
    "proposed_fees" INTEGER,
    "proposed_by" VARCHAR(10) CHECK ("proposed_by" IN ('OWNER', 'DOCTOR')),

    -- confirmation flags
    "confirmed_by_owner" BOOLEAN NOT NULL DEFAULT false,
    "confirmed_by_doctor" BOOLEAN NOT NULL DEFAULT false,

    -- final confirmed values
    "final_time" TIMESTAMPTZ,
    "final_fees" INTEGER,

    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "cattles_in_appointments" (
    "id" UUID PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
    "cattle_id" UUID NOT NULL REFERENCES "cattles"("id") ON DELETE CASCADE,
    "appointment_id" UUID NOT NULL REFERENCES "doctors_appointments"("id") ON DELETE CASCADE,
    "created_at" DATE NOT NULL DEFAULT NOW(),

    UNIQUE("cattle_id", "appointment_id")
);

CREATE TABLE IF NOT EXISTS appointment_types_mapping (
    id UUID PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
    appointment_id UUID NOT NULL REFERENCES doctors_appointments(id) ON DELETE CASCADE,
    appointment_type appointment_type NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(appointment_id, appointment_type)
);

CREATE INDEX idx_doctors_appointments_mapping ON appointment_types_mapping
(appointment_type);

CREATE INDEX idx_appointments_doctor_status
ON doctors_appointments (doctor_id, status);

CREATE INDEX idx_appointments_owner
ON doctors_appointments (owner_id);

CREATE INDEX idx_appointments_status
ON doctors_appointments (status);

CREATE INDEX idx_appointments_owner_status
ON doctors_appointments (owner_id, status);

CREATE TABLE IF NOT EXISTS "med_logs" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "cattle_id" UUID NOT NULL REFERENCES "cattles"("id") ON DELETE CASCADE, 
    "doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE RESTRICT, 
    "appointment_id" UUID NOT NULL REFERENCES "doctors_appointments"("id") ON DELETE RESTRICT,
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
    "appointment_id" UUID NOT NULL REFERENCES "doctors_appointments"("id") ON DELETE RESTRICT,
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
    "appointment_id" UUID NOT NULL REFERENCES "doctors_appointments"("id") ON DELETE RESTRICT,
    "vaccine_name" VARCHAR(255) NOT NULL,
    "vaccination_cert" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW() 
);

CREATE TABLE IF NOT EXISTS "doctors_ratings" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE CASCADE,
    "owner_id" UUID REFERENCES "owners"("id") ON DELETE SET NULL,
    "service_event" service_event NOT NULL, 
    "comment" VARCHAR(255),
    "rating" SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "appointment_id" UUID REFERENCES "doctors_appointments"("id") ON DELETE CASCADE,

    UNIQUE("appointment_id")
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

CREATE TABLE IF NOT EXISTS "doctors_specifications" (
    "id" BIGSERIAL PRIMARY KEY,
    "specification" VARCHAR(255) UNIQUE NOT NULL
);

INSERT INTO "doctors_specifications" ("specification") VALUES 
('General Veterinary Practice'),
('Field & On-Site Veterinary Treatment'),
('Artificial Insemination [AI]'),
('Pregnancy Diagnosis [PD]'),
('Estrus / Heat Detection'),
('Surgery'),
('Infertility Treatment'),
('Thawing'),
('Mastitis Diagnosis & Treatment'),
('Cattle Feed & Nutrition Planning'),
('Fracture & Orthopaedic Care'),
('Livestock Health Certification'),
('Insurance Health Verification');

CREATE TABLE IF NOT EXISTS "doctors_specifications_mapping" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "specification_id" BIGINT NOT NULL REFERENCES "doctors_specifications"("id") ON DELETE CASCADE,
    "doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE CASCADE, 

    UNIQUE("specification_id", "doctor_id")
);

CREATE INDEX "idx_doctors_specifications_mapping" ON "doctors_specifications_mapping" ("doctor_id", "specification_id");

CREATE TABLE IF NOT EXISTS "favorite_doctors" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE CASCADE,
    "owner_id" UUID NOT NULL REFERENCES "owners"("id") ON DELETE CASCADE,

    UNIQUE("doctor_id", "owner_id")
);

CREATE INDEX "idx_favorite_doctors" ON "favorite_doctors" ("owner_id", "doctor_id");

CREATE TABLE IF NOT EXISTS "device_tokens" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "user_type" VARCHAR(10) NOT NULL CHECK (user_type IN ('OWNER', 'DOCTOR')),
    "user_id" UUID NOT NULL,
    "fcm_token" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE(user_type, user_id, fcm_token)
);

CREATE TABLE IF NOT EXISTS "notifications" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "body" TEXT NOT NULL,
    "user_type" VARCHAR(12) NOT NULL CHECK ("user_type" IN ('OWNER', 'DOCTOR')),
    "user_id" UUID NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT FALSE,
    "type" VARCHAR(50),
    "data" JSONB, 
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "idx_notifications" ON "notifications"("user_type", "user_id", "created_at" DESC);
CREATE INDEX idx_notifications_unread 
ON notifications(user_type, user_id) 
WHERE read = FALSE;

CREATE UNIQUE INDEX unique_primary_owner_phone ON owners_mobile_numbers (owner_id) WHERE is_primary = true;
CREATE UNIQUE INDEX unique_primary_doctor_phone ON doctors_mobile_numbers (doctor_id) WHERE is_primary = true;

-- GIST Spatial index on doctors location for nearby searches
CREATE INDEX IF NOT EXISTS idx_doctors_location_gist ON doctors USING GIST (location);

-- Trigram GIN indexes for fuzzy search on cattle details
CREATE INDEX IF NOT EXISTS idx_cattles_name_trgm ON cattles USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_cattles_tag_id_trgm ON cattles USING gin (tag_id gin_trgm_ops);

-- Composite indexes for daily/weekly analytics logs
CREATE INDEX IF NOT EXISTS idx_feeding_logs_cattle_date ON feeding_logs (cattle_id, log_date DESC);
CREATE INDEX IF NOT EXISTS idx_milk_extraction_logs_cattle_date ON milk_extraction_logs (cattle_id, log_date DESC);

-- B-Tree indexes for foreign keys in frequently loaded listings
CREATE INDEX IF NOT EXISTS idx_doctors_appointments_doctor ON doctors_appointments (doctor_id);
CREATE INDEX IF NOT EXISTS idx_cattles_owner ON cattles (owner_id);

