// routers/doctors.js

const db = require("../db");
const admin = require("firebase-admin");

const firebaseAuth = require("../middlewares/firebaseAuth");
const isValidISODob = require("../utils/isValidDob");
const { isValidLanguagePref } = require("../utils/checkLanguagePref");
const buildUpdateQuery = require("../utils/buildUpdateQuery");

const DOCTOR_ALLOWED_FIELDS = new Set([
  "profile_photo",
  "email",
  "address",
  "full_name",
  "dob",
  "sex",
  "language_pref",
  "location",
  "aadhar",
  "facebook_id",
  "instagram_id"
]);

module.exports = function doctorsRouter(app) {

  
  app.patch("/api/doctors/me", firebaseAuth, async (req, res) => {
    try {
      const firebaseUid = req.firebaseUid;
      const payload = req.body;

      const doctorRes = await db.query(
        `
        SELECT doctor_id
        FROM doctors_mobile_numbers
        WHERE firebase_uuid = $1
        `,
        [firebaseUid]
      );

      if (doctorRes.rows.length === 0) {
        return res.status(403).json({ error: "NOT_A_DOCTOR" });
      }

      const doctorId = doctorRes.rows[0].doctor_id;

      if (payload.dob && !isValidISODob(payload.dob)) {
        return res.status(400).json({ error: "INVALID_DOB" });
      }

      if (payload.language_pref && !isValidLanguagePref(payload.language_pref)) {
        return res.status(400).json({ error: "INVALID_LANGUAGE_PREF" });
      }

      const query = buildUpdateQuery(
        "doctors",
        "id",
        doctorId,
        payload,
        DOCTOR_ALLOWED_FIELDS
      );

      const result = await db.query(query.text, query.values);

      return res.status(200).json({
        message: "DOCTOR_UPDATED",
        doctor: result.rows[0]
      });

    } catch (error) {
      if (error.message === "NO_VALID_FIELDS") {
        return res.status(400).json({ error: "NO_VALID_FIELDS" });
      }

      console.error("Error updating doctor:", error);
      return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
    }
  });


  app.get("/api/doctors/me", firebaseAuth, async (req, res) => {
    const firebaseUid = req.firebaseUid;

    try {
      const doctorQuery = await db.query(
        `
        SELECT doctor_id
        FROM doctors_mobile_numbers
        WHERE firebase_uuid = $1
        `,
        [firebaseUid]
      );

      if (doctorQuery.rows.length === 0) {
        return res.status(404).json({ error: "DOCTOR_NOT_FOUND" });
      }

      const doctorId = doctorQuery.rows[0].doctor_id;

      const doctorRes = await db.query(
        `
        SELECT *
        FROM doctors
        WHERE id = $1
        `,
        [doctorId]
      );

      const locationQuery = await db.query(
          `SELECT ST_X(location::geometry) AS latitude, 
          ST_Y(location::geometry) AS longitude 
          FROM doctors
          WHERE id = $1;`,
          [doctorId] 
      );
      
      doctorRes.rows[0].location = {
          lat: locationQuery.rows[0].latitude,
          lng: locationQuery.rows[0].longitude
      }

      return res.status(200).json(doctorRes.rows[0]);

    } catch (error) {
      console.error("Error fetching doctor:", error);
      return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
    }
  });

  app.delete("/api/doctors/me", firebaseAuth, async (req, res) => {
    const firebaseUid = req.firebaseUid;
    const client = await db.connect();

    try {
      await client.query("BEGIN");

      const doctorQuery = await client.query(
        `
        SELECT doctor_id
        FROM doctors_mobile_numbers
        WHERE firebase_uuid = $1
        `,
        [firebaseUid]
      );

      if (doctorQuery.rows.length === 0) {
        await client.query("ROLLBACK");
        return res.status(404).json({ error: "DOCTOR_NOT_FOUND" });
      }

      const doctorId = doctorQuery.rows[0].doctor_id;

      const firebaseUidsRes = await client.query(
        `
        SELECT firebase_uuid
        FROM doctors_mobile_numbers
        WHERE doctor_id = $1
        `,
        [doctorId]
      );

      const firebaseUids = firebaseUidsRes.rows.map(r => r.firebase_uuid);

      await client.query(
        `
        DELETE FROM doctors
        WHERE id = $1
        `,
        [doctorId]
      );

      await client.query("COMMIT");

      // delete firebase users after DB commit
      for (const uid of firebaseUids) {
        try {
          await admin.auth().deleteUser(uid);
        } catch (err) {
          console.error(`Failed to delete Firebase user ${uid}`, err);
        }
      }

      return res.status(204).send();

    } catch (error) {
      await client.query("ROLLBACK");
      console.error("Error deleting doctor:", error);
      return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
    } finally {
      client.release();
    }
  });

};
