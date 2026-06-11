const db = require('./db');

async function migrateAdmins() {
  try {
    console.log('Adding new columns to admins table...');
    await db.query(`
      ALTER TABLE admins 
      ADD COLUMN IF NOT EXISTS full_name VARCHAR(255),
      ADD COLUMN IF NOT EXISTS dob DATE,
      ADD COLUMN IF NOT EXISTS sex VARCHAR(15),
      ADD COLUMN IF NOT EXISTS address TEXT,
      ADD COLUMN IF NOT EXISTS last_login TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS last_logout TIMESTAMPTZ;
    `);

    console.log('Setting placeholder data for admin@example.com...');
    await db.query(`
      UPDATE admins 
      SET full_name = 'Super Admin', dob = '1980-01-01', sex = 'Male', address = 'Headquarters'
      WHERE email = 'admin@example.com' AND full_name IS NULL;
    `);

    console.log('Migration completed successfully.');
  } catch (err) {
    console.error('Error migrating admins:', err);
  } finally {
    process.exit(0);
  }
}

migrateAdmins();
