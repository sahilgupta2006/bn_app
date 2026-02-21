/**
 * Build UPDATE query for cattles table
 *
 * @param {string} tagId - cattle tag_id (used in WHERE)
 * @param {Object} payload - request body
 * @param {Set<string>} allowedFields - allowed patch fields
 *
 * @returns {{ text: string, values: any[], updatesInMilk: boolean }}
 */
function buildUpdateCattleQuery(tagId, payload, allowedFields) {
    if (!tagId) {
        throw new Error("TAG_ID_REQUIRED");
    }

    const keys = Object.keys(payload || {}).filter(
        key => allowedFields.has(key) && payload[key] !== undefined
    );

    if (keys.length === 0) {
        throw new Error("NO_VALID_FIELDS");
    }

    const setClauses = [];
    const values = [];
    let idx = 1;

    let updatesInMilk = false;

    for (const key of keys) {
        if (key !== "cattle_name") setClauses.push(`${key} = $${idx}`);
        else setClauses.push(`name = $${idx}`)
        
        values.push(payload[key]);
        if (key === "in_milk") updatesInMilk = true;
        idx++;
    }

    const text = `
        UPDATE cattles
        SET ${setClauses.join(", ")}
        WHERE tag_id = $${idx}
        RETURNING *
    `;

    values.push(tagId);

    return { text, values, updatesInMilk };
}

module.exports = buildUpdateCattleQuery;
