const db = require("./db");

async function run() {
    const client = await db.connect();
    try {
        const docRes = await db.query(`SELECT id FROM doctors LIMIT 1`);
        const ownerRes = await db.query(`SELECT owner_id FROM owners_mobile_numbers LIMIT 1`);
        
        if (!docRes.rows.length || !ownerRes.rows.length) return console.log("Missing doc or owner");
        
        const doctor_id = docRes.rows[0].id;
        const owner_id = ownerRes.rows[0].owner_id;
        
        const service_event = 'MED_CONSULT';
        const rating = 5;
        const comment = 'Test';

        await client.query('BEGIN');

        // Check appointment
        const appointmentCheck = await client.query(
            `SELECT 1 FROM doctors_appointments 
             WHERE doctor_id = $1 AND owner_id = $2 AND status = 'COMPLETED'
             LIMIT 1`,
            [doctor_id, owner_id]
        );

        if (appointmentCheck.rows.length === 0) {
            console.log("NO_COMPLETED_APPOINTMENT for this combo.");
            // to test the rest, let's insert a dummy appointment
        }

        // Lock doctor row
        const doctorCheck = await client.query(
            `SELECT rating_sum, rating_count FROM doctors WHERE id = $1 FOR UPDATE`,
            [doctor_id]
        );

        if (doctorCheck.rows.length === 0) {
            console.log("DOCTOR_NOT_FOUND");
        }

        let { rating_sum, rating_count } = doctorCheck.rows[0];

        // Check existing rating
        const existingQuery = await client.query(
            `SELECT rating FROM doctors_ratings WHERE doctor_id = $1 AND owner_id = $2 AND service_event = $3 FOR UPDATE`,
            [doctor_id, owner_id, service_event]
        );

        const oldRating = existingQuery.rows.length > 0 ? existingQuery.rows[0].rating : null;

        console.log("Inserting rating...");
        await client.query(
            `INSERT INTO doctors_ratings (doctor_id, owner_id, service_event, rating, comment)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (doctor_id, owner_id, service_event) 
             DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, created_at = NOW()`,
            [doctor_id, owner_id, service_event, parseInt(rating, 10), comment]
        );

        console.log("Updating aggregates...");
        if (oldRating !== null) {
            rating_sum = parseInt(rating_sum, 10) - oldRating + parseInt(rating, 10);
        } else {
            rating_sum = parseInt(rating_sum, 10) + parseInt(rating, 10);
            rating_count = parseInt(rating_count, 10) + 1;
        }

        const newOverallRating = rating_count > 0 ? (rating_sum / rating_count) : 0;

        await client.query(
            `UPDATE doctors SET rating_sum = $1, rating_count = $2, rating = $3 WHERE id = $4`,
            [rating_sum, rating_count, newOverallRating, doctor_id]
        );

        await client.query('COMMIT');
        console.log("Successfully ran all queries!");
    } catch (e) {
        await client.query('ROLLBACK');
        console.error("Caught error:", e);
    } finally {
        client.release();
        process.exit();
    }
}
run();
