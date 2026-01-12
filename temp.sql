-- 1. EXTENSION AND ENUMS
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE feed_slot AS ENUM ('MORNING', 'EVENING');
CREATE TYPE preg_status AS ENUM ('INSEMINATED', 'CONFIRMED', 'CALVED', 'FAILED');
CREATE TYPE service_event AS ENUM ('ARTIFICIAL_INSEMINATION', 'MED_CONSULT', 'VACCINATION');
CREATE TYPE doctor_types AS ENUM ('AIT', 'VP', 'VD');
CREATE TYPE doctor_license_status AS ENUM ('VERIFIED', 'PENDING', 'REJECTED');
CREATE TYPE cattle_type AS ENUM ('COW', 'BUFFALO', 'BULL');

-- 2. CORE ENTITY TABLES

CREATE TABLE IF NOT EXISTS owners (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_photo TEXT NOT NULL,
    gstin VARCHAR(15),
    email VARCHAR(255),
    full_name VARCHAR(255) NOT NULL,
    dob DATE NOT NULL,
    sex VARCHAR(15) NOT NULL,
    shown_on_map BOOLEAN NOT NULL DEFAULT FALSE,
    language_pref VARCHAR(2) NOT NULL DEFAULT 'en',

    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,

    total_cattles INTEGER NOT NULL DEFAULT 0,
    in_milk INTEGER NOT NULL DEFAULT 0,
    address TEXT NOT NULL,
    aadhar VARCHAR(12) NOT NULL,
    facebook_id TEXT,
    instagram_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS doctors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_photo TEXT NOT NULL,
    email VARCHAR(255),
    full_name VARCHAR(255) NOT NULL,
    dob DATE NOT NULL,
    sex VARCHAR(15) NOT NULL,

    is_vd BOOLEAN NOT NULL DEFAULT FALSE,
    is_ait BOOLEAN NOT NULL DEFAULT FALSE,
    is_vp BOOLEAN NOT NULL DEFAULT FALSE,

    reviewed BOOLEAN NOT NULL DEFAULT FALSE,
    reviewed_by UUID,
    rating DECIMAL(2,1) NOT NULL DEFAULT 0.0,
    language_pref VARCHAR(2) NOT NULL DEFAULT 'en',

    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,

    aadhar VARCHAR(12) NOT NULL,
    facebook_id TEXT,
    instagram_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS owners_mobile_numbers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mobile_number VARCHAR(15) UNIQUE NOT NULL,
    firebase_uuid TEXT NOT NULL UNIQUE,
    owner_id UUID NOT NULL REFERENCES owners(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS doctors_mobile_numbers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mobile_number VARCHAR(15) UNIQUE NOT NULL,
    firebase_uuid TEXT NOT NULL UNIQUE,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS doctors_licenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    license_id VARCHAR(255) NOT NULL UNIQUE,
    license_photo TEXT,
    verification_status doctor_license_status NOT NULL DEFAULT 'PENDING',
    verified_by UUID,
    verified_on TIMESTAMPTZ,
    type doctor_types NOT NULL,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (doctor_id, type),
    UNIQUE (license_id, type)
);

CREATE TABLE IF NOT EXISTS cattles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID REFERENCES owners(id) ON DELETE SET NULL,
    photo TEXT NOT NULL,
    tag_id TEXT NOT NULL UNIQUE,
    type cattle_type NOT NULL,
    dob DATE NOT NULL,
    sex VARCHAR(15) NOT NULL,
    breed VARCHAR(100) NOT NULL,
    in_milk BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_cattle_type ON cattles(type);

-- 3. LOG TABLES

CREATE TABLE IF NOT EXISTS feeding_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cattle_id UUID NOT NULL REFERENCES cattles(id) ON DELETE CASCADE,
    log_date DATE NOT NULL,
    feed_slot feed_slot NOT NULL,
    green_fodder_kg DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    dry_fodder_kg DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    concentrates_g DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_feeding_cattle ON feeding_logs(log_date DESC, cattle_id);

CREATE TABLE IF NOT EXISTS med_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cattle_id UUID NOT NULL REFERENCES cattles(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
    symptoms TEXT,
    diagnosis TEXT,
    prescription_url TEXT,
    treatment_type VARCHAR(100),
    consultation_date TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS preg_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cattle_id UUID NOT NULL REFERENCES cattles(id) ON DELETE CASCADE,
    ai_tech_id UUID NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
    bull_id UUID NOT NULL REFERENCES cattles(id) ON DELETE RESTRICT,
    status preg_status NOT NULL,
    insemination_date DATE,
    pregnancy_check_date DATE,
    expected_calving_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vaccination_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cattle_id UUID NOT NULL REFERENCES cattles(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
    vaccine_name VARCHAR(255) NOT NULL,
    vaccination_cert TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS doctor_ratings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    owner_id UUID REFERENCES owners(id) ON DELETE SET NULL,
    service_event service_event NOT NULL,
    comment VARCHAR(255),
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (doctor_id, owner_id, service_event)
);

CREATE TABLE IF NOT EXISTS doctors_qualifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    proof_document TEXT NOT NULL,
    degree_qualification VARCHAR(255) NOT NULL,
    institution VARCHAR(255) NOT NULL,
    verification_status doctor_license_status DEFAULT 'PENDING',
    verified_by UUID,
    verified_on TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (doctor_id, degree_qualification, institution)
);

CREATE INDEX idx_doctor_qualifications_doctor ON doctors_qualifications(doctor_id);
