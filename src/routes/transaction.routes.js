const express = require('express');
const prisma = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

// 1. Get all transactions for the logged-in user
router.get('/', auth, async (req, res) => {
  try {
    const transactions = await prisma.transaction.findMany({
      where: { userId: req.userId },
      include: { category: true },
      orderBy: { date: 'desc' },
    });

    res.json({ transactions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load transactions' });
  }
});

// 2. Add a new transaction
router.post('/', auth, async (req, res) => {
  try {
    const { amount, type, note, categoryId, date } = req.body;

    if (!amount || !type || !categoryId) {
      return res.status(400).json({ error: 'Amount, type, and categoryId are required' });
    }

    const formattedType = String(type).toUpperCase();
    if (formattedType !== 'INCOME' && formattedType !== 'EXPENSE') {
      return res.status(400).json({ error: 'Type must be INCOME or EXPENSE' });
    }

    const transaction = await prisma.transaction.create({
      data: {
        amount: Number(amount),
        type: formattedType,
        note: note || null,
        categoryId: String(categoryId),
        date: date ? new Date(date) : new Date(),
        userId: req.userId,
      },
      include: { category: true },
    });

    res.status(201).json({ transaction });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not save transaction' });
  }
});

// 3. Delete a transaction by ID
router.delete('/:id', auth, async (req, res) => {
  try {
    const transactionId = req.params.id;

    const existing = await prisma.transaction.findUnique({
      where: { id: transactionId },
    });

    if (!existing || existing.userId !== req.userId) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    await prisma.transaction.delete({
      where: { id: transactionId },
    });

    res.json({ message: 'Transaction deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not delete transaction' });
  }
});

module.exports = router;