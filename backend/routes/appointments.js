
const firebaseAuth = require("../middlewares/firebaseAuth");
const admin = require("firebase-admin");
const db = require("../db");

module.exports = function (app) {
    app.post("/api/appointments", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const { doctor_id, cattle_ids, description_text, appointment_type } = req.body;

        if (!doctor_id || !Array.isArray(cattle_ids) || cattle_ids.length === 0 ||
            !appointment_type || !["GEN_MED", "VACCINATION", "TBD", "PREGNANCY"].includes(appointment_type)) {
            return res.status(400).json({ error: "INVALID_INPUT" });
        }

        const client = await db.connect();
        let appointment_id;

        try {
            await client.query("BEGIN");

            const ownerQuery = await client.query(
                `SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1;`,
                [firebaseUid]
            );

            if (ownerQuery.rows.length === 0) {
                await client.query("ROLLBACK");
                return res.status(404).json({ error: "OWNER_NOT_FOUND" });
            }

            const owner_id = ownerQuery.rows[0].owner_id;

            const doctorCheck = await client.query(
                `SELECT id FROM doctors WHERE id = $1`,
                [doctor_id]
            );

            if (doctorCheck.rows.length === 0) {
                await client.query("ROLLBACK");
                return res.status(404).json({ error: "DOCTOR_NOT_FOUND" });
            }

            const cattleCheck = await client.query(
                `SELECT id FROM cattles WHERE id = ANY($1) AND owner_id = $2`,
                [cattle_ids, owner_id]
            );

            if (cattleCheck.rows.length !== cattle_ids.length) {
                await client.query("ROLLBACK");
                return res.status(403).json({ error: "INVALID_CATTLE_OWNERSHIP" });
            }

            const appointmentResult = await client.query(
                `INSERT INTO doctors_appointments 
                (doctor_id, owner_id, description_text, appointment_type) 
                VALUES ($1, $2, $3, $4) 
                RETURNING id;`,
                [doctor_id, owner_id, description_text || null, appointment_type]
            );

            appointment_id = appointmentResult.rows[0].id;

            const values = cattle_ids.map((_, i) => `($1, $${i + 2})`).join(",");

            await client.query(
                `INSERT INTO cattles_in_appointments (appointment_id, cattle_id)
                 VALUES ${values}`,
                [appointment_id, ...cattle_ids]
            );

            await client.query("COMMIT");

        } catch (err) {
            await client.query("ROLLBACK");
            console.error(err);
            client.release();
            return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        }

        client.release();

        try {
            const docDevTokens = await db.query(
                `SELECT fcm_token FROM device_tokens 
                 WHERE user_type = 'DOCTOR' AND user_id = $1;`,
                [doctor_id]
            );

            const tokens = docDevTokens.rows.map(r => r.fcm_token);

            let response = undefined;
            if (tokens.length > 0) {
                response = await admin.messaging().sendEachForMulticast({
                    tokens,
                    notification: {
                        title: "New Appointment Request",
                        body: "A cattle owner has requested a consultation."
                    },
                    data: {
                        appointment_id: appointment_id.toString(),
                        type: "NEW_APPOINTMENT"
                    }
                });
            }

            if (response) {
                for (let i = 0; i < response.responses.length; i++) {
                    const resp = response.responses[i];

                    if (!resp.success && resp.error?.code === 'messaging/registration-token-not-registered') {
                        await db.query(
                        `DELETE FROM device_tokens WHERE fcm_token = $1;`,
                        [tokens[i]]
                        );
                    }
                }
            }
        } catch (fcmError) {
            console.log("FCM error:", fcmError);
        }

        return res.status(201).json({ appointment_id });
    });

    app.delete("/api/appointments", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;

        const { fcm_token, user_role } = req.body;

        if (!fcm_token || !user_role || !["OWNER", "DOCTOR"].includes(user_role)) return res.status(400).json({
            error: "MISSING_REQUIRED_FIELDS"
        });

        try {
            let user_id = undefined;

            if (user_role === "OWNER") {
                const ownerQuery = await db.query(
                    `SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1;`,
                    [firebaseUid]
                );

                if (ownerQuery.rows.length === 0) {
                    return res.status(404).json({
                        error: "OWNER_NOT_FOUND"
                    });
                }

                user_id = ownerQuery.rows[0].owner_id;
            } else {
                const doctorQuery = await db.query(
                    `SELECT doctor_id FROM doctors_mobile_numbers WHERE firebase_uuid = $1;`,
                    [firebaseUid]
                );

                if (doctorQuery.rows.length === 0) {
                    return res.status(404).json({
                        error: "DOCTOR_NOT_FOUND"
                    });
                }

                user_id = doctorQuery.rows[0].doctor_id;
            }

            if (!user_id) return res.status(404).json({
                error: "USER_NOT_FOUND"
            });

            const ownershipQuery = await db.query(
                `SELECT user_id FROM device_tokens WHERE user_id = $1 AND fcm_token = $2 AND user_type = $3;`,
                [user_id, fcm_token, user_role]
            );

            if (ownershipQuery.rows.length === 0) {
                return res.status(403).json({
                    error: "PERMISSION_DENIED"
                });
            }

            await db.query(`DELETE FROM device_tokens WHERE user_id = $1 AND fcm_token = $2 AND user_type = $3;`,
                [user_id, fcm_token, user_role]
            );

            return res.status(200).json({
                message: "DELETION_SUCCESSFUL"
            });
        } catch (error) {
            console.error("Error: ", error);
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });
        }
    });
};
