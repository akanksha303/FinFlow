// Backend/src/services/basket.service.js
const prisma = require('../config/db');

// Persona presets so students, households, employees, and merchants can start in 1 tap
const BASKET_PRESETS = {
  student: [
    { slotOrder: 1, name: "Food & Canteen", icon: "🍜", color: "#F59E0B", monthlyLimit: 4000 },
    { slotOrder: 2, name: "Travel & Auto", icon: "🚌", color: "#3B82F6", monthlyLimit: 2000 },
    { slotOrder: 3, name: "Study & Tech", icon: "📚", color: "#6D4AFF", monthlyLimit: 2500 },
    { slotOrder: 4, name: "Fun & Outings", icon: "🎉", color: "#EC4899", monthlyLimit: 1500 },
  ],
  household: [
    { slotOrder: 1, name: "Groceries & Dairy", icon: "🥦", color: "#10B981", monthlyLimit: 8000 },
    { slotOrder: 2, name: "Bills & Utilities", icon: "💡", color: "#F59E0B", monthlyLimit: 5000 },
    { slotOrder: 3, name: "Medical & Family", icon: "🩺", color: "#EF4444", monthlyLimit: 4000 },
    { slotOrder: 4, name: "Home & Misc", icon: "🏡", color: "#6366F1", monthlyLimit: 3000 },
  ],
  employee: [
    { slotOrder: 1, name: "Rent & Commute", icon: "🏢", color: "#4F46E5", monthlyLimit: 15000 },
    { slotOrder: 2, name: "Food & Lifestyle", icon: "☕", color: "#F97316", monthlyLimit: 7000 },
    { slotOrder: 3, name: "Bills & Subscriptions", icon: "📱", color: "#06B6D4", monthlyLimit: 3500 },
    { slotOrder: 4, name: "Family & Personal", icon: "🎁", color: "#A855F7", monthlyLimit: 5000 },
  ],
  merchant: [
    { slotOrder: 1, name: "Stock & Inventory", icon: "📦", color: "#0EA5E9", monthlyLimit: 50000 },
    { slotOrder: 2, name: "Logistics & Delivery", icon: "🚚", color: "#F59E0B", monthlyLimit: 15000 },
    { slotOrder: 3, name: "Shop Rent & Power", icon: "🏪", color: "#8B5CF6", monthlyLimit: 20000 },
    { slotOrder: 4, name: "Staff & Misc", icon: "🧾", color: "#10B981", monthlyLimit: 12000 },
  ],
};

// Applies one of the 4-basket presets inside a transaction so slots 1..4 stay consistent
async function applyBasketPreset(userId, persona) {
  const preset = BASKET_PRESETS[persona?.toLowerCase()];
  if (!preset) {
    throw new Error("Unsupported persona. Use: student, household, employee, or merchant.");
  }

  return prisma.$transaction(async (tx) => {
    // Unlink old active baskets before replacing slotOrder 1..4 to avoid unique constraint collisions
    await tx.basket.updateMany({
      where: { userId, isArchived: false },
      data: { isArchived: true, slotOrder: { increment: 100 } },
    });

    const created = [];
    for (const item of preset) {
      const basket = await tx.basket.create({
        data: { userId, ...item, isArchived: false },
      });
      created.push(basket);
    }
    return created;
  });
}

// Updates a single basket's name, icon, color, or monthly limit (enforces 4-basket cap)
async function upsertBasketSlot(userId, payload) {
  const { slotOrder, name, icon, color, monthlyLimit } = payload;
  if (![1, 2, 3, 4].includes(Number(slotOrder))) {
    throw new Error("FinFlow supports exactly 4 baskets (slotOrder must be 1, 2, 3, or 4).");
  }

  return prisma.basket.upsert({
    where: { userId_slotOrder: { userId, slotOrder: Number(slotOrder) } },
    update: { name, icon, color, monthlyLimit, isArchived: false },
    create: { userId, slotOrder: Number(slotOrder), name, icon, color, monthlyLimit },
  });
}

module.exports = {
  BASKET_PRESETS,
  applyBasketPreset,
  upsertBasketSlot,
};