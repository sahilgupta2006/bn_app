
const firebaseAuth = require("../middlewares/firebaseAuth");
const db = require("../db");

const {createNotificationAndSendFCM} = require('../utils/notificationsHandler');

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Resolve ALL identities for a Firebase UID.
 * A user can be both an owner AND a doctor.
 * Returns { owner_id: UUID|null, doctor_id: UUID|null } or null if neither.
 */
async function resolveUser(firebaseUid, client) {
    const queryFn = client || db;
    const result = { owner_id: null, doctor_id: null };

    const ownerQ = await queryFn.query(
        `SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1 UNION SELECT owner_id FROM owners_email_numbers WHERE firebase_uuid = $1`,
        [firebaseUid]
    );
    if (ownerQ.rows.length > 0) {
        result.owner_id = ownerQ.rows[0].owner_id;
    }

    const doctorQ = await queryFn.query(
        `SELECT doctor_id FROM doctors_mobile_numbers WHERE firebase_uuid = $1 UNION SELECT doctor_id FROM doctors_email_numbers WHERE firebase_uuid = $1`,
        [firebaseUid]
    );
    if (doctorQ.rows.length > 0) {
        result.doctor_id = doctorQ.rows[0].doctor_id;
    }

    if (!result.owner_id && !result.doctor_id) return null;
    return result;
}

/**
 * Fetch an appointment row and determine the user's relationship to it.
 * Checks if user.owner_id matches appointment.owner_id OR user.doctor_id matches appointment.doctor_id.
 * If expectedRole is provided, it prioritizes matching that role (useful for testing on same device).
 * Returns { appointment, partyRole: 'OWNER'|'DOCTOR' } or null.
 */
async function fetchAndAuthorize(appointmentId, user, expectedRole = null, queryFn) {
    const fn = queryFn || db;
    const result = await fn.query(
        `SELECT * FROM doctors_appointments WHERE id = $1`,
        [appointmentId]
    );

    if (result.rows.length === 0) return null;

    const appointment = result.rows[0];

    // Priority check for the explicitly expected role
    if (expectedRole === 'DOCTOR' && user.doctor_id && appointment.doctor_id === user.doctor_id) {
        return { appointment, partyRole: 'DOCTOR' };
    }
    if (expectedRole === 'OWNER' && user.owner_id && appointment.owner_id === user.owner_id) {
        return { appointment, partyRole: 'OWNER' };
    }

    // Fallback logic
    if (user.owner_id && appointment.owner_id === user.owner_id) {
        return { appointment, partyRole: 'OWNER' };
    }
    if (user.doctor_id && appointment.doctor_id === user.doctor_id) {
        return { appointment, partyRole: 'DOCTOR' };
    }

    return null;
}

// ─── Valid state transitions ────────────────────────────────────────────────

const CANCELLABLE_STATES = ['PENDING', 'ACCEPTED', 'NEGOTIATING', 'CONFIRMED'];

// ─── Routes ─────────────────────────────────────────────────────────────────

module.exports = function (app) {

    // ========================================================================
    // 1. CREATE APPOINTMENT (Owner only)
    // POST /api/appointments
    // ========================================================================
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
                `SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1 UNION SELECT owner_id FROM owners_email_numbers WHERE firebase_uuid = $1;`,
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

    // ========================================================================
    // 2. ACCEPT APPOINTMENT (Doctor only)
    // PATCH /api/appointments/:id/accept
    // ========================================================================
    app.patch("/api/appointments/:id/accept", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const appointmentId = req.params.id;

        try {
            const user = await resolveUser(firebaseUid);
            if (!user || !user.doctor_id) {
                return res.status(403).json({ error: "PERMISSION_DENIED" });
            }

            const auth = await fetchAndAuthorize(appointmentId, user, 'DOCTOR');
            if (!auth) {
                return res.status(404).json({ error: "APPOINTMENT_NOT_FOUND" });
            }
            if (auth.partyRole !== 'DOCTOR') {
                return res.status(403).json({ error: "PERMISSION_DENIED" });
            }

            const { appointment } = auth;

            if (appointment.status !== 'PENDING') {
                return res.status(409).json({ 
                    error: "INVALID_STATE_TRANSITION",
                    current_status: appointment.status,
                    message: `Cannot accept appointment in ${appointment.status} state`
                });
            }

            await db.query(
                `UPDATE doctors_appointments 
                 SET status = 'ACCEPTED', contact_shared = true, updated_at = NOW()
                 WHERE id = $1`,
                [appointmentId]
            );

            // Notify the owner
            await createNotificationAndSendFCM(db, "OWNER", appointment.owner_id,
                "The doctor has accepted your appointment request!",
                { appointment_id: appointmentId },
                "APPOINTMENT_ACCEPTED"
            );

            return res.status(200).json({ 
                message: "APPOINTMENT_ACCEPTED", 
                appointment_id: appointmentId 
            });

        } catch (error) {
            console.error("Error in PATCH /appointments/:id/accept =>", error);
            return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        }
    });

    // ========================================================================
    // 3. REJECT APPOINTMENT (Doctor only)
    // PATCH /api/appointments/:id/reject
    // ========================================================================
    app.patch("/api/appointments/:id/reject", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const appointmentId = req.params.id;

        try {
            const user = await resolveUser(firebaseUid);
            if (!user || !user.doctor_id) {
                return res.status(403).json({ error: "PERMISSION_DENIED" });
            }

            const auth = await fetchAndAuthorize(appointmentId, user, 'DOCTOR');
            if (!auth) {
                return res.status(404).json({ error: "APPOINTMENT_NOT_FOUND" });
            }
            if (auth.partyRole !== 'DOCTOR') {
                return res.status(403).json({ error: "PERMISSION_DENIED" });
            }

            const { appointment } = auth;

            if (appointment.status !== 'PENDING') {
                return res.status(409).json({ 
                    error: "INVALID_STATE_TRANSITION",
                    current_status: appointment.status,
                    message: `Cannot reject appointment in ${appointment.status} state`
                });
            }

            await db.query(
                `UPDATE doctors_appointments 
                 SET status = 'REJECTED', updated_at = NOW()
                 WHERE id = $1`,
                [appointmentId]
            );

            // Notify the owner
            await createNotificationAndSendFCM(db, "OWNER", appointment.owner_id,
                "The doctor has rejected your appointment request.",
                { appointment_id: appointmentId },
                "APPOINTMENT_REJECTED"
            );

            return res.status(200).json({ 
                message: "APPOINTMENT_REJECTED", 
                appointment_id: appointmentId 
            });

        } catch (error) {
            console.error("Error in PATCH /appointments/:id/reject =>", error);
            return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        }
    });

    // ========================================================================
    // 4. PROPOSE APPOINTMENT DETAILS (Owner or Doctor)
    // POST /api/appointments/:id/propose
    // ========================================================================
    app.post("/api/appointments/:id/propose", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const appointmentId = req.params.id;
        const { time, fees, role } = req.body;

        // Validate inputs
        if (!time || fees === undefined || fees === null) {
            return res.status(400).json({ error: "MISSING_REQUIRED_FIELDS", fields: ["time", "fees"] });
        }

        const parsedFees = parseInt(fees, 10);
        if (isNaN(parsedFees) || parsedFees < 0) {
            return res.status(400).json({ error: "INVALID_FEES", message: "Fees must be a non-negative integer" });
        }

        const proposedTime = new Date(time);
        if (isNaN(proposedTime.getTime())) {
            return res.status(400).json({ error: "INVALID_TIME_FORMAT" });
        }

        if (proposedTime <= new Date()) {
            return res.status(400).json({ error: "TIME_MUST_BE_IN_FUTURE" });
        }

        try {
            const user = await resolveUser(firebaseUid);
            if (!user) {
                return res.status(403).json({ error: "USER_NOT_FOUND" });
            }

            const expectedRole = role ? role.toUpperCase() : null;
            const auth = await fetchAndAuthorize(appointmentId, user, expectedRole);
            if (!auth) {
                return res.status(404).json({ error: "APPOINTMENT_NOT_FOUND" });
            }

            const { appointment, partyRole } = auth;

            // Can only propose from ACCEPTED or NEGOTIATING state
            if (!['ACCEPTED', 'NEGOTIATING'].includes(appointment.status)) {
                return res.status(409).json({ 
                    error: "INVALID_STATE_TRANSITION",
                    current_status: appointment.status,
                    message: `Cannot propose details in ${appointment.status} state`
                });
            }

            // Update the appointment with the new proposal (resets both confirmations)
            await db.query(
                `UPDATE doctors_appointments SET
                    status = 'NEGOTIATING',
                    proposed_time = $1,
                    proposed_fees = $2,
                    proposed_by = $3,
                    confirmed_by_owner = false,
                    confirmed_by_doctor = false,
                    updated_at = NOW()
                 WHERE id = $4`,
                [proposedTime, parsedFees, partyRole, appointmentId]
            );

            // Notify the other party
            const targetRole = partyRole === 'OWNER' ? 'DOCTOR' : 'OWNER';
            const targetId = partyRole === 'OWNER' ? appointment.doctor_id : appointment.owner_id;
            const proposerLabel = partyRole === 'OWNER' ? 'The cattle owner' : 'The doctor';

            await createNotificationAndSendFCM(db, targetRole, targetId,
                `${proposerLabel} has proposed a time and fees for the appointment.`,
                { appointment_id: appointmentId },
                "APPOINTMENT_PROPOSED"
            );

            return res.status(200).json({
                message: "PROPOSAL_SUBMITTED",
                proposed_by: partyRole,
                proposed_time: proposedTime,
                proposed_fees: parsedFees
            });

        } catch (error) {
            console.error("Error in POST /appointments/:id/propose =>", error);
            return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        }
    });

    // ========================================================================
    // 5. CONFIRM APPOINTMENT (Owner or Doctor)
    // POST /api/appointments/:id/confirm
    // ========================================================================
    app.post("/api/appointments/:id/confirm", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const appointmentId = req.params.id;
        const { role } = req.body;

        const client = await db.connect();

        try {
            const user = await resolveUser(firebaseUid, client);
            if (!user) {
                client.release();
                return res.status(403).json({ error: "USER_NOT_FOUND" });
            }

            await client.query("BEGIN");

            // Verify the user is a party to this appointment
            const expectedRole = role ? role.toUpperCase() : null;
            const auth = await fetchAndAuthorize(appointmentId, user, expectedRole, client);
            if (!auth) {
                await client.query("ROLLBACK");
                client.release();
                return res.status(403).json({ error: "PERMISSION_DENIED" });
            }
            const partyRole = auth.partyRole;

            // Lock the row for update to prevent race conditions
            const lockResult = await client.query(
                `SELECT * FROM doctors_appointments WHERE id = $1 FOR UPDATE`,
                [appointmentId]
            );

            if (lockResult.rows.length === 0) {
                await client.query("ROLLBACK");
                client.release();
                return res.status(404).json({ error: "APPOINTMENT_NOT_FOUND" });
            }

            const appointment = lockResult.rows[0];

            // Must be in NEGOTIATING state
            if (appointment.status !== 'NEGOTIATING') {
                await client.query("ROLLBACK");
                client.release();
                return res.status(409).json({
                    error: "INVALID_STATE_TRANSITION",
                    current_status: appointment.status,
                    message: `Cannot confirm appointment in ${appointment.status} state`
                });
            }

            // Must have an active proposal
            if (!appointment.proposed_time || appointment.proposed_fees === null || appointment.proposed_fees === undefined) {
                await client.query("ROLLBACK");
                client.release();
                return res.status(409).json({
                    error: "NO_ACTIVE_PROPOSAL",
                    message: "Cannot confirm without an active proposal"
                });
            }

            // Set the appropriate confirmation flag
            const confirmField = partyRole === 'OWNER' 
                ? 'confirmed_by_owner' 
                : 'confirmed_by_doctor';

            await client.query(
                `UPDATE doctors_appointments SET ${confirmField} = true, updated_at = NOW() WHERE id = $1`,
                [appointmentId]
            );

            // Re-fetch to check if both have confirmed
            const updated = await client.query(
                `SELECT * FROM doctors_appointments WHERE id = $1`,
                [appointmentId]
            );
            const updatedAppt = updated.rows[0];

            if (updatedAppt.confirmed_by_owner && updatedAppt.confirmed_by_doctor) {
                // BOTH confirmed → Transition to CONFIRMED
                await client.query(
                    `UPDATE doctors_appointments SET
                        status = 'CONFIRMED',
                        final_time = proposed_time,
                        final_fees = proposed_fees,
                        updated_at = NOW()
                     WHERE id = $1`,
                    [appointmentId]
                );

                await client.query("COMMIT");
                client.release();

                // Notify BOTH parties
                await createNotificationAndSendFCM(db, "OWNER", appointment.owner_id,
                    "Your appointment has been confirmed! Check the app for final details.",
                    { appointment_id: appointmentId },
                    "APPOINTMENT_CONFIRMED"
                );
                await createNotificationAndSendFCM(db, "DOCTOR", appointment.doctor_id,
                    "The appointment has been confirmed! Check the app for final details.",
                    { appointment_id: appointmentId },
                    "APPOINTMENT_CONFIRMED"
                );

                return res.status(200).json({
                    message: "CONFIRMATION_RECORDED",
                    status: "CONFIRMED",
                    confirmed_by_owner: true,
                    confirmed_by_doctor: true,
                    final_time: appointment.proposed_time,
                    final_fees: appointment.proposed_fees
                });
            } else {
                // Only one side confirmed
                await client.query("COMMIT");
                client.release();

                // Notify the OTHER party that one side confirmed
                const targetRole = partyRole === 'OWNER' ? 'DOCTOR' : 'OWNER';
                const targetId = partyRole === 'OWNER' ? appointment.doctor_id : appointment.owner_id;
                const confirmerLabel = partyRole === 'OWNER' ? 'The cattle owner' : 'The doctor';

                await createNotificationAndSendFCM(db, targetRole, targetId,
                    `${confirmerLabel} has confirmed the proposed time & fees. Please confirm to finalize.`,
                    { appointment_id: appointmentId },
                    "APPOINTMENT_PROPOSED"
                );

                return res.status(200).json({
                    message: "CONFIRMATION_RECORDED",
                    status: "NEGOTIATING",
                    confirmed_by_owner: updatedAppt.confirmed_by_owner,
                    confirmed_by_doctor: updatedAppt.confirmed_by_doctor
                });
            }

        } catch (error) {
            await client.query("ROLLBACK");
            client.release();
            console.error("Error in POST /appointments/:id/confirm =>", error);
            return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        }
    });

    // ========================================================================
    // 6. CANCEL APPOINTMENT (Owner or Doctor)
    // PATCH /api/appointments/:id/cancel
    // ========================================================================
    app.patch("/api/appointments/:id/cancel", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const appointmentId = req.params.id;

        try {
            const user = await resolveUser(firebaseUid);
            if (!user) {
                return res.status(403).json({ error: "USER_NOT_FOUND" });
            }

            const auth = await fetchAndAuthorize(appointmentId, user);
            if (!auth) {
                return res.status(404).json({ error: "APPOINTMENT_NOT_FOUND" });
            }

            const { appointment, partyRole } = auth;

            if (!CANCELLABLE_STATES.includes(appointment.status)) {
                return res.status(409).json({
                    error: "INVALID_STATE_TRANSITION",
                    current_status: appointment.status,
                    message: `Cannot cancel appointment in ${appointment.status} state`
                });
            }

            await db.query(
                `UPDATE doctors_appointments SET status = 'CANCELLED', updated_at = NOW() WHERE id = $1`,
                [appointmentId]
            );

            // Notify the other party
            const targetRole = partyRole === 'OWNER' ? 'DOCTOR' : 'OWNER';
            const targetId = partyRole === 'OWNER' ? appointment.doctor_id : appointment.owner_id;
            const cancellerLabel = partyRole === 'OWNER' ? 'The cattle owner' : 'The doctor';

            await createNotificationAndSendFCM(db, targetRole, targetId,
                `${cancellerLabel} has cancelled the appointment.`,
                { appointment_id: appointmentId },
                "APPOINTMENT_CANCELLED"
            );

            return res.status(200).json({ 
                message: "APPOINTMENT_CANCELLED",
                appointment_id: appointmentId 
            });

        } catch (error) {
            console.error("Error in PATCH /appointments/:id/cancel =>", error);
            return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        }
    });

    // ========================================================================
    // 7. COMPLETE APPOINTMENT (Doctor only)
    // PATCH /api/appointments/:id/complete
    // ========================================================================
    app.patch("/api/appointments/:id/complete", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const appointmentId = req.params.id;
        const { logs } = req.body;

        if (!logs || !Array.isArray(logs)) {
            return res.status(400).json({ error: "INVALID_LOGS_DATA" });
        }

        const client = await db.connect();

        try {
            const user = await resolveUser(firebaseUid, client);
            if (!user || !user.doctor_id) {
                client.release();
                return res.status(403).json({ error: "PERMISSION_DENIED" });
            }

            await client.query("BEGIN");

            const auth = await fetchAndAuthorize(appointmentId, user, 'DOCTOR', client);
            if (!auth) {
                await client.query("ROLLBACK");
                client.release();
                return res.status(404).json({ error: "APPOINTMENT_NOT_FOUND" });
            }
            if (auth.partyRole !== 'DOCTOR') {
                await client.query("ROLLBACK");
                client.release();
                return res.status(403).json({ error: "PERMISSION_DENIED" });
            }

            const { appointment } = auth;

            if (appointment.status !== 'CONFIRMED') {
                await client.query("ROLLBACK");
                client.release();
                return res.status(409).json({
                    error: "INVALID_STATE_TRANSITION",
                    current_status: appointment.status,
                    message: `Cannot complete appointment in ${appointment.status} state`
                });
            }

            // Insert each log into the corresponding table
            for (const log of logs) {
                if (log.log_type === 'GEN_MED') {
                    await client.query(
                        `INSERT INTO med_logs (cattle_id, doctor_id, appointment_id, symptoms, diagnosis, treatment_type)
                         VALUES ($1, $2, $3, $4, $5, $6)`,
                        [log.cattle_id, user.doctor_id, appointmentId, log.symptoms, log.diagnosis, log.treatment_type]
                    );
                } else if (log.log_type === 'VACCINATION') {
                    await client.query(
                        `INSERT INTO vaccination_logs (cattle_id, doctor_id, appointment_id, vaccine_name, vaccination_cert)
                         VALUES ($1, $2, $3, $4, $5)`,
                        [log.cattle_id, user.doctor_id, appointmentId, log.vaccine_name, log.vaccination_cert || '']
                    );
                } else if (log.log_type === 'PREGNANCY') {
                    await client.query(
                        `INSERT INTO preg_logs (cattle_id, ai_tech_id, bull_id, appointment_id, status, insemination_date, pregnancy_check_date, expected_calving_date)
                         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                        [log.cattle_id, user.doctor_id, log.bull_id, appointmentId, log.status, log.insemination_date || null, log.pregnancy_check_date || null, log.expected_calving_date || null]
                    );
                }
            }

            await client.query(
                `UPDATE doctors_appointments SET status = 'COMPLETED', updated_at = NOW() WHERE id = $1`,
                [appointmentId]
            );

            await client.query(
                `UPDATE doctors SET completed_appointments_count = completed_appointments_count + 1 WHERE id = $1`,
                [user.doctor_id]
            );

            await client.query("COMMIT");
            client.release();

            // Notify the owner
            await createNotificationAndSendFCM(db, "OWNER", appointment.owner_id,
                "Your appointment has been marked as completed by the doctor.",
                { appointment_id: appointmentId },
                "APPOINTMENT_COMPLETED"
            );

            return res.status(200).json({ 
                message: "APPOINTMENT_COMPLETED",
                appointment_id: appointmentId 
            });

        } catch (error) {
            await client.query("ROLLBACK");
            client.release();
            console.error("Error in PATCH /appointments/:id/complete =>", error);
            return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        }
    });

    // ========================================================================
    // 8. GET ALL APPOINTMENTS FOR A USER
    // GET /api/appointments/list/:role
    // ========================================================================
    app.get("/api/appointments/list/:role", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const role = req.params.role;

        if (!role || !["doctor", "owner"].includes(role)) {
            return res.status(400).json({ error: "INVALID_DATA" });
        }
        const limit = parseInt(req.query.limit, 10) || 20;
        const offset = parseInt(req.query.offset, 10) || 0;

        try {
            let user_id;

            if (role === "owner") {
                const q = await db.query(
                    `SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1 UNION SELECT owner_id FROM owners_email_numbers WHERE firebase_uuid = $1`,
                    [firebaseUid]
                );
                if (q.rows.length === 0) return res.status(403).json({ error: "NOT_AN_OWNER" });
                user_id = q.rows[0].owner_id;
            } else {
                const q = await db.query(
                    `SELECT doctor_id FROM doctors_mobile_numbers WHERE firebase_uuid = $1 UNION SELECT doctor_id FROM doctors_email_numbers WHERE firebase_uuid = $1`,
                    [firebaseUid]
                );
                if (q.rows.length === 0) return res.status(403).json({ error: "NOT_A_DOCTOR" });
                user_id = q.rows[0].doctor_id;
            }

            const query = `
                SELECT 
                    da.id,
                    da.doctor_id,
                    da.owner_id,
                    da.description_text,
                    da.status,
                    da.contact_shared,
                    da.proposed_time,
                    da.proposed_fees,
                    da.proposed_by,
                    da.confirmed_by_owner,
                    da.confirmed_by_doctor,
                    da.final_time,
                    da.final_fees,
                    da.updated_at,
                    da.created_at,

                    cattles_data.cattles,
                    types_data.appointment_types,

                    ${role === "doctor" ? `
                    JSON_BUILD_OBJECT(
                        'id', o.id,
                        'full_name', o.full_name,
                        'profile_photo', o.profile_photo,
                        'address', o.address
                    ) AS owner
                    ` : `NULL AS owner`},

                    ${role === "owner" ? `
                    JSON_BUILD_OBJECT(
                        'id', doc.id,
                        'full_name', doc.full_name,
                        'profile_photo', doc.profile_photo,
                        'address', doc.address,
                        'fees_schedule', doc.fees_schedule
                    ) AS doctor
                    ` : `NULL AS doctor`}

                FROM doctors_appointments da

                ${role === "doctor" ? `LEFT JOIN owners o ON da.owner_id = o.id` : ``}

                ${role === "owner" ? `
                LEFT JOIN doctors doc ON da.doctor_id = doc.id
                ` : ``}

                LEFT JOIN LATERAL (
                    SELECT JSON_AGG(
                        JSON_BUILD_OBJECT(
                            'id', c.id,
                            'name', c.name,
                            'photo', c.photo,
                            'breed', c.breed,
                            'type', c.type
                        )
                    ) AS cattles
                    FROM cattles_in_appointments cia
                    JOIN cattles c ON c.id = cia.cattle_id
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

                WHERE da.${role === "doctor" ? "doctor_id" : "owner_id"} = $1
                ORDER BY da.created_at DESC
                LIMIT $2 OFFSET $3;
            `;

            const result = await db.query(query, [user_id, limit, offset]);

            return res.status(200).json({
                data: result.rows,
                hasMore: result.rows.length === limit
            });

        } catch (error) {
            console.error("Error in GET /appointments/list/:role =>", error);
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });
        }
    });

    // ========================================================================
    // 9. GET APPOINTMENT DETAILS
    // GET /api/appointments/:id/:role
    // ========================================================================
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
                    `SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1 UNION SELECT owner_id FROM owners_email_numbers WHERE firebase_uuid = $1`,
                    [firebaseUid]
                );
                if (q.rows.length === 0) {
                    return res.status(403).json({ error: "NOT_AN_OWNER" });
                }
                user_id = q.rows[0].owner_id;
            } else {
                const q = await db.query(
                    `SELECT doctor_id FROM doctors_mobile_numbers WHERE firebase_uuid = $1 UNION SELECT doctor_id FROM doctors_email_numbers WHERE firebase_uuid = $1`,
                    [firebaseUid]
                );
                if (q.rows.length === 0) {
                    return res.status(403).json({ error: "NOT_A_DOCTOR" });
                }
                user_id = q.rows[0].doctor_id;
            }

            const query = `
                SELECT 
                    da.id,
                    da.doctor_id,
                    da.owner_id,
                    da.description_text,
                    da.status,
                    da.contact_shared,
                    da.proposed_time,
                    da.proposed_fees,
                    da.proposed_by,
                    da.confirmed_by_owner,
                    da.confirmed_by_doctor,
                    da.final_time,
                    da.final_fees,
                    da.updated_at,
                    da.created_at,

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
                    ` : `NULL AS owner`},

                    ${role === "owner" ? `
                        JSON_BUILD_OBJECT(
                            'id', doc.id,
                            'full_name', doc.full_name,
                            'profile_photo', doc.profile_photo,
                            'address', doc.address,
                            'email', null,
                            'phone', null,
                            'fees_schedule', doc.fees_schedule
                        ) AS doctor
                    ` : `NULL AS doctor`}

                FROM doctors_appointments da

                ${role === "doctor" ? `LEFT JOIN owners o ON da.owner_id = o.id` : ``}

                ${role === "owner" ? `
                LEFT JOIN doctors doc ON da.doctor_id = doc.id
                LEFT JOIN LATERAL (
                    SELECT ARRAY_AGG(dmn.mobile_number) AS mobile_numbers
                    FROM doctors_mobile_numbers dmn
                    WHERE dmn.doctor_id = da.doctor_id
                ) doc_phone ON TRUE
                ` : ``}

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
                                    'date', slot_groups.log_date,
                                    'slot', slot_groups.time_of_day,
                                    'data', slot_groups.feed_data
                                )
                                ORDER BY slot_groups.log_date
                            ) AS feed_data
                        FROM (
                            SELECT fl.cattle_id, fl.log_date, fl.time_of_day,
                                JSON_AGG(
                                    JSON_BUILD_OBJECT (
                                        'name', fc.name,
                                        'quantity_g', fl.quantity_g
                                    )
                                ) AS feed_data
                            FROM feeding_logs fl
                            INNER JOIN feed_categories fc ON fc.id = fl.feed_category_id
                            WHERE fl.log_date >= NOW()::date - INTERVAL '30 days'
                            GROUP BY fl.cattle_id, fl.log_date, fl.time_of_day
                        ) slot_groups
                        GROUP BY cattle_id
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
                        GROUP BY cattle_id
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
