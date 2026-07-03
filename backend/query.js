const { Pool } = require('pg');
const pool = new Pool({ connectionString: 'postgresql://postgres:REDACTED_DB_PASSWORD@localhost:5432/bn_app' });

async function run() {
  const owners = await pool.query("SELECT * FROM owners WHERE full_name ILIKE '%sahil%'");
  console.log("OWNERS:", JSON.stringify(owners.rows, null, 2));

  for (const owner of owners.rows) {
    const cattles = await pool.query("SELECT * FROM cattles WHERE owner_id = $1", [owner.id]);
    console.log(`CATTLES FOR OWNER ${owner.id}:`, JSON.stringify(cattles.rows, null, 2));

    const mobiles = await pool.query("SELECT * FROM owners_mobile_numbers WHERE owner_id = $1", [owner.id]);
    console.log(`MOBILES FOR OWNER ${owner.id}:`, JSON.stringify(mobiles.rows, null, 2));
  }
}

run().catch(console.error).finally(() => pool.end());
