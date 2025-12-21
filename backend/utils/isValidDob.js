module.exports = function isValidISODob(dob) {
  if (typeof dob !== "string") return false;

  // Enforce YYYY-MM-DD format
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return false;

  const [year, month, day] = dob.split("-").map(Number);

  // Create LOCAL date (no timezone math)
  const birth = new Date(year, month - 1, day);

  // Prevent JS auto-correction (Feb 31 → Mar 3)
  if (
    birth.getFullYear() !== year ||
    birth.getMonth() !== month - 1 ||
    birth.getDate() !== day
  ) {
    return false;
  }

  const today = new Date();

  // DOB cannot be in the future
  if (birth > today) return false;

  // Age sanity check
  const age =
    today.getFullYear() -
    year -
    (today < new Date(today.getFullYear(), month - 1, day) ? 1 : 0);

  if (age < 0 || age > 120) return false;

  return true;
}
