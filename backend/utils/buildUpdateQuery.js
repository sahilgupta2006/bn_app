
function buildUpdateQuery(table, idColumn, idValue, payload, allowedFields) {
    const keys = Object.keys(payload).filter(k => allowedFields.has(k));

    if (keys.length === 0) {
        throw Error("NO_VALID_FIELDS");
    }

    const values = [];
    const sets = [];

    keys.forEach((key, i) => {
        if (key === "location") {
            sets.push(
                `location = ST_SetSRID(ST_MakePoint($${values.length+1}, $${values.length+2}), 4326)::geography`
            );
            values.push(payload.location.lat, payload.location.lng);
        } else {
            sets.push(`${key} = $${values.length + 1}`);
            values.push(payload[key]);
        }
    });

    values.push(idValue);

    return {
        text: `
            UPDATE ${table}
            SET ${sets.join(", ")}
            WHERE ${idColumn} = $${values.length}
            RETURNING *;
        `,
        values
    };
};

module.exports = buildUpdateQuery;