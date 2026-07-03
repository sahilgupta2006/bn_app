const { Pool } = require('pg');
const pool = new Pool({ connectionString: 'postgresql://postgres:REDACTED_DB_PASSWORD@localhost:5432/bn_app' });
pool.query(`
SELECT ARRAY_AGG(jsonb_build_object('number', omn.mobile_number, 'is_primary', omn.is_primary)) FILTER (WHERE omn.mobile_number IS NOT NULL) AS mobile_numbers FROM owners o LEFT JOIN owners_mobile_numbers omn ON omn.owner_id = o.id WHERE o.id = 1 GROUP BY o.id
`).then(res => console.log(JSON.stringify(res.rows, null, 2))).catch(console.error).finally(() => pool.end());
