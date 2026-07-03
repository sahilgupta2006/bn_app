// routers/doctors.js

const db = require("../db");
const admin = require("firebase-admin");

const firebaseAuth = require("../middlewares/firebaseAuth");
const isValidISODob = require("../utils/isValidDob");
const { isValidLanguagePref } = require("../utils/checkLanguagePref");
const buildUpdateQuery = require("../utils/buildUpdateQuery");
const DOCTOR_SPECIALIZATIONS = require("../mappings/doctorsSpecifications");
const { deleteFirebaseUserIfUnused } = require("../utils/firebaseAuthUtils");

const DOCTOR_ALLOWED_FIELDS = new Set([
  "profile_photo",

  "address",
  "full_name",
  "dob",
  "sex",
  "language_pref",
  "location",
  "facebook_id",
  "instagram_id",
  "is_vd",
  "is_vp",
  "is_ait",
  "fees_schedule"
]);

const DOCTOR_SPECS = Object.values(DOCTOR_SPECIALIZATIONS);

module.exports = function doctorsRouter(app) {

  
  app.patch("/api/doctors/me", firebaseAuth, async (req, res) => {
    const client = await db.connect();

    try {
      const firebaseUid = req.firebaseUid;
      const payload = req.body;

      const doctorRes = await client.query(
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

      if (payload.dob && !isValidISODob(payload.dob)) {
        return res.status(400).json({ error: "INVALID_DOB" });
      }

      if (payload.language_pref && !isValidLanguagePref(payload.language_pref)) {
        return res.status(400).json({ error: "INVALID_LANGUAGE_PREF" });
      }

      if (payload.specificationsObj && (!Object.keys(payload.specificationsObj) || 
        Object.keys(payload.specificationsObj).length !== 13)) {
        return res.status(400).json({
          error: "INVALID_DOCTOR_SPECIFICATIONS"
        });
      }

      const query = buildUpdateQuery(
        "doctors",
        "id",
        doctorId,
        payload,
        DOCTOR_ALLOWED_FIELDS
      );

      await client.query("BEGIN");

      const result = await client.query(query.text, query.values);

      if (payload.specificationsObj) {
        const toInsert = [];
        const toDelete = [];

        for (const [idx, val] of Object.entries(payload.specificationsObj)) {
          const specId = DOCTOR_SPECIALIZATIONS[idx];
          if (!specId) continue;

          if (val === true) {
            toInsert.push(specId);
          } else if (val === false) {
            toDelete.push(specId);
          }
        }

        if (toInsert.length > 0) {
          await client.query(
            `
            INSERT INTO doctors_specifications_mapping (doctor_id, specification_id)
            SELECT $1, UNNEST($2::int[])
            ON CONFLICT DO NOTHING
            `,
            [doctorId, toInsert]
          );
        }

        if (toDelete.length > 0) {
          await client.query(
            `
            DELETE FROM doctors_specifications_mapping
            WHERE doctor_id = $1
            AND specification_id = ANY($2::int[])
            `,
            [doctorId, toDelete]
          );
        }
      }

      await client.query("COMMIT");

      return res.status(200).json({
        message: "DOCTOR_UPDATED",
        doctor: result.rows[0]
      });

    } catch (error) {
      await client.query("ROLLBACK");
      if (error.message === "NO_VALID_FIELDS") {
        return res.status(400).json({ error: "NO_VALID_FIELDS" });
      }

      console.error("Error updating doctor:", error);
      return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
    } finally {
      client.release();
    }
  });


  app.get("/api/doctors/me", firebaseAuth, async (req, res) => {
    const firebaseUid = req.firebaseUid;

    try {
      const doctorQuery = await db.query(
        `
        SELECT doctor_id
        FROM doctors_mobile_numbers
        WHERE firebase_uuid = $1 UNION SELECT doctor_id
        FROM doctors_email_numbers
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
        SELECT 
          d.*,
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
        WHERE d.id = $1        
        GROUP BY d.id;
        `,
        [doctorId]
      );

      const locationQuery = await db.query(
          `SELECT ST_X(location::geometry) AS longitude, 
          ST_Y(location::geometry) AS latitude 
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
        WHERE firebase_uuid = $1 UNION SELECT doctor_id
        FROM doctors_email_numbers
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

      // delete firebase users conditionally after DB commit
      for (const uid of firebaseUids) {
        try {
          await deleteFirebaseUserIfUnused(uid, admin);
        } catch (err) {
          console.error(`Failed to conditionally delete Firebase user ${uid}`, err);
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

  app.get("/api/doctors/fav", firebaseAuth, async (req, res) => {
    const firebaseUid = req.firebaseUid;

    try { 
      const ownerQuery = await db.query(`
        SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1 UNION SELECT owner_id FROM owners_email_numbers WHERE firebase_uuid = $1`,
      [firebaseUid]);

      if (ownerQuery.rows.length === 0) {
        return res.status(404).json({
          error: "OWNER_NOT_FOUND"
        });
      }

      const owner_id = ownerQuery.rows[0].owner_id;

      const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 20));
      const offset = parseInt(req.query.offset, 10) || 0;

      const favDocsQuery = await db.query(
        `SELECT d.id,
          d.full_name,
          d.profile_photo,
          d.dob,
          d.sex,
          d.is_ait,
          d.rating,
          d.address,
          d.created_at,
          NULL AS email,
          NULL AS mobile_numbers,
          ARRAY_AGG(DISTINCT ds.specification)
            FILTER (WHERE ds.specification IS NOT NULL) AS specifications
          FROM
          favorite_doctors fd
          LEFT JOIN doctors d
            ON fd.doctor_id = d.id
          LEFT JOIN doctors_mobile_numbers dmn
            ON dmn.doctor_id = d.id
          LEFT JOIN doctors_specifications_mapping dsm
            ON dsm.doctor_id = d.id
          LEFT JOIN doctors_specifications ds
            ON ds.id = dsm.specification_id
          WHERE fd.owner_id = $1
          GROUP BY d.id
          ORDER BY d.id ASC
          LIMIT $2 OFFSET $3;
          `,
          [owner_id, limit, offset]
      );

      const rows = favDocsQuery.rows;
      return res.status(200).json({
          data: rows,
          hasMore: rows.length === limit
      });

    } catch (error) {
      console.error(error);
      return res.status(500).json({
        error: "INTERNAL_SERVER_ERROR"
      });
    }
  });

  app.post("/api/doctors/fav", firebaseAuth, async (req, res) => {
    const firebaseUid = req.firebaseUid;
    const doctor_id = req.body.doctor_id;

    if (!doctor_id || typeof doctor_id !== 'string') return res.status(400).json({
      error: "INVALID_DOCTOR_ID_PROVIDED"
    });

    try {
      const ownerQuery = await db.query(
        `SELECT owner_id 
        FROM owners_mobile_numbers
        WHERE firebase_uuid = $1 UNION SELECT owner_id 
        FROM owners_email_numbers
        WHERE firebase_uuid = $1;`,
        [firebaseUid]
      );

      if (ownerQuery.rows.length === 0) return res.status(404).json({
        error: "OWNER_NOT_FOUND"
      });

      const owner_id = ownerQuery.rows[0].owner_id;

      const favDocQuery = await db.query(
        `INSERT INTO favorite_doctors 
        (owner_id, doctor_id)
        VALUES ($1, $2)
        ON CONFLICT DO NOTHING
        RETURNING id;`,
        [owner_id, doctor_id]
      );

      if (favDocQuery.rowCount === 0) return res.status(409).json({
        message: "DOCTOR_ALREADY_FAVORITED"
      });

      return res.status(201).json({
        message: "DOCTOR_FAVORITED"
      });

    } catch (error) {
      console.error(error);

      if (error.code === 23503) return res.status(404).json({
        error: "DOCTOR_NOT_FOUND"
      });

      return res.status(500).json({
        error: "INTERNAL_SERVER_ERROR"
      });
    }
  });

  app.delete("/api/doctors/fav", firebaseAuth, async (req, res) => {
    const firebaseUid = req.firebaseUid;
    const doctor_id = req.body.doctor_id;

    if (!doctor_id || typeof doctor_id !== 'string') return res.status(400).json({
      error: "INVALID_DOCTOR_ID_PROVIDED"
    });

    try {
      const ownerQuery = await db.query(
        `SELECT owner_id 
        FROM owners_mobile_numbers
        WHERE firebase_uuid = $1 UNION SELECT owner_id 
        FROM owners_email_numbers
        WHERE firebase_uuid = $1;`,
        [firebaseUid]
      );

      if (ownerQuery.rows.length === 0) return res.status(404).json({
        error: "OWNER_NOT_FOUND"
      });

      const owner_id = ownerQuery.rows[0].owner_id;

      const favDocDelQuery = await db.query(
        `DELETE FROM favorite_doctors 
        WHERE doctor_id = $1 AND owner_id = $2;`,
        [doctor_id, owner_id]
      );

      if (favDocDelQuery.rowCount === 0) {
        return res.status(404).json({
          error: "DOCTOR_NOT_IN_FAVORITES"
        });
      }

      return res.status(200).json({
        message: "DOCTOR_UNFAVORITED"
      });

    } catch (error) {
      console.error(error);
      
      return res.status(500).json({
        error: "INTERNAL_SERVER_ERROR"
      });
    }
  });

  app.get("/api/doctors/specifications", firebaseAuth, async (req, res) => {
    const firebaseUid = req.firebaseUid;

    try {
      const doctorQuery = await db.query(
        `SELECT doctor_id FROM doctors_mobile_numbers
        WHERE firebase_uuid = $1 UNION SELECT doctor_id FROM doctors_email_numbers
        WHERE firebase_uuid = $1;`,
        [firebaseUid]
      );

      if (doctorQuery.rows.length === 0) return res.status(404).json({
        error: "DOCTOR_NOT_FOUND"
      });

      const doctor_id = doctorQuery.rows[0].doctor_id;

      const specQuery = await db.query(
        `SELECT ds.specification 
        FROM doctors_specifications_mapping dsm
        INNER JOIN doctors_specifications ds
        ON ds.id = dsm.specification_id
        WHERE dsm.doctor_id = $1;`,
        [doctor_id]
      );

      return res.status(200).json(specQuery.rows);
    } catch (error) {
      console.error(error);
      return res.status(500).json({
        error: "INTERNAL_SERVER_ERROR"
      });
    }
  });

  app.post("/api/doctors/specifications", firebaseAuth, async (req, res) => {
    const firebaseUid = req.firebaseUid;
    const { specifications } = req.body;

    if (!Array.isArray(specifications) || specifications.length === 0) return res.status(400).json({
      error: "INVALID_SPECIFICATIONS"
    });

    const client = await db.connect();

    try {
      const doctorQuery = await client.query(
        `SELECT doctor_id FROM doctors_mobile_numbers
        WHERE firebase_uuid = $1 UNION SELECT doctor_id FROM doctors_email_numbers
        WHERE firebase_uuid = $1;`,
        [firebaseUid]
      );

      if (doctorQuery.rows.length === 0) return res.status(404).json({
        error: "DOCTOR_NOT_FOUND"
      });

      const doctor_id = doctorQuery.rows[0].doctor_id;

      await client.query("BEGIN");

      for (const idx of specifications) {
        if (!Number.isInteger(idx)) {
          await client.query("ROLLBACK");
          return res.status(400).json({
            error: "INVALID_SPECIFICATION"
          });
        }

        if (!(idx >= 1 && idx <= 107)) {
          await client.query("ROLLBACK");
          return res.status(400).json({
            error: "INVALID_SPECIFICATION"
          });
        }

        await client.query(
          `INSERT INTO doctors_specifications_mapping 
          (specification_id, doctor_id)
          VALUES ($1, $2) 
          ON CONFLICT DO NOTHING;`,
          [idx, doctor_id]
        );
      }

      await client.query("COMMIT");

      return res.status(200).json({
        message: "SPECIFICATIONS_ADDED_SUCCESSFULLY"
      });

    } catch (error) {
      await client.query("ROLLBACK");
      console.error(error);
      return res.status(500).json({
        error: "INTERNAL_SERVER_ERROR"
      });
    } finally {
      client.release();
    }
  });

  app.delete("/api/doctors/specifications", firebaseAuth, async (req, res) => {
    const firebaseUid = req.firebaseUid;
    const specification_id = Number(req.body.specification_id);

    if (!specification_id || Number.isNaN(specification_id)) return res.status(400).json({
      error: "INVALID_SPECIFICATIONS"
    });


    try {
      const doctorQuery = await db.query(
        `SELECT doctor_id FROM doctors_mobile_numbers
        WHERE firebase_uuid = $1 UNION SELECT doctor_id FROM doctors_email_numbers
        WHERE firebase_uuid = $1;`,
        [firebaseUid]
      );

      if (doctorQuery.rows.length === 0) return res.status(404).json({
        error: "DOCTOR_NOT_FOUND"
      });

      const doctor_id = doctorQuery.rows[0].doctor_id;

      if (!Number.isInteger(specification_id)) {
        return res.status(400).json({
          error: "INVALID_SPECIFICATION"
        });
      }

      if (!(specification_id >= 1 && specification_id <= 107)) {
        return res.status(400).json({
          error: "INVALID_SPECIFICATION"
        });
      }

      const delQuery = await db.query(
        `DELETE FROM doctors_specifications_mapping
        WHERE specification_id = $1 AND doctor_id = $2;`,
        [specification_id, doctor_id]
      );

      if (delQuery.rowCount === 0) return res.status(404).json({
        error: "SPECIFICATION_NOT_ASSIGNED"
      });

      return res.status(200).json({
        message: "SPECIFICATION_REMOVED_SUCCESSFULLY"
      });

    } catch (error) {
      console.error(error);
      return res.status(500).json({
        error: "INTERNAL_SERVER_ERROR"
      });
    } 
  });

  app.get("/api/doctors/nearby/:distKm", firebaseAuth, async (req, res) => {
    console.log("someone tryna find doctors nearby");
    const firebaseUid = req.firebaseUid;
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);

    const distKm = Number(req.params.distKm);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 20));
    const offset = parseInt(req.query.offset, 10) || 0;

    if (
      Number.isNaN(distKm) || distKm <= 0 ||
      Number.isNaN(lat) || lat < -90 || lat > 90 ||
      Number.isNaN(lng) || lng < -180 || lng > 180
    ) {
      return res.status(400).json({
        error: "INVALID_DISTANCE_OR_COORDINATES"
      });
    }

    const dist = distKm*1000;

    try {
      const ownerQuery = await db.query(
        `SELECT owner_id FROM owners_mobile_numbers 
        WHERE firebase_uuid = $1 UNION SELECT owner_id FROM owners_email_numbers 
        WHERE firebase_uuid = $1;`,
        [firebaseUid]
      );

      if (ownerQuery.rows.length === 0) return res.status(404).json({
        error: "OWNER_NOT_FOUND"
      });

      const owner_id = ownerQuery.rows[0].owner_id;

      await db.query(
        `UPDATE owners 
        SET location = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
        WHERE id = $3`,
        [lng, lat, owner_id]
      );

      const doctors = await db.query(
        `SELECT d.id,
          d.full_name,
          d.profile_photo,
          d.is_vd,
          d.is_ait,
          d.is_vp,
          d.reviewed,
          d.rating,
          d.rating_count,
          d.completed_appointments_count,
          d.address,
          d.fees_schedule,
          ST_Y(d.location::geometry) AS lat,
          ST_X(d.location::geometry) AS lng,
          NULL AS email,
          NULL AS mobile_numbers,
          ARRAY_AGG(DISTINCT ds.specification)
            FILTER (WHERE ds.specification IS NOT NULL) AS specifications,
          ST_Distance(
            d.location,
            ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography
          ) AS distance
        FROM doctors d
        LEFT JOIN doctors_mobile_numbers dmn
          ON dmn.doctor_id = d.id
        LEFT JOIN doctors_specifications_mapping dsm
          ON dsm.doctor_id = d.id
        LEFT JOIN doctors_specifications ds
          ON dsm.specification_id = ds.id
        WHERE ST_DWithin(
            d.location,
            ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography,
            $1
          )
        GROUP BY d.id
        ORDER BY distance ASC, d.id ASC
        LIMIT $4 OFFSET $5;`,
        [dist, lng, lat, limit, offset]
      );

      return res.status(200).json({
          data: doctors.rows,
          hasMore: doctors.rows.length === limit
      });

    } catch (error) {
      console.error(error);
      return res.status(500).json({
        error: "INTERNAL_SERVER_ERROR"
      });
    }
  });

  app.get("/api/doctors/search", firebaseAuth, async (req, res) => {
    const cats = req.query.categories;
    const name = req.query.name;
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 20));
    const offset = parseInt(req.query.offset, 10) || 0;

    let categories = [];

    if (cats && typeof cats === 'string') {
      categories = cats.split(",").map(c => c.trim());
    }

    if (name && typeof name !== 'string') {
      return res.status(400).json({
        error: "INVALID_DOCTOR_NAME"
      });
    }

    try {
      let query = '';
      let values = [];

      if (name === "") {
        if (categories.length > 0) {
          query = `SELECT d.id, d.full_name, d.profile_photo, d.dob, d.sex, d.language_pref, d.address, d.facebook_id, d.instagram_id, d.is_vd, d.is_vp, d.is_ait, d.fees_schedule, d.rating, d.rating_count, d.reviewed, d.completed_appointments_count, d.created_at, ST_X(d.location::geometry) AS lng, ST_Y(d.location::geometry) AS lat,
          ARRAY_AGG(DISTINCT ds.specification) 
            FILTER (WHERE ds.specification IS NOT NULL) AS specifications,
          NULL AS email,
          NULL AS mobile_numbers
          FROM doctors d
          LEFT JOIN doctors_mobile_numbers dmn
            ON d.id = dmn.doctor_id
          LEFT JOIN doctors_specifications_mapping dsm
            ON d.id = dsm.doctor_id
          JOIN doctors_specifications ds
            ON dsm.specification_id = ds.id
          WHERE ds.specification = ANY($1::text[])
          GROUP BY d.id
          HAVING COUNT(DISTINCT ds.specification) >= 1
          ORDER BY d.id ASC
          LIMIT $2 OFFSET $3;`

          values = [categories, limit, offset];
        } else {
          return res.status(400).json({
            error: "INSUFFICIENT_DATA"
          });
        }
      } else {
        if (categories.length > 0) {
          query = `SELECT d.id, d.full_name, d.profile_photo, d.dob, d.sex, d.language_pref, d.address, d.facebook_id, d.instagram_id, d.is_vd, d.is_vp, d.is_ait, d.fees_schedule, d.rating, d.rating_count, d.reviewed, d.completed_appointments_count, d.created_at, ST_X(d.location::geometry) AS lng, ST_Y(d.location::geometry) AS lat,
          ARRAY_AGG(DISTINCT ds.specification) 
            FILTER (WHERE ds.specification IS NOT NULL) AS specifications,
          NULL AS email,
          NULL AS mobile_numbers, 
          ts_rank(d.search_vector_name, websearch_to_tsquery('english', $1)) AS rank
          FROM doctors d
          LEFT JOIN doctors_mobile_numbers dmn
            ON d.id = dmn.doctor_id
          LEFT JOIN doctors_specifications_mapping dsm
            ON d.id = dsm.doctor_id
          JOIN doctors_specifications ds
            ON dsm.specification_id = ds.id
          WHERE ds.specification = ANY($2::text[])
          AND d.search_vector_name @@ websearch_to_tsquery('english', $1)
          GROUP BY d.id
          ORDER BY rank DESC, d.id ASC
          LIMIT $3 OFFSET $4;`

          values = [name, categories, limit, offset];
        } else {
          query = `SELECT d.id, d.full_name, d.profile_photo, d.dob, d.sex, d.language_pref, d.address, d.facebook_id, d.instagram_id, d.is_vd, d.is_vp, d.is_ait, d.fees_schedule, d.rating, d.rating_count, d.reviewed, d.completed_appointments_count, d.created_at, ST_X(d.location::geometry) AS lng, ST_Y(d.location::geometry) AS lat,
          ARRAY_AGG(DISTINCT ds.specification) 
            FILTER (WHERE ds.specification IS NOT NULL) AS specifications,
          NULL AS email,
          NULL AS mobile_numbers, 
          ts_rank(d.search_vector_name, websearch_to_tsquery('english', $1)) AS rank
          FROM doctors d
          LEFT JOIN doctors_mobile_numbers dmn
            ON d.id = dmn.doctor_id
          LEFT JOIN doctors_specifications_mapping dsm
            ON d.id = dsm.doctor_id
          LEFT JOIN doctors_specifications ds
            ON ds.id = dsm.specification_id
          WHERE d.search_vector_name @@ websearch_to_tsquery('english', $1)
          GROUP BY d.id
          ORDER BY rank DESC, d.id ASC
          LIMIT $2 OFFSET $3;`

          values = [name, limit, offset];
        }
      }

      

      const docSearch = await db.query(query, values);

      const rows = docSearch.rows;

      return res.status(200).send({
          data: rows,
          hasMore: rows.length === limit
      });
    } catch (error) {
      console.error("Error: ", error);
      return res.status(500).json({
        error: "INTERNAL_SERVER_ERROR"
      });
    }
  });

  app.get("/api/doctors/all", firebaseAuth, async (req, res) => {
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 20));
    const offset = parseInt(req.query.offset, 10) || 0;

    try {
      const query = `
        SELECT d.id, d.full_name, d.profile_photo, d.dob, d.sex, d.language_pref, d.address, d.facebook_id, d.instagram_id, d.is_vd, d.is_vp, d.is_ait, d.fees_schedule, d.rating, d.rating_count, d.reviewed, d.completed_appointments_count, d.created_at, ST_X(d.location::geometry) AS lng, ST_Y(d.location::geometry) AS lat,
        ARRAY_AGG(DISTINCT ds.specification) 
          FILTER (WHERE ds.specification IS NOT NULL) AS specifications,
        NULL AS email,
        NULL AS mobile_numbers
        FROM doctors d
        LEFT JOIN doctors_mobile_numbers dmn
          ON d.id = dmn.doctor_id
        LEFT JOIN doctors_specifications_mapping dsm
          ON d.id = dsm.doctor_id
        LEFT JOIN doctors_specifications ds
          ON ds.id = dsm.specification_id
        GROUP BY d.id
        ORDER BY d.created_at DESC, d.id ASC
        LIMIT $1 OFFSET $2;
      `;

      const values = [limit, offset];
      const docSearch = await db.query(query, values);
      const rows = docSearch.rows;

      return res.status(200).send({
          data: rows,
          hasMore: rows.length === limit
      });
    } catch (error) {
      console.error("Error fetching all doctors: ", error);
      return res.status(500).json({
        error: "INTERNAL_SERVER_ERROR"
      });
    }
  });

};
