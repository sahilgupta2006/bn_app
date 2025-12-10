CREATE DATABASE bn_app;

DROP TABLE IF EXISTS preg_logs CASCADE;
DROP TABLE IF EXISTS med_logs CASCADE;
DROP TABLE IF EXISTS feeding_logs CASCADE;
DROP TABLE IF EXISTS cattle CASCADE;
DROP TABLE IF EXISTS doctors CASCADE;
DROP TABLE IF EXISTS doctor_licenses CASCADE;
DROP TABLE IF EXISTS owners CASCADE;

-- this postgresql extension (like the chrome extensions) gonna help us for plotting the doctors on the map 
CREATE EXTENSION IF NOT EXISTS postgis;

DROP TYPE IF EXISTS feed_slot CASCADE;
CREATE TYPE feed_slot AS ENUM ('MORNING', 'EVENING');

-- this table stores the info of the owners (cattle_owners) in the app
CREATE TABLE owners (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(255) NOT NULL,
    phone_number VARCHAR(15) UNIQUE NOT NULL,
    language_pref VARCHAR(2) DEFAULT 'en',
    location GEOGRAPHY(Point, 4326), -- Longitude, Latitude
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- this table stores the doctors licenses information
CREATE TABLE doctor_licenses (
    id TEXT PRIMARY KEY, -- govt registration number/licenses
    license_photo_url TEXT, -- amazon s3/cloud
    verification_status VARCHAR(10) DEFAULT 'PENDING', -- can be 'VERIFIED', 'PENDING' 
    verified_by UUID -- verified by admin of the app (admin_uid here)
);

-- this table stores the info of the doctors in the app
CREATE TABLE doctors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(255) NOT NULL,
    phone_number VARCHAR(15) UNIQUE NOT NULL,
    is_vp BOOLEAN DEFAULT false, -- Vet Practitioner
    is_ai BOOLEAN DEFAULT false, -- Artificial Inseminator
    license_number TEXT REFERENCES doctor_licenses(id) ON DELETE CASCADE, -- refers to the license entry in doctor_licenses table.
    language_pref VARCHAR(2) DEFAULT 'en',
    location GEOGRAPHY(Point, 4326),
    rating DECIMAL(2,1) DEFAULT 0.0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for map search performance
CREATE INDEX idx_doctor_location ON doctors USING GIST (location);

CREATE TABLE cattle (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID REFERENCES owners(id) ON DELETE CASCADE,
    tag_id VARCHAR(50) UNIQUE, -- The physical ear tag ID
    breed VARCHAR(100),
    dob DATE,
    gender VARCHAR(10) DEFAULT 'Female',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- this table stores the info of cattle feeding in the app
CREATE TABLE feeding_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cattle_id UUID REFERENCES cattle(id) ON DELETE CASCADE,
    log_date DATE NOT NULL,
    slot feed_slot NOT NULL,
    dry_fodder_kg DECIMAL(5,2),
    green_fodder_kg DECIMAL(5,2),
    concentrates_g INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for performance: Filtering by date for specific cattle
CREATE INDEX idx_feeding_cattle_date ON feeding_logs (cattle_id, log_date DESC);

CREATE TABLE med_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cattle_id UUID REFERENCES cattle(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES doctors(id), -- Nullable if self-recorded
    consultation_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    symptoms TEXT,
    diagnosis TEXT,
    prescription_url TEXT, -- Link to image in S3/Cloud Storage
    treatment_type VARCHAR(100) -- e.g., 'Vaccination', 'Injury', 'Fever'
);

CREATE TABLE preg_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cattle_id UUID REFERENCES cattle(id) ON DELETE CASCADE,
    ai_tech_id UUID REFERENCES doctors(id), -- The AI doctor
    insemination_date DATE,
    bull_id VARCHAR(100), -- Track the semen straw source
    pregnancy_check_date DATE,
    status VARCHAR(50) DEFAULT 'INSEMINATED', -- 'CONFIRMED', 'CALVED', 'FAILED'
    expected_calving_date DATE
);