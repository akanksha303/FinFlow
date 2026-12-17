// Backend/src/routes/basket.routes.js
const express = require('express');
const prisma = require('../config/db');
const auth = require('../middleware/auth');
const { applyBasketPreset, BASKET_PRESETS, upsertBasketSlot } = require('../services/basket.service');

const router = express.Router();

// GET /api/baskets -> returns user's 4 active baskets + available persona presets
router.get('/', auth, async (req, res) => {
  try {
    const baskets = await prisma.basket.findMany({
      where: { userId: req.userId, isArchived: false },
      orderBy: { slotOrder: 'asc' },
    });
    res.json({ baskets, presets: Object.keys(BASKET_PRESETS) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load baskets' });
  }
});

// POST /api/baskets/preset -> applies student | household | employee | merchant preset
router.post('/preset', auth, async (req, res) => {
  try {
    const baskets = await applyBasketPreset(req.userId, req.body.persona);
    res.json({ message: 'Preset applied', baskets });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/baskets/:slotOrder -> customize a specific basket slot (1..4)
router.put('/:slotOrder', auth, async (req, res) => {
  try {
    const basket = await upsertBasketSlot(req.userId, {
      ...req.body,
      slotOrder: Number(req.params.slotOrder),
    });
    res.json({ basket });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
