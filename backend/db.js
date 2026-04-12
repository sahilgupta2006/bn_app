
const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  connectionString: "postgresql://postgres:REDACTED_DB_PASSWORD@localhost:5432/bn_app",
  // ssl: {
  //   rejectUnauthorized: false
  // }
});

pool.on("connect", () => {
  console.log("✅ Connected to PostgreSQL");
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  connect: () => pool.connect()
};
