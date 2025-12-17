function isValidISODob(dob) {
    if (typeof dob !== "string") return false;

    // Enforce YYYY-MM-DD
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return false;

    const birth = new Date(dob);
    if (Number.isNaN(birth.getTime())) return false;

    // Prevent JS auto-correction (e.g., 2024-02-31 → Mar 2)
    if (birth.toISOString().slice(0, 10) !== dob) return false;

    const today = new Date();

    // DOB cannot be in the future
    if (birth > today) return false;

    // Age sanity check
    const age =
        today.getFullYear() -
        birth.getFullYear() -
        (
            today <
            new Date(
                today.getFullYear(),
                birth.getMonth(),
                birth.getDate()
            )
                ? 1
                : 0
        );

    if (age < 0 || age > 120) return false;

    return true;
}

module.exports = isValidISODob;
