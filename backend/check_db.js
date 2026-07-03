const { Pool } = require('pg');
require('dotenv').config();
const p = new Pool({ connectionString: process.env.DATABASE_URL });
p.query("SELECT is_nullable FROM information_schema.columns WHERE table_name = 'cattles' AND column_name = 'photo';")
.then(res => console.log("Cattles:", res.rows))
.catch(console.error).finally(()=>p.end());
