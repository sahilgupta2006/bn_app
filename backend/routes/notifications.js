const db = require("../db");
const firebaseAuth = require("../middlewares/firebaseAuth");
const { updateNotification, deleteNotification } = require("../utils/notificationsHandler");

module.exports = function (app) {
    app.get("/api/notifications", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const user_type = req.query.user_type;

        const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 20));
        const offset = parseInt(req.query.offset, 10) || 0;

        if (!user_type || !["DOCTOR", "OWNER"].includes(user_type)) 
            return res.status(400).json({error: "INVALID_PARAMETERS"});

        try {
            if (user_type === "DOCTOR") {
                const doctorQuery = await db.query(
                    `SELECT doctor_id FROM doctors_mobile_numbers WHERE firebase_uuid = $1 UNION SELECT doctor_id FROM doctors_email_numbers WHERE firebase_uuid = $1;`,
                    [firebaseUid]
                );

                if (doctorQuery.rows.length === 0) return res.status(404).json({
                    error: "DOCTOR_NOT_FOUND"
                });

                const doctor_id = doctorQuery.rows[0].doctor_id;

                const notifiQuery = await db.query(
                    `SELECT * FROM notifications WHERE user_id = $1 AND user_type = $2 ORDER BY 
                    created_at DESC LIMIT $3 OFFSET $4;`,
                    [doctor_id, user_type, limit, offset]
                );

                const rows = notifiQuery.rows;

                return res.status(200).json({
                    data: rows,
                    hasMore: rows.length === limit
                });
            } else {
                const ownerQuery = await db.query(
                    `SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1 UNION SELECT owner_id FROM owners_email_numbers WHERE firebase_uuid = $1;`,
                    [firebaseUid]
                );

                if (ownerQuery.rows.length === 0) return res.status(404).json({
                    error: "OWNER_NOT_FOUND"
                });

                const owner_id = ownerQuery.rows[0].owner_id;

                const notifiQuery = await db.query(
                    `SELECT * FROM notifications WHERE user_id = $1 AND user_type = $2 ORDER BY 
                    created_at DESC LIMIT $3 OFFSET $4;`,
                    [owner_id, user_type, limit, offset]
                );

                const rows = notifiQuery.rows;

                return res.status(200).json({
                    data: rows,
                    hasMore: rows.length === limit
                });
            }
        } catch (error) {
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });
        }
    });

    app.patch("/api/notifications", firebaseAuth, async (req, res) => {
        const firebaseUid= req.firebaseUid;
        const user_type = req.query.user_type;

        const updateBody = req.body;

        const notification_id = req.query.notification_id;

        if (!updateBody || !user_type || !notification_id || !["DOCTOR", "OWNER"].includes(user_type)) 
            return res.status(400).json({error: "INVALID_PARAMETERS"});

        try {
            if (user_type === "DOCTOR") {
                const doctorQuery = await db.query(
                    `SELECT doctor_id FROM doctors_mobile_numbers WHERE firebase_uuid = $1 UNION SELECT doctor_id FROM doctors_email_numbers WHERE firebase_uuid = $1;`,
                    [firebaseUid]
                );

                if (doctorQuery.rows.length === 0) return res.status(404).json({
                    error: "DOCTOR_NOT_FOUND"
                });

                const doctor_id = doctorQuery.rows[0].doctor_id;

                const row = await updateNotification(db, doctor_id, "DOCTOR", notification_id, updateBody);

                if (row)
                    return res.status(200).json(row);
                else return res.status(404).json({error: "NOTIFICATION_NOT_FOUND"});
            } else {
                const ownerQuery = await db.query(
                    `SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1 UNION SELECT owner_id FROM owners_email_numbers WHERE firebase_uuid = $1;`,
                    [firebaseUid]
                );

                if (ownerQuery.rows.length === 0) return res.status(404).json({
                    error: "OWNER_NOT_FOUND"
                });

                const owner_id = ownerQuery.rows[0].owner_id;

                const row = await updateNotification(db, owner_id, "OWNER", notification_id, updateBody);

                if (row)
                    return res.status(200).json(row);
                else return res.status(404).json({error: "NOTIFICATION_NOT_FOUND"});
            }
        } catch (error) {
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });
        }
    });

    app.delete("/api/notifications", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const user_type = req.query.user_type;
        
        const notification_id = req.query.notification_id;

        if (!user_type || !notification_id || !["DOCTOR", "OWNER"].includes(user_type)) 
            return res.status(400).json({error: "INVALID_PARAMETERS"});

        try {
            if (user_type === "DOCTOR") {
                const doctorQuery = await db.query(
                    `SELECT doctor_id FROM doctors_mobile_numbers WHERE firebase_uuid = $1 UNION SELECT doctor_id FROM doctors_email_numbers WHERE firebase_uuid = $1;`,
                    [firebaseUid]
                );

                if (doctorQuery.rows.length === 0) return res.status(404).json({
                    error: "DOCTOR_NOT_FOUND"
                });

                const doctor_id = doctorQuery.rows[0].doctor_id;

                const success = await deleteNotification(db, doctor_id, "DOCTOR", notification_id);

                if (success) return res.status(200).json({
                    message: "DELETION_SUCCESSFUL"
                });

                return res.status(404).json({
                    error: "NOTIFICATION_NOT_FOUND"
                });
            } else {
                const ownerQuery = await db.query(
                    `SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1 UNION SELECT owner_id FROM owners_email_numbers WHERE firebase_uuid = $1;`,
                    [firebaseUid]
                );

                if (ownerQuery.rows.length === 0) return res.status(404).json({
                    error: "OWNER_NOT_FOUND"
                });

                const owner_id = ownerQuery.rows[0].owner_id;

                const success = await deleteNotification(db, owner_id, "OWNER", notification_id);

                if (success) return res.status(204).json({
                    message: "DELETION_SUCCESSFUL"
                });

                return res.status(404).json({
                    error: "NOTIFICATION_NOT_FOUND"
                });
            }
        } catch (error) {
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });
        }
    });
};