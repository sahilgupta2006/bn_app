const db = require('./db');

async function setupIndexes() {
  try {
    console.log('Adding pg_trgm extension and indexes for full_name...');
    await db.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm;`);
    
    console.log('Creating idx_owners_full_name_trgm...');
    await db.query(`CREATE INDEX IF NOT EXISTS idx_owners_full_name_trgm ON owners USING gin (full_name gin_trgm_ops);`);
    
    console.log('Creating idx_doctors_full_name_trgm...');
    await db.query(`CREATE INDEX IF NOT EXISTS idx_doctors_full_name_trgm ON doctors USING gin (full_name gin_trgm_ops);`);

    console.log('Creating idx_owners_mobile_trgm...');
    await db.query(`CREATE INDEX IF NOT EXISTS idx_owners_mobile_trgm ON owners_mobile_numbers USING gin (mobile_number gin_trgm_ops);`);

    console.log('Creating idx_doctors_mobile_trgm...');
    await db.query(`CREATE INDEX IF NOT EXISTS idx_doctors_mobile_trgm ON doctors_mobile_numbers USING gin (mobile_number gin_trgm_ops);`);
    
    console.log('Indexes created successfully.');
  } catch (err) {
    console.error('Error setting up indexes:', err);
  } finally {
    process.exit(0);
  }
}

setupIndexes();
