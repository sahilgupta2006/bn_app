// routers/auth.js

const db = require("../db");
const admin = require("firebase-admin");

const firebaseAuth = require("../middlewares/firebaseAuth");
const getPlaceName = require("../middlewares/getPlace");

const isValidISODob = require("../utils/isValidDob");
const { isValidLanguagePref } = require("../utils/checkLanguagePref");
const DOCTORS_SPECIFICATIONS = require("../mappings/doctorsSpecifications");

module.exports = function authRouter(app) {

  /**
   * LOGIN
   */
  app.post("/api/auth/login", firebaseAuth, async (req, res) => {
    const firebaseUid = req.firebaseUid;
    const fcm_token = req.body.fcm_token;

    if (!fcm_token) return res.status(400).json({
      error: "MISSING_FIELDS"
    });

    console.log("someone tryna log in");

    try {
      const roles = [];
      const identities = {};

      const ownerResult = await db.query(
        `
        SELECT owner_id 
        FROM owners_mobile_numbers 
        WHERE firebase_uuid = $1
        UNION
        SELECT owner_id 
        FROM owners_email_numbers 
        WHERE firebase_uuid = $1
        `,
        [firebaseUid]
      );

      const doctorResult = await db.query(
        `
        SELECT doctor_id 
        FROM doctors_mobile_numbers 
        WHERE firebase_uuid = $1
        UNION
        SELECT doctor_id 
        FROM doctors_email_numbers 
        WHERE firebase_uuid = $1
        `,
        [firebaseUid]
      );

      if (ownerResult.rows.length > 0) {
        roles.push("owner");
        identities.owner_id = ownerResult.rows[0].owner_id;
        await db.query(
          `INSERT INTO device_tokens 
          (user_type, user_id, fcm_token)
          VALUES ('OWNER', $1, $2) ON CONFLICT DO NOTHING;`,
          [identities.owner_id, fcm_token]
        );
      }

      if (doctorResult.rows.length > 0) {
        roles.push("doctor");
        identities.doctor_id = doctorResult.rows[0].doctor_id;
        await db.query(
          `INSERT INTO device_tokens 
          (user_type, user_id, fcm_token)
          VALUES ('DOCTOR', $1, $2) ON CONFLICT DO NOTHING;`,
          [identities.doctor_id, fcm_token]
        );
      }

      if (roles.length === 0) {
        return res.status(404).json({ error: "USER_NOT_REGISTERED" });
      }

      return res.status(200).json({
        roles,
        user_identities: identities
      });

    } catch (error) {
      console.log("Login error: ", error);
      return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
    }
  });

  /**
   * SIGNUP
   */
  app.post("/api/auth/signup/:role", firebaseAuth, async (req, res) => {
    const firebaseUid = req.firebaseUid; 
    console.log("Someone tryna sign up");

    const phoneNumber = req.phoneNumber;
    const profilePhoto = req.body.profile_photo;
    const fullName = req.body.full_name;
    const location = req.body.location;
    const dob = req.body.dob;
    const sex = req.body.sex;
    const language_pref = req.body.language_pref;
    const aadhar = req.body.aadhar;
    const address = req.body.address;
    const selected_specifications = req.body.selected_specifications;
    
    const fcm_token = req.body.fcm_token;

    if (
      typeof location.lat !== "number" ||
      typeof location.lng !== "number"
    ) {
      return res.status(400).json({ error: "INVALID_LOCATION" });
    }

    if (!["M", "F"].includes(sex)) {
      return res.status(400).json({ error: "INVALID_SEX" });
    }

    if (
      !fcm_token ||
      !address ||
      !profilePhoto ||
      !fullName ||
      !sex ||
      !aadhar ||
      !location ||
      !dob ||
      (!language_pref || !isValidLanguagePref(language_pref))
    ) {
      return res.status(400).json({ error: "MISSING_REQUIRED_FIELDS" });
    }

    if ((selected_specifications && !Array.isArray(selected_specifications)) || (Array.isArray(selected_specifications) && selected_specifications.length > 13)) {
      return res.status(400).json({
        error: "INVALID_DOCTOR_SPECIALIZATIONS"
      });
    }

    const { role } = req.params;

    if (!role || (role !== "doctor" && role !== "owner")) {
      return res.status(400).json({ message: "BAD_ROLE_REQUEST" });
    }

    if (!isValidISODob(dob)) {
      return res.status(400).json({
        error: "INVALID_DOB_FORMAT",
        expected: "YYYY-MM-DD"
      });
    }

    const client = await db.connect();

    try {
      if (role === "owner") {

        const existsQuery = await db.query(
          `SELECT 1 FROM owners_mobile_numbers WHERE firebase_uuid = $1
           UNION
           SELECT 1 FROM owners_email_numbers WHERE firebase_uuid = $1`,
          [firebaseUid]
        );

        if (existsQuery.rows.length > 0) {
          // await client.query("ROLLBACK");
          return res.status(409).json({ error: "CATTLE_OWNER_ALREADY_EXISTS" });
        }

        await client.query("BEGIN");

        const ownerCreateQuery = await client.query(
          `
          INSERT INTO owners (
            profile_photo,
            full_name,
            location,
            sex,
            aadhar,
            address,
            dob,
            email
          ) VALUES (
            $1, $2, ST_SetSRID(ST_MakePoint($3, $4), 4326)::geography,
            $5, $6, $7, $8, $9
          )
          RETURNING id
          `,
          [profilePhoto, fullName, location.lng, location.lat, sex, aadhar, address, dob, req.email || null]
        );

        const ownerUid = ownerCreateQuery.rows[0].id;

        if (req.email) {
          await client.query(
            `
            INSERT INTO owners_email_numbers (
              email_id,
              firebase_uuid,
              owner_id
            ) VALUES ($1, $2, $3)
            `,
            [req.email, firebaseUid, ownerUid]
          );
        } else if (phoneNumber) {
          await client.query(
            `
            INSERT INTO owners_mobile_numbers (
              mobile_number,
              firebase_uuid,
              owner_id
            ) VALUES ($1, $2, $3)
            `,
            [phoneNumber, firebaseUid, ownerUid]
          );
        } else {
          await client.query("ROLLBACK");
          return res.status(400).json({ error: "NO_IDENTITY_PROVIDED" });
        }

        await client.query(
          `INSERT INTO device_tokens 
          (user_type, user_id, fcm_token)
          VALUES ('OWNER', $1, $2) ON CONFLICT DO NOTHING;`,
          [ownerUid, fcm_token]
        );

        await client.query("COMMIT");

        return res.status(201).json({ message: "NEW_CATTLE_OWNER_CREATED" });

      } else {

        const is_vp = req.body.is_vp;
        const is_vd = req.body.is_vd;
        const is_ait = req.body.is_ait;

        if (!is_vp && !is_vd && !is_ait) {
          return res.status(400).json({ error: "NO_DOCTOR_ROLE_SELECTED" });
        }

        const existsQuery = await db.query(
          `SELECT 1 FROM doctors_mobile_numbers WHERE firebase_uuid = $1
           UNION
           SELECT 1 FROM doctors_email_numbers WHERE firebase_uuid = $1`,
          [firebaseUid]
        );

        if (existsQuery.rows.length > 0) {
          return res.status(409).json({ error: "DOCTOR_ALREADY_EXISTS" });
        }

        await client.query("BEGIN");

        const doctorCreateQuery = await client.query(
          `
          INSERT INTO doctors (
            profile_photo,
            full_name,
            location,
            sex,
            aadhar,
            dob,
            address,
            is_vp,
            is_vd,
            is_ait,
            email
          ) VALUES (
            $1, $2, ST_SetSRID(ST_MakePoint($3, $4), 4326)::geography,
            $5, $6, $7, $8, $9, $10, $11, $12
          )
          RETURNING id
          `,
          [profilePhoto, fullName, location.lng, location.lat, sex, aadhar, dob, address, is_vp, is_vd, is_ait, req.email || null]
        );

        const doctorUid = doctorCreateQuery.rows[0].id;

        if (req.email) {
          await client.query(
            `
            INSERT INTO doctors_email_numbers (
              email_id,
              firebase_uuid,
              doctor_id
            ) VALUES ($1, $2, $3)
            `,
            [req.email, firebaseUid, doctorUid]
          );
        } else if (phoneNumber) {
          await client.query(
            `
            INSERT INTO doctors_mobile_numbers (
              mobile_number,
              firebase_uuid,
              doctor_id
            ) VALUES ($1, $2, $3)
            `,
            [phoneNumber, firebaseUid, doctorUid]
          );
        } else {
          await client.query("ROLLBACK");
          return res.status(400).json({ error: "NO_IDENTITY_PROVIDED" });
        }

        const formatted_specs = [];

        if (selected_specifications && Array.isArray(selected_specifications)) {
          for (let i = 0 ; i < selected_specifications.length ; i++) {
            if (selected_specifications[i] > 13 || selected_specifications[i] < 0) {
              await client.query("ROLLBACK");
              return res.status(400).json({
                error: "INVALID_DOCTOR_SPECIALIZATION"
              });
            } else {
              formatted_specs.push([selected_specifications[i], doctorUid]);
            }
          }
        }

        if (formatted_specs.length > 0) {
          const placeholders = formatted_specs
            .map((_, i) => `($${i * 2 + 1}, $${i * 2 + 2})`)
            .join(",");

          const values = formatted_specs.flat();

          await client.query(
            `
            INSERT INTO doctors_specifications_mapping (specification_id, doctor_id)
            VALUES ${placeholders}
            `,
            values
          );
        }

        await client.query(
          `INSERT INTO device_tokens 
          (user_type, user_id, fcm_token)
          VALUES ('DOCTOR', $1, $2) ON CONFLICT DO NOTHING;`,
          [doctorUid, fcm_token]
        );

        await client.query("COMMIT");

        return res.status(201).json({ message: "NEW_DOCTOR_CREATED" });
      }

    } catch (error) {
      await client.query("ROLLBACK");
      console.log("Signup error: ", error);
      return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
    } finally {
      client.release();
    }
  });

  app.post("/api/auth/update-fcm", firebaseAuth, async (req, res) => {
    const firebaseUid = req.firebaseUid;
    const { fcm_token } = req.body;

    if (!fcm_token) {
      return res.status(400).json({ error: "MISSING_FCM_TOKEN" });
    }

    try {
      // Check owner
      const ownerResult = await db.query(
        `SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1
         UNION
         SELECT owner_id FROM owners_email_numbers WHERE firebase_uuid = $1`,
        [firebaseUid]
      );

      if (ownerResult.rows.length > 0) {
        await db.query(
          `INSERT INTO device_tokens (user_type, user_id, fcm_token)
          VALUES ('OWNER', $1, $2)
          ON CONFLICT DO NOTHING`,
          [ownerResult.rows[0].owner_id, fcm_token]
        );

        return res.status(200).json({ message: "TOKEN_UPDATED" });
      }

      // Check doctor
      const doctorResult = await db.query(
        `SELECT doctor_id FROM doctors_mobile_numbers WHERE firebase_uuid = $1
         UNION
         SELECT doctor_id FROM doctors_email_numbers WHERE firebase_uuid = $1`,
        [firebaseUid]
      );

      if (doctorResult.rows.length > 0) {
        await db.query(
          `INSERT INTO device_tokens (user_type, user_id, fcm_token)
          VALUES ('DOCTOR', $1, $2)
          ON CONFLICT DO NOTHING`,
          [doctorResult.rows[0].doctor_id, fcm_token]
        );

        return res.status(200).json({ message: "TOKEN_UPDATED" });
      }

      return res.status(404).json({ error: "USER_NOT_FOUND" });

    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
    }
  });

  /**
   * OWNER PHONE REGISTER / UNREGISTER
   * (unsafe by design, TODO preserved)
   */
  app.post("/api/auth/owner/register-phone", firebaseAuth, async (req, res) => {
    const { owner_id } = req.body;
    const firebaseUid = req.firebaseUid;
    const phoneNumber = req.phoneNumber;

    if (!owner_id) {
      return res.status(400).json({ error: "OWNER_ID_NOT_SPECIFIED" });
    }

    try {
      const conflictCheck = await db.query(
        `
        SELECT 'owner' AS role, owner_id AS id FROM owners_mobile_numbers WHERE mobile_number = $1
        UNION ALL
        SELECT 'doctor' AS role, doctor_id AS id FROM doctors_mobile_numbers WHERE mobile_number = $1
        `,
        [phoneNumber]
      );

      if (conflictCheck.rows.length > 0) {
        const row = conflictCheck.rows[0];

        if (row.role === "owner" && row.id === owner_id) {
          return res.status(409).json({ error: "ALREADY_REGISTERED" });
        }

        return res.status(409).json({ error: "PHONE_ALREADY_IN_USE" });
      }

      await db.query(
        `
        INSERT INTO owners_mobile_numbers (mobile_number, firebase_uuid, owner_id)
        VALUES ($1, $2, $3)
        `,
        [phoneNumber, firebaseUid, owner_id]
      );

      return res.status(201).json({ message: "PHONE_REGISTERED" });

    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
    }
  });


  app.post("/api/auth/owner/unregister-phone", firebaseAuth, async (req, res) => {
    const firebaseUid = req.firebaseUid;
    const client = await db.connect();

    try {
      await client.query("BEGIN");

      const ownerRes = await client.query(
        `SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1`,
        [firebaseUid]
      );

      if (ownerRes.rows.length === 0) {
        return res.status(404).json({ error: "PHONE_NOT_REGISTERED" });
      }

      const ownerId = ownerRes.rows[0].owner_id;

      const countRes = await client.query(
        `SELECT COUNT(*) FROM owners_mobile_numbers WHERE owner_id = $1`,
        [ownerId]
      );

      if (Number(countRes.rows[0].count) <= 1) {
        return res.status(400).json({ error: "CANNOT_REMOVE_LAST_PHONE" });
      }

      await client.query(
        `DELETE FROM owners_mobile_numbers WHERE firebase_uuid = $1`,
        [firebaseUid]
      );

      await admin.auth().deleteUser(firebaseUid);
      await client.query("COMMIT");

      return res.json({ message: "PHONE_UNREGISTERED" });

    } catch (err) {
      await client.query("ROLLBACK");
      console.error(err);
      return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
    } finally {
      client.release();
    }
  });


  /**
   * DOCTOR PHONE REGISTER / UNREGISTER
   */
  app.post("/api/auth/doctor/register-phone", firebaseAuth, async (req, res) => {
    const { doctor_id } = req.body;
    const firebaseUid = req.firebaseUid;
    const phoneNumber = req.phoneNumber;

    if (!doctor_id) {
      return res.status(400).json({ error: "DOCTOR_ID_NOT_SPECIFIED" });
    }

    try {
      const conflictCheck = await db.query(
        `
        SELECT 'owner' AS role, owner_id AS id FROM owners_mobile_numbers WHERE mobile_number = $1
        UNION ALL
        SELECT 'doctor' AS role, doctor_id AS id FROM doctors_mobile_numbers WHERE mobile_number = $1
        `,
        [phoneNumber]
      );

      if (conflictCheck.rows.length > 0) {
        const row = conflictCheck.rows[0];

        if (row.role === "doctor" && row.id === doctor_id) {
          return res.status(409).json({ error: "ALREADY_REGISTERED" });
        }

        return res.status(409).json({ error: "PHONE_ALREADY_IN_USE" });
      }

      await db.query(
        `
        INSERT INTO doctors_mobile_numbers (mobile_number, firebase_uuid, doctor_id)
        VALUES ($1, $2, $3)
        `,
        [phoneNumber, firebaseUid, doctor_id]
      );

      return res.status(201).json({ message: "PHONE_REGISTERED" });

    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
    }
  });


  app.post("/api/auth/doctor/unregister-phone", firebaseAuth, async (req, res) => {
    const firebaseUid = req.firebaseUid;
    const client = await db.connect();

    try {
      await client.query("BEGIN");

      const doctorRes = await client.query(
        `SELECT doctor_id FROM doctors_mobile_numbers WHERE firebase_uuid = $1`,
        [firebaseUid]
      );

      if (doctorRes.rows.length === 0) {
        return res.status(404).json({ error: "PHONE_NOT_REGISTERED" });
      }

      const doctorId = doctorRes.rows[0].doctor_id;

      const countRes = await client.query(
        `SELECT COUNT(*) FROM doctors_mobile_numbers WHERE doctor_id = $1`,
        [doctorId]
      );

      if (Number(countRes.rows[0].count) <= 1) {
        return res.status(400).json({ error: "CANNOT_REMOVE_LAST_PHONE" });
      }

      await client.query(
        `DELETE FROM doctors_mobile_numbers WHERE firebase_uuid = $1`,
        [firebaseUid]
      );

      await admin.auth().deleteUser(firebaseUid);
      await client.query("COMMIT");

      return res.json({ message: "PHONE_UNREGISTERED" });

    } catch (err) {
      await client.query("ROLLBACK");
      console.error(err);
      return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
    } finally {
      client.release();
    }
  });


};
