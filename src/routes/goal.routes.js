const express = require('express');
const prisma = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  try {
    const goals = await prisma.goal.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ goals });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load goals' });
  }
});

router.post('/', auth, async (req, res) => {
  try {
    const { title, targetAmount, currentAmount, deadline } = req.body;
    if (!title || targetAmount === undefined) {
      return res.status(400).json({ error: 'title and targetAmount are required' });
    }
    const goal = await prisma.goal.create({
      data: {
        title: String(title),
        targetAmount: Number(targetAmount),
        currentAmount: currentAmount !== undefined ? Number(currentAmount) : 0,
        deadline: deadline ? new Date(deadline) : null,
        userId: req.userId,
      },
    });
    res.status(201).json({ goal });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not create goal' });
  }
});

router.patch('/:id/contribute', auth, async (req, res) => {
  try {
    const { amount } = req.body;
    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({ error: 'Positive amount is required' });
    }
    const existing = await prisma.goal.findUnique({ where: { id: req.params.id } });
    if (!existing || existing.userId !== req.userId) {
      return res.status(404).json({ error: 'Goal not found' });
    }
    const goal = await prisma.goal.update({
      where: { id: req.params.id },
      data: { currentAmount: existing.currentAmount + Number(amount) },
    });
    res.json({ goal });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update goal' });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const existing = await prisma.goal.findUnique({ where: { id: req.params.id } });
    if (!existing || existing.userId !== req.userId) {
      return res.status(404).json({ error: 'Goal not found' });
    }
    await prisma.goal.delete({ where: { id: req.params.id } });
    res.json({ message: 'Goal deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not delete goal' });
  }
});

module.exports = router;