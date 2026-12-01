const express = require('express');
const prisma = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

// 1. Get all budgets for the logged-in user
router.get('/', auth, async (req, res) => {
  try {
    const budgets = await prisma.budget.findMany({
      where: { userId: req.userId },
      include: { category: true },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ budgets });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load budgets' });
  }
});

// 2. Create or update a monthly budget for a category
router.post('/', auth, async (req, res) => {
  try {
    const { categoryId, limitAmount, month, year } = req.body;

    if (!categoryId || limitAmount === undefined) {
      return res.status(400).json({ error: 'categoryId and limitAmount are required' });
    }

    const now = new Date();
    const targetMonth = month ? Number(month) : now.getMonth() + 1;
    const targetYear = year ? Number(year) : now.getFullYear();

    const budget = await prisma.budget.upsert({
      where: {
        userId_categoryId_month_year: {
          userId: req.userId,
          categoryId: String(categoryId),
          month: targetMonth,
          year: targetYear,
        },
      },
      update: {
        limitAmount: Number(limitAmount),
      },
      create: {
        userId: req.userId,
        categoryId: String(categoryId),
        limitAmount: Number(limitAmount),
        month: targetMonth,
        year: targetYear,
      },
      include: { category: true },
    });

    res.status(201).json({ budget });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not save budget' });
  }
});

// 3. Delete a budget by ID
router.delete('/:id', auth, async (req, res) => {
  try {
    const budgetId = req.params.id;

    const existing = await prisma.budget.findUnique({
      where: { id: budgetId },
    });

    if (!existing || existing.userId !== req.userId) {
      return res.status(404).json({ error: 'Budget not found' });
    }

    await prisma.budget.delete({
      where: { id: budgetId },
    });

    res.json({ message: 'Budget deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not delete budget' });
  }
});

module.exports = router;