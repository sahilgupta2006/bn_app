
const firebaseAuth = require("../middlewares/firebaseAuth");
const db = require("../db");

async function verifyCattleOwner(tag_id, firebaseUid, db) {
    if (!tag_id || typeof tag_id !== "string") {
        throw new Error("BAD_TAG_ID");
    }

    const ownerRes = await db.query(
        `SELECT owner_id 
         FROM owners_mobile_numbers 
         WHERE firebase_uuid = $1 UNION SELECT owner_id 
         FROM owners_email_numbers 
         WHERE firebase_uuid = $1`,
        [firebaseUid]
    );

    if (ownerRes.rows.length === 0) {
        throw new Error("NOT_AN_OWNER");
    }

    const owner_id = ownerRes.rows[0].owner_id;

    const cattleRes = await db.query(
        `SELECT id, owner_id 
         FROM cattles 
         WHERE tag_id = $1`,
        [tag_id]
    );

    if (cattleRes.rows.length === 0) {
        throw new Error("CATTLE_NOT_FOUND");
    }

    if (cattleRes.rows[0].owner_id !== owner_id) {
        return { result: false, cattle_id: null };
    }

    return { result: true, cattle_id: cattleRes.rows[0].id };
};

module.exports = function (app) {

    app.post("/api/cattle-milk", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const { date, time_of_day, milk_data } = req.body;

        if (!date || !time_of_day || !milk_data || typeof milk_data !== "object") {
            return res.status(400).json({ error: "MISSING_FIELDS" });
        }

        if (!["MORNING", "EVENING"].includes(time_of_day)) {
            return res.status(400).json({ error: "INVALID_SLOT" });
        }

        const dateRegex = /^[1-9][0-9]{3}-[0-1][0-9]-[0-9]{2}$/;
        if (!dateRegex.test(date)) {
            return res.status(400).json({ error: "INVALID_DATE_FORMAT" });
        }

        const client = await db.connect();

        try {
            await client.query("BEGIN");

            for (const [tag_id, quantity_ml] of Object.entries(milk_data)) {

                if (!Number.isInteger(quantity_ml) || quantity_ml <= 0) {
                    throw new Error("INVALID_QUANTITY");
                }

                const { result, cattle_id } =
                await verifyCattleOwner(tag_id, firebaseUid, client);

                if (!result) {
                    await client.query("ROLLBACK");
                    return res.status(403).json({ error: "OWNER_DOES_NOT_OWN_CATTLE" });
                }

                await client.query(
                    `INSERT INTO milk_extraction_logs
                    (cattle_id, quantity_ml, time_of_day, log_date)
                    VALUES ($1, $2, $3, $4)
                    ON CONFLICT (cattle_id, time_of_day, log_date)
                    DO UPDATE SET quantity_ml = EXCLUDED.quantity_ml`,
                    [cattle_id, quantity_ml, time_of_day, date]
                );
            }

            await client.query("COMMIT");

            return res.status(201).json({ message: "MILK_LOG_UPSERTED" });

        } catch (error) {
            await client.query("ROLLBACK");

            if (error.message === "INVALID_QUANTITY") return res.status(400).json({error: error.message});
            else return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        } finally {
            client.release();
        }
    });

    app.get("/api/cattle-milk/weekly", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;

        const date = req.query.date;

        const dateFormatRegex = /^[1-9][0-9]{3}-[0-1][0-9]-[0-9][0-9]$/;
        if (!date || !dateFormatRegex.test(date)) {
            return res.status(400).json({
                error: "INVALID_OR_EMPTY_DATE"
            });
        }

        try {
            const ownerQuery = await db.query(
                `SELECT owner_id FROM owners_mobile_numbers WHERE firebase_uuid = $1 UNION SELECT owner_id FROM owners_email_numbers WHERE firebase_uuid = $1;`,
                [firebaseUid]
            );

            if (ownerQuery.rows.length === 0) {
                return res.status(403).json({
                    error: "OWNER_NOT_FOUND"
                });
            }

            const owner_id = ownerQuery.rows[0].owner_id;

            const data = await db.query(
                `SELECT mel.log_date AS date,
                    mel.cattle_id,
                    mel.time_of_day AS slot,
                    mel.quantity_ml
                FROM milk_extraction_logs mel
                INNER JOIN cattles c
                 ON mel.cattle_id = c.id
                INNER JOIN owners o
                 ON c.owner_id = o.id
                WHERE mel.log_date >= $1::date - INTERVAL '6 days' AND mel.log_date <= $1::date AND o.id = $2;`,
                [date, owner_id]
            );

            const objToSend = {};
            const rows = data.rows;

            for (const row of rows) {
                const dateKey = row.date.toISOString().split("T")[0];

                if (!objToSend[dateKey]) objToSend[dateKey] = {};
                if (!objToSend[dateKey][row.cattle_id]) objToSend[dateKey][row.cattle_id] = {};
                if (!objToSend[dateKey][row.cattle_id][row.slot]) {
                    objToSend[dateKey][row.cattle_id][row.slot] = {};
                }

                objToSend[dateKey][row.cattle_id][row.slot]["quantity_ml"] = row.quantity_ml;
            }

            return res.status(200).json(objToSend);
            
        } catch (error) {
            console.error(error);
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });
        }
    });


    app.get("/api/cattle-milk/:tag_id", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const { tag_id } = req.params;
        const { date, time_of_day } = req.query;

        if (time_of_day && !["MORNING", "EVENING"].includes(time_of_day)) {
            return res.status(400).json({ error: "INVALID_SLOT" });
        }

        if (date) {
            const dateRegex = /^[1-9][0-9]{3}-[0-1][0-9]-[0-9]{2}$/;
            if (!dateRegex.test(date)) {
                return res.status(400).json({ error: "INVALID_DATE_FORMAT" });
            }
        }

        try {
            const { result, cattle_id } =
                await verifyCattleOwner(tag_id, firebaseUid, db);

            if (!result) {
                return res.status(403).json({ error: "OWNER_DOES_NOT_OWN_CATTLE" });
            }

            let query = `
                SELECT
                    log_date,
                    time_of_day,
                    quantity_ml
                FROM milk_extraction_logs
                WHERE cattle_id = $1
            `;
            const params = [cattle_id];

            if (date) {
                params.push(date);
                query += ` AND log_date = $${params.length}`;
            }

            if (time_of_day) {
                params.push(time_of_day);
                query += ` AND time_of_day = $${params.length}`;
            }

            query += ` ORDER BY log_date DESC, time_of_day`;

            const milkRes = await db.query(query, params);

            return res.status(200).json(milkRes.rows);

        } catch (error) {
            return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        }
    });

    app.get("/api/cattle-milk/:tag_id/average", firebaseAuth, async (req, res) => {
            const firebaseUid = req.firebaseUid;
            const { tag_id } = req.params;
            const { time_of_day } = req.query;

            if (!time_of_day || !["MORNING", "EVENING"].includes(time_of_day)) {
                return res.status(400).json({
                    error: "INVALID_FEED_SLOT"
                });
            }

            try {
                const { result, cattle_id } =
                    await verifyCattleOwner(tag_id, firebaseUid, db);

                if (!result || !cattle_id) {
                    return res.status(403).json({
                        error: "OWNER_DOES_NOT_OWN_CATTLE"
                    });
                }

                const avgQuery = await db.query(
                    `
                    SELECT
                        COALESCE(AVG(quantity_ml)::INT, 0) AS avg_quantity_ml
                    FROM (
                        SELECT quantity_ml
                        FROM milk_extraction_logs
                        WHERE cattle_id = $1
                        AND time_of_day = $2
                        ORDER BY log_date DESC
                        LIMIT 3
                    ) t;
                    `,
                    [cattle_id, time_of_day]
                );

                return res.status(200).json({
                    tag_id,
                    time_of_day,
                    days_considered: avgQuery.rowCount === 0 ? 0 : 3,
                    average_ml: avgQuery.rows[0].avg_quantity_ml
                });

            } catch (error) {
                return res.status(500).json({
                    error: "INTERNAL_SERVER_ERROR"
                });
            }
        }
    );

    
};
