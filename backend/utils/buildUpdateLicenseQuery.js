/**
 * Build UPDATE query for doctor licenses
 *
 * Matches license using (doctor_id, type)
 * Allows updating only specific fields
 *
 * @param {string} doctorId - UUID of doctor (required)
 * @param {string} currentType - existing license type in DB (VD | AIT | VP)
 * @param {Object} payload - fields to update
 * @param {Set<string>} allowedFields - allowed updatable fields
 *
 * @returns {{ text: string, values: any[] }}
 */
function buildUpdateLicenseQuery(doctorId, currentType, payload, allowedFields) {
  if (!doctorId || !currentType) {
    throw new Error("DOCTOR_ID_AND_TYPE_REQUIRED");
  }

  const keys = Object.keys(payload || {}).filter(
    key => allowedFields.has(key) && payload[key] !== undefined
  );

  if (keys.length === 0) {
    throw new Error("NO_VALID_FIELDS");
  }

  const setClauses = [];
  const values = [];
  let idx = 1;

  // SET clause
  for (const key of keys) {
    setClauses.push(`${key} = $${idx}`);
    values.push(payload[key]);
    idx++;
  }

  // WHERE clause (doctor_id + current type)
  const text = `
    UPDATE doctors_licenses
    SET ${setClauses.join(", ")}
    WHERE doctor_id = $${idx}
      AND type = $${idx + 1}
    RETURNING *
  `;

  values.push(doctorId, currentType);

  return { text, values };
}

module.exports = buildUpdateLicenseQuery;
