const db = require('./db');
const bcrypt = require('bcryptjs');

async function setupAdmin() {
  try {
    console.log('Creating admins table if not exists...');
    await db.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('Admins table created.');

    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      console.log('ADMIN_EMAIL and/or ADMIN_PASSWORD env variables not set. Skipping admin creation.');
      process.exit(0);
    }
    
    // Check if exists
    const existing = await db.query('SELECT * FROM admins WHERE email = $1', [email]);
    if (existing.rows.length === 0) {
      console.log('Creating default admin user...');
      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash(password, salt);
      
      await db.query('INSERT INTO admins (email, password_hash) VALUES ($1, $2)', [email, hash]);
      console.log(`Default admin created successfully: ${email}`);
    } else {
      console.log('Default admin already exists.');
    }
  } catch (err) {
    console.error('Error setting up admin:', err);
  } finally {
    process.exit(0);
  }
}

setupAdmin();
