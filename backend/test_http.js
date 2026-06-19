const express = require('express');
const app = express();
app.use(express.json());

// Fake firebaseAuth
app.use((req, res, next) => {
    // get owner firebase_uuid
    require('./db').query(`SELECT firebase_uuid FROM owners_mobile_numbers LIMIT 1`)
    .then(r => {
        req.firebaseUid = r.rows[0].firebase_uuid;
        next();
    });
});

require('./routes/ratings')(app);

const server = app.listen(3001, async () => {
    try {
        const db = require('./db');
        const docRes = await db.query(`SELECT doctor_id, owner_id FROM doctors_appointments WHERE status='COMPLETED' LIMIT 1`);
        if (!docRes.rows.length) {
            console.log("No completed appointments found to test with!");
            process.exit(1);
        }
        
        const doc_id = docRes.rows[0].doctor_id;
        const owner_id = docRes.rows[0].owner_id;
        
        // update the mock auth to return THIS owner's firebaseUid
        const ownerFirebase = await db.query(`SELECT firebase_uuid FROM owners_mobile_numbers WHERE owner_id = $1 UNION SELECT firebase_uuid FROM owners_email_numbers WHERE owner_id = $1`, [owner_id]);
        
        // rewrite the middleware dynamically... well let's just make the fetch request
        app.use((req, res, next) => {
            req.firebaseUid = ownerFirebase.rows[0].firebase_uuid;
            next();
        });

        // wait, we already added a middleware. Let's just do it directly.
        const res = await fetch(`http://localhost:3001/api/doctors/${doc_id}/rate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rating: 5, comment: "Test", appointment_type: "MED_CONSULT" })
        });
        
        const text = await res.text();
        console.log("HTTP STATUS:", res.status);
        console.log("HTTP BODY:", text);
        
    } catch (e) {
        console.error(e);
    } finally {
        server.close();
        process.exit();
    }
});
