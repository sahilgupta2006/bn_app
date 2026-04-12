
const firebaseAuth = require("../middlewares/firebaseAuth");
const admin = require("firebase-admin");
const db = require("../db");

const {addNotification, createNotificationAndSendFCM, deleteNotification, updateNotification} = require('../utils/notificationsHandler');

module.exports = function (app) {
    app.post("/api/appointments", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const { doctor_id, cattle_ids, description_text, appointment_types } = req.body;

        if (
            !doctor_id ||
            !Array.isArray(cattle_ids) ||
            cattle_ids.length === 0 ||
            !Array.isArray(appointment_types) ||
            appointment_types.length === 0
        ) {
            return res.status(400).json({ error: "INVALID_INPUT" });
        }

        for (let i = 0 ; i < appointment_types.length ; i++) {
            if (!["GEN_MED", "VACCINATION", "TBD", "PREGNANCY"].includes(appointment_types[i])) {
                return res.status(400).json({
                    error: "INVALID_APPOINTMENT_TYPE"
                });
            }
        }

        const client = await db.connect();
        let appointment_id;
        let f = false;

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
                (doctor_id, owner_id, description_text) 
                VALUES ($1, $2, $3) 
                RETURNING id;`,
                [doctor_id, owner_id, description_text || null]
            );

            appointment_id = appointmentResult.rows[0].id;

            const values = cattle_ids.map((_, i) => `($1, $${i + 2})`).join(",");

            await client.query(
                `INSERT INTO cattles_in_appointments (appointment_id, cattle_id)
                 VALUES ${values}`,
                [appointment_id, ...cattle_ids]
            );

            const typeValues = appointment_types
                .map((_, i) => `($1, $${i + 2})`)
                .join(",");

            await client.query(
                `INSERT INTO appointment_types_mapping (appointment_id, appointment_type)
                VALUES ${typeValues}`,
                [appointment_id, ...appointment_types]
            );

            await client.query("COMMIT");
            f = true;

        } catch (err) {
            f = false;
            await client.query("ROLLBACK");
            console.error(err);
            client.release();
            return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        }
        
        client.release();
        if (f) {
            const success = await createNotificationAndSendFCM(db, "DOCTOR",
                doctor_id, "A cattle owner has requested a consultation.", {
                    appointment_type: "APPOINTMENT_REQUEST", appointment_id: appointment_id 
                }, "APPOINTMENT_REQUEST"
            );

            if (success) return res.status(201).json({appointment_id});
            return res.status(500).json({error: "INTERNAL_SERVER_ERROR"});
        } 
    });

    app.patch("/api/appointments/:id/status", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const appointment_id = req.params.id;
        const status = req.body.status;

        const { role } = req.body;

        if (!role || !status || !['ACCEPTED', 'REJECTED', 'CANCELLED'].includes(status)) {
            return res.status(400).json({
                error: "INVALID_DATA"
            });
        }

        let f = false;
        try {

            if (role === "owner") {
                if (status !== "CANCELLED") {
                    return res.status(403).json({
                        error: "PERMISSION_DENIED"
                    });
                }

                const ownerQuery = await db.query(`
                    SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1;`,
                [firebaseUid]);

                if (ownerQuery.rows.length === 0) {
                    return res.status(403).json({
                        error: "NOT_AN_OWNER"
                    });
                }

                const owner_id = ownerQuery.rows[0].owner_id;

                const accessCheck = await db.query(
                    `UPDATE doctors_appointments SET status = $1 WHERE id = $2 AND owner_id = $3 RETURNING *;`,
                    [status, appointment_id, owner_id]
                );

                if (accessCheck.rowCount === 0) {
                    return res.status(404).json({
                        error: "PROVIDED_APPOINTMENT_WAS_NOT_FOUND"
                    });
                }

                const doctor_id = accessCheck.rows[0].doctor_id;

                const success = await createNotificationAndSendFCM(db, "DOCTOR", doctor_id, 
                    "Cattle Owner has cancelled the requested appointment", 
                    {
                        appointment_id: appointment_id
                    },
                    "APPOINTMENT_CANCELLED"
                );

                if (success) return res.status(200).json({
                    message: "APPOINTMENT_UPDATION_SUCCESSFUL"
                });

                throw new Error("INTERNAL_SERVER_ERROR");
            } else if (role === "doctor") {
                if (status === "CANCELLED") return res.status(403).json({
                    error: "PERMISSION_DENIED"
                });

                const doctorQuery = await db.query(`
                    SELECT doctor_id FROM doctors_mobile_numbers WHERE firebase_uuid = $1;`,
                [firebaseUid]);

                if (doctorQuery.rows.length === 0) {
                    return res.status(403).json({
                        error: "NOT_A_DOCTOR"
                    });
                }

                const doctor_id = doctorQuery.rows[0].doctor_id;

                const accessCheck = await db.query(
                    `UPDATE doctors_appointments SET status = $1 WHERE id = $2 AND doctor_id = $3 RETURNING *;`,
                    [status, appointment_id, doctor_id]
                );

                if (accessCheck.rowCount === 0) {
                    return res.status(404).json({
                        error: "PROVIDED_APPOINTMENT_WAS_NOT_FOUND"
                    });
                }

                let verb = (status === "ACCEPTED") ? "accepted" : "rejected";
                const owner_id = accessCheck.rows[0].owner_id;

                const success = await createNotificationAndSendFCM(db, "OWNER", owner_id, `The doctor has ${verb} your request!`,
                    {
                        appointment_id: appointment_id, 
                    }, `APPOINTMENT_${status}`
                );

                if (success) return res.status(200).json({
                    message: "APPOINTMENT_UPDATION_SUCCESSFUL"
                });

                throw new Error("INTERNAL_SERVER_ERROR");
            }
            

        } catch (error) {
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });
        }
    });
    //     const firebaseUid = req.firebaseUid;
    //     const role = req.params.role;

    //     const appointment_id = req.params.id;

    //     if (!appointment_id || !role || !["doctor", "owner"].includes(role)) {
    //         return res.status(400).json({
    //             error: "INVALID_DATA"
    //         });
    //     }

    //     try {
    //         let query = "";
    //         let input = [];

    //         if (role === "owner") {
    //             const ownerQuery = await db.query(
    //                 `SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid= $1;`,
    //                 [firebaseUid]
    //             );

    //             if (ownerQuery.rows.length === 0) {
    //                 return res.status(403).json({
    //                     error: "NOT_AN_OWNER"
    //                 });
    //             }

    //             const owner_id = ownerQuery.rows[0].owner_id;

    //             query = `
    //                 SELECT da.*,
    //                     JSON_AGG(
    //                         JSON_BUILD_OBJECT(
    //                             'id', cia.cattle_id,
    //                             'photo', c.photo,
    //                             'name', c.name,
    //                             'breed', c.breed,
    //                             'type', c.type,
    //                             'dob', c.dob,
    //                             'feed_data_seven_days', fl.feed_data,
    //                             'milk_data_seven_days', mel.milk_data
    //                         )
    //                     ) FILTER (WHERE cia.cattle_id IS NOT NULL) AS cattles,
    //                     COALESCE(
    //                         JSON_AGG(DISTINCT atm.appointment_type),
    //                         '[]'
    //                         ) AS appointment_types
    //                 FROM doctors_appointments da
    //                 LEFT JOIN (
    //                     SELECT DISTINCT ON (cia.cattle_id)
    //                         cia.appointment_id,
    //                         cia.cattle_id,
    //                         c.photo,
    //                         c.name,
    //                         c.breed,
    //                         c.type,
    //                         c.dob,
    //                         fl.feed_data,
    //                         mel.milk_data
    //                     FROM cattles_in_appointments cia
    //                     JOIN cattles c ON cia.cattle_id = c.id
    //                     LEFT JOIN (
    //                         SELECT cattle_id, log_date,
    //                             array_agg(quantity_g) AS feed_data
    //                         FROM feeding_logs
    //                         WHERE log_date >= NOW()::date - INTERVAL '30 days'
    //                         GROUP BY cattle_id, log_date
    //                     ) fl ON fl.cattle_id = cia.cattle_id
    //                     LEFT JOIN (
    //                         SELECT cattle_id, log_date,
    //                             array_agg(quantity_ml) AS milk_data
    //                         FROM milk_extraction_logs
    //                         WHERE log_date >= NOW()::date - INTERVAL '30 days'
    //                         GROUP BY cattle_id, log_date
    //                     ) mel ON mel.cattle_id = cia.cattle_id
    //                 ) cattle_data ON cattle_data.appointment_id = da.id
    //                 LEFT JOIN cattles c
    //                     ON cia.cattle_id = c.id
    //                 LEFT JOIN appointment_types_mapping atm
    //                     ON atm.appointment_id = da.id
    //                 LEFT JOIN (
    //                         SELECT cattle_id,
    //                             log_date
    //                             array_agg(quantity_g) AS feed_data,
    //                             array_agg(time_of_day) AS slots
    //                         FROM feeding_logs
    //                         WHERE log_date >= NOW()::date - INTERVAL '30 days'
    //                         GROUP BY cattle_id, log_date
    //                         ORDER BY log_date ASC
    //                     ) fl ON fl.cattle_id = cia.cattle_id
    //                 LEFT JOIN (
    //                         SELECT cattle_id,
    //                             log_date,
    //                             array_agg(quantity_ml) AS milk_data,
    //                             array_agg(time_of_day) AS slots
    //                         FROM milk_extraction_logs
    //                         WHERE log_date >= NOW()::date - INTERVAL '30 days'
    //                         GROUP BY cattle_id, log_date
    //                         ORDER BY log_date ASC
    //                     ) mel ON mel.cattle_id = cia.cattle_id
    //                 WHERE da.id = $1 AND da.owner_id = $2
    //                 GROUP BY da.id;
    //             `;
                
    //             input = [appointment_id, owner_id];
    //         } else {
    //             const doctorQuery = await db.query(
    //                 `SELECT doctor_id FROM doctors_mobile_numbers WHERE firebase_uuid= $1;`,
    //                 [firebaseUid]
    //             );

    //             if (doctorQuery.rows.length === 0) {
    //                 return res.status(403).json({
    //                     error: "NOT_A_DOCTOR"
    //                 });
    //             }

    //             const doctor_id = doctorQuery.rows[0].doctor_id;

    //             query = `
    //                 SELECT da.*,
    //                     JSON_AGG(
    //                         JSON_BUILD_OBJECT(
    //                             'id', cia.cattle_id,
    //                             'name', c.name,
    //                             'photo', c.photo,
    //                             'breed', c.breed,
    //                             'type', c.type,
    //                             'dob', c.dob,
    //                             'feed_data_seven_days', fl.feed_data,
    //                             'milk_data_seven_days', mel.milk_data
    //                         )
    //                     ) FILTER (WHERE cia.cattle_id IS NOT NULL) AS cattles,
    //                     COALESCE(
    //                         JSON_AGG(DISTINCT atm.appointment_type),
    //                         '[]'
    //                         ) AS appointment_types,
    //                     JSON_BUILD_OBJECT(
    //                         'id', o.id,
    //                         'full_name', o.full_name,
    //                         'profile_photo', o.profile_photo,
    //                         'address', o.address,
    //                         'email', o.email
    //                     ) AS owner
    //                 FROM doctors_appointments da
    //                 LEFT JOIN owners o
    //                     ON da.owner_id = o.id
    //                 LEFT JOIN (
    //                 SELECT DISTINCT ON (cia.cattle_id)
    //                     cia.appointment_id,
    //                     cia.cattle_id,
    //                     c.photo,
    //                     c.name,
    //                     c.breed,
    //                     c.type,
    //                     c.dob,
    //                     fl.feed_data,
    //                     mel.milk_data
    //                 FROM cattles_in_appointments cia
    //                 JOIN cattles c ON cia.cattle_id = c.id
    //                 LEFT JOIN (
    //                     SELECT cattle_id, log_date,
    //                         array_agg(quantity_g) AS feed_data
    //                     FROM feeding_logs
    //                     WHERE log_date >= NOW()::date - INTERVAL '30 days'
    //                     GROUP BY cattle_id, log_date
    //                 ) fl ON fl.cattle_id = cia.cattle_id
    //                 LEFT JOIN (
    //                     SELECT cattle_id, log_date,
    //                         array_agg(quantity_ml) AS milk_data
    //                     FROM milk_extraction_logs
    //                     WHERE log_date >= NOW()::date - INTERVAL '30 days'
    //                     GROUP BY cattle_id, log_date
    //                 ) mel ON mel.cattle_id = cia.cattle_id
    //             ) cattle_data ON cattle_data.appointment_id = da.id
    //                 LEFT JOIN cattles c
    //                     ON cia.cattle_id = c.id
    //                 LEFT JOIN appointment_types_mapping atm
    //                     ON atm.appointment_id = da.id
    //                 LEFT JOIN (
    //                         SELECT cattle_id,
    //                             log_date,
    //                             array_agg(quantity_g) AS feed_data,
    //                             array_agg(time_of_day) AS slots
    //                         FROM feeding_logs
    //                         WHERE log_date >= NOW()::date - INTERVAL '30 days'
    //                         GROUP BY cattle_id, log_date
    //                         ORDER BY log_date ASC
    //                     ) fl ON fl.cattle_id = cia.cattle_id
    //                 LEFT JOIN (
    //                         SELECT cattle_id,
    //                             log_date,
    //                             array_agg(quantity_ml) AS milk_data,
    //                             array_agg(time_of_day) AS slots
    //                         FROM milk_extraction_logs
    //                         WHERE log_date >= NOW()::date - INTERVAL '30 days'
    //                         GROUP BY cattle_id, log_date
    //                         ORDER BY log_date ASC
    //                     ) mel ON mel.cattle_id = cia.cattle_id
    //                 WHERE da.id = $1 AND da.doctor_id = $2
    //                 GROUP BY da.id, o.id;
    //             `;
                
    //             input = [appointment_id, doctor_id];
    //         }

    //         const result = await db.query(query, input);

    //         return res.status(200).json(result);
    //     } catch (error) {
    //         console.error("Error in GET /appointments/:id/:type => ", error);
    //         return res.status(500).json({
    //             error: "INTERNAL_SERVER_ERROR"
    //         });
    //     }
    // });

    // app.delete("/api/appointments", firebaseAuth, async (req, res) => {
    //     const firebaseUid = req.firebaseUid;

    //     const { fcm_token, user_role } = req.body;

    //     if (!fcm_token || !user_role || !["OWNER", "DOCTOR"].includes(user_role)) return res.status(400).json({
    //         error: "MISSING_REQUIRED_FIELDS"
    //     });

    //     try {
    //         let user_id = undefined;

    //         if (user_role === "OWNER") {
    //             const ownerQuery = await db.query(
    //                 `SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1;`,
    //                 [firebaseUid]
    //             );

    //             if (ownerQuery.rows.length === 0) {
    //                 return res.status(404).json({
    //                     error: "OWNER_NOT_FOUND"
    //                 });
    //             }

    //             user_id = ownerQuery.rows[0].owner_id;
    //         } else {
    //             const doctorQuery = await db.query(
    //                 `SELECT doctor_id FROM doctors_mobile_numbers WHERE firebase_uuid = $1;`,
    //                 [firebaseUid]
    //             );

    //             if (doctorQuery.rows.length === 0) {
    //                 return res.status(404).json({
    //                     error: "DOCTOR_NOT_FOUND"
    //                 });
    //             }

    //             user_id = doctorQuery.rows[0].doctor_id;
    //         }

    //         if (!user_id) return res.status(404).json({
    //             error: "USER_NOT_FOUND"
    //         });

    //         const ownershipQuery = await db.query(
    //             `SELECT user_id FROM device_tokens WHERE user_id = $1 AND fcm_token = $2 AND user_type = $3;`,
    //             [user_id, fcm_token, user_role]
    //         );

    //         if (ownershipQuery.rows.length === 0) {
    //             return res.status(403).json({
    //                 error: "PERMISSION_DENIED"
    //             });
    //         }

    //         await db.query(`DELETE FROM device_tokens WHERE user_id = $1 AND fcm_token = $2 AND user_type = $3;`,
    //             [user_id, fcm_token, user_role]
    //         );

    //         return res.status(200).json({
    //             message: "DELETION_SUCCESSFUL"
    //         });
    //     } catch (error) {
    //         console.error("Error: ", error);
    //         return res.status(500).json({
    //             error: "INTERNAL_SERVER_ERROR"
    //         });
    //     }
    // });

    app.get("/api/appointments/:id/:role", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const role = req.params.role;
        const appointment_id = req.params.id;

        if (!appointment_id || !role || !["doctor", "owner"].includes(role)) {
            return res.status(400).json({ error: "INVALID_DATA" });
        }

        try {
            let user_id;

            if (role === "owner") {
                const q = await db.query(
                    `SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1`,
                    [firebaseUid]
                );
                if (q.rows.length === 0) {
                    return res.status(403).json({ error: "NOT_AN_OWNER" });
                }
                user_id = q.rows[0].owner_id;
            } else {
                const q = await db.query(
                    `SELECT doctor_id FROM doctors_mobile_numbers WHERE firebase_uuid = $1`,
                    [firebaseUid]
                );
                if (q.rows.length === 0) {
                    return res.status(403).json({ error: "NOT_A_DOCTOR" });
                }
                user_id = q.rows[0].doctor_id;
            }

            const query = `
                SELECT 
                    da.*,

                    cattles_data.cattles,

                    types_data.appointment_types,

                    ${role === "doctor" ? `
                    JSON_BUILD_OBJECT(
                        'id', o.id,
                        'full_name', o.full_name,
                        'profile_photo', o.profile_photo,
                        'address', o.address,
                        'email', o.email
                    ) AS owner
                    ` : `NULL AS owner`}

                FROM doctors_appointments da

                ${role === "doctor" ? `LEFT JOIN owners o ON da.owner_id = o.id` : ``}

                LEFT JOIN LATERAL (
                    SELECT JSON_AGG(
                        JSON_BUILD_OBJECT(
                            'id', c.id,
                            'name', c.name,
                            'photo', c.photo,
                            'breed', c.breed,
                            'type', c.type,
                            'dob', c.dob,
                            'feed_data_thirty_days', fl.feed_data,
                            'milk_data_thirty_days', mel.milk_data
                        )
                    ) AS cattles
                    FROM cattles_in_appointments cia
                    JOIN cattles c ON c.id = cia.cattle_id

                    LEFT JOIN (
                        SELECT cattle_id,
                            JSON_AGG(
                                JSON_BUILD_OBJECT(
                                    'date', fl.log_date,
                                    'slot', fl.time_of_day,
                                    'data', abc.feed_data
                                )
                                ORDER BY fl.log_date
                            ) AS feed_data
                        FROM feeding_logs fl

                        LEFT JOIN LATERAL (
                            SELECT JSON_AGG(
                                JSON_BUILD_OBJECT (
                                    'name', fc.name,
                                    'quantity_g', flt.quantity_g
                                )
                            ) AS feed_data
                             FROM feeding_logs flt 

                             INNER JOIN feed_categories fc 
                             ON fc.id = flt.feed_category_id

                             WHERE flt.cattle_id = fl.cattle_id AND flt.log_date = fl.log_date AND flt.time_of_day = fl.time_of_day
                        ) abc ON TRUE

                        WHERE log_date >= NOW()::date - INTERVAL '30 days'
                        GROUP BY cattle_id, fl.log_date, fl.time_of_day
                        ORDER BY fl.log_date
                    ) fl ON fl.cattle_id = c.id

                    LEFT JOIN (
                        SELECT cattle_id,
                            JSON_AGG(
                                JSON_BUILD_OBJECT(
                                    'date', mel.log_date,
                                    'slot', mel.time_of_day,
                                    'data', JSON_BUILD_OBJECT(
                                        'quantity_ml', mel.quantity_ml
                                    )
                                )
                                ORDER BY mel.log_date
                            ) AS milk_data
                        FROM milk_extraction_logs mel
                        WHERE log_date >= NOW()::date - INTERVAL '30 days'
                        GROUP BY cattle_id, mel.log_date, mel.time_of_day
                        ORDER BY mel.log_date
                    ) mel ON mel.cattle_id = c.id

                    WHERE cia.appointment_id = da.id
                ) cattles_data ON TRUE

                LEFT JOIN LATERAL (
                    SELECT COALESCE(
                        JSON_AGG(DISTINCT appointment_type),
                        '[]'
                    ) AS appointment_types
                    FROM appointment_types_mapping atm
                    WHERE atm.appointment_id = da.id
                ) types_data ON TRUE

                WHERE da.id = $1 
                AND da.${role === "doctor" ? "doctor_id" : "owner_id"} = $2;
            `;

            const result = await db.query(query, [appointment_id, user_id]);

            if (result.rows.length === 0) {
                return res.status(404).json({
                    error: "APPOINTMENT_NOT_FOUND"
                });
            }

            return res.status(200).json(result);

        } catch (error) {
            console.error("Error in GET /appointments/:id/:role =>", error);
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });
        }
    });
};
