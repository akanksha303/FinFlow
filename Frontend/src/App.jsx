import { useEffect, useState } from 'react';
import DashboardShell from './DashboardShell';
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

  // Shell & Navigation state
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'savings' | 'calculation' | 'billings' | 'records'
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [workspaceMode, setWorkspaceMode] = useState('Personal Workspace');
  const [basketModalSlot, setBasketModalSlot] = useState(null);
  const [basketNameInput, setBasketNameInput] = useState('');
  const [basketLimitInput, setBasketLimitInput] = useState('');
  const [customPiggyAmount, setCustomPiggyAmount] = useState('');

  // Bill Diary (Calculation) & Billings state (starts empty for user's own notes)
  const [diaryNotes, setDiaryNotes] = useState([]);
  const [bills, setBills] = useState([]);
  const [billFilter, setBillFilter] = useState('ALL');
  const [recordSearch, setRecordSearch] = useState('');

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

  async function handleSaveBasketSlot(e) {
    e.preventDefault();
    if (!basketModalSlot || !basketNameInput.trim()) return;
    try {
      await apiRequest(`/api/baskets/${basketModalSlot}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: basketNameInput.trim(),
          monthlyLimit: basketLimitInput ? Number(basketLimitInput) : null,
        }),
      });
      setBasketModalSlot(null);
      setBasketNameInput('');
      setBasketLimitInput('');
      await loadDashboard();
    } catch (err) {
      alert(err.message);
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
        {/* Top Navigation */}
        <header className="ff-landing-nav">
          <div className="ff-logo">
            <span className="ff-logo-icon">◆</span>
            <span>FinFlow</span>
          </div>

          <nav className="ff-nav-links">
            <a href="#features">How it works</a>
            <a href="#features">Baskets</a>
            <a href="#features">Savings</a>
            <a href="#features">Bill Diary</a>
            <a href="#features">Pricing</a>
          </nav>

          <div className="ff-landing-actions">
            <button
              type="button"
              className="ff-btn-text"
              onClick={() => {
                setIsRegister(false);
                setAuthView('auth');
              }}
            >
              Log in
            </button>
            <button
              type="button"
              className="ff-btn-outline-dark"
              onClick={() => {
                setIsRegister(true);
                setAuthView('auth');
              }}
            >
              Get Started for Free
            </button>
          </div>
        </header>

        {/* Hero Section */}
        <main className="ff-landing-hero">
          <div className="ff-landing-pill">+ PERSONAL &amp; MERCHANT MONEY CLARITY</div>
          <h1>
            Money flow, <span>simplified.</span>
          </h1>
          <p className="ff-landing-sub">
            Track your cash flow, build daily saving streaks, and manage bills on one intuitive
            canvas.
          </p>

          <div className="ff-landing-cta">
            <button
              type="button"
              className="ff-btn-purple ff-btn-lg"
              onClick={() => {
                setIsRegister(true);
                setAuthView('auth');
              }}
            >
              Get Started for Free →
            </button>
            <button
              type="button"
              className="ff-btn-white ff-btn-lg"
              onClick={() => {
                setIsRegister(false);
                setAuthView('auth');
              }}
            >
              Watch Demo ▷
            </button>
          </div>

          {/* Browser Preview Mockup */}
          <div className="ff-mockup-wrap">
            <div className="ff-mockup-browser">
              <div className="ff-mockup-topbar">
                <div className="ff-dots">
                  <span />
                  <span />
                  <span />
                </div>
                <div className="ff-url-bar">finflow.app/dashboard</div>
                <div className="ff-mockup-badge">Dashboard</div>
              </div>

              <div className="ff-mockup-body">
                <div className="ff-mockup-col">
                  <div className="ff-mockup-title">4 Spending Baskets</div>
                  <div className="ff-mini-baskets">
                    <div className="ff-mini-card blue">
                      <span>🛒</span>
                      <strong>₹4,000</strong>
                    </div>
                    <div className="ff-mini-card green">
                      <span>💳</span>
                      <strong>₹300</strong>
                    </div>
                    <div className="ff-mini-card amber">
                      <span>🧺</span>
                      <strong>₹4,500</strong>
                    </div>
                    <div className="ff-mini-card purple">
                      <span>🛍️</span>
                      <strong>₹4,500</strong>
                    </div>
                  </div>
                </div>

                <div className="ff-mockup-col">
                  <div className="ff-mockup-head-row">
                    <span className="ff-mockup-title">Savings &amp; Daily Streak</span>
                    <span className="ff-streak-tag">🔥 14-Day Streak</span>
                  </div>
                  <div className="ff-streak-grid">
                    {Array.from({ length: 28 }).map((_, i) => (
                      <span
                        key={i}
                        className={i % 5 === 0 || i === 14 ? 'active' : ''}
                      />
                    ))}
                  </div>
                  <div className="ff-mockup-chips">
                    <span>Piggy Bank drop chips:</span>
                    <b>+₹10</b>
                    <b>+₹50</b>
                    <b>+₹100</b>
                  </div>
                </div>

                <div className="ff-mockup-sticky">
                  <div className="ff-mockup-title">Bill Diary &amp; Sticky Notes</div>
                  <div className="ff-sticky-note yellow">💡 Electricity</div>
                  <div className="ff-sticky-note blue">📶 Broadband</div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom 3 Feature Cards */}
          <section id="features" className="ff-landing-grid">
            <div className="ff-landing-card">
              <div className="ff-landing-icon amber">🧺</div>
              <h3>4 Customizable Baskets</h3>
              <p>
                Allocate cash into 4 flexible slots with monthly limits tailored to your lifestyle
                or business.
              </p>
            </div>
            <div className="ff-landing-card">
              <div className="ff-landing-icon purple">🐷</div>
              <h3>Piggy Bank &amp; Saving Streaks</h3>
              <p>
                Drop spare change with 1-tap rupee chips to build daily streaks with freeze
                protection.
              </p>
            </div>
            <div className="ff-landing-card">
              <div className="ff-landing-icon green">📝</div>
              <h3>Bill Diaries &amp; Calculations</h3>
              <p>
                Draft, split, and calculate utility and recurring bills on interactive sticky notes,
                then log instantly.
              </p>
            </div>
          </section>
        </main>
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <div className="ff-auth-split">
        {/* Left Clean Light Form Panel */}
        <main className="ff-auth-left">
          <div className="ff-auth-box">
            <button
              type="button"
              className="ff-back-link"
              onClick={() => setAuthView('landing')}
            >
              ← Back to FinFlow
            </button>

            <div className="ff-logo" style={{ marginBottom: 20 }}>
              <span className="ff-logo-icon">◆</span>
              <span>FinFlow</span>
            </div>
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

          </div>
        </main>

        {/* Right: Pastel Visual Showcase */}
        <aside className="ff-auth-right" aria-hidden="true">
          <div className="ff-art-stage">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div className="ff-art-card">
                <div className="ff-mockup-title">Cash Flow Trend</div>
                <svg viewBox="0 0 160 54" style={{ width: '100%', height: 54 }}>
                  <path d="M4 44 C 35 38, 55 18, 85 26 C 115 34, 130 10, 156 14" stroke="#7c3aed" strokeWidth="2.5" fill="none" />
                  <path d="M4 48 C 40 42, 65 28, 95 32 C 120 36, 138 22, 156 24" stroke="#34d399" strokeWidth="2" fill="none" />
                </svg>
              </div>

              <div className="ff-art-card">
                <div className="ff-mockup-title">4 Spending Baskets</div>
                <div className="ff-mini-baskets">
                  <div className="ff-mini-card amber">🍜 Food</div>
                  <div className="ff-mini-card blue">🚌 Travel</div>
                  <div className="ff-mini-card purple">📚 Study</div>
                  <div className="ff-mini-card green">🎉 Fun</div>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, alignItems: 'center' }}>
              <div className="ff-art-center">⏳</div>
              <div className="ff-art-card">
                <div className="ff-mockup-title">Spending Volume</div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 48 }}>
                  <span style={{ flex: 1, height: '45%', background: '#ddd6fe', borderRadius: 4 }} />
                  <span style={{ flex: 1, height: '75%', background: '#a7f3d0', borderRadius: 4 }} />
                  <span style={{ flex: 1, height: '55%', background: '#fed7aa', borderRadius: 4 }} />
                  <span style={{ flex: 1, height: '90%', background: '#bfdbfe', borderRadius: 4 }} />
                  <span style={{ flex: 1, height: '65%', background: '#c4b5fd', borderRadius: 4 }} />
                </div>
              </div>
            </div>

            <div
              className="ff-art-card"
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <div>
                <div style={{ fontSize: 12, color: '#64748b' }}>📅 Reminder</div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>Electricity • Due Soon</div>
              </div>
              <span className="ff-streak-tag">Due</span>
            </div>
          </div>
        </aside>
      </div>
    );
  }

  return (
    <DashboardShell
      user={user}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      sidebarCollapsed={sidebarCollapsed}
      setSidebarCollapsed={setSidebarCollapsed}
      workspaceMode={workspaceMode}
      setWorkspaceMode={setWorkspaceMode}
      totalIncome={totalIncome}
      totalExpense={totalExpense}
      baskets={baskets}
      piggyBank={piggyBank}
      piggyDeposits={piggyDeposits}
      piggyNote={piggyNote}
      setPiggyNote={setPiggyNote}
      piggyLoading={piggyLoading}
      customPiggyAmount={customPiggyAmount}
      setCustomPiggyAmount={setCustomPiggyAmount}
      handlePiggyDeposit={handlePiggyDeposit}
      basketModalSlot={basketModalSlot}
      setBasketModalSlot={setBasketModalSlot}
      basketNameInput={basketNameInput}
      setBasketNameInput={setBasketNameInput}
      basketLimitInput={basketLimitInput}
      setBasketLimitInput={setBasketLimitInput}
      handleSaveBasketSlot={handleSaveBasketSlot}
      goals={goals}
      transactions={transactions}
      diaryNotes={diaryNotes}
      setDiaryNotes={setDiaryNotes}
      bills={bills}
      setBills={setBills}
      billFilter={billFilter}
      setBillFilter={setBillFilter}
      recordSearch={recordSearch}
      setRecordSearch={setRecordSearch}
      downloadExcelReport={downloadExcelReport}
      handleLogout={handleLogout}
    />
  );
}

