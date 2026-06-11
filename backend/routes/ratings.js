const db = require("../db");
const firebaseAuth = require("../middlewares/firebaseAuth");

module.exports = function (app) {
    // POST /api/doctors/:doctor_id/rate
    // Body: { rating: Number (1-5), comment: String, appointment_type: String }
    app.post("/api/doctors/:doctor_id/rate", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const doctor_id = req.params.doctor_id;
        const { rating, comment, appointment_type } = req.body;

        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ error: "Invalid rating value. Must be 1-5." });
        }

        // Map appointment_type to service_event ENUM
        let service_event = 'MED_CONSULT';
        if (appointment_type === 'VACCINATION') service_event = 'VACCINATION';
        else if (appointment_type === 'PREGNANCY') service_event = 'ARTIFICIAL_INSEMINATION';
        else if (appointment_type === 'GEN_MED') service_event = 'MED_CONSULT';

        const client = await db.connect();

        try {
            await client.query('BEGIN');

            const ownerQuery = await client.query(
                `SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1`,
                [firebaseUid]
            );

            if (ownerQuery.rows.length === 0) {
                await client.query('ROLLBACK');
                client.release();
                return res.status(403).json({ error: "USER_NOT_OWNER" });
            }
            const owner_id = ownerQuery.rows[0].owner_id;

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
                `SELECT rating FROM doctors_ratings WHERE doctor_id = $1 AND owner_id = $2 AND service_event = $3 FOR UPDATE`,
                [doctor_id, owner_id, service_event]
            );

            const oldRating = existingQuery.rows.length > 0 ? existingQuery.rows[0].rating : null;

            // 3. Insert or Update
            await client.query(
                `INSERT INTO doctors_ratings (doctor_id, owner_id, service_event, rating, comment)
                 VALUES ($1, $2, $3, $4, $5)
                 ON CONFLICT (doctor_id, owner_id, service_event) 
                 DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, created_at = NOW()`,
                [doctor_id, owner_id, service_event, parseInt(rating, 10), comment]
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
};
