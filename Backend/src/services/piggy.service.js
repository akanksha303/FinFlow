// Backend/src/services/piggy.service.js
const prisma = require('../config/db');
const { diffDaysBetweenKeys, normalizeDenominations, toDateKeyInTimezone } = require('../utils/financeHelpers');

// Ensures every user has a PiggyBank row on first visit
async function getOrCreatePiggyBank(userId) {
  let piggy = await prisma.piggyBank.findUnique({ where: { userId } });
  if (!piggy) {
    piggy = await prisma.piggyBank.create({ data: { userId } });
  }
  return piggy;
}

// Records a saving drop into the Piggy Bank and updates daily streak + freeze logic
async function depositToPiggyBank(userId, { amount, note, denominations, savedAt }) {
  const numericAmount = Number(amount);
  if (!Number.isInteger(numericAmount) || numericAmount <= 0) {
    throw new Error("Deposit amount must be a positive whole rupee integer.");
  }

  const normalizedDenoms = normalizeDenominations(denominations, numericAmount);
  const depositDate = savedAt ? new Date(savedAt) : new Date();

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { timezone: true } });
    const tz = user?.timezone || "Asia/Kolkata";
    const todayKey = toDateKeyInTimezone(depositDate, tz);

    let piggy = await tx.piggyBank.findUnique({ where: { userId } });
    if (!piggy) {
      piggy = await tx.piggyBank.create({ data: { userId } });
    }

    let nextStreak = piggy.currentStreak;
    let nextFreezeTokens = piggy.freezeTokens;
    let streakStatus = "UNCHANGED";

    if (!piggy.lastSavedKey) {
      // First-ever saving deposit starts a 1-day streak
      nextStreak = 1;
      streakStatus = "STARTED";
    } else {
      const dayGap = diffDaysBetweenKeys(piggy.lastSavedKey, todayKey);

      if (dayGap <= 0) {
        // Already saved today: add money, keep streak count unchanged
        nextStreak = Math.max(1, piggy.currentStreak);
        streakStatus = "SAME_DAY";
      } else if (dayGap === 1) {
        // Consecutive next day: increment streak
        nextStreak = piggy.currentStreak + 1;
        streakStatus = "INCREMENTED";
      } else if (dayGap === 2 && piggy.freezeTokens > 0) {
        // Missed exactly 1 day and user has a freeze token -> protect streak
        nextFreezeTokens -= 1;
        nextStreak = piggy.currentStreak + 1;
        streakStatus = "FROZEN_SAVED";
      } else {
        // Streak broken -> restart at 1
        nextStreak = 1;
        streakStatus = "RESET";
      }
    }

    const nextLongest = Math.max(piggy.longestStreak, nextStreak);

    const deposit = await tx.piggyDeposit.create({
      data: {
        piggyBankId: piggy.id,
        userId,
        amount: numericAmount,
        note: note || null,
        denominations: normalizedDenoms,
        savedAt: depositDate,
      },
    });

    const updatedPiggy = await tx.piggyBank.update({
      where: { id: piggy.id },
      data: {
        totalSaved: { increment: numericAmount },
        currentStreak: nextStreak,
        longestStreak: nextLongest,
        lastSavedKey: dayGapSafeKey(piggy.lastSavedKey, todayKey),
        freezeTokens: nextFreezeTokens,
      },
    });

    return { piggyBank: updatedPiggy, deposit, streakStatus };
  });
}

module.exports = {
  getOrCreatePiggyBank,
  depositToPiggyBank,
};

// Prevents backdated deposits from rolling lastSavedKey backward
function dayGapSafeKey(prevKey, todayKey) {
  if (!prevKey) return todayKey;
  return diffDaysBetweenKeys(prevKey, todayKey) >= 0 ? todayKey : prevKey;
}