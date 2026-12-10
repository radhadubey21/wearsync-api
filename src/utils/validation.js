
// Check whether a value is a non-empty string.
function isNonEmptyString(value, maxLength = 100) {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.trim().length <= maxLength
  );
}

// Check whether a value is a positive integer.
function isPositiveInteger(value) {
  return Number.isInteger(value) && value > 0;
}

// Check whether a date is a real calendar date in YYYY-MM-DD format.
function isValidDateOnly(value) {
  if (typeof value !== 'string') {
    return false;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

module.exports = {
  isNonEmptyString,
  isPositiveInteger,
  isValidDateOnly
};
