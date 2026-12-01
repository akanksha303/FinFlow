const express = require('express');
const Groq = require('groq-sdk');
const prisma = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

//to perform changes
function getGroqClient() {
  if (!process.env.GROQ_API_KEY) return null;
  return new Groq({ apiKey: process.env.GROQ_API_KEY });
}

// Helper: build privacy-safe aggregated financial snapshot
async function getUserFinancialContext(userId) {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const [transactions, budgets, goals] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId },
      include: { category: true },
    }),
    prisma.budget.findMany({
      where: { userId, month, year },
      include: { category: true },
    }),
    prisma.goal.findMany({
      where: { userId },
    }),
  ]);

  let totalIncome = 0;
  let totalExpense = 0;
  const spendByCategory = {};

  for (const tx of transactions) {
    if (tx.type === 'INCOME') {
      totalIncome += tx.amount;
    } else {
      totalExpense += tx.amount;
      const cat = tx.category ? tx.category.name : 'Other';
      spendByCategory[cat] = (spendByCategory[cat] || 0) + tx.amount;
    }
  }

  return {
    currency: 'INR',
    currentMonth: `${month}/${year}`,
    totalIncome,
    totalExpense,
    netBalance: totalIncome - totalExpense,
    spendByCategory,
    budgets: budgets.map((b) => ({
      category: b.category ? b.category.name : 'Other',
      limit: b.limitAmount,
      spent: spendByCategory[b.category?.name] || 0,
      remaining: b.limitAmount - (spendByCategory[b.category?.name] || 0),
    })),
    goals: goals.map((g) => ({
      title: g.title,
      saved: g.currentAmount,
      target: g.targetAmount,
      remaining: Math.max(0, g.targetAmount - g.currentAmount),
    })),
  };
}

// POST /api/insights/chat — Ask any question & get personalized advice
router.post('/chat', auth, async (req, res) => {
  try {
    const { question } = req.body;
    if (!question || !String(question).trim()) {
      return res.status(400).json({ error: 'Please enter a question' });
    }

    const groq = getGroqClient();
    if (!groq) {
      return res.status(503).json({ error: 'GROQ_API_KEY is not configured yet' });
    }

    const context = await getUserFinancialContext(req.userId);

    const completion = await groq.chat.completions.create({
      model: 'openai/gpt-oss-20b',
      messages: [
        {
          role: 'system',
          content:
            'You are FinFlow AI, a practical personal finance advisor for Indian users (INR ₹). Answer the user’s question directly using their aggregated financial numbers below. Be concise, clear, and actionable.',
        },
        {
          role: 'user',
          content: `My Financial Summary:\n${JSON.stringify(context)}\n\nMy Question: ${question}`,
        },
      ],
    });

    const reply = completion.choices[0]?.message?.content || 'Could not generate a response.';
    res.json({ reply });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'AI agent failed to respond' });
  }
});

module.exports = router;