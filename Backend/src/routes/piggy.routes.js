// Backend/src/routes/piggy.routes.js
const express = require('express');
const prisma = require('../config/db');
const auth = require('../middleware/auth');
const { depositToPiggyBank, getOrCreatePiggyBank } = require('../services/piggy.service');
const { ALLOWED_DENOMINATIONS } = require('../utils/financeHelpers');

const router = express.Router();

// GET /api/piggy -> current balance, streak stats, and recent deposits
router.get('/', auth, async (req, res) => {
  try {
    const piggyBank = await getOrCreatePiggyBank(req.userId);
    const recentDeposits = await prisma.piggyDeposit.findMany({
      where: { userId: req.userId },
      orderBy: { savedAt: 'desc' },
      take: 20,
    });
    res.json({ piggyBank, recentDeposits, allowedDenominations: ALLOWED_DENOMINATIONS });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load piggy bank' });
  }
});

// POST /api/piggy/deposit -> drop money using rupee chips & update saving streak
router.post('/deposit', auth, async (req, res) => {
  try {
    const result = await depositToPiggyBank(req.userId, req.body);
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
