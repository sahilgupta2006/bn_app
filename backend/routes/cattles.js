
const db = require("../db");

const firebaseAuth = require("../middlewares/firebaseAuth");
const verifyCattleOwner = require("../middlewares/verifyCattleOwner");
const buildUpdateCattleQuery = require("../utils/buildCattleUpdateQuery");

const CATTLE_ALLOWED_FIELDS = new Set([
    "photo",
    "dob",
    "sex",
    "breed",
    "in_milk",
    "cattle_name"
]);


module.exports = function cattlesRoute(app) {
    app.get("/api/cattles/:tag_id", firebaseAuth, async (req, res) => {
        const tag_id = req.params.tag_id;

        if (!tag_id || typeof tag_id !== "string") {
            return res.status(400).json({
                error: "BAD_TAG_ID"
            });
        }

        try {
            const cattleRes = await db.query(
                `SELECT * FROM cattles 
                WHERE tag_id = $1`,
                [tag_id]
            );

            if (cattleRes.rows.length === 0) {
                return res.status(404).json({
                    error: "CATTLE_NOT_FOUND"
                });
            }

            return res.status(200).json(cattleRes.rows[0]);
        } catch (error) {
            console.error("Error while fetching cattle record: ", error);
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });
        }
    });

    app.delete("/api/cattles/:tag_id", firebaseAuth, verifyCattleOwner, async (req, res) => {
        const tag_id = req.params.tag_id;
        const owner_id = req.actual_owner_id; 

        const client = await db.connect();

        try {
            await client.query("BEGIN");

            const cattleRes = await client.query(
                `
                SELECT in_milk
                FROM cattles
                WHERE tag_id = $1
                `,
                [tag_id]
            );

            if (cattleRes.rows.length === 0) {
                await client.query("ROLLBACK");
                return res.status(404).json({ error: "CATTLE_NOT_FOUND" });
            }

            const inMilk = cattleRes.rows[0].in_milk;

            const ownerRes = await client.query(
                `
                SELECT total_cattles, in_milk
                FROM owners
                WHERE id = $1
                `,
                [owner_id]
            );

            const owner = ownerRes.rows[0];

            let newTotal = owner.total_cattles - 1;
            let newInMilk = owner.in_milk;

            if (inMilk) {
                newInMilk -= 1;
            }

            if (newTotal < 0) newTotal = 0;
            if (newInMilk < 0) newInMilk = 0;

            await client.query(
                `
                DELETE FROM cattles
                WHERE tag_id = $1
                `,
                [tag_id]
            );

            await client.query(
                `
                UPDATE owners
                SET total_cattles = $1,
                    in_milk = $2
                WHERE id = $3
                `,
                [newTotal, newInMilk, owner_id]
            );

            await client.query("COMMIT");
            return res.status(204).send();

        } catch (error) {
            await client.query("ROLLBACK");
            console.error("Error deleting cattle:", error);
            return res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
        } finally {
            client.release();
        }
    });

    app.post("/api/disown-cattles/:tag_id", firebaseAuth, verifyCattleOwner, async (req, res) => {
        const tag_id = req.params.tag_id;
        const actual_owner_id = req.actual_owner_id;

        if (!actual_owner_id) {
            return res.status(403).json({
                error: "OWNER_DOES_NOT_OWN_CATTLE"
            });
        }

        const client = await db.connect();            

        try {
            
            await client.query("BEGIN");

            const ownerQuery = await client.query(
                `SELECT * FROM owners
                WHERE id = $1`,
                [actual_owner_id]
            );

            const owner = ownerQuery.rows[0];

            const disownQuery = await client.query(
                `UPDATE cattles 
                SET owner_id = NULL 
                WHERE tag_id = $1
                RETURNING *`,
                [tag_id]
            );

            if (disownQuery.rows.length === 0) {
                throw new Error("CATTLE_NOT_FOUND");
            }

            const in_milk_status = disownQuery.rows[0].in_milk;

            let newInMilkCount = in_milk_status ? owner.in_milk-1 : owner.in_milk;
            let newTotalCattlesCount = owner.total_cattles-1;

            if (newInMilkCount < 0) newInMilkCount = 0;
            if (newTotalCattlesCount < 0) newTotalCattlesCount = 0;
            
            const updateCountQuery = await client.query(`
                UPDATE owners 
                SET in_milk = $1, 
                total_cattles = $2
                WHERE id = $3`,
            [newInMilkCount, newTotalCattlesCount, actual_owner_id]);

            await client.query("COMMIT");

            return res.status(200).send();
        } catch (error) {
            await client.query("ROLLBACK");
            console.error("Error while disowning a cattle: ", error);
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });
        } finally {
            client.release();
        }
    });

    app.post("/api/own-cattles/:tag_id", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const tag_id = req.params.tag_id;
        console.log("someowne tryna own cattle");

        if (!tag_id || typeof tag_id !== "string") {
            return res.status(400).json({ error: "BAD_TAG_ID" });
        }

        const client = await db.connect();

        try {
            await client.query("BEGIN");

            // 1. Resolve owner
            const ownerRes = await client.query(
                `
                SELECT owner_id
                FROM owners_mobile_numbers
                WHERE firebase_uuid = $1 UNION SELECT owner_id
                FROM owners_email_numbers
                WHERE firebase_uuid = $1
                `,
                [firebaseUid]
            );

            if (ownerRes.rows.length === 0) {
                await client.query("ROLLBACK");
                return res.status(403).json({ error: "NOT_AN_OWNER" });
            }

            const owner_id = ownerRes.rows[0].owner_id;

            // 2. Check cattle existence
            const cattleRes = await client.query(
                `
                SELECT *
                FROM cattles
                WHERE tag_id = $1
                `,
                [tag_id]
            );

            let cattle;
            let isNewCattle = false;

            if (cattleRes.rows.length === 0) {
                // --- CREATE NEW CATTLE ---
                const { photo, dob, breed, in_milk = false , type, cattle_name} = req.body;

                if (!photo || !dob || !breed || !cattle_name) {
                    await client.query("ROLLBACK");
                    return res.status(400).json({
                        error: "MISSING_REQUIRED_FIELDS_FOR_CATTLE"
                    });
                }

                const sex = (type === "BULL") ? "M" : "F";

                const insertRes = await client.query(
                    `
                    INSERT INTO cattles
                    (owner_id, photo, tag_id, dob, breed, in_milk, type, name, sex)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                    RETURNING *
                    `,
                    [owner_id, photo, tag_id, dob, breed, in_milk, type, cattle_name, sex]
                );

                cattle = insertRes.rows[0];
                isNewCattle = true;

            } else {
                cattle = cattleRes.rows[0];

                if (cattle.owner_id) {
                    await client.query("ROLLBACK");
                    return res.status(403).json({
                        error: "CATTLE_ALREADY_OWNED"
                    });
                }

                // Assign ownership to existing cattle
                await client.query(
                    `
                    UPDATE cattles
                    SET owner_id = $1
                    WHERE tag_id = $2
                    `,
                    [owner_id, tag_id]
                );
            }

            // 3. Update owner counters
            const ownerStatsRes = await client.query(
                `
                SELECT in_milk, total_cattles
                FROM owners
                WHERE id = $1
                `,
                [owner_id]
            );

            let { in_milk, total_cattles } = ownerStatsRes.rows[0];

            total_cattles += 1;
            if (cattle.in_milk) in_milk += 1;

            await client.query(
                `
                UPDATE owners
                SET in_milk = $1,
                    total_cattles = $2
                WHERE id = $3
                `,
                [in_milk, total_cattles, owner_id]
            );

            await client.query("COMMIT");

            return res.status(200).json({
                message: isNewCattle
                    ? "CATTLE_CREATED_AND_OWNED"
                    : "CATTLE_OWNERSHIP_SUCCESSFUL"
            });

        } catch (error) {
            await client.query("ROLLBACK");
            console.error("Error owning/creating cattle:", error);
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });
        } finally {
            client.release();
        }
    });

    app.patch("/api/cattles/:tag_id", firebaseAuth, verifyCattleOwner, async (req, res) => {
        const tag_id = req.params.tag_id;
        const payload = req.body;
        const owner_id = req.actual_owner_id; 

        if (!tag_id || typeof tag_id !== "string") {
            return res.status(400).json({ error: "BAD_TAG_ID" });
        }

        const client = await db.connect();

        try {
            await client.query("BEGIN");

            const oldCattleRes = await client.query(
                `
                SELECT owner_id, in_milk
                FROM cattles
                WHERE tag_id = $1
                `,
                [tag_id]
            );

            if (oldCattleRes.rows.length === 0) {
                throw new Error("CATTLE_NOT_FOUND");
            }

            const oldCattle = oldCattleRes.rows[0];

            const query = buildUpdateCattleQuery(
                tag_id,
                payload,
                CATTLE_ALLOWED_FIELDS
            );

            const updatedRes = await client.query(
                query.text,
                query.values
            );

            const updatedCattle = updatedRes.rows[0];

            if (query.updatesInMilk && oldCattle.owner_id) {

                let delta = 0;

                if (
                    oldCattle.in_milk === false &&
                    updatedCattle.in_milk === true
                ) {
                    delta = 1;
                } else if (
                    oldCattle.in_milk === true &&
                    updatedCattle.in_milk === false
                ) {
                    delta = -1;
                }

                if (delta !== 0) {
                    await client.query(
                        `
                        UPDATE owners
                        SET in_milk = GREATEST(in_milk + $1, 0)
                        WHERE id = $2
                        `,
                        [delta, owner_id]
                    );
                }
            }

            await client.query("COMMIT");

            return res.status(200).json(updatedCattle);

        } catch (error) {
            await client.query("ROLLBACK");

            if (error.message === "NO_VALID_FIELDS") {
                return res.status(400).json({ error: "NO_VALID_FIELDS" });
            }

            if (error.message === "CATTLE_NOT_FOUND") {
                return res.status(404).json({ error: "CATTLE_NOT_FOUND" });
            }

            console.error("Error while patching cattle:", error);
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });

        } finally {
            client.release();
        }
    });

    app.get("/api/owners/me/cattles", firebaseAuth, async (req, res) => {
        const firebaseUid = req.firebaseUid;
        const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 20));
        const offset = parseInt(req.query.offset, 10) || 0;

        try {
            const ownerRes = await db.query(
                `
                SELECT owner_id
                FROM owners_mobile_numbers
                WHERE firebase_uuid = $1 UNION SELECT owner_id
                FROM owners_email_numbers
                WHERE firebase_uuid = $1
                `,
                [firebaseUid]
            );

            if (ownerRes.rows.length === 0) {
                return res.status(403).json({
                    error: "NOT_AN_OWNER"
                });
            }

            const owner_id = ownerRes.rows[0].owner_id;

            const cattlesRes = await db.query(
                `
                SELECT *
                FROM cattles
                WHERE owner_id = $1
                ORDER BY created_at DESC
                LIMIT $2 OFFSET $3
                `,
                [owner_id, limit, offset]
            );

            return res.status(200).json({
                cattles: cattlesRes.rows,
                hasMore: cattlesRes.rows.length === limit
            });

        } catch (error) {
            console.error("Error fetching owner's cattles:", error);
            return res.status(500).json({
                error: "INTERNAL_SERVER_ERROR"
            });
        }
    });

};