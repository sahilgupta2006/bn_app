const { Pool } = require('pg');
const pool = new Pool({ connectionString: 'postgresql://postgres:REDACTED_DB_PASSWORD@localhost:5432/bn_app' });

const q = `
  SELECT 
    d.id,
    ARRAY_AGG(DISTINCT ds.specification)
      FILTER (WHERE ds.specification IS NOT NULL) AS specifications,
    (
      SELECT JSON_AGG(
        JSON_BUILD_OBJECT(
            'number', dmn.mobile_number, 
            'is_primary', dmn.is_primary
        )
      ) FROM doctors_mobile_numbers dmn WHERE dmn.doctor_id = d.id
    ) AS mobile_numbers
  FROM doctors d
  LEFT JOIN doctors_specifications_mapping dsm
    ON d.id = dsm.doctor_id
  LEFT JOIN doctors_specifications ds
    ON dsm.specification_id = ds.id
  WHERE d.id = 1
  GROUP BY d.id;
`;

pool.query(q).then(res => console.log(JSON.stringify(res.rows, null, 2))).catch(console.error).finally(() => pool.end());
