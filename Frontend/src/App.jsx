import { useEffect, useState } from 'react';
import {
  apiRequest,
  clearToken,
  downloadExcelReport,
  getToken,
  setToken,
} from './api';

export default function App() {
  const [loggedIn, setLoggedIn] = useState(Boolean(getToken()));
  const [user, setUser] = useState(null);

  // Auth state
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Dashboard data
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [goals, setGoals] = useState([]);

  // Forms
  const [txType, setTxType] = useState('EXPENSE');
  const [txCategoryId, setTxCategoryId] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txNote, setTxNote] = useState('');

  const [budCategoryId, setBudCategoryId] = useState('');
  const [budLimit, setBudLimit] = useState('');

  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');

  // AI Agent
  const [question, setQuestion] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  async function loadDashboard() {
    try {
      const [meRes, catRes, txRes, budRes, goalRes] = await Promise.all([
        apiRequest('/api/auth/me'),
        apiRequest('/api/categories'),
        apiRequest('/api/transactions'),
        apiRequest('/api/budgets'),
        apiRequest('/api/goals'),
      ]);

      setUser(meRes.user);
      setCategories(catRes.categories || []);
      setTransactions(txRes.transactions || []);
      setBudgets(budRes.budgets || []);
      setGoals(goalRes.goals || []);

      if (catRes.categories?.length) {
        setTxCategoryId((prev) => prev || catRes.categories[0].id);
        setBudCategoryId((prev) => prev || catRes.categories[0].id);
      }
    } catch {
      handleLogout();
    }
  }

  useEffect(() => {
    if (loggedIn) {
      loadDashboard();
    }
  }, [loggedIn]);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setAuthError('');
    try {
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
      const body = isRegister ? { name, email, password } : { email, password };
      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setToken(data.token);
      setLoggedIn(true);
    } catch (err) {
      setAuthError(err.message);
    }
  }

  function handleLogout() {
    clearToken();
    setLoggedIn(false);
    setUser(null);
  }

  async function handleAddTransaction(e) {
    e.preventDefault();
    if (!txAmount || !txCategoryId) return;
    await apiRequest('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        type: txType,
        categoryId: txCategoryId,
        amount: Number(txAmount),
        note: txNote,
      }),
    });
    setTxAmount('');
    setTxNote('');
    loadDashboard();
  }

  async function handleDeleteTransaction(id) {
    await apiRequest(`/api/transactions/${id}`, { method: 'DELETE' });
    loadDashboard();
  }

  async function handleSaveBudget(e) {
    e.preventDefault();
    if (!budLimit || !budCategoryId) return;
    await apiRequest('/api/budgets', {
      method: 'POST',
      body: JSON.stringify({
        categoryId: budCategoryId,
        limitAmount: Number(budLimit),
      }),
    });
    setBudLimit('');
    loadDashboard();
  }

  async function handleAddGoal(e) {
    e.preventDefault();
    if (!goalTitle.trim() || !goalTarget) return;
    await apiRequest('/api/goals', {
      method: 'POST',
      body: JSON.stringify({
        title: goalTitle.trim(),
        targetAmount: Number(goalTarget),
      }),
    });
    setGoalTitle('');
    setGoalTarget('');
    loadDashboard();
  }

  async function handleContribute(goalId, amount) {
    await apiRequest(`/api/goals/${goalId}/contribute`, {
      method: 'PATCH',
      body: JSON.stringify({ amount }),
    });
    loadDashboard();
  }

  async function handleAskAI(e) {
    e.preventDefault();
    if (!question.trim()) return;
    setAiLoading(true);
    setAiReply('');
    try {
      const data = await apiRequest('/api/insights/chat', {
        method: 'POST',
        body: JSON.stringify({ question: question.trim() }),
      });
      setAiReply(data.reply);
    } catch (err) {
      setAiReply(err.message);
    } finally {
      setAiLoading(false);
    }
  }

  // Compute totals
  let totalIncome = 0;
  let totalExpense = 0;
  const spendByCategory = {};

  for (const tx of transactions) {
    if (tx.type === 'INCOME') {
      totalIncome += tx.amount;
    } else {
      totalExpense += tx.amount;
      spendByCategory[tx.categoryId] = (spendByCategory[tx.categoryId] || 0) + tx.amount;
    }
  }

  if (!loggedIn) {
    return (
      <div className="auth-box">
        <h2 style={{ marginTop: 0, color: '#4f46e5' }}>
          {isRegister ? 'Create FinFlow Account' : 'Sign in to FinFlow'}
        </h2>
        <form onSubmit={handleAuthSubmit} className="form-col">
          {isRegister && (
            <input
              type="text"
              placeholder="Your Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit">{isRegister ? 'Register' : 'Login'}</button>
        </form>
        {authError && <div className="error-text">{authError}</div>}
        <p style={{ fontSize: 13, marginTop: 14, color: '#64748b' }}>
          {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
          <span
            style={{ color: '#4f46e5', fontWeight: 600, cursor: 'pointer' }}
            onClick={() => {
              setIsRegister(!isRegister);
              setAuthError('');
            }}
          >
            {isRegister ? 'Login' : 'Register'}
          </span>
        </p>
      </div>
    );
  }

  return (
    <div className="container">
      {/* Header */}
      <header className="topbar">
        <div>
          <h1>FinFlow</h1>
          {user && (
            <span style={{ fontSize: 13, color: '#64748b' }}>
              {user.name} · {user.email}
            </span>
          )}
        </div>
        <div className="actions">
          <button
            className="btn-green"
            onClick={() => downloadExcelReport().catch((err) => alert(err.message))}
          >
            Download Excel (.xlsx)
          </button>
          <button className="btn-outline" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      {/* Summary Cards */}
      <div className="stats-grid">
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="stat-label">Total Income</div>
          <div className="stat-value income">₹{totalIncome.toLocaleString('en-IN')}</div>
        </div>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="stat-label">Total Expenses</div>
          <div className="stat-value expense">₹{totalExpense.toLocaleString('en-IN')}</div>
        </div>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="stat-label">Net Balance</div>
          <div className="stat-value">₹{(totalIncome - totalExpense).toLocaleString('en-IN')}</div>
        </div>
      </div>

      {/* Ask AI Financial Advisor */}
      <section className="card">
        <h3>Ask FinFlow AI Advisor</h3>
        <form onSubmit={handleAskAI} className="form-row">
          <input
            style={{ flex: 1, minWidth: 240 }}
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask anything (e.g., How can I save ₹5,000 faster this month?)"
          />
          <button type="submit" disabled={aiLoading}>
            {aiLoading ? 'Analyzing...' : 'Ask AI'}
          </button>
        </form>
        {aiReply && <div className="ai-reply">{aiReply}</div>}
      </section>

      {/* Add Transaction */}
      <section className="card">
        <h3>Add Transaction</h3>
        <form onSubmit={handleAddTransaction} className="form-row">
          <select value={txType} onChange={(e) => setTxType(e.target.value)}>
            <option value="EXPENSE">EXPENSE</option>
            <option value="INCOME">INCOME</option>
          </select>
          <select value={txCategoryId} onChange={(e) => setTxCategoryId(e.target.value)}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            placeholder="Amount (₹)"
            value={txAmount}
            onChange={(e) => setTxAmount(e.target.value)}
            required
          />
          <input
            style={{ flex: 1, minWidth: 160 }}
            type="text"
            placeholder="Note (optional)"
            value={txNote}
            onChange={(e) => setTxNote(e.target.value)}
          />
          <button type="submit">Add</button>
        </form>
      </section>

      {/* Budgets & Savings Goals */}
      <div className="two-col">
        <section className="card" style={{ marginBottom: 0 }}>
          <h3>Monthly Budgets</h3>
          <form onSubmit={handleSaveBudget} className="form-row" style={{ marginBottom: 12 }}>
            <select value={budCategoryId} onChange={(e) => setBudCategoryId(e.target.value)}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              style={{ width: 120 }}
              type="number"
              placeholder="Limit (₹)"
              value={budLimit}
              onChange={(e) => setBudLimit(e.target.value)}
              required
            />
            <button type="submit">Save</button>
          </form>
          {budgets.length === 0 && (
            <p style={{ fontSize: 13, color: '#64748b' }}>No budgets set for this month yet.</p>
          )}
          {budgets.map((b) => {
            const spent = spendByCategory[b.categoryId] || 0;
            const over = spent > b.limitAmount;
            return (
              <div key={b.id} className="list-item">
                <span>
                  <strong>{b.category?.name || 'Category'}</strong> ({b.month}/{b.year})
                </span>
                <span style={{ color: over ? '#dc2626' : '#0f172a', fontWeight: 600 }}>
                  ₹{spent} / ₹{b.limitAmount}
                </span>
              </div>
            );
          })}
        </section>

        <section className="card" style={{ marginBottom: 0 }}>
          <h3>Savings Goals</h3>
          <form onSubmit={handleAddGoal} className="form-row" style={{ marginBottom: 12 }}>
            <input
              style={{ flex: 1 }}
              type="text"
              placeholder="Goal title"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              required
            />
            <input
              style={{ width: 120 }}
              type="number"
              placeholder="Target (₹)"
              value={goalTarget}
              onChange={(e) => setGoalTarget(e.target.value)}
              required
            />
            <button type="submit">Create</button>
          </form>
          {goals.length === 0 && (
            <p style={{ fontSize: 13, color: '#64748b' }}>No savings goals created yet.</p>
          )}
          {goals.map((g) => (
            <div key={g.id} className="list-item">
              <span>
                <strong>{g.title}</strong>: ₹{g.currentAmount} / ₹{g.targetAmount}
              </span>
              <button className="btn-outline" onClick={() => handleContribute(g.id, 500)}>
                + ₹500
              </button>
            </div>
          ))}
        </section>
      </div>

      {/* Transaction History */}
      <section className="card">
        <h3>Recent Transactions</h3>
        {transactions.length === 0 ? (
          <p style={{ fontSize: 13, color: '#64748b' }}>No transactions recorded yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Type</th>
                <th>Category</th>
                <th>Note</th>
                <th>Amount</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id}>
                  <td>
                    <span
                      className={`badge ${
                        t.type === 'INCOME' ? 'badge-income' : 'badge-expense'
                      }`}
                    >
                      {t.type}
                    </span>
                  </td>
                  <td>{t.category?.name || '-'}</td>
                  <td>{t.note || '-'}</td>
                  <td>
                    <strong>₹{t.amount}</strong>
                  </td>
                  <td>
                    <button
                      className="btn-danger"
                      onClick={() => handleDeleteTransaction(t.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}