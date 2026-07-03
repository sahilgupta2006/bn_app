const db = require("../db");

/**
 * Deletes a user from Firebase Authentication ONLY IF their firebase_uuid
 * is no longer present in any of the mapping tables (owners_mobile_numbers,
 * owners_email_numbers, doctors_mobile_numbers, doctors_email_numbers).
 * 
 * @param {string} uid The firebase_uuid to conditionally delete
 * @param {object} admin The firebase admin object
 */
async function deleteFirebaseUserIfUnused(uid, admin) {
  try {
    const usageQuery = await db.query(`
      SELECT firebase_uuid FROM owners_mobile_numbers WHERE firebase_uuid = $1
      UNION ALL
      SELECT firebase_uuid FROM doctors_mobile_numbers WHERE firebase_uuid = $1
      UNION ALL
      SELECT firebase_uuid FROM owners_email_numbers WHERE firebase_uuid = $1
      UNION ALL
      SELECT firebase_uuid FROM doctors_email_numbers WHERE firebase_uuid = $1
      LIMIT 1
    `, [uid]);

    if (usageQuery.rows.length === 0) {
      await admin.auth().deleteUser(uid);
      console.log(`Deleted unused Firebase user: ${uid}`);
    } else {
      console.log(`Skipped deleting Firebase user ${uid} because it is still in use.`);
    }
  } catch (error) {
    console.error(`Failed to conditionally delete Firebase user ${uid}:`, error);
  }
}

module.exports = { deleteFirebaseUserIfUnused };
