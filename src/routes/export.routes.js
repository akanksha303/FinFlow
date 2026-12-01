const express = require('express');
const ExcelJS = require('exceljs');
const prisma = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/export/excel — Download full financial report as .xlsx
router.get('/excel', auth, async (req, res) => {
  try {
    const [transactions, budgets, goals] = await Promise.all([
      prisma.transaction.findMany({
        where: { userId: req.userId },
        include: { category: true },
        orderBy: { date: 'desc' },
      }),
      prisma.budget.findMany({
        where: { userId: req.userId },
        include: { category: true },
      }),
      prisma.goal.findMany({
        where: { userId: req.userId },
      }),
    ]);

    const workbook = new ExcelJS.Workbook();

    // Sheet 1: Transactions
    const txSheet = workbook.addWorksheet('Transactions');
    txSheet.columns = [
      { header: 'Date', key: 'date', width: 15 },
      { header: 'Type', key: 'type', width: 12 },
      { header: 'Category', key: 'category', width: 18 },
      { header: 'Amount (INR)', key: 'amount', width: 15 },
      { header: 'Note', key: 'note', width: 30 },
    ];
    transactions.forEach((t) => {
      txSheet.addRow({
        date: new Date(t.date).toLocaleDateString('en-IN'),
        type: t.type,
        category: t.category ? t.category.name : 'Other',
        amount: t.amount,
        note: t.note || '',
      });
    });

    // Sheet 2: Budgets
    const budSheet = workbook.addWorksheet('Budgets');
    budSheet.columns = [
      { header: 'Category', key: 'category', width: 20 },
      { header: 'Limit (INR)', key: 'limit', width: 15 },
      { header: 'Month', key: 'month', width: 10 },
      { header: 'Year', key: 'year', width: 10 },
    ];
    budgets.forEach((b) => {
      budSheet.addRow({
        category: b.category ? b.category.name : 'Other',
        limit: b.limitAmount,
        month: b.month,
        year: b.year,
      });
    });

    // Sheet 3: Savings Goals
    const goalSheet = workbook.addWorksheet('Goals');
    goalSheet.columns = [
      { header: 'Goal Title', key: 'title', width: 25 },
      { header: 'Saved (INR)', key: 'saved', width: 15 },
      { header: 'Target (INR)', key: 'target', width: 15 },
      { header: 'Progress (%)', key: 'progress', width: 15 },
    ];
    goals.forEach((g) => {
      goalSheet.addRow({
        title: g.title,
        saved: g.currentAmount,
        target: g.targetAmount,
        progress: Math.round((g.currentAmount / g.targetAmount) * 100),
      });
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="FinFlow_Report.xlsx"');

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not generate Excel file' });
  }
});

module.exports = router;