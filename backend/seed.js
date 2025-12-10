
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

async function seed() {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Create owner
        const ownerRes = await client.query(
            `INSERT INTO owners (full_name, phone_number, language_pref, location)
             VALUES ('Test Owner', '1234567890', 'en', ST_MakePoint(77.5946, 12.9716)::geography)
             RETURNING id`
        );
        const ownerId = ownerRes.rows[0].id;

        // Create cattle
        const cattleRes = await client.query(
            `INSERT INTO cattle (owner_id, tag_id, breed, dob, gender)
             VALUES ($1, 'CATTLE001', 'Holstein', '2022-01-01', 'Female')
             RETURNING id`,
            [ownerId]
        );
        const cattleId = cattleRes.rows[0].id;

        // Create doctors and licenses
        for (let i = 0; i < 10; i++) {
            const licenseId = `LICENSE${i}`;
            await client.query(
                `INSERT INTO doctor_licenses (id, verification_status)
                 VALUES ($1, 'VERIFIED')`,
                [licenseId]
            );

            await client.query(
                `INSERT INTO doctors (full_name, phone_number, license_number, location)
                 VALUES ($1, $2, $3, ST_MakePoint($4, $5)::geography)`,
                [`Dr. ${i}`, `987654321${i}`, licenseId, 77.5946 + (Math.random() - 0.5) * 0.1, 12.9716 + (Math.random() - 0.5) * 0.1]
            );
        }

        await client.query('COMMIT');
        console.log('Database seeded successfully');
    } catch (e) {
        await client.query('ROLLBACK');
        console.error('Error seeding database:', e);
    } finally {
        client.release();
        await pool.end();
    }
}

seed();
