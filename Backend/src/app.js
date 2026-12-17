const path = require('path');
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth.routes');
const categoryRoutes = require('./routes/category.routes');
const transactionRoutes = require('./routes/transaction.routes');
const budgetRoutes = require('./routes/budget.routes');
const goalRoutes = require('./routes/goal.routes');
const insightRoutes = require('./routes/insight.routes');
const exportRoutes = require('./routes/export.routes');
// New routes for 4 customizable baskets & piggy bank streaks
const basketRoutes = require('./routes/basket.routes');
const piggyRoutes = require('./routes/piggy.routes');

const app = express();

app.use(cors());
app.use(express.json());

// Serve the dashboard from D:\Finflow\Backend\public
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/health', (req, res) => {
  res.json({ ok: true, app: 'FinFlow' });
});

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/insights', insightRoutes);
app.use('/api/export', exportRoutes);
// Mount new feature routes
app.use('/api/baskets', basketRoutes);
app.use('/api/piggy', piggyRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

module.exports = app;