function buildUpdateQuery(table, idColumn, idValue, payload, allowedFields) {
    // Keep keys that:
    // - are allowed
    // - are explicitly present (even if null)
    const keys = Object.keys(payload).filter(
        (k) => allowedFields.has(k) && payload[k] !== undefined
    );

    if (keys.length === 0) {
        throw Error("NO_VALID_FIELDS");
    }

    const values = [];
    const sets = [];

    keys.forEach((key) => {
        // Special handling for location
        if (key === "location") {
            if (payload.location === null) {
                // Explicitly clear location
                sets.push(`location = NULL`);
            } else {
                if (
                    typeof payload.location !== "object" ||
                    payload.location.lat == null ||
                    payload.location.lng == null
                ) {
                    throw Error("INVALID_LOCATION");
                }

                sets.push(
                    `location = ST_SetSRID(ST_MakePoint($${values.length + 1}, $${values.length + 2}), 4326)::geography`
                );
                values.push(payload.location.lat, payload.location.lng);
            }
        } else {
            sets.push(`${key} = $${values.length + 1}`);
            values.push(payload[key]); // can be null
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
}

module.exports = buildUpdateQuery;
