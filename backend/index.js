
const express = require('express');
const app = express();
const port = process.env.PORT || 3000;
const db = require('./db');

app.use(express.json());

app.get('/', (req, res) => {
    console.log("hello world!");
    res.send('Hello World!');
});

// Dummy data for doctors
const doctors = [
    { id: 1, name: 'Dr. Smith', lat: 12.9716, lng: 77.5946 },
    { id: 2, name: 'Dr. Jones', lat: 12.9720, lng: 77.5950 },
    { id: 3, name: 'Dr. Williams', lat: 12.9700, lng: 77.5900 },
];

// GET /api/doctors/nearby
app.get('/api/doctors/nearby', async (req, res) => {
    const { lat, lng } = req.query;

    console.log("Hel")

    if (!lat || !lng) {
        return res.status(400).send('Latitude and longitude are required.');
    }

    try {
        const nearbyDoctors = await db.query(
            `SELECT id, full_name, location
             FROM doctors
             WHERE ST_DWithin(location, ST_MakePoint($1, $2)::geography, 5000)
             AND license_number IN (SELECT id FROM doctor_licenses WHERE verification_status = 'VERIFIED')`,
            [lng, lat]
        );
        res.json(nearbyDoctors.rows);
    } catch (error) {
        console.error(error);
        res.status(500).send('Error fetching nearby doctors.');
    }
});

// POST /api/feeding
app.post('/api/feeding', async (req, res) => {
    const { cattle_id, log_date, slot, dry_fodder_kg, green_fodder_kg, concentrates_g } = req.body;

    if (!cattle_id || !log_date || !slot) {
        return res.status(400).send('cattle_id, log_date, and slot are required.');
    }

    try {
        const newLog = await db.query(
            `INSERT INTO feeding_logs (cattle_id, log_date, slot, dry_fodder_kg, green_fodder_kg, concentrates_g)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [cattle_id, log_date, slot, dry_fodder_kg, green_fodder_kg, concentrates_g]
        );
        res.status(201).json(newLog.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).send('Error logging feed.');
    }
});

// POST /api/consultation-handshake
app.post('/api/consultation-handshake', async (req, res) => {
    const { cattle_id, doctor_id } = req.body;

    if (!cattle_id || !doctor_id) {
        return res.status(400).send('cattle_id and doctor_id are required.');
    }

    try {
        const newLog = await db.query(
            `INSERT INTO med_logs (cattle_id, doctor_id)
             VALUES ($1, $2)
             RETURNING *`,
            [cattle_id, doctor_id]
        );
        res.status(201).json(newLog.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).send('Error creating consultation handshake.');
    }
});

app.listen(port, () => {
    console.log(`Server listening at http://localhost:${port}`);
});
