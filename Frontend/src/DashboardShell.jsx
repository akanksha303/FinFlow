import React from 'react';

export default function DashboardShell({
  user,
  activeTab,
  setActiveTab,
  sidebarCollapsed,
  setSidebarCollapsed,
  workspaceMode,
  setWorkspaceMode,
  totalIncome,
  totalExpense,
  baskets,
  piggyBank,
  piggyDeposits,
  piggyNote,
  setPiggyNote,
  piggyLoading,
  customPiggyAmount,
  setCustomPiggyAmount,
  handlePiggyDeposit,
  basketModalSlot,
  setBasketModalSlot,
  basketNameInput,
  setBasketNameInput,
  basketLimitInput,
  setBasketLimitInput,
  handleSaveBasketSlot,
  goals,
  transactions,
  diaryNotes,
  setDiaryNotes,
  bills,
  setBills,
  billFilter,
  setBillFilter,
  recordSearch,
  setRecordSearch,
  downloadExcelReport,
  handleLogout,
}) {
  const netBalance = totalIncome - totalExpense;
  const monthlySavings = piggyBank?.totalSaved || 0;
  const tileColors = ['peach', 'sky', 'lavender', 'mint'];

  const [showNoteForm, setShowNoteForm] = React.useState(false);
  const [noteTitle, setNoteTitle] = React.useState('');
  const [noteAmount, setNoteAmount] = React.useState('');
  const [noteText, setNoteText] = React.useState('');
  const [noteColor, setNoteColor] = React.useState('yellow');

  const filteredBills = bills.filter((b) =>
    billFilter === 'ALL' ? true : b.status === billFilter
  );

  const filteredRecords = transactions.filter((t) =>
    (t.note || t.category?.name || '').toLowerCase().includes(recordSearch.toLowerCase())
  );

  return (
    <div className="ff-shell">
      {/* Collapsible Sidebar */}
      <aside className={`ff-sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div>
          <div className="ff-logo" style={{ padding: '6px 10px 18px', justifyContent: 'space-between' }}>
            {!sidebarCollapsed && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="ff-logo-icon">◆</span>
                <span>FinFlow</span>
              </span>
            )}
            <button
              type="button"
              className="ff-btn-text"
              style={{ padding: 4 }}
              onClick={() => setSidebarCollapsed((c) => !c)}
              title="Toggle sidebar"
            >
              {sidebarCollapsed ? '»' : '«'}
            </button>
          </div>

          <button
            type="button"
            className={`ff-side-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <span>⊞</span> {!sidebarCollapsed && <span>Dashboard</span>}
          </button>
          <button
            type="button"
            className={`ff-side-item ${activeTab === 'savings' ? 'active' : ''}`}
            onClick={() => setActiveTab('savings')}
          >
            <span>🐷</span> {!sidebarCollapsed && <span>Savings</span>}
          </button>
          <button
            type="button"
            className={`ff-side-item ${activeTab === 'calculation' ? 'active' : ''}`}
            onClick={() => setActiveTab('calculation')}
          >
            <span>📝</span> {!sidebarCollapsed && <span>Bill Diary</span>}
          </button>
          <button
            type="button"
            className={`ff-side-item ${activeTab === 'billings' ? 'active' : ''}`}
            onClick={() => setActiveTab('billings')}
          >
            <span>🧾</span> {!sidebarCollapsed && <span>Billings</span>}
          </button>
          <button
            type="button"
            className={`ff-side-item ${activeTab === 'records' ? 'active' : ''}`}
            onClick={() => setActiveTab('records')}
          >
            <span>⇄</span> {!sidebarCollapsed && <span>Transactions</span>}
          </button>
        </div>

        <div>
          <button type="button" className="ff-side-item" onClick={() => setActiveTab('dashboard')}>
            <span>⚙</span> {!sidebarCollapsed && <span>Settings</span>}
          </button>
          <button type="button" className="ff-side-item" onClick={handleLogout}>
            <span>👤</span> {!sidebarCollapsed && <span>{user?.email || 'Profile'} (Logout)</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="ff-main-area">
        {/* Top Navigation */}
        <header className="ff-topnav">
          <div className="ff-top-tabs">
            {[
              { id: 'savings', label: 'Savings' },
              { id: 'calculation', label: 'Calculation' },
              { id: 'billings', label: 'Billings' },
              { id: 'records', label: 'Transaction Records' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`ff-top-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="ff-top-right">
            <button type="button" className="ff-btn-text" onClick={() => setActiveTab('records')}>
              📄 Reports
            </button>
            <button type="button" className="ff-btn-text" onClick={() => setActiveTab('dashboard')}>
              🧺 Baskets
            </button>
            <select
              value={workspaceMode}
              onChange={(e) => setWorkspaceMode(e.target.value)}
              style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #cbd5e1' }}
            >
              <option>Personal Workspace</option>
              <option>Merchant Workspace</option>
            </select>
            <button type="button" className="ff-btn-text" title="Notifications">
              🔔
            </button>
            <button type="button" className="ff-btn-outline-dark" onClick={downloadExcelReport}>
              ⤓ Export
            </button>
          </div>
        </header>

        <main className="ff-content">
          {/* 1. DASHBOARD VIEW */}
          {activeTab === 'dashboard' && (
            <>
              <div style={{ marginBottom: 18 }}>
                <h1 style={{ margin: 0, fontSize: 24 }}>FinFlow Dashboard</h1>
                <p className="ff-muted-sm">Welcome back, {user?.name || 'User'}</p>
              </div>

              <div className="ff-kpi-grid">
                <div className="ff-kpi-card mint">
                  <div className="ff-kpi-label">Total Income</div>
                  <div className="ff-kpi-val">₹{totalIncome.toLocaleString('en-IN')}</div>
                </div>
                <div className="ff-kpi-card peach">
                  <div className="ff-kpi-label">Total Expenses</div>
                  <div className="ff-kpi-val">₹{totalExpense.toLocaleString('en-IN')}</div>
                </div>
                <div className="ff-kpi-card sky">
                  <div className="ff-kpi-label">Net Balance</div>
                  <div className="ff-kpi-val">₹{netBalance.toLocaleString('en-IN')}</div>
                  <div className="ff-muted-sm">Safe to spend</div>
                </div>
                <div className="ff-kpi-card lavender">
                  <div className="ff-kpi-label">Monthly Savings</div>
                  <div className="ff-kpi-val">₹{monthlySavings.toLocaleString('en-IN')}</div>
                </div>
              </div>

              <div className="ff-dash-grid">
                {/* 2x2 Blank Clickable Pastel Basket Tiles */}
                <section className="card">
                  <h2 style={{ marginTop: 0 }}>Spending Baskets</h2>
                  <p className="ff-muted-sm" style={{ marginBottom: 14 }}>
                    Create and allocate your custom baskets
                  </p>
                  <div className="ff-baskets-2x2">
                    {[1, 2, 3, 4].map((slot, idx) => {
                      const saved = baskets.find((b) => b.slotOrder === slot);
                      return (
                        <button
                          key={slot}
                          type="button"
                          className={`ff-basket-tile ${tileColors[idx]}`}
                          onClick={() => {
                            setBasketModalSlot(slot);
                            setBasketNameInput(saved?.name || '');
                            setBasketLimitInput(saved?.monthlyLimit ? String(saved.monthlyLimit) : '');
                          }}
                        >
                          {saved ? (
                            <>
                              <strong style={{ fontSize: 15 }}>{saved.icon || '🧺'} {saved.name}</strong>
                              <span className="ff-muted-sm">
                                {saved.monthlyLimit ? `Limit: ₹${saved.monthlyLimit}` : 'No limit'}
                              </span>
                            </>
                          ) : (
                            <>
                              <span style={{ fontSize: 22, color: '#64748b' }}>+</span>
                              <span style={{ fontWeight: 600, color: '#475569' }}>Basket {slot}</span>
                            </>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Calendar & Saving Streaks */}
                <section className="card">
                  <div className="ff-section-head">
                    <div>
                      <h2 style={{ margin: 0 }}>Calendar &amp; Saving Streaks</h2>
                      <p className="ff-muted-sm">December 2026</p>
                    </div>
                    <div className="ff-piggy-stats" style={{ alignItems: 'center' }}>
                      <div
                        style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 10px)', gap: 3 }}
                        title="14-Day LeetCode-style Streak Matrix"
                      >
                        {Array.from({ length: 14 }).map((_, i) => (
                          <span
                            key={i}
                            style={{
                              width: 10,
                              height: 10,
                              borderRadius: 2,
                              background: i < (piggyBank?.currentStreak || 0) ? '#22c55e' : '#e2e8f0',
                            }}
                          />
                        ))}
                      </div>
                      <span className="ff-streak-tag">🔥 {piggyBank?.currentStreak || 0}-Day Streak</span>
                      <span className="ff-stat-pill">❄️ {piggyBank?.freezeTokens ?? 1} Freeze Token</span>
                    </div>
                  </div>
                  <div className="ff-calendar-grid">
                    {Array.from({ length: 31 }).map((_, i) => {
                      const day = i + 1;
                      return (
                        <div key={day} className="ff-cal-cell">
                          <div>{day}</div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            </>
          )}

          {/* 2. SAVINGS VIEW */}
          {activeTab === 'savings' && (
            <section className="card">
              <div className="ff-section-head">
                <div>
                  <h2 style={{ margin: 0 }}>Piggy Bank &amp; Saving Streaks</h2>
                  <p className="ff-muted-sm">Drop rupee chips to build your daily saving streak</p>
                </div>
                <div className="ff-piggy-stats">
                  <span className="ff-stat-pill">Saved: ₹{piggyBank?.totalSaved || 0}</span>
                  <span className="ff-streak-tag">🔥 {piggyBank?.currentStreak || 0}d Streak</span>
                  <span className="ff-stat-pill">❄️ {piggyBank?.freezeTokens ?? 1} Freeze</span>
                </div>
              </div>

              {/* LeetCode-style 14-day matrix */}
              <div className="ff-streak-grid" style={{ maxWidth: 420, marginBottom: 16 }}>
                {Array.from({ length: 14 }).map((_, i) => (
                  <span key={i} className={i < (piggyBank?.currentStreak || 0) ? 'active' : ''} />
                ))}
              </div>

              <div className="ff-piggy-controls" style={{ marginBottom: 16 }}>
                <input
                  type="text"
                  placeholder="Optional note (e.g., Skipped coffee)"
                  value={piggyNote}
                  onChange={(e) => setPiggyNote(e.target.value)}
                  style={{ maxWidth: 240 }}
                />
                <div className="ff-chip-row">
                  {[10, 20, 50, 100, 500, 1000].map((chip) => (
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
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    type="number"
                    placeholder="Custom ₹"
                    value={customPiggyAmount}
                    onChange={(e) => setCustomPiggyAmount(e.target.value)}
                    style={{ width: 100 }}
                  />
                  <button
                    type="button"
                    className="ff-btn-purple"
                    style={{ padding: '8px 14px', borderRadius: 8 }}
                    disabled={piggyLoading || !customPiggyAmount}
                    onClick={() => {
                      handlePiggyDeposit(Number(customPiggyAmount));
                      setCustomPiggyAmount('');
                    }}
                  >
                    Add
                  </button>
                </div>
              </div>

              <h3>Savings Goals</h3>
              {goals.length === 0 ? (
                <p className="ff-muted-sm">No goals yet.</p>
              ) : (
                goals.map((g) => (
                  <div key={g.id} style={{ marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <strong>{g.title}</strong>
                      <span>₹{g.currentAmount} / ₹{g.targetAmount}</span>
                    </div>
                  </div>
                ))
              )}

              <h3 style={{ marginTop: 18 }}>14-Day Deposit Log</h3>
              {piggyDeposits.length === 0 ? (
                <p className="ff-muted-sm">No deposits yet.</p>
              ) : (
                piggyDeposits.map((d) => (
                  <div key={d.id} className="ff-muted-sm" style={{ padding: '4px 0' }}>
                    + ₹{d.amount} — {d.note || 'Piggy drop'}
                  </div>
                ))
              )}
            </section>
          )}

          {/* 3. CALCULATION & BILL DIARY VIEW */}
          {activeTab === 'calculation' && (
            <>
              <div className="ff-section-head">
                <div>
                  <h2 style={{ margin: 0 }}>Calculation &amp; Bill Diary</h2>
                  <p className="ff-muted-sm">
                    Draft, sum, and calculate your recharges, utilities, and household bills on sticky notes
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    type="button"
                    className="ff-btn-purple"
                    style={{ padding: '7px 14px', borderRadius: 8, fontSize: 13 }}
                    onClick={() => setShowNoteForm((s) => !s)}
                  >
                    {showNoteForm ? 'Close' : '+ Add Note'}
                  </button>
                  <div className="ff-stat-pill">
                    Total Calculated: ₹{diaryNotes.reduce((s, n) => s + n.total, 0).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div className="ff-diary-grid">
                {/* Add New Sticky Note Card (toggled by + Add Note button) */}
                {showNoteForm && (
                <form
                  className={`ff-diary-card ${noteColor}`}
                  style={{ boxShadow: '0 8px 20px rgba(15,23,42,0.08)', borderStyle: 'dashed' }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!noteTitle.trim() || !noteAmount) return;
                    const items = noteText
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean);
                    setDiaryNotes((prev) => [
                      {
                        id: `note-${Date.now()}`,
                        title: `📌 ${noteTitle.trim()}`,
                        color: noteColor,
                        items,
                        total: Number(noteAmount),
                      },
                      ...prev,
                    ]);
                    setNoteTitle('');
                    setNoteAmount('');
                    setNoteText('');
                    setShowNoteForm(false);
                  }}
                >
                  <h3 style={{ marginTop: 0, fontSize: 15 }}>+ Pin New Sticky Note</h3>
                  <div style={{ display: 'grid', gap: 8 }}>
                    <input
                      type="text"
                      placeholder="Title (e.g., Electricity)"
                      value={noteTitle}
                      onChange={(e) => setNoteTitle(e.target.value)}
                      required
                    />
                    <input
                      type="number"
                      placeholder="Amount (₹)"
                      value={noteAmount}
                      onChange={(e) => setNoteAmount(e.target.value)}
                      required
                    />
                    <input
                      type="text"
                      placeholder="Items (comma separated, optional)"
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                    />
                    <select value={noteColor} onChange={(e) => setNoteColor(e.target.value)}>
                      <option value="yellow">Yellow Note</option>
                      <option value="purple">Lavender Note</option>
                      <option value="blue">Sky Note</option>
                      <option value="amber">Peach Note</option>
                      <option value="green">Mint Note</option>
                    </select>
                    <button type="submit" className="ff-btn-purple" style={{ padding: '8px 12px', borderRadius: 8 }}>
                      Pin Sticky Note
                    </button>
                  </div>
                </form>
                )}

                {diaryNotes.map((note) => (
                  <div
                    key={note.id}
                    className={`ff-diary-card ${note.color}`}
                    style={{ boxShadow: '0 10px 24px rgba(15,23,42,0.08)', transform: 'rotate(-0.5deg)' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3 style={{ margin: 0, fontSize: 16 }}>{note.title}</h3>
                      <button
                        type="button"
                        className="ff-btn-text"
                        style={{ padding: 2, fontSize: 12 }}
                        onClick={() => setDiaryNotes((prev) => prev.filter((n) => n.id !== note.id))}
                      >
                        ✕
                      </button>
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 800, margin: '8px 0 10px', borderBottom: '1px dashed rgba(15,23,42,0.18)', paddingBottom: 8 }}>
                      ₹{note.total.toLocaleString('en-IN')}
                    </div>
                    {note.items.length > 0 && (
                      <ul style={{ paddingLeft: 18, margin: '0 0 12px', fontSize: 13, color: '#334155' }}>
                        {note.items.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    )}
                    <button
                      type="button"
                      className="ff-chip-btn"
                      onClick={() => {
                        setBills((prev) => [
                          {
                            id: `bill-${Date.now()}`,
                            title: note.title,
                            amount: note.total,
                            due: 'Imported from Diary',
                            status: 'UNPAID',
                            recurring: false,
                          },
                          ...prev,
                        ]);
                        setActiveTab('billings');
                      }}
                    >
                      Log to Billings →
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* 4. BILLINGS VIEW */}
          {activeTab === 'billings' && (
            <section className="card">
              <div className="ff-section-head">
                <h2 style={{ margin: 0 }}>Billings</h2>
                <div className="ff-chip-row">
                  {['ALL', 'UNPAID', 'PAID'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      className="ff-chip-btn"
                      onClick={() => setBillFilter(f)}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ff-kpi-grid">
                <div className="ff-kpi-card peach">
                  <div className="ff-kpi-label">Unpaid</div>
                  <div className="ff-kpi-val">
                    {bills.filter((b) => b.status === 'UNPAID').length}
                  </div>
                </div>
                <div className="ff-kpi-card mint">
                  <div className="ff-kpi-label">Paid</div>
                  <div className="ff-kpi-val">
                    {bills.filter((b) => b.status === 'PAID').length}
                  </div>
                </div>
              </div>

              {filteredBills.map((b) => (
                <div
                  key={b.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 0',
                    borderBottom: '1px solid #e2e8f0',
                  }}
                >
                  <div>
                    <strong>{b.title}</strong>
                    <div className="ff-muted-sm">
                      ₹{b.amount} • {b.due} {b.recurring ? '• 🔁 Recurring' : ''}
                    </div>
                  </div>
                  {b.status === 'UNPAID' ? (
                    <button
                      type="button"
                      className="ff-btn-purple"
                      style={{ padding: '7px 14px', borderRadius: 8 }}
                      onClick={() =>
                        setBills((prev) =>
                          prev.map((item) =>
                            item.id === b.id ? { ...item, status: 'PAID', due: 'Paid today' } : item
                          )
                        )
                      }
                    >
                      Mark Paid
                    </button>
                  ) : (
                    <span className="ff-stat-pill">✓ Paid</span>
                  )}
                </div>
              ))}
            </section>
          )}

          {/* 5. TRANSACTION RECORDS VIEW */}
          {activeTab === 'records' && (
            <section className="card">
              <div className="ff-section-head">
                <h2 style={{ margin: 0 }}>Transaction Records</h2>
                <input
                  type="text"
                  placeholder="Search note or category..."
                  value={recordSearch}
                  onChange={(e) => setRecordSearch(e.target.value)}
                  style={{ maxWidth: 240 }}
                />
              </div>

              {filteredRecords.length === 0 ? (
                <p className="ff-muted-sm">No matching records.</p>
              ) : (
                filteredRecords.map((t) => (
                  <div
                    key={t.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '12px 0',
                      borderBottom: '1px solid #e2e8f0',
                    }}
                  >
                    <div>
                      <strong>{t.note || t.category?.name || 'Transaction'}</strong>
                      <div className="ff-muted-sm">
                        {new Date(t.occurredAt || t.date || t.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <strong style={{ color: t.type === 'INCOME' ? '#059669' : '#dc2626' }}>
                      {t.type === 'INCOME' ? `+ ₹${t.amount}` : `− ₹${t.amount}`}
                    </strong>
                  </div>
                ))
              )}
            </section>
          )}
        </main>
      </div>

      {/* Basket Modal */}
      {basketModalSlot && (
        <div className="ff-modal-backdrop" onClick={() => setBasketModalSlot(null)}>
          <div className="ff-modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>Customize Basket {basketModalSlot}</h3>
            <form onSubmit={handleSaveBasketSlot} style={{ display: 'grid', gap: 12 }}>
              <input
                type="text"
                placeholder="Basket name (e.g., Groceries)"
                value={basketNameInput}
                onChange={(e) => setBasketNameInput(e.target.value)}
                required
              />
              <input
                type="number"
                placeholder="Monthly limit (₹)"
                value={basketLimitInput}
                onChange={(e) => setBasketLimitInput(e.target.value)}
              />
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button type="button" className="ff-chip-btn" onClick={() => setBasketModalSlot(null)}>
                  Cancel
                </button>
                <button type="submit" className="ff-btn-purple" style={{ padding: '8px 16px', borderRadius: 8 }}>
                  Save Basket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
