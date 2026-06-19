const db = require("./db");

async function testRating() {
    try {
        const docRes = await db.query(`SELECT id FROM doctors LIMIT 1`);
        const ownerRes = await db.query(`SELECT id FROM owners LIMIT 1`);
        
        if (!docRes.rows.length || !ownerRes.rows.length) return console.log("Missing doc or owner");
        
        const doctor_id = docRes.rows[0].id;
        const owner_id = ownerRes.rows[0].id;
        const service_event = 'MED_CONSULT';
        const rating = 4;
        const comment = "Test comment";
        
        console.log("Checking doctor...");
        const doctorCheck = await db.query(`SELECT rating_sum, rating_count FROM doctors WHERE id = $1`, [doctor_id]);
        
        console.log("Checking existing rating...");
        const existingQuery = await db.query(
            `SELECT rating FROM doctors_ratings WHERE doctor_id = $1 AND owner_id = $2 AND service_event = $3`,
            [doctor_id, owner_id, service_event]
        );
        
        console.log("Inserting rating...");
        await db.query(
            `INSERT INTO doctors_ratings (doctor_id, owner_id, service_event, rating, comment)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (doctor_id, owner_id, service_event) 
             DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, created_at = NOW()`,
            [doctor_id, owner_id, service_event, parseInt(rating, 10), comment]
        );
        
        console.log("Updating doctors...");
        await db.query(
            `UPDATE doctors SET rating_sum = $1, rating_count = $2, rating = $3 WHERE id = $4`,
            [rating, 1, rating, doctor_id]
        );
        
        console.log("Success!");
    } catch (err) {
        console.error("Caught error:", err);
    } finally {
        process.exit();
    }
}

testRating();
