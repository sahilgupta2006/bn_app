
const db = require("../db");
const firebaseAuth = require("../middlewares/firebaseAuth");


function buildDietPlanTree(rows) {
    const plans = {};

    for (const row of rows) {
        const {
            diet_plan_id,
            plan_name,
            nutrient,
            feed_category,
            quantity_g
        } = row;

        if (!plans[diet_plan_id]) {
            plans[diet_plan_id] = {
                diet_plan_id,
                name: plan_name,
                nutrients: {}
            };
        }

        if (!nutrient || !feed_category) continue;

        if (!plans[diet_plan_id].nutrients[nutrient]) {
            plans[diet_plan_id].nutrients[nutrient] = {};
        }

        plans[diet_plan_id].nutrients[nutrient][feed_category] = quantity_g;
    }

    return Object.values(plans);
}

module.exports = function (app) {

    app.post("/api/diet-plans", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const diet_plans = req.body.diet_plans;

        if (!Array.isArray(diet_plans) || diet_plans.length === 0) {
            return res.status(400).json({ error: "DIET_PLAN_NOT_PROVIDED" });
        }

        const client = await db.connect();

        try {
            const ownerQuery = await client.query(
                `SELECT owner_id 
                 FROM owners_mobile_numbers 
                 WHERE firebase_uuid = $1 UNION SELECT owner_id 
                 FROM owners_email_numbers 
                 WHERE firebase_uuid = $1`,
                [firebaseUid]
            );

            if (ownerQuery.rows.length === 0) {
                return res.status(404).json({ error: "OWNER_DOES_NOT_EXIST" });
            }

            const owner_id = ownerQuery.rows[0].owner_id;

            await client.query("BEGIN");

            for (const plan of diet_plans) {
                const plan_name = plan.name || "Unnamed";

                if (!plan.values || typeof plan.values !== "object") {
                    throw new Error("DIET_PLAN_VALUES_NOT_PROVIDED");
                }

                const validKeys = Object.keys(plan.values).filter(k => plan.values[k] > 0);
                if (validKeys.length === 0) {
                    throw new Error("EMPTY_DIET_PLAN_NOT_ALLOWED");
                }

                const insertPlan = await client.query(
                    `INSERT INTO diet_plans (owner_id, name)
                     VALUES ($1, $2)
                     RETURNING id`,
                    [owner_id, plan_name]
                );

                const diet_plan_id = insertPlan.rows[0].id;

                for (const cat_id of Object.keys(plan.values)) {
                    const qty = plan.values[cat_id];

                    if (!Number.isInteger(qty) || qty < 0) {
                        throw new Error("INVALID_FEED_QUANTITY");
                    }

                    await client.query(
                        `INSERT INTO diet_constituents
                         (diet_plan_id, feed_category_id, quantity_g)
                         VALUES ($1, $2, $3)`,
                        [diet_plan_id, cat_id, qty]
                    );
                }
            }

            await client.query("COMMIT");

            return res.status(201).json({ message: "DIET_PLAN_CREATED" });

        } catch (error) {
            await client.query("ROLLBACK");

            return res.status(500).json({
                error: error.message === "INVALID_FEED_QUANTITY"
                    ? error.message
                    : "INTERNAL_SERVER_ERROR"
            });

        } finally {
            client.release();
        }
    });

    app.get("/api/diet-plans", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;

        try {
            const ownerQuery = await db.query(
                `SELECT owner_id 
                 FROM owners_mobile_numbers 
                 WHERE firebase_uuid = $1 UNION SELECT owner_id 
                 FROM owners_email_numbers 
                 WHERE firebase_uuid = $1`,
                [firebaseUid]
            );

            if (ownerQuery.rows.length === 0) {
                return res.status(404).json({ error: "OWNER_DOES_NOT_EXIST" });
            }

            const owner_id = ownerQuery.rows[0].owner_id;

            const dietQuery = await db.query(
                `SELECT
                    dp.id        AS diet_plan_id,
                    dp.name      AS plan_name,
                    dc.quantity_g,
                    fc.name      AS feed_category,
                    nu.name      AS nutrient
                 FROM diet_plans dp
                 LEFT JOIN diet_constituents dc
                    ON dp.id = dc.diet_plan_id
                 LEFT JOIN feed_categories fc
                    ON dc.feed_category_id = fc.id
                 LEFT JOIN nutrients nu
                    ON fc.nutrient_id = nu.id
                 WHERE dp.owner_id = $1
                 ORDER BY dp.created_at DESC, nu.name, fc.name;`,
                [owner_id]
            );

            const tree = buildDietPlanTree(dietQuery.rows);

            return res.status(200).json(tree);

        } catch (error) {
            return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        }
    });

    app.patch("/api/diet-plans/:plan_id", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const { plan_id } = req.params;
        const { name, values } = req.body;

        if (!name && !values) {
            return res.status(400).json({ error: "NOTHING_TO_UPDATE" });
        }

        const client = await db.connect();

        try {
            const ownerRes = await client.query(
                `SELECT owner_id 
                FROM owners_mobile_numbers 
                WHERE firebase_uuid = $1 UNION SELECT owner_id 
                FROM owners_email_numbers 
                WHERE firebase_uuid = $1`,
                [firebaseUid]
            );

            if (ownerRes.rows.length === 0) {
                return res.status(404).json({ error: "OWNER_DOES_NOT_EXIST" });
            }

            const owner_id = ownerRes.rows[0].owner_id;

            const planRes = await client.query(
                `SELECT id 
                FROM diet_plans 
                WHERE id = $1 AND owner_id = $2`,
                [plan_id, owner_id]
            );

            if (planRes.rows.length === 0) {
                return res.status(403).json({ error: "DIET_PLAN_NOT_OWNED" });
            }

            await client.query("BEGIN");

            if (name) {
                await client.query(
                    `UPDATE diet_plans 
                    SET name = $1 
                    WHERE id = $2`,
                    [name, plan_id]
                );
            }

            if (values && typeof values === "object") {
                const validKeys = Object.keys(values).filter(k => values[k] > 0);
                if (validKeys.length === 0) {
                    throw new Error("EMPTY_DIET_PLAN_NOT_ALLOWED");
                }

                for (const cat_id of Object.keys(values)) {
                    const qty = values[cat_id];

                    if (qty === null) {
                        await client.query(
                            `DELETE FROM diet_constituents
                            WHERE diet_plan_id = $1 AND feed_category_id = $2`,
                            [plan_id, cat_id]
                        );
                        continue;
                    }

                    if (!Number.isInteger(qty) || qty <= 0) {
                        throw new Error("INVALID_FEED_QUANTITY");
                    }

                    await client.query(
                        `INSERT INTO diet_constituents 
                        (diet_plan_id, feed_category_id, quantity_g)
                        VALUES ($1, $2, $3)
                        ON CONFLICT (diet_plan_id, feed_category_id)
                        DO UPDATE SET quantity_g = EXCLUDED.quantity_g`,
                        [plan_id, cat_id, qty]
                    );
                }
            }

            await client.query("COMMIT");

            return res.status(200).json({ message: "DIET_PLAN_UPDATED" });

        } catch (error) {
            await client.query("ROLLBACK");

            return res.status(500).json({
                error: error.message === "INVALID_FEED_QUANTITY"
                    ? error.message
                    : "INTERNAL_SERVER_ERROR"
            });

        } finally {
            client.release();
        }
    });

    app.delete("/api/diet-plans/:plan_id", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const { plan_id } = req.params;

        const client = await db.connect();

        try {
            const ownerRes = await client.query(
                `SELECT owner_id 
                FROM owners_mobile_numbers 
                WHERE firebase_uuid = $1 UNION SELECT owner_id 
                FROM owners_email_numbers 
                WHERE firebase_uuid = $1`,
                [firebaseUid]
            );

            if (ownerRes.rows.length === 0) {
                return res.status(404).json({ error: "OWNER_DOES_NOT_EXIST" });
            }

            const owner_id = ownerRes.rows[0].owner_id;

            const deleteRes = await client.query(
                `DELETE FROM diet_plans
                WHERE id = $1 AND owner_id = $2
                RETURNING id`,
                [plan_id, owner_id]
            );

            if (deleteRes.rows.length === 0) {
                return res.status(403).json({ error: "DIET_PLAN_NOT_OWNED" });
            }

            return res.status(200).json({ message: "DIET_PLAN_DELETED" });

        } catch (error) {
            return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        } finally {
            client.release();
        }
    });

};
