// Allowed Indian rupee denomination chips for quick-add UI validation
const ALLOWED_DENOMINATIONS = [10, 20, 50, 100, 200, 500, 2000];

// Formats a Date into a YYYY-MM-DD calendar key in the user's timezone (e.g., Asia/Kolkata)
function toDateKeyInTimezone(date = new Date(), timeZone = "Asia/Kolkata") {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(new Date(date)); // Returns "YYYY-MM-DD"
}

// Computes calendar day difference between two "YYYY-MM-DD" strings without DST/UTC bugs
function diffDaysBetweenKeys(prevKey, nextKey) {
  const [py, pm, pd] = prevKey.split("-").map(Number);
  const [ny, nm, nd] = nextKey.split("-").map(Number);
  const prevUtc = Date.UTC(py, pm - 1, pd);
  const nextUtc = Date.UTC(ny, nm - 1, nd);
  return Math.round((nextUtc - prevUtc) / (1000 * 60 * 60 * 24));
}

// Validates optional denominations map like { "100": 2, "50": 1 } and checks sum matches amount
function normalizeDenominations(denominations, amount) {
  if (!denominations) return null;

  let sum = 0;
  const cleaned = {};

  for (const [denom, count] of Object.entries(denominations)) {
    const denomNum = Number(denom);
    const countNum = Number(count);
    if (!ALLOWED_DENOMINATIONS.includes(denomNum) || !Number.isInteger(countNum) || countNum < 0) {
      throw new Error(`Invalid rupee denomination entry: ${denom} x ${count}`);
    }
    if (countNum > 0) {
      cleaned[String(denomNum)] = countNum;
      sum += denomNum * countNum;
    }
  }

  if (sum !== Number(amount)) {
    throw new Error(`Denominations total (${sum}) does not match amount (${amount})`);
  }

  return cleaned;
}

module.exports = {
  ALLOWED_DENOMINATIONS,
  toDateKeyInTimezone,
  diffDaysBetweenKeys,
  normalizeDenominations,
};
