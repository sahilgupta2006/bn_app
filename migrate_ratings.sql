TRUNCATE doctors_ratings CASCADE;
UPDATE doctors SET rating_sum = 0, rating_count = 0, rating = 0;
ALTER TABLE doctors_ratings ADD COLUMN appointment_id UUID REFERENCES doctors_appointments(id) ON DELETE CASCADE;
ALTER TABLE doctors_ratings DROP CONSTRAINT doctors_ratings_doctor_id_owner_id_service_event_key;
ALTER TABLE doctors_ratings ADD UNIQUE(appointment_id);
