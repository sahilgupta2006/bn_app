
const { Pool } = require("pg");
require("dotenv").config();

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is not set. Cannot connect to database.");
}

const pool = new Pool({
  connectionString,
  // Enable SSL in production (required for Supabase/Render)
  ...(process.env.NODE_ENV === 'production' && {
    ssl: { rejectUnauthorized: false }
  })
});

pool.on("connect", () => {
  console.log("✅ Connected to PostgreSQL");
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  connect: () => pool.connect()
};
