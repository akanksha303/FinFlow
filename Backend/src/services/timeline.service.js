// Backend/src/services/timeline.service.js
const prisma = require('../config/db');
const { toDateKeyInTimezone } = require('../utils/financeHelpers');

// Returns daily calendar spending + piggy saving markers for a given YYYY-MM month
async function getCalendarTimeline(userId, monthStr = "2026-12", timeZone = "Asia/Kolkata") {
  const [year, month] = monthStr.split("-").map(Number);
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 1, 0, 0, 0));

  const [txs, deposits] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId, occurredAt: { gte: start, lt: end } },
      include: { basket: { select: { name: true, color: true } } },
    }),
    prisma.piggyDeposit.findMany({
      where: { userId, savedAt: { gte: start, lt: end } },
    }),
  ]);

  const daysMap = new Map();

  // Aggregate transactions by local calendar date
  for (const tx of txs) {
    const key = toDateKeyInTimezone(tx.occurredAt, timeZone);
    const entry = daysMap.get(key) || { date: key, expense: 0, income: 0, saved: 0, txCount: 0 };
    if (tx.type === "EXPENSE") entry.expense += tx.amount;
    else entry.income += tx.amount;
    entry.txCount += 1;
    daysMap.set(key, entry);
  }

  // Overlay Piggy Bank saving drops so calendar can show streak/coin indicators
  for (const dep of deposits) {
    const key = toDateKeyInTimezone(dep.savedAt, timeZone);
    const entry = daysMap.get(key) || { date: key, expense: 0, income: 0, saved: 0, txCount: 0 };
    entry.saved += dep.amount;
    daysMap.set(key, entry);
  }

  return Array.from(daysMap.values()).sort((a, b) => a.date.localeCompare(b.date));
}

// Groups spending into Week-wise, Month-wise, or Year-wise buckets
async function getGroupedSpending(userId, granularity = "month", year = 2026) {
  const txs = await prisma.transaction.findMany({
    where: { userId, type: "EXPENSE" },
    select: { amount: true, occurredAt: true },
  });

  const buckets = new Map();

  for (const tx of txs) {
    const d = new Date(tx.occurredAt);
    const txYear = d.getUTCFullYear();

    let key;
    if (granularity === "year") {
      key = String(txYear);
    } else if (granularity === "week") {
      if (txYear !== Number(year)) continue;
      const weekNum = Math.ceil((((d - new Date(Date.UTC(txYear, 0, 1))) / 86400000) + 1) / 7);
      key = `${txYear}-W${String(weekNum).padStart(2, "0")}`;
    } else {
      // Default: month-wise
      if (txYear !== Number(year)) continue;
      key = `${txYear}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    }

    buckets.set(key, (buckets.get(key) || 0) + tx.amount);
  }

  return Array.from(buckets.entries())
    .map(([period, totalExpense]) => ({ period, totalExpense }))
    .sort((a, b) => a.period.localeCompare(b.period));
}

module.exports = {
  getCalendarTimeline,
  getGroupedSpending,
};