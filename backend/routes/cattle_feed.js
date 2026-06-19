
const firebaseAuth = require("../middlewares/firebaseAuth");

const db = require("../db");

async function verifyCattleOwner(tag_id, firebaseUid, db) {

    if (!tag_id || typeof tag_id !== "string") {
        throw new Error("BAD_TAG_ID");
    }

    try {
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

        if (!cattleRes.rows[0].owner_id || owner_id !== cattleRes.rows[0].owner_id) {
            return { result: false, cattle_id: null };
        }

        const id = cattleRes.rows[0].id;

        return { result: true, cattle_id: id };
    } catch (error) {
        if (error.message === "BAD_TAG_ID" ||
            error.message === "NOT_AN_OWNER" ||
            error.message === "CATTLE_NOT_FOUND"
        ) {
            throw new Error(error.message);
        }

        else throw new Error("INTERNAL_SERVER_ERROR");
    }
};

module.exports = function (app) {

    app.get("/api/cattle-feed/weekly", firebaseAuth, async (req, res) => {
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
                `SELECT fl.log_date AS date, 
                    c.id AS cattle_id, 
                    fl.time_of_day AS slot, 
                    fc.id AS fc_id, 
                    fl.quantity_g
                FROM cattles c
                INNER JOIN owners o
                 ON c.owner_id = o.id
                INNER JOIN feeding_logs fl
                 ON fl.cattle_id = c.id
                INNER JOIN feed_categories fc
                 ON fl.feed_category_id = fc.id
                WHERE fl.log_date >= $1::date - INTERVAL '6 days' AND fl.log_date <= $1::date AND owner_id = $2`,
                [date, owner_id]
            );

            const objToSend = {};
            const rows = data.rows;

            for (const row of rows) {
                const dateKey = row.date.toISOString().split("T")[0];
                if (!objToSend[dateKey]) {
                    objToSend[dateKey] = {};
                    // if (!objToSend[row.cattle_id]) {
                    //     objToSend[row.cattle_id] = {};
                    // }
                }

                if (!objToSend[dateKey][row.cattle_id]) {
                    objToSend[dateKey][row.cattle_id] = {};
                }

                if (!objToSend[dateKey][row.cattle_id][row.slot]) {
                    objToSend[dateKey][row.cattle_id][row.slot] = {};
                }

                objToSend[dateKey][row.cattle_id][row.slot][row.fc_id] = row.quantity_g;
            }

            console.log(objToSend);
            return res.status(200).json(objToSend);

        } catch (error) {
            // if (error.message === "INTERNAL_SERVER_ERROR") {
            //     return res.status(500).json({
            //         error: error.message
            //     });
            // } else if (error.message === "BAD_TAG_ID") {
            //     return res.status(400).json({
            //         error: error.message
            //     });
            // } else if (error.message === "CATTLE_NOT_FOUND") {
            //     return res.status(404).json({
            //         error: error.message
            //     });
            // } else if (error.message === "NOT_AN_OWNER") {
            //     return res.status(403).json({
            //         error: error.message
            //     });
            // } else {
                console.error(error);
                return res.status(500).json({
                    error: "INTERNAL_SERVER_ERROR"
                });
            // }
        }
    });

    app.get("/api/cattle-feed/:tag_id", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const tag_id = req.params.tag_id;
        const feed_slot = req.query.feed_slot || null;
        const date = req.query.date || null;

        if (!tag_id) {
            return res.status(400).json({
                error: "CATTLE_TAG_ID_NOT_SPECIFIED"
            });
        }
        
        const dateFormatRegex = /^[1-9][0-9]{3}-[0-1][0-9]-[0-9][0-9]$/;
        if (date && !dateFormatRegex.test(date)) {
            return res.status(400).json({
                error: "INVALID_DATE_FORMAT"
            });
        }

        if (feed_slot && !["MORNING", "EVENING"].includes(feed_slot)) {
            return res.status(400).json({ error: "INVALID_FEED_SLOT" });
        }


        try {
            const { result, cattle_id } = await verifyCattleOwner(tag_id, firebaseUid, db);

            if (!result || !cattle_id) {
                return res.status(403).json({
                    error: "OWNER_DOES_NOT_OWN_CATTLE"
                });
            }

            let query = "";
            let input = [];

            if (feed_slot && date) {
                query = 
                    `SELECT nu.name AS nutrient, fc.name, fl.quantity_g
                    FROM feeding_logs fl
                    INNER JOIN feed_categories fc
                    ON fl.feed_category_id = fc.id
                    INNER JOIN nutrients nu
                    ON fc.nutrient_id = nu.id
                    WHERE fl.time_of_day = $1 AND fl.log_date = $2 AND fl.cattle_id = $3
                    `;

                input = [feed_slot, date, cattle_id];
                
            } else if (feed_slot) {
                query =
                    `SELECT fl.log_date, nu.name AS nutrient, fc.name, SUM(fl.quantity_g) AS total_quantity_g
                    FROM feeding_logs fl
                    INNER JOIN feed_categories fc
                    ON fl.feed_category_id = fc.id
                    INNER JOIN nutrients nu
                    ON fc.nutrient_id = nu.id
                    WHERE fl.time_of_day = $1 AND fl.cattle_id = $2
                    GROUP BY fl.log_date, nu.id, nu.name, fc.name
                    `;
                
                input = [feed_slot, cattle_id];
                
            } else if (date) {
                query =
                    `SELECT fl.time_of_day, nu.name AS nutrient, fc.name,  SUM(fl.quantity_g) AS total_quantity_g
                    FROM feeding_logs fl
                    INNER JOIN feed_categories fc
                    ON fl.feed_category_id = fc.id
                    INNER JOIN nutrients nu
                    ON fc.nutrient_id = nu.id
                    WHERE fl.log_date = $1 AND fl.cattle_id = $2
                    GROUP BY fl.time_of_day, nu.id, nu.name, fc.name
                    `;
                
                input = [date, cattle_id];
                
            } else {
                query = 
                    `SELECT fl.log_date, fl.time_of_day, nu.name AS nutrient, fc.name,  SUM(fl.quantity_g) AS total_quantity_g
                    FROM feeding_logs fl
                    INNER JOIN feed_categories fc
                    ON fl.feed_category_id = fc.id
                    INNER JOIN nutrients nu
                    ON fc.nutrient_id = nu.id
                    WHERE fl.cattle_id = $1
                    GROUP BY fl.time_of_day, nu.id, fl.log_date, nu.name, fc.name
                    `;
                
                input = [cattle_id];
                
            }

            const feedQuery = await db.query(query, input);

            const queryResult = feedQuery.rows;

            return res.status(200).json(queryResult);

        } catch (error) {
            if (error.message === "INTERNAL_SERVER_ERROR") {
                return res.status(500).json({
                    error: error.message
                });
            } else if (error.message === "BAD_TAG_ID") {
                return res.status(400).json({
                    error: error.message
                });
            } else if (error.message === "CATTLE_NOT_FOUND") {
                return res.status(404).json({
                    error: error.message
                });
            } else if (error.message === "NOT_AN_OWNER") {
                return res.status(403).json({
                    error: error.message
                });
            } else {
                console.error(error);
                return res.status(500).json({
                    error: "INTERNAL_SERVER_ERROR"
                });
            }
        }
    });

    app.post("/api/cattle-feed", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;

        const date = req.body.date;
        const time_of_day = req.body.time_of_day;

        const feed_data = req.body.feed_data;

        if (!Array.isArray(feed_data) || feed_data.length === 0) {
            return res.status(400).json({ error: "DIET_PLAN_NOT_PROVIDED" });
        }

        if (!time_of_day || !((new Set(["MORNING", "EVENING"])).has(time_of_day))) return res.status(400).json({
            error: "BAD_FEED_SLOT"
        });

        const dateFormatRegex = /^[1-9][0-9]{3}-[0-1][0-9]-[0-9][0-9]$/;
        if (!date || !dateFormatRegex.test(date)) {
            return res.status(400).json({
                error: "INVALID_DATE_FORMAT"
            });
        }

        if (!feed_data) return res.status(400).json({
            error: "FEED_DATA_NOT_PROVIDED"
        });

        const client = await db.connect();

        try {

            await client.query("BEGIN");

            for (const data of feed_data) {
                if (!data.tag_id) {
                    await client.query("ROLLBACK");
                    return res.status(400).json({
                        message: "TAG_ID_NOT_SPECIFIED"
                    });
                }

                const tag_id = data.tag_id;
                const { result, cattle_id } = await verifyCattleOwner(tag_id, firebaseUid, client);

                if (!result || !cattle_id) {
                    await client.query("ROLLBACK");
                    return res.status(403).json({
                        error: "OWNER_DOES_NOT_OWN_CATTLE"
                    });
                }

                const values = data.values;

                if (!values) {
                    await client.query("ROLLBACK");
                    return res.status(400).json({
                        error: "FEED_DATA_NOT_PROVIDED"
                    });
                }

                for (const cat_id of Object.keys(values)) {
                    const qty = values[cat_id];
                    if (!Number.isInteger(qty) || qty < 0) {
                        throw new Error("INVALID_FEED_QUANTITY");
                    }   

                    await client.query(
                        `INSERT INTO feeding_logs (cattle_id, feed_category_id, quantity_g, time_of_day, log_date)
                        VALUES ($1, $2, $3, $4, $5)
                        ON CONFLICT (cattle_id, feed_category_id, time_of_day, log_date)
                        DO UPDATE SET quantity_g = EXCLUDED.quantity_g;`,
                    [cattle_id, cat_id, qty, time_of_day, date]);
                }
            }

            
            await client.query("COMMIT");

            return res.status(201).json({
                message: "FEED_LOGS_CREATED"
            });

        } catch (error) {
            await client.query("ROLLBACK");
            if (error.message === "INTERNAL_SERVER_ERROR") {
                return res.status(500).json({
                    error: error.message
                });
            } else if (error.message === "BAD_TAG_ID") {
                return res.status(400).json({
                    error: error.message
                });
            } else if (error.message === "CATTLE_NOT_FOUND") {
                return res.status(404).json({
                    error: error.message
                });
            } else if (error.message === "NOT_AN_OWNER") {
                return res.status(403).json({
                    error: error.message
                });
            } else {
                console.error(error);
                return res.status(500).json({
                    error: "INTERNAL_SERVER_ERROR"
                });
            }
        } finally {
            client.release();
        }
    }); 


};