const db = require("../db");
const firebaseAuth = require("../middlewares/firebaseAuth");
const isValidISODob = require("../utils/isValidDob");
const { isValidLanguagePref } = require("../utils/checkLanguagePref");
const buildUpdateQuery = require("../utils/buildUpdateQuery");
const admin = require("firebase-admin");
const { deleteFirebaseUserIfUnused } = require("../utils/firebaseAuthUtils");

const OWNER_ALLOWED_FIELDS = new Set([
  "profile_photo",
  "gstin",

  "full_name",
  "dob",
  "sex",
  "language_pref",
  "location",
  "address",
  "facebook_id",
  "instagram_id"
]);

module.exports = function ownersRouter(app) {
    app.patch("/api/owners/me", firebaseAuth, async (req, res) => {
        try {
            const firebaseUid = req.firebaseUid;
            const payload = req.body;
            
            const ownerRes = await db.query(
                `SELECT owner_id 
                FROM owners_mobile_numbers 
                WHERE firebase_uuid = $1 UNION SELECT owner_id 
                FROM owners_email_numbers 
                WHERE firebase_uuid = $1`,
                [firebaseUid]
            );

            if (ownerRes.rows.length === 0) {
                return res.status(403).json({
                    error: "NOT_AN_OWNER"
                });
            }

            const ownerId = ownerRes.rows[0].owner_id;

            if (payload.dob && !isValidISODob(payload.dob)) {
                return res.status(400).json({
                    error: "INVALID_DOB"
                });
            }

            if (payload.language_pref && !isValidLanguagePref(payload.language_pref)) {
                return res.status(400).json({
                    error: "INVALID_LANGUAGE_PREF"
                });
            }

            const query = buildUpdateQuery(
                "owners",
                "id",
                ownerId,
                payload,
                OWNER_ALLOWED_FIELDS
            );

            const result = await db.query(query.text, query.values);

            return res.status(200).json({
                message: "OWNER_UPDATED",
                owner: result.rows[0]
            });
        } catch (error) {

            if (error.message === "NO_VALID_FIELDS") {
                return res.status(400).json({ error: "NO_VALID_FIELDS" });
            }

            console.error("Error occured during updating owner record: ", error);
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });
        }
    });

    app.get("/api/owners/me", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;

        try {
            const ownerQuery = await db.query(`
                SELECT owner_id 
                FROM owners_mobile_numbers 
                WHERE firebase_uuid = $1 UNION SELECT owner_id 
                FROM owners_email_numbers 
                WHERE firebase_uuid = $1;
                `,
            [firebaseUid]);

            if (ownerQuery.rows.length === 0) {
                return res.status(404).json({
                    error: "OWNER_NOT_FOUND"
                });
            }

            const owner_id = ownerQuery.rows[0].owner_id;

            const ownerRes = await db.query(
                `
                SELECT 
                o.*,
                JSON_AGG(
                    JSON_BUILD_OBJECT(
                        'number', omn.mobile_number, 
                        'is_primary', omn.is_primary
                    )
                ) FILTER (WHERE omn.mobile_number IS NOT NULL) AS mobile_numbers
                FROM owners o
                LEFT JOIN owners_mobile_numbers omn
                ON omn.owner_id = o.id
                WHERE o.id = $1        
                GROUP BY o.id;
                `,
                [owner_id]
            );

            const locationQuery = await db.query(
                `SELECT ST_X(location::geometry) AS longitude, 
                ST_Y(location::geometry) AS latitude 
                FROM owners
                WHERE id = $1;`,
                [owner_id] 
            );

            ownerRes.rows[0].location = {
                lat: locationQuery.rows[0].latitude,
                lng: locationQuery.rows[0].longitude
            }

            return res.status(200).json(ownerRes.rows[0]);
        } catch (error) {
            console.log("Error while fetching owner record: ", error);
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });
        }
    });

    app.delete("/api/owners/me", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const client = await db.connect();

        try {
            await client.query("BEGIN");

            const ownerQuery = await client.query(
                `
                SELECT owner_id 
                FROM owners_mobile_numbers 
                WHERE firebase_uuid = $1 UNION SELECT owner_id 
                FROM owners_email_numbers 
                WHERE firebase_uuid = $1
                `,
                [firebaseUid]
            );

            if (ownerQuery.rows.length === 0) {
                await client.query("ROLLBACK");
                return res.status(404).json({ error: "OWNER_NOT_FOUND" });
            }

            const ownerId = ownerQuery.rows[0].owner_id;

            const firebaseUidsRes = await client.query(
                `
                SELECT firebase_uuid
                FROM owners_mobile_numbers
                WHERE owner_id = $1
                `,
                [ownerId]
            );

            const firebaseUids = firebaseUidsRes.rows.map(r => r.firebase_uuid);

            await client.query(
                `DELETE FROM owners WHERE id = $1`,
                [ownerId]
            );

            await client.query("COMMIT");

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
            console.error("Error deleting owner:", error);
            return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        } finally {
            client.release();
        }
    });
};
