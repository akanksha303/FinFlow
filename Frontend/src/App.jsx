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
  const [authView, setAuthView] = useState('landing'); // 'landing' | 'auth'
  const [user, setUser] = useState(null);

  // Auth state
  const [isRegister, setIsRegister] = useState(false);
  const [accountType, setAccountType] = useState('PERSONAL'); // 'PERSONAL' | 'MERCHANT'
  const [businessName, setBusinessName] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');

  // Dashboard data
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [goals, setGoals] = useState([]);
  const [baskets, setBaskets] = useState([]);
  const [basketPresets, setBasketPresets] = useState(['student', 'household', 'employee', 'merchant']);
  const [piggyBank, setPiggyBank] = useState(null);
  const [piggyDeposits, setPiggyDeposits] = useState([]);
  const [piggyNote, setPiggyNote] = useState('');
  const [piggyLoading, setPiggyLoading] = useState(false);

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
      const [meRes, catRes, txRes, budRes, goalRes, basketRes, piggyRes] = await Promise.all([
        apiRequest('/api/auth/me'),
        apiRequest('/api/categories'),
        apiRequest('/api/transactions'),
        apiRequest('/api/budgets'),
        apiRequest('/api/goals'),
        apiRequest('/api/baskets').catch(() => ({ baskets: [], presets: [] })),
        apiRequest('/api/piggy').catch(() => ({ piggyBank: null, recentDeposits: [] })),
      ]);

      setUser(meRes.user);
      setCategories(catRes.categories || []);
      setTransactions(txRes.transactions || []);
      setBudgets(budRes.budgets || []);
      setGoals(goalRes.goals || []);
      setBaskets(basketRes.baskets || []);
      if (basketRes.presets?.length) {
        setBasketPresets(basketRes.presets);
      }
      setPiggyBank(piggyRes.piggyBank || null);
      setPiggyDeposits(piggyRes.recentDeposits || []);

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
    setAuthNotice('');
    setAuthLoading(true);
    try {
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
      const body = isRegister
        ? {
            name: name.trim(),
            email: email.trim(),
            password,
            accountType,
            ...(accountType === 'MERCHANT' && businessName.trim()
              ? { businessName: businessName.trim() }
              : {}),
          }
        : { email: email.trim(), password };

      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });

      localStorage.setItem('finflow_account_type', accountType);
      if (accountType === 'MERCHANT' && businessName.trim()) {
        localStorage.setItem('finflow_business_name', businessName.trim());
      } else if (accountType === 'PERSONAL') {
        localStorage.removeItem('finflow_business_name');
      }

      setToken(data.token);
      setLoggedIn(true);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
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

  async function handleApplyPreset(persona) {
    try {
      const data = await apiRequest('/api/baskets/preset', {
        method: 'POST',
        body: JSON.stringify({ persona }),
      });
      setBaskets(data.baskets || []);
    } catch (err) {
      alert(err.message);
    }
  }

  async function handlePiggyDeposit(amount) {
    setPiggyLoading(true);
    try {
      await apiRequest('/api/piggy/deposit', {
        method: 'POST',
        body: JSON.stringify({
          amount,
          note: piggyNote.trim() || `Saved ₹${amount} chip`,
        }),
      });
      setPiggyNote('');
      await loadDashboard();
    } catch (err) {
      alert(err.message);
    } finally {
      setPiggyLoading(false);
    }
  }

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

  if (!loggedIn && authView === 'landing') {
    return (
      <div className="ff-landing">
        <header className="ff-landing-nav">
          <div className="ff-brand-badge">
            <span className="ff-brand-mark">₹</span>
            <span>FinFlow</span>
          </div>
          <div className="ff-landing-actions">
            <button
              type="button"
              className="ff-btn-ghost"
              onClick={() => {
                setIsRegister(false);
                setAuthView('auth');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className="ff-btn-primary"
              onClick={() => {
                setIsRegister(true);
                setAuthView('auth');
              }}
            >
              Get Started
            </button>
          </div>
        </header>

        <main className="ff-landing-hero">
          <div className="ff-landing-pill">Personal &amp; Merchant Money Clarity</div>
          <h1>
            Track your cash flow,
            <br />
            <span>build daily saving streaks.</span>
          </h1>
          <p className="ff-landing-sub">
            FinFlow brings together 4 customizable spending baskets, a rupee-chip Piggy Bank with
            streak protection, monthly budgets, savings goals, AI insights, and 1-click Excel
            exports.
          </p>

          <div className="ff-landing-cta">
            <button
              type="button"
              className="ff-btn-primary ff-btn-lg"
              onClick={() => {
                setIsRegister(true);
                setAuthView('auth');
              }}
            >
              Create Free Account
            </button>
            <button
              type="button"
              className="ff-btn-outline ff-btn-lg"
              onClick={() => {
                setIsRegister(false);
                setAuthView('auth');
              }}
            >
              Sign In to Dashboard
            </button>
          </div>

          <section className="ff-landing-grid">
            <div className="ff-landing-card">
              <div className="ff-landing-icon">🧺</div>
              <h3>4 Customizable Baskets</h3>
              <p>
                Pick a 1-tap preset for Student, Household, Employee, or Merchant, or customize your
                4 spending slots with monthly limits.
              </p>
            </div>
            <div className="ff-landing-card">
              <div className="ff-landing-icon">🐷</div>
              <h3>Piggy Bank &amp; Streaks</h3>
              <p>
                Drop ₹10, ₹20, ₹50, ₹100, or ₹500 chips to build daily saving streaks—with freeze
                tokens so one missed day never breaks momentum.
              </p>
            </div>
            <div className="ff-landing-card">
              <div className="ff-landing-icon">📊</div>
              <h3>Budgets, Goals &amp; AI</h3>
              <p>
                Track income vs expenses, set category caps, ask the AI assistant about your
                spending, and export clean Excel reports anytime.
              </p>
            </div>
          </section>
        </main>
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <div className="ff-auth-page">
        {/* Left Deep Ocean-Teal Panel */}
        <aside className="ff-left-panel">
          <div className="ff-bars-bg" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>

          <div className="ff-left-inner">
            <div className="ff-brand-row">
              <div className="ff-brand-badge">
                <span className="ff-brand-mark">₹</span>
                <span>FinFlow</span>
              </div>
              <span className="ff-edition-tag">Ledger &amp; Merchant Suite</span>
            </div>

            <h1 className="ff-tagline">
              Track.
              <br />
              Balance.
              <br />
              Scale.
            </h1>

            <p className="ff-subtitle">
              Unified money clarity for everyday budgets and active merchants. Monitor cash flow,
              control operating spend, and plan ahead from one workspace.
            </p>

            <div className="ff-feature-list">
              <div className="ff-feature-item">
                <div className="ff-feature-icon">◈</div>
                <div>
                  <div className="ff-feature-title">Personal &amp; Merchant Workspaces</div>
                  <div className="ff-feature-desc">
                    Manage monthly household goals or store expenses, vendors, and margins
                  </div>
                </div>
              </div>

              <div className="ff-feature-item">
                <div className="ff-feature-icon">✦</div>
                <div>
                  <div className="ff-feature-title">AI Cash-Flow Copilot</div>
                  <div className="ff-feature-desc">
                    Spot spending drift, budget alerts, and savings actions in seconds
                  </div>
                </div>
              </div>

              <div className="ff-feature-item">
                <div className="ff-feature-icon">⇪</div>
                <div>
                  <div className="ff-feature-title">Instant Excel Statements</div>
                  <div className="ff-feature-desc">
                    Export clean `.xlsx` summaries for bookkeeping, audits, or review
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="ff-left-footer">© 2026 FinFlow · Personal &amp; Merchant Finance</div>
        </aside>

        {/* Right Clean Light Form Panel */}
        <main className="ff-right-panel">
          <div className="ff-top-switch">
            <span>{isRegister ? 'Already have an account?' : 'Need an account?'}</span>
            <button
              type="button"
              className="ff-top-link"
              onClick={() => {
                setIsRegister((prev) => !prev);
                setAuthError('');
                setAuthNotice('');
              }}
            >
              {isRegister ? 'Sign In' : 'Register'}
            </button>
          </div>

          <div className="ff-form-box">
            <div className="ff-avatar-ring" aria-hidden="true">
              {accountType === 'MERCHANT' ? '🏪' : '👤'}
            </div>

            <div className="ff-form-head">
              <h2>{isRegister ? 'Create Workspace' : 'Welcome Back'}</h2>
              <p>
                {isRegister
                  ? 'Set up your FinFlow account in moments'
                  : 'Sign in to continue to your financial workspace'}
              </p>
            </div>

            <form onSubmit={handleAuthSubmit} className="ff-form">
              {isRegister && (
                <div className="ff-field">
                  <label htmlFor="ff-name">FULL NAME</label>
                  <div className="ff-input-wrap">
                    <span className="ff-input-icon">✎</span>
                    <input
                      id="ff-name"
                      type="text"
                      placeholder="Alex Rivera"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              <div className="ff-field">
                <label htmlFor="ff-email">EMAIL ADDRESS</label>
                <div className="ff-input-wrap">
                  <span className="ff-input-icon">@</span>
                  <input
                    id="ff-email"
                    type="email"
                    placeholder="name@domain.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              {isRegister && accountType === 'MERCHANT' && (
                <div className="ff-field">
                  <label htmlFor="ff-biz">BUSINESS / STORE NAME</label>
                  <div className="ff-input-wrap">
                    <span className="ff-input-icon">⌂</span>
                    <input
                      id="ff-biz"
                      type="text"
                      placeholder="e.g., Wandering Wave Store"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="ff-field">
                <div className="ff-label-row">
                  <label htmlFor="ff-password">PASSWORD</label>
                  {!isRegister && (
                    <button
                      type="button"
                      className="ff-forgot-btn"
                      onClick={() =>
                        setAuthNotice(
                          'Password reset is managed by your account administrator or database.'
                        )
                      }
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="ff-input-wrap">
                  <span className="ff-input-icon">⚿</span>
                  <input
                    id="ff-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="ff-eye-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <div className="ff-field">
                <span className="ff-mode-caption">WORKSPACE MODE</span>
                <div className="ff-mode-cards">
                  <button
                    type="button"
                    className={`ff-mode-card ${accountType === 'PERSONAL' ? 'selected' : ''}`}
                    onClick={() => setAccountType('PERSONAL')}
                  >
                    <span className="ff-mode-left">
                      <span className="ff-mode-badge">👤</span>
                      <span>Personal</span>
                    </span>
                    <span className="ff-check-box">
                      {accountType === 'PERSONAL' ? '✓' : ''}
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`ff-mode-card ${accountType === 'MERCHANT' ? 'selected' : ''}`}
                    onClick={() => setAccountType('MERCHANT')}
                  >
                    <span className="ff-mode-left">
                      <span className="ff-mode-badge">🏪</span>
                      <span>Merchant</span>
                    </span>
                    <span className="ff-check-box">
                      {accountType === 'MERCHANT' ? '✓' : ''}
                    </span>
                  </button>
                </div>
              </div>

              <button type="submit" className="ff-submit-btn" disabled={authLoading}>
                <span>
                  {authLoading
                    ? 'Connecting...'
                    : isRegister
                    ? `Create ${accountType === 'MERCHANT' ? 'Merchant' : 'Personal'} Account`
                    : `Sign In as ${accountType === 'MERCHANT' ? 'Merchant' : 'Personal'}`}
                </span>
                <span className="ff-btn-arrow">→</span>
              </button>
            </form>

            {authNotice && <div className="ff-notice">{authNotice}</div>}
            {authError && <div className="error-text">{authError}</div>}
          </div>

          <div className="ff-bottom-bar">
            <span className="ff-lock-note">🔒 Encrypted session · JWT protected workspace</span>
            <div className="ff-dots" aria-hidden="true">
              <span className={accountType === 'PERSONAL' ? 'active-dot' : ''} />
              <span className={accountType === 'MERCHANT' ? 'active-dot' : ''} />
            </div>
          </div>
        </main>
      </div>
    );
  }

  const activeAccountType = localStorage.getItem('finflow_account_type') || 'PERSONAL';
  const activeBusiness = localStorage.getItem('finflow_business_name') || '';

  return (
    <div className="container">
      <header className="topbar">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1>FinFlow</h1>
            <span className="role-chip">
              {activeAccountType === 'MERCHANT'
                ? activeBusiness
                  ? `Merchant · ${activeBusiness}`
                  : 'Merchant Workspace'
                : 'Personal Workspace'}
            </span>
          </div>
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

      <div className="stats-grid">
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="stat-label">
            {activeAccountType === 'MERCHANT' ? 'Gross Sales / Inflows' : 'Total Income'}
          </div>
          <div className="stat-value income">₹{totalIncome.toLocaleString('en-IN')}</div>
        </div>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="stat-label">
            {activeAccountType === 'MERCHANT' ? 'Operating & Vendor Spend' : 'Total Expenses'}
          </div>
          <div className="stat-value expense">₹{totalExpense.toLocaleString('en-IN')}</div>
        </div>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="stat-label">Net Cash Balance</div>
          <div className="stat-value">₹{(totalIncome - totalExpense).toLocaleString('en-IN')}</div>
        </div>
      </div>

      <section className="card">
        <h3>Ask FinFlow AI Advisor</h3>
        <form onSubmit={handleAskAI} className="form-row">
          <input
            style={{ flex: 1, minWidth: 240 }}
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={
              activeAccountType === 'MERCHANT'
                ? 'Ask e.g., How is my operating burn rate and where can I trim vendor spend?'
                : 'Ask e.g., How can I save ₹5,000 faster this month?'
            }
          />
          <button type="submit" disabled={aiLoading}>
            {aiLoading ? 'Analyzing...' : 'Ask AI'}
          </button>
        </form>
        {aiReply && <div className="ai-reply">{aiReply}</div>}
      </section>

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
            placeholder={
              activeAccountType === 'MERCHANT'
                ? 'Vendor / Bill / Invoice note'
                : 'Note (optional)'
            }
            value={txNote}
            onChange={(e) => setTxNote(e.target.value)}
          />
          <button type="submit">Add</button>
        </form>
      </section>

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
          <h3>Savings &amp; Reserve Goals</h3>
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

      {/* 4 Customizable Baskets */}
      <section className="card" style={{ marginTop: 20 }}>
        <div className="ff-section-head">
          <div>
            <h2>4 Spending Baskets</h2>
            <p className="ff-muted-sm">
              Pick a 1-tap persona preset to organize your 4 active spending slots.
            </p>
          </div>
          <div className="ff-preset-row">
            {basketPresets.map((preset) => (
              <button
                key={preset}
                type="button"
                className="ff-chip-btn"
                onClick={() => handleApplyPreset(preset)}
              >
                {preset.charAt(0).toUpperCase() + preset.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {baskets.length === 0 ? (
          <p className="ff-muted-sm">
            No baskets configured yet. Click a preset above (Student, Household, Employee, or
            Merchant) to set up your 4 baskets.
          </p>
        ) : (
          <div className="ff-baskets-grid">
            {baskets.map((b) => (
              <div
                key={b.id}
                className="ff-basket-item"
                style={{ borderTop: `4px solid ${b.color || '#0d9488'}` }}
              >
                <div className="ff-basket-top">
                  <span className="ff-basket-icon">{b.icon}</span>
                  <span className="ff-basket-slot">Slot {b.slotOrder}</span>
                </div>
                <div className="ff-basket-name">{b.name}</div>
                <div className="ff-basket-limit">
                  {b.monthlyLimit ? `Limit: ₹${b.monthlyLimit}/mo` : 'No monthly limit'}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Piggy Bank & Saving Streaks */}
      <section className="card" style={{ marginTop: 20 }}>
        <div className="ff-section-head">
          <div>
            <h2>Piggy Bank &amp; Saving Streaks</h2>
            <p className="ff-muted-sm">
              Drop a rupee chip to build your daily saving streak.
            </p>
          </div>
          {piggyBank && (
            <div className="ff-piggy-stats">
              <span className="ff-stat-pill">Saved: ₹{piggyBank.totalSaved}</span>
              <span className="ff-stat-pill">🔥 Streak: {piggyBank.currentStreak}d</span>
              <span className="ff-stat-pill">❄️ Freeze: {piggyBank.freezeTokens}</span>
            </div>
          )}
        </div>

        <div className="ff-piggy-controls">
          <input
            type="text"
            placeholder="Optional note (e.g., Skipped coffee)"
            value={piggyNote}
            onChange={(e) => setPiggyNote(e.target.value)}
            style={{ maxWidth: 280 }}
          />
          <div className="ff-chip-row">
            {[10, 20, 50, 100, 500].map((chip) => (
              <button
                key={chip}
                type="button"
                className="ff-chip-btn ff-chip-rupee"
                disabled={piggyLoading}
                onClick={() => handlePiggyDeposit(chip)}
              >
                + ₹{chip}
              </button>
            ))}
          </div>
        </div>

        {piggyDeposits.length > 0 && (
          <div className="ff-piggy-recent">
            <strong>Recent drops:</strong>{' '}
            {piggyDeposits.slice(0, 5).map((d) => `₹${d.amount}`).join(' • ')}
          </div>
        )}
      </section>
    </div>
  );
}