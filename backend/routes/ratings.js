const db = require("../db");
const firebaseAuth = require("../middlewares/firebaseAuth");

module.exports = function (app) {
    // GET /api/doctors/:doctor_id/rate
    // Query: ?appointment_id=UUID
    app.get("/api/doctors/:doctor_id/rate", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const doctor_id = req.params.doctor_id;
        const { appointment_id } = req.query;

        if (!appointment_id) {
            return res.status(400).json({ error: "Missing appointment_id" });
        }

        try {
            const ownerQuery = await db.query(
                `SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1 UNION SELECT owner_id FROM owners_email_numbers WHERE firebase_uuid = $1`,
                [firebaseUid]
            );

            if (ownerQuery.rows.length === 0) return res.status(403).json({ error: "USER_NOT_OWNER" });
            const owner_id = ownerQuery.rows[0].owner_id;

            const existingQuery = await db.query(
                `SELECT rating, comment FROM doctors_ratings WHERE doctor_id = $1 AND owner_id = $2 AND appointment_id = $3`,
                [doctor_id, owner_id, appointment_id]
            );

            if (existingQuery.rows.length > 0) {
                return res.status(200).json(existingQuery.rows[0]);
            } else {
                return res.status(404).json({ error: "NOT_RATED" });
            }
        } catch (error) {
            console.error("Error fetching rating:", error);
            return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        }
    });

    // POST /api/doctors/:doctor_id/rate
    // Body: { rating: Number (1-5), comment: String, appointment_id: String }
    app.post("/api/doctors/:doctor_id/rate", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const doctor_id = req.params.doctor_id;
        const { rating, comment, appointment_id } = req.body;

        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ error: "Invalid rating value. Must be 1-5." });
        }

        if (!appointment_id) {
            return res.status(400).json({ error: "Missing appointment_id" });
        }

        const client = await db.connect();

        try {
            await client.query('BEGIN');

            const ownerQuery = await client.query(
                `SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1 UNION SELECT owner_id FROM owners_email_numbers WHERE firebase_uuid = $1`,
                [firebaseUid]
            );

            if (ownerQuery.rows.length === 0) {
                await client.query('ROLLBACK');
                client.release();
                return res.status(403).json({ error: "USER_NOT_OWNER" });
            }
            const owner_id = ownerQuery.rows[0].owner_id;

            // Verify a completed appointment exists
            const appointmentCheck = await client.query(
                `SELECT 1 FROM doctors_appointments 
                 WHERE id = $1 AND doctor_id = $2 AND owner_id = $3 AND status = 'COMPLETED'
                 LIMIT 1`,
                [appointment_id, doctor_id, owner_id]
            );

            if (appointmentCheck.rows.length === 0) {
                await client.query('ROLLBACK');
                client.release();
                return res.status(403).json({ error: "NO_COMPLETED_APPOINTMENT", message: "You can only rate a doctor after a completed appointment." });
            }

            // 1. Lock the doctor row to prevent concurrent updates on aggregation
            const doctorCheck = await client.query(
                `SELECT rating_sum, rating_count FROM doctors WHERE id = $1 FOR UPDATE`,
                [doctor_id]
            );

            if (doctorCheck.rows.length === 0) {
                await client.query('ROLLBACK');
                client.release();
                return res.status(404).json({ error: "DOCTOR_NOT_FOUND" });
            }

            let { rating_sum, rating_count } = doctorCheck.rows[0];

            // 2. Check existing rating
            const existingQuery = await client.query(
                `SELECT rating FROM doctors_ratings WHERE appointment_id = $1 FOR UPDATE`,
                [appointment_id]
            );

            const oldRating = existingQuery.rows.length > 0 ? existingQuery.rows[0].rating : null;

            // Determine service event by looking at appointment types mapping
            const aptTypeQuery = await client.query(
                `SELECT appointment_type FROM appointment_types_mapping WHERE appointment_id = $1 LIMIT 1`,
                [appointment_id]
            );
            
            let service_event = 'MED_CONSULT';
            if (aptTypeQuery.rows.length > 0) {
                const aptType = aptTypeQuery.rows[0].appointment_type;
                if (aptType === 'VACCINATION') service_event = 'VACCINATION';
                else if (aptType === 'PREGNANCY') service_event = 'ARTIFICIAL_INSEMINATION';
            }

            // 3. Insert or Update
            await client.query(
                `INSERT INTO doctors_ratings (doctor_id, owner_id, appointment_id, service_event, rating, comment)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 ON CONFLICT (appointment_id) 
                 DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, created_at = NOW()`,
                [doctor_id, owner_id, appointment_id, service_event, parseInt(rating, 10), comment]
            );

            // 4. Update aggregates
            if (oldRating !== null) {
                rating_sum = rating_sum - oldRating + parseInt(rating, 10);
            } else {
                rating_sum = rating_sum + parseInt(rating, 10);
                rating_count += 1;
            }

            const newOverallRating = rating_count > 0 ? (rating_sum / rating_count) : 0;

            // 5. Save back to doctors table
            await client.query(
                `UPDATE doctors SET rating_sum = $1, rating_count = $2, rating = $3 WHERE id = $4`,
                [rating_sum, rating_count, newOverallRating, doctor_id]
            );

            await client.query('COMMIT');
            client.release();

            return res.status(200).json({ message: "RATED_SUCCESSFULLY", new_rating: rating, overall_rating: newOverallRating });

        } catch (error) {
            await client.query('ROLLBACK');
            client.release();
            console.error("Rating Error:", error);
            return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        }
    });

    // GET /api/doctors/:doctor_id/reviews
    // Returns all reviews for a doctor (public-ish — no owner contact info)
    app.get("/api/doctors/:doctor_id/reviews", firebaseAuth, async (req, res) => {
        const doctor_id = req.params.doctor_id;
        const limit = parseInt(req.query.limit, 10) || 20;
        const offset = parseInt(req.query.offset, 10) || 0;

        try {
            const reviewsQuery = await db.query(
                `SELECT 
                    dr.id,
                    dr.rating,
                    dr.comment,
                    dr.service_event,
                    dr.created_at,
                    o.full_name AS owner_name
                 FROM doctors_ratings dr
                 LEFT JOIN owners o ON o.id = dr.owner_id
                 WHERE dr.doctor_id = $1
                 ORDER BY dr.created_at DESC
                 LIMIT $2 OFFSET $3`,
                [doctor_id, limit, offset]
            );

            return res.status(200).json({
                data: reviewsQuery.rows,
                hasMore: reviewsQuery.rows.length === limit
            });
        } catch (error) {
            console.error("Error fetching reviews:", error);
            return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        }
    });
};
