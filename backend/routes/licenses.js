// routers/licenses.js

const db = require("../db");
const firebaseAuth = require("../middlewares/firebaseAuth");
const buildDoctorLicenseQuery = require("../utils/buildDoctorLicenseQuery");
const buildUpdateLicenseQuery = require("../utils/buildUpdateLicenseQuery");

const ALLOWED_LICENSE_TYPES = new Set(["VD", "AIT", "VP"]);
const VALID_STATUS = new Set(["PENDING", "VERIFIED", "REJECTED"]);

const LICENSE_ALLOWED_FIELDS = new Set([
  "license_id",
  "license_photo",
  "type"
]);

module.exports = function licensesRouter(app) {

  /**
   * CREATE doctor license
   */
  app.post("/api/doctor-licenses", firebaseAuth, async (req, res) => {
    const firebaseUid = req.firebaseUid;
    const { license_id, license_photo, type } = req.body;

    if (!license_id || !license_photo || !type) {
      return res.status(400).json({ error: "MISSING_REQUIRED_FIELDS" });
    }

    if (!ALLOWED_LICENSE_TYPES.has(type)) {
      return res.status(400).json({ error: "INVALID_LICENSE_TYPE" });
    }

    try {
      const doctorRes = await db.query(
        `
        SELECT doctor_id
        FROM doctors_mobile_numbers
        WHERE firebase_uuid = $1 UNION SELECT doctor_id
        FROM doctors_email_numbers
        WHERE firebase_uuid = $1
        `,
        [firebaseUid]
      );

      if (doctorRes.rows.length === 0) {
        return res.status(404).json({ error: "DOCTOR_NOT_FOUND" });
      }

      const doctorId = doctorRes.rows[0].doctor_id;

      const exists = await db.query(
        `
        SELECT 1
        FROM doctors_licenses
        WHERE doctor_id = $1 AND type = $2
        `,
        [doctorId, type]
      );

      if (exists.rows.length > 0) {
        return res.status(409).json({
          error: "LICENSE_ALREADY_EXISTS_FOR_TYPE"
        });
      }

      await db.query(
        `
        INSERT INTO doctors_licenses
        (license_id, license_photo, type, doctor_id)
        VALUES ($1, $2, $3, $4)
        `,
        [license_id, license_photo, type, doctorId]
      );

      return res.status(201).json({ message: "LICENSE_STORED" });

    } catch (error) {
      console.error("Error while creating license:", error);
      return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
    }
  });

  /**
   * GET doctor licenses
   * /api/doctor-licenses?types=VD,AIT&status=PENDING
   */
  app.get("/api/doctor-licenses", firebaseAuth, async (req, res) => {
    const firebaseUid = req.firebaseUid;
    let { types, status } = req.query;

    console.log("someone tryna fetch licenses.");

    if (typeof types === "string") {
      types = types.split(",").map(t => t.trim());
    }

    if (types && types.some(t => !ALLOWED_LICENSE_TYPES.has(t))) {
      return res.status(400).json({ error: "INVALID_LICENSE_TYPE" });
    }

    if (status && !VALID_STATUS.has(status)) {
      return res.status(400).json({ error: "INVALID_LICENSE_STATUS" });
    }

    try {
      const doctorRes = await db.query(
        `
        SELECT doctor_id
        FROM doctors_mobile_numbers
        WHERE firebase_uuid = $1 UNION SELECT doctor_id
        FROM doctors_email_numbers
        WHERE firebase_uuid = $1
        `,
        [firebaseUid]
      );

      if (doctorRes.rows.length === 0) {
        return res.status(404).json({ error: "DOCTOR_NOT_FOUND" });
      }

      const doctorId = doctorRes.rows[0].doctor_id;

      const query = buildDoctorLicenseQuery(doctorId, types, status);
      const result = await db.query(query.text, query.values);

      return res.status(200).json(result.rows);

    } catch (error) {
      console.error("Error fetching licenses:", error);
      return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
    }
  });

  /**
   * UPDATE doctor license (matched by doctor_id + type)
   */
  app.patch("/api/doctor-licenses/:type", firebaseAuth, async (req, res) => {
    const firebaseUid = req.firebaseUid;
    const currentType = req.params.type;
    const payload = req.body;

    if (!ALLOWED_LICENSE_TYPES.has(currentType)) {
      return res.status(400).json({ error: "INVALID_LICENSE_TYPE" });
    }

    if (payload.type && !ALLOWED_LICENSE_TYPES.has(payload.type)) {
      return res.status(400).json({ error: "INVALID_LICENSE_TYPE" });
    }

    try {
      const doctorRes = await db.query(
        `
        SELECT doctor_id
        FROM doctors_mobile_numbers
        WHERE firebase_uuid = $1 UNION SELECT doctor_id
        FROM doctors_email_numbers
        WHERE firebase_uuid = $1
        `,
        [firebaseUid]
      );

      if (doctorRes.rows.length === 0) {
        return res.status(404).json({ error: "DOCTOR_NOT_FOUND" });
      }

      const doctorId = doctorRes.rows[0].doctor_id;

      const query = buildUpdateLicenseQuery(
        doctorId,
        currentType,
        payload,
        LICENSE_ALLOWED_FIELDS
      );

      const result = await db.query(query.text, query.values);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "LICENSE_NOT_FOUND" });
      }

      return res.status(200).json(result.rows[0]);

    } catch (error) {
      if (error.message === "NO_VALID_FIELDS") {
        return res.status(400).json({ error: "NO_VALID_FIELDS" });
      }

      console.error("Error updating license:", error);
      return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
    }
  });

  /**
   * DELETE doctor license
   */
  app.delete("/api/doctor-licenses/:type", firebaseAuth, async (req, res) => {
    const firebaseUid = req.firebaseUid;
    const type = req.params.type;

    if (!ALLOWED_LICENSE_TYPES.has(type)) {
      return res.status(400).json({ error: "INVALID_LICENSE_TYPE" });
    }

    try {
      const doctorRes = await db.query(
        `
        SELECT doctor_id
        FROM doctors_mobile_numbers
        WHERE firebase_uuid = $1 UNION SELECT doctor_id
        FROM doctors_email_numbers
        WHERE firebase_uuid = $1
        `,
        [firebaseUid]
      );

      if (doctorRes.rows.length === 0) {
        return res.status(404).json({ error: "DOCTOR_NOT_FOUND" });
      }

      const doctorId = doctorRes.rows[0].doctor_id;

      const result = await db.query(
        `
        DELETE FROM doctors_licenses
        WHERE doctor_id = $1 AND type = $2
        `,
        [doctorId, type]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({ error: "LICENSE_NOT_FOUND" });
      }

      return res.status(204).send();

    } catch (error) {
      console.error("Error deleting license:", error);
      return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
    }
  });

};
