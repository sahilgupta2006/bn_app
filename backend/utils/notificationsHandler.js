const ALLOWED_UPDATE_FIELDS = ["read"];

const admin = require("../firebase");

// Contextual titles for FCM push notifications per notification type
const NOTIFICATION_TITLES = {
    APPOINTMENT_REQUEST:   "New Appointment Request",
    APPOINTMENT_ACCEPTED:  "Appointment Accepted",
    APPOINTMENT_REJECTED:  "Appointment Rejected",
    APPOINTMENT_PROPOSED:  "New Proposal Received",
    APPOINTMENT_CONFIRMED: "Appointment Confirmed!",
    APPOINTMENT_CANCELLED: "Appointment Cancelled",
    APPOINTMENT_COMPLETED: "Appointment Completed",
};

const addNotification = async (db, user_id, user_type, body, type, data) => {
    try {
        const insertquery = await db.query(
            `INSERT INTO notifications (user_type, user_id, type, body, data)
            VALUES ($1, $2, $3, $4, $5) RETURNING *;`,
            [user_type, user_id, type, body, data]
        );

        if (insertquery.rowCount === 0) return undefined;

        const row = insertquery.rows[0];

        return row;
    } catch (error) {
        throw new Error(error);
    }
};

const updateNotification = async (db, user_id, user_type, notification_id, updateBody) => {
    try {

        let query = "UPDATE notifications SET ";
        let values = [];

        let i = 1;
        for (const [k,v] of Object.entries(updateBody)) {
            if (ALLOWED_UPDATE_FIELDS.includes(k)) {
                query += `${k} = $${i} ,`;
                i += 1;
                values.push(v);
            }
        }

        if (values.length === 0) return undefined;

        query = query.slice(0, -1);

        query += `WHERE id = $${i} AND user_id = $${i+1} AND user_type = $${i+2} RETURNING *;`;
        values.push(notification_id);
        values.push(user_id);
        values.push(user_type);

        // values.push(v);

        const updateQuery = await db.query(
            query,
            values
        );

        if (updateQuery.rowCount === 0) return undefined;

        const row = updateQuery.rows[0];

        return row;
    } catch (error) {
        throw new Error(error);
    }
};

const deleteNotification = async (db, user_id, user_type, notification_id) => {
    try {
        const delQuery = await db.query(`
            DELETE FROM notifications WHERE id = $1 AND user_id = $2 AND user_type = $3;`,
        [notification_id, user_id, user_type]);

        if (delQuery.rowCount === 0) return false;

        return true;
    } catch (error) {
        throw new Error(error);
    }
};

const createNotificationAndSendFCM = async (db, user_type, user_id, body, data, type) => {
    try {
        const notification = await addNotification(db, user_id, user_type, body, type, data);
        if (!notification) return undefined;

        const docDevTokens = await db.query(
            `SELECT fcm_token FROM device_tokens 
            WHERE user_type = $1 AND user_id = $2;`,
            [user_type, user_id]
        );

        const tokens = docDevTokens.rows.map(r => r.fcm_token);

        let response = undefined;
        if (tokens.length > 0) {
            response = await admin.messaging().sendEachForMulticast({
                tokens,
                notification: {
                    title: NOTIFICATION_TITLES[type] || "Appointment Update",
                    body: body
                },
                data: {
                    notification_id: notification.id.toString(), // force string for reliability
                    type: type,
                    target_role: user_type, // Enforce role verification on clients
                    ...(data["appointment_id"] ? { appointment_id: data["appointment_id"].toString() } : {})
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

        return true;
    } catch (notificationError) {
        console.log("FCM error:", notificationError);
        return undefined;
    }
};

module.exports = {addNotification, updateNotification, deleteNotification, createNotificationAndSendFCM};