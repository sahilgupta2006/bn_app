const db = require("../db");
const firebaseAuth = require("../middlewares/firebaseAuth");

module.exports = function doctorQualificationsRoute(app) {

    app.post("/api/doctors-qualifications", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const {
            proof_document,
            degree_qualification,
            institution
        } = req.body;

        if (!proof_document || !degree_qualification || !institution) {
            return res.status(400).json({
                error: "MISSING_REQUIRED_FIELDS"
            });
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
                return res.status(404).json({
                    error: "DOCTOR_NOT_FOUND"
                });
            }

            const doctorId = doctorRes.rows[0].doctor_id;

            await db.query(
                `
                INSERT INTO doctors_qualifications
                (doctor_id, proof_document, degree_qualification, institution)
                VALUES ($1, $2, $3, $4)
                `,
                [doctorId, proof_document, degree_qualification, institution]
            );

            return res.status(201).json({
                message: "QUALIFICATION_ADDED"
            });

        } catch (error) {
            if (error.code === "23505") {
                return res.status(409).json({
                    error: "QUALIFICATION_ALREADY_EXISTS"
                });
            }

            console.error("Error adding qualification:", error);
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });
        }
    });

    app.get("/api/doctors-qualifications", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        console.log("someone tryna fetch qualifications.");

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
                return res.status(404).json({
                    error: "DOCTOR_NOT_FOUND"
                });
            }

            const doctorId = doctorRes.rows[0].doctor_id;

            const result = await db.query(
                `
                SELECT *
                FROM doctors_qualifications
                WHERE doctor_id = $1
                ORDER BY created_at DESC
                `,
                [doctorId]
            );

            return res.status(200).json(result.rows);

        } catch (error) {
            console.error("Error fetching qualifications:", error);
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });
        }
    });

    app.patch("/api/doctors-qualifications/:id", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const qualificationId = req.params.id;
        const payload = req.body;

        const ALLOWED_FIELDS = new Set([
            "proof_document",
            "degree_qualification",
            "institution"
        ]);

        const fields = Object.keys(payload || {}).filter(
            key => ALLOWED_FIELDS.has(key)
        );

        if (fields.length === 0) {
            return res.status(400).json({
                error: "NO_VALID_FIELDS"
            });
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
                return res.status(404).json({
                    error: "DOCTOR_NOT_FOUND"
                });
            }

            const doctorId = doctorRes.rows[0].doctor_id;

            const setClauses = [];
            const values = [];
            let idx = 1;

            for (const key of fields) {
                setClauses.push(`${key} = $${idx}`);
                values.push(payload[key]);
                idx++;
            }

            values.push(qualificationId, doctorId);

            const query = `
                UPDATE doctors_qualifications
                SET ${setClauses.join(", ")}
                WHERE id = $${idx}
                  AND doctor_id = $${idx + 1}
                RETURNING *
            `;

            const result = await db.query(query, values);

            if (result.rows.length === 0) {
                return res.status(404).json({
                    error: "QUALIFICATION_NOT_FOUND"
                });
            }

            return res.status(200).json(result.rows[0]);

        } catch (error) {
            console.error("Error updating qualification:", error);
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });
        }
    });

    app.delete("/api/doctors-qualifications/:id", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const qualificationId = req.params.id;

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
                return res.status(404).json({
                    error: "DOCTOR_NOT_FOUND"
                });
            }

            const doctorId = doctorRes.rows[0].doctor_id;

            const result = await db.query(
                `
                DELETE FROM doctors_qualifications
                WHERE id = $1 AND doctor_id = $2
                `,
                [qualificationId, doctorId]
            );

            if (result.rowCount === 0) {
                return res.status(404).json({
                    error: "QUALIFICATION_NOT_FOUND"
                });
            }

            return res.status(204).send();

        } catch (error) {
            console.error("Error deleting qualification:", error);
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });
        }
    });
    
};
