const { Pool } = require('pg');
require('dotenv').config({ path: './.env' }); // Load .env from backend directory
const fs = require('fs');
const path = require('path');

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

async function runDbSetup() {
    const client = await pool.connect();
    try {
        const sql = fs.readFileSync(path.join(__dirname, '..', 'db_setup.sql'), 'utf8');
        // Remove 'CREATE DATABASE bn_app;' as we connect to an existing database
        const cleanedSql = sql.replace(/CREATE DATABASE bn_app;/i, '').trim();

        await client.query(cleanedSql);
        console.log('Database setup script executed successfully');
    } catch (e) {
        console.error('Error executing database setup script:', e);
    } finally {
        client.release();
        await pool.end();
    }
}

runDbSetup();
