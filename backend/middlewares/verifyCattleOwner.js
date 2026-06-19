const db = require("../db");

async function verifyCattleOwner(req, res, next) {
    const firebaseUid = req.firebaseUid;
    const tag_id = req.params.tag_id;

    if (!tag_id || typeof tag_id !== "string") {
        return res.status(400).json({
            error: "BAD_TAG_ID"
        });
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
            return res.status(403).json({
                error: "NOT_AN_OWNER"
            });
        }

        const owner_id = ownerRes.rows[0].owner_id;

        const cattleRes = await db.query(
            `SELECT owner_id 
            FROM cattles
            WHERE tag_id = $1`,
            [tag_id]
        );

        if (cattleRes.rows.length === 0) {
            return res.status(404).json({
                error: "CATTLE_NOT_FOUND"
            });
        }

        if (!cattleRes.rows[0].owner_id || owner_id !== cattleRes.rows[0].owner_id) {
            return res.status(403).json({
                error: "OWNER_DOES_NOT_OWN_CATTLE"
            });
        }

        req.actual_owner_id = cattleRes.rows[0].owner_id;
        req.request_owner_id = owner_id;

        next();
    } catch (error) {
        console.error("Error while validating cattle ownership: ", error);
        return res.status(500).json({
            error: "INTERNAL_SERVER_ERROR"
        });
    }
};

module.exports = verifyCattleOwner;