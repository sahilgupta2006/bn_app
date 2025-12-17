/**
 * Build query to fetch doctor licenses by type(s)
 *
 * @param {Object} options
 * @param {string} options.doctorId - doctor UUID (required)
 * @param {string[]} [options.types] - ['VD', 'AIT', 'VP']
 * @param {string} [options.status] - VERIFIED | PENDING | REJECTED
 */
function buildDoctorLicenseQuery(doctorId, types, status) {
  if (!doctorId) {
    throw new Error("DOCTOR_ID_REQUIRED");
  }

  let text = `
    SELECT *
    FROM doctors_licenses
    WHERE doctor_id = $1
  `;

  const values = [doctorId];
  let idx = 2;

  if (Array.isArray(types) && types.length > 0) {
    text += ` AND type = ANY($${idx})`;
    values.push(types);
    idx++;
  }

  if (status) {
    text += ` AND verification_status = $${idx}`;
    values.push(status);
    idx++;
  }

  text += ` ORDER BY created_at DESC`;

  return { text, values };
}

module.exports = buildDoctorLicenseQuery;
