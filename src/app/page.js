"use client";

import { useState, useEffect, useRef } from "react";

export default function Home() {
  // State
  const [people, setPeople] = useState(new Map());
  const [expenses, setExpenses] = useState([]);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [theme, setTheme] = useState("light");
  const [selectedParticipants, setSelectedParticipants] = useState([]);
  const [ledgerSearch, setLedgerSearch] = useState("");
  const [toasts, setToasts] = useState([]);
  const [mounted, setMounted] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Form states
  const [personName, setPersonName] = useState("");
  const [expenseDesc, setExpenseDesc] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseCategory, setExpenseCategory] = useState("General");
  const [expensePayer, setExpensePayer] = useState("");

  const chartRefDashboard = useRef(null);
  const chartRefAnalysis = useRef(null);
  const chartInstanceDashboard = useRef(null);
  const chartInstanceAnalysis = useRef(null);

  // Initialize
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") || "light";
    setTheme(savedTheme);
    document.body.setAttribute("data-theme", savedTheme);

    const savedPeople = localStorage.getItem("es_people");
    if (savedPeople) {
      const parsedPeople = new Map(JSON.parse(savedPeople));
      // Migration: Add colors if missing
      for (let [name, p] of parsedPeople) {
        if (!p.color) p.color = getAvatarColor(name);
      }
      setPeople(parsedPeople);
    }

    const savedExpenses = localStorage.getItem("es_expenses");
    if (savedExpenses) {
      setExpenses(JSON.parse(savedExpenses));
    }
    setMounted(true);
  }, []);

  // Real-time Clock Effect
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Persistence
  useEffect(() => {
    if (people.size > 0 || expenses.length > 0) {
      localStorage.setItem("es_people", JSON.stringify(Array.from(people.entries())));
      localStorage.setItem("es_expenses", JSON.stringify(expenses));
    }
  }, [people, expenses]);

  // Chart Effect
  useEffect(() => {
    if ((activeTab === "stats" || activeTab === "dashboard") && expenses.length > 0) {
      setTimeout(renderChart, 100);
    }
  }, [activeTab, expenses]);

  // Auto-Categorization Effect
  useEffect(() => {
    if (expenseDesc.trim().length > 2) {
      const suggested = suggestCategory(expenseDesc);
      setExpenseCategory(suggested);
    }
  }, [expenseDesc]);

  // Retry chart if library loads late
  useEffect(() => {
    const interval = setInterval(() => {
      if (window.Chart && expenses.length > 0) {
        renderChart();
        clearInterval(interval);
      }
    }, 500);
    return () => clearInterval(interval);
  }, [expenses]);

  // UI Utilities
  const showToast = (message, type = "success") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  const triggerConfetti = () => {
    if (window.confetti) {
      window.confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#6366f1", "#f43f5e", "#ffffff"],
      });
    }
  };

  const getAvatarColor = (name) => {
    const colors = ["#6366f1", "#f43f5e", "#8b5cf6", "#10b981", "#f59e0b", "#06b6d4", "#ec4899"];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  const getCategoryIcon = (cat) => {
    const icons = {
      Food: "🍕",
      Travel: "✈️",
      Bills: "🏠",
      Shopping: "🛍️",
      Entertainment: "🎮",
      General: "🏷️",
    };
    return icons[cat] || "📋";
  };

  const suggestCategory = (desc) => {
    const text = desc.toLowerCase();
    const mapping = {
      Food: ["breakfast", "lunch", "dinner", "snacks", "tea", "coffee", "pizza", "burger", "eat", "restaurant", "cafe", "grocery", "cake", "party", "drink"],
      Travel: ["train", "flight", "ship", "petrol", "diesel", "fuel", "bus", "taxi", "uber", "ola", "cab", "ticket", "hotel", "stay", "vacation", "trip"],
      Bills: ["rent", "electricity", "water", "gas", "wifi", "internet", "mobile", "recharge", "subscription", "netflix", "prime"],
      Shopping: ["amazon", "flipkart", "clothes", "dress", "gift", "mall", "shoes", "electronics", "gadget"],
      Entertainment: ["movie", "cinema", "theatre", "gaming", "concert", "museum", "club", "bar"],
    };

    for (const [category, keywords] of Object.entries(mapping)) {
      if (keywords.some(k => text.includes(k))) return category;
    }
    return "General";
  };

  // Logic Functions
  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    document.body.setAttribute("data-theme", newTheme);
    localStorage.setItem("theme", newTheme);
  };

  const addPerson = () => {
    const name = personName.trim();
    if (!name) return showToast("Please enter a name!", "warning");
    if (people.has(name)) return showToast("This person already exists!", "warning");

    const newPeople = new Map(people);
    newPeople.set(name, { name, balance: 0.0, color: getAvatarColor(name) });
    setPeople(newPeople);
    setPersonName("");
    showToast(`Registered: ${name}`, "success");
  };

  const toggleParticipant = (name) => {
    setSelectedParticipants((prev) =>
      prev.includes(name) ? prev.filter((p) => p !== name) : [...prev, name]
    );
  };

  const selectAllParticipants = (e) => {
    e.preventDefault();
    setSelectedParticipants(Array.from(people.keys()));
  };

  const clearParticipants = (e) => {
    if (e) e.preventDefault();
    setSelectedParticipants([]);
  };

  const addExpense = () => {
    const amount = parseFloat(expenseAmount);
    if (!expenseDesc.trim() || isNaN(amount) || !expensePayer || selectedParticipants.length === 0) {
      return showToast("Details & participants required!", "warning");
    }

    const splitAmount = amount / selectedParticipants.length;
    const newPeople = new Map(people);

    // Update Payer
    const payer = newPeople.get(expensePayer);
    payer.balance += amount;

    // Update Participants
    selectedParticipants.forEach((p) => {
      const person = newPeople.get(p);
      if (person) person.balance -= splitAmount;
    });

    const newExpense = {
      id: Date.now(),
      date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      description: expenseDesc.trim(),
      amount,
      category: expenseCategory,
      paidBy: expensePayer,
      participants: [...selectedParticipants],
    };

    setPeople(newPeople);
    setExpenses((prev) => [...prev, newExpense]);

    // Reset Form
    setExpenseDesc("");
    setExpenseAmount("");
    setExpenseCategory("General");
    setExpensePayer("");
    setSelectedParticipants([]);

    showToast(`Shared ₹${amount.toFixed(0)} split with ${selectedParticipants.length} friends`, "success");
    if (amount > 500) triggerConfetti();
  };

  const clearData = () => {
    if (confirm("Erase all data? This cannot be undone.")) {
      localStorage.clear();
      window.location.reload();
    }
  };

  const notifyPerson = (name, balance) => {
    const subject = balance < 0 ? `Regarding your debt on FairShare` : `Regarding your credit on FairShare`;
    const message = balance < 0
      ? `Hey ${name}, just a friendly reminder that you owe ₹${Math.abs(balance).toFixed(2)} based on our latest splits on FairShare.`
      : `Hey ${name}, you're actually owed ₹${Math.abs(balance).toFixed(2)} from the group! Check out FairShare for details.`;

    const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    window.location.href = mailto;
    showToast(`Opening mail client for ${name}...`, "success");
  };

  const copySettlementSummary = () => {
    const debtors = [];
    const creditors = [];
    for (const [name, p] of people) {
      if (p.balance < -0.01) debtors.push({ name, amount: Math.abs(p.balance) });
      else if (p.balance > 0.01) creditors.push({ name, amount: p.balance });
    }

    const list = getSettlementList(debtors, creditors);
    if (!list.length) return showToast("Nothing to settle!", "warning");

    const text = "🚀 FairShare Settlement Summary:\n\n" +
      list.map((s) => `• ${s.from} pays ${s.to}: ₹${s.amount.toFixed(2)}`).join("\n") +
      "\n\nSplit smarter with FairShare!";

    navigator.clipboard.writeText(text).then(() => {
      showToast("Summary copied to clipboard!", "success");
    });
  };

  const exportData = () => {
    if (expenses.length === 0) return showToast("No logs to export!", "warning");
    
    let csv = "Date,Description,Amount,Paid By,Category,Participants\n";
    expenses.forEach(exp => {
      csv += `${exp.date},"${exp.description}",${exp.amount},${exp.paidBy},${exp.category},"${exp.participants.join("; ")}"\n`;
    });
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    
    // Stable ISO date for filename
    const dateStr = new Date().toISOString().split('T')[0];
    
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', `fairshare_report_${dateStr}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast("Exporting CSV...", "success");
  };

  const getSettlementList = (debtors, creditors) => {
    const list = [];
    const tempDebtors = JSON.parse(JSON.stringify(debtors));
    const tempCreditors = JSON.parse(JSON.stringify(creditors));

    tempDebtors.forEach((d) => {
      tempCreditors.forEach((c) => {
        if (d.amount <= 0 || c.amount <= 0) return;
        const pay = Math.min(d.amount, c.amount);
        list.push({ from: d.name, to: c.name, amount: pay });
        d.amount -= pay;
        c.amount -= pay;
      });
    });
    return list;
  };

  const renderChart = () => {
    if (expenses.length === 0 || !window.Chart) return;

    const dataMap = new Map();
    expenses.forEach((e) => {
      dataMap.set(e.category, (dataMap.get(e.category) || 0) + e.amount);
    });

    const labels = Array.from(dataMap.keys());
    const values = Array.from(dataMap.values());

    const chartConfig = {
      type: "polarArea",
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: [
            "rgba(99, 102, 241, 0.7)",
            "rgba(244, 63, 94, 0.7)",
            "rgba(139, 92, 246, 0.7)",
            "rgba(16, 185, 129, 0.7)",
            "rgba(245, 158, 11, 0.7)",
            "rgba(148, 163, 184, 0.7)",
          ],
          borderColor: "#fff",
          borderWidth: 2,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            angleLines: { display: false },
            suggestedMin: 0,
            grid: { color: "rgba(0,0,0,0.05)" },
            ticks: { display: false },
          },
        },
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              usePointStyle: true,
              color: getComputedStyle(document.body).getPropertyValue("--text-main"),
            },
          },
        },
      },
    };

    // Render Dashboard Chart
    if (activeTab === "dashboard" && chartRefDashboard.current) {
      if (chartInstanceDashboard.current) chartInstanceDashboard.current.destroy();
      const ctx = chartRefDashboard.current.getContext("2d");
      chartInstanceDashboard.current = new window.Chart(ctx, chartConfig);
    }

    // Render Analysis Chart
    if (activeTab === "stats" && chartRefAnalysis.current) {
      if (chartInstanceAnalysis.current) chartInstanceAnalysis.current.destroy();
      const ctx = chartRefAnalysis.current.getContext("2d");
      chartInstanceAnalysis.current = new window.Chart(ctx, { ...chartConfig, options: { ...chartConfig.options, maintainAspectRatio: true } });
    }
  };

  const getTopCategory = () => {
    const cats = {};
    expenses.forEach((e) => (cats[e.category] = (cats[e.category] || 0) + e.amount));
    let top = "General";
    let max = 0;
    for (let c in cats) {
      if (cats[c] > max) {
        max = cats[c];
        top = c;
      }
    }
    return { name: top, icon: getCategoryIcon(top) };
  };


  return (
    <>
      <div className="bg-particles"></div>
      <div className="header-bg-glow"></div>

      <div className="app-layout">
        {/* Sidebar */}
        <aside className="sidebar">
          <div className="brand" onClick={() => setActiveTab("dashboard")} style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "10px" }}>
            <div className="logo-container">
              <img src="/logo.png" alt="FairShare Logo" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
            </div>
            <div className="brand-text-wrapper" style={{ display: "flex", flexDirection: "column", lineHeight: "1" }}>
              <span style={{ fontSize: "1.1rem", fontWeight: "300", color: "var(--primary)", letterSpacing: "1px" }}>Fair</span>
              <span style={{ fontSize: "1.1rem", fontWeight: "800", color: "var(--text-main)", marginTop: "-2px" }}>share</span>
            </div>
          </div>

          <ul className="nav-menu">
            {[
              { id: "dashboard", icon: "house-chimney-window", label: "Register" },
              { id: "balances", icon: "users-viewfinder", label: "Members" },
              { id: "expenses", icon: "clock-rotate-left", label: "History" },
              { id: "settlement", icon: "scale-balanced", label: "Settle Up" },
              { id: "stats", icon: "chart-line-up", label: "Analysis" },
            ].map((tab) => (
              <li key={tab.id} className="nav-item">
                <a
                  className={`nav-link ${activeTab === tab.id ? "active" : ""}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <i className={`fas fa-${tab.icon}`}></i>
                  <span>{tab.label}</span>
                </a>
              </li>
            ))}
          </ul>

          <div className="sidebar-footer">
            <a className="nav-link" onClick={toggleTheme}>
              <i className={`fas fa-${theme === "dark" ? "sun" : "circle-half-stroke"}`}></i>
              <span>Theme</span>
            </a>
          </div>
        </aside>

        {/* Main Content */}
        <main className="main-wrapper">
          <header className="top-bar">
            <div className="welcome-text">
              <p style={{ fontSize: "1rem", fontWeight: "700", color: "var(--text-main)" }}>
                {mounted ? currentTime.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : "--"}
              </p>
            </div>
            <div className="top-actions">
              <button className="btn btn-theme" onClick={exportData} title="Export History (CSV)" style={{ width: "40px", height: "40px", padding: 0 }}>
                <i className="fas fa-file-export" style={{ fontSize: "0.9rem" }}></i>
              </button>
              <button className="btn btn-ghost" onClick={clearData} title="Erase all data">
                <i className="fas fa-trash-can" style={{ fontSize: "0.9rem" }}></i>
              </button>
            </div>
          </header>

          <div className="summary-banner" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "20px", marginBottom: "30px" }}>
            <div className="glass-card" style={{ padding: "20px", display: "flex", alignItems: "center", gap: "15px", background: "linear-gradient(135deg, rgba(99, 102, 241, 0.1), rgba(139, 92, 246, 0.1))" }}>
              <div style={{ padding: "12px", background: "var(--primary-glow)", borderRadius: "12px", color: "var(--primary)" }}>
                <i className="fas fa-sack-dollar" style={{ fontSize: "1.2rem" }}></i>
              </div>
              <div>
                <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: "700" }}>Group Shared</span>
                <strong style={{ display: "block", fontSize: "1.2rem" }}>₹{expenses.reduce((s, e) => s + e.amount, 0).toFixed(0)}</strong>
              </div>
            </div>
            <div className="glass-card" style={{ padding: "20px", display: "flex", alignItems: "center", gap: "15px", background: "linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(5, 150, 105, 0.1))" }}>
              <div style={{ padding: "12px", background: "rgba(16, 185, 129, 0.1)", borderRadius: "12px", color: "#10b981" }}>
                <i className="fas fa-users-rectangle" style={{ fontSize: "1.2rem" }}></i>
              </div>
              <div>
                <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: "700" }}>Total Members</span>
                <strong style={{ display: "block", fontSize: "1.2rem" }}>{people.size} Active</strong>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className={`tab-content ${activeTab === "dashboard" ? "active" : ""}`}>
            <div className="dashboard-grid">
              {/* Left Column: Log Entry */}
              <div className="glass-card">
                <h2 className="section-title">
                  <i className="fas fa-receipt text-primary"></i> Log Entry
                </h2>
                <div className="input-row" style={{ marginBottom: "15px" }}>
                  <div className="form-group" style={{ flex: 2, marginBottom: 0 }}>
                    <label>Description</label>
                    <input
                      type="text"
                      placeholder="What for?"
                      value={expenseDesc}
                      onChange={(e) => setExpenseDesc(e.target.value)}
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                    <label>Category</label>
                    <select value={expenseCategory} onChange={(e) => setExpenseCategory(e.target.value)} style={{ textIndent: "5px" }}>
                      {["General", "Food", "Travel", "Bills", "Shopping", "Entertainment"].map((cat) => (
                        <option key={cat} value={cat}>
                          {getCategoryIcon(cat)} {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="input-row" style={{ marginBottom: "15px" }}>
                  <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                    <label>Amount (₹)</label>
                    <input
                      type="number"
                      placeholder="0.00"
                      value={expenseAmount}
                      onChange={(e) => setExpenseAmount(e.target.value)}
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                    <label>Paid By</label>
                    <select value={expensePayer} onChange={(e) => setExpensePayer(e.target.value)}>
                      <option value="">Who paid?</option>
                      {Array.from(people.keys()).map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: "20px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <label style={{ marginBottom: 0 }}>Split With</label>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <a href="#" onClick={selectAllParticipants} style={{ fontSize: "0.7rem", color: "var(--primary)", textDecoration: "none", fontWeight: 700 }}>Select All</a>
                      <a href="#" onClick={clearParticipants} style={{ fontSize: "0.7rem", color: "var(--text-muted)", textDecoration: "none", fontWeight: 700 }}>Clear</a>
                    </div>
                  </div>
                  <div className="participant-grid-selection">
                    {people.size === 0 ? (
                      <p className="text-muted" style={{ fontSize: "0.8rem" }}>Add members first!</p>
                    ) : (
                      Array.from(people.values()).map((person) => (
                        <div
                          key={person.name}
                          className={`selectable-member-chip ${selectedParticipants.includes(person.name) ? "selected" : ""}`}
                          onClick={() => toggleParticipant(person.name)}
                        >
                          <div className="chip-avatar" style={{ background: person.color }}>{person.name.charAt(0)}</div>
                          <div className="chip-name">{person.name}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <button onClick={addExpense} className="btn btn-primary" style={{ width: "100%", borderRadius: "var(--radius-md)", padding: "18px" }}>
                  <i className="fas fa-paper-plane"></i> Commit Split
                </button>
              </div>

              {/* Right Column: Membership & Chart */}
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                <div className="glass-card">
                  <h2 className="section-title">
                    <i className="fas fa-user-gear text-primary"></i> Membership
                  </h2>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Add New Member</label>
                    <div className="input-row">
                      <input
                        type="text"
                        placeholder="Type name here..."
                        value={personName}
                        onChange={(e) => setPersonName(e.target.value)}
                        onKeyPress={(e) => e.key === "Enter" && addPerson()}
                      />
                      <button onClick={addPerson} className="btn btn-primary btn-icon-only">
                        <i className="fas fa-user-check"></i>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="glass-card" style={{ flexGrow: 1 }}>
                  <h2 className="section-title">
                    <i className="fas fa-chart-pie text-accent"></i> Distribution
                  </h2>
                  {expenses.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "40px" }}>
                      <i className="fas fa-chart-line text-muted" style={{ fontSize: "2rem", opacity: 0.3, marginBottom: "15px" }}></i>
                      <p className="text-muted" style={{ fontSize: "0.8rem" }}>Your chart will appear here after your first split.</p>
                    </div>
                  ) : (
                    <canvas ref={chartRefDashboard} height="220" style={{ maxHeight: "220px" }}></canvas>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Balances Tab */}
          <div className={`tab-content ${activeTab === "balances" ? "active" : ""}`}>
            <div className="glass-card" style={{ padding: "1.5rem" }}>
              <h3 className="section-title" style={{ fontSize: "1.1rem", marginBottom: "1.2rem" }}><i className="fas fa-users"></i> Friends & Balances</h3>
              {people.size === 0 ? (
                <p className="text-muted">No members yet. Add someone to start!</p>
              ) : (
                Array.from(people.values()).map((person) => (
                  <div key={person.name} className="item-card">
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div className="avatar" style={{ background: person.color }}>{person.name.charAt(0).toUpperCase()}</div>
                      <div>
                        <strong>{person.name}</strong>
                        <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                          {person.balance > 0.01 ? "gets back" : (person.balance < -0.01 ? "owes" : "settled")}
                        </div>
                      </div>
                    </div>
                    <div className={`amount ${person.balance > 0.01 ? "positive" : (person.balance < -0.01 ? "negative" : "text-muted")}`} style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
                      {person.balance > 0.01 ? (
                        <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                          <span style={{ fontSize: "0.6rem", background: "var(--success)", color: "white", padding: "2px 6px", borderRadius: "4px", fontWeight: 800, letterSpacing: "1px" }}>CREDIT</span>
                          <span style={{ fontSize: "1rem", fontWeight: 700 }}>₹{person.balance.toFixed(2)}</span>
                        </div>
                      ) : (
                        <span style={{ fontSize: "1rem", fontWeight: 700 }}>{person.balance < -0.01 ? "-" : ""}₹{Math.abs(person.balance).toFixed(2)}</span>
                      )}
                      {person.balance !== 0 && (
                        <button className="btn-notify" onClick={() => notifyPerson(person.name, person.balance)}>
                          <i className="fas fa-envelope"></i>
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={`tab-content ${activeTab === "expenses" ? "active" : ""}`}>
            <div className="glass-card" style={{ padding: "1.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <h3 className="section-title" style={{ marginBottom: 0, fontSize: "1.1rem" }}><i className="fas fa-clock-rotate-left text-primary"></i> History</h3>
                <div className="ledger-search-box">
                  <i className="fas fa-search"></i>
                  <input
                    type="text"
                    placeholder="Search past logs..."
                    value={ledgerSearch}
                    onChange={(e) => setLedgerSearch(e.target.value)}
                  />
                </div>
              </div>
              {expenses.length === 0 ? (
                <p className="text-muted">No recent activity found.</p>
              ) : (
                expenses
                  .slice()
                  .reverse()
                  .filter((exp) =>
                    exp.description.toLowerCase().includes(ledgerSearch.toLowerCase()) ||
                    exp.paidBy.toLowerCase().includes(ledgerSearch.toLowerCase()) ||
                    exp.category.toLowerCase().includes(ledgerSearch.toLowerCase())
                  )
                  .map((exp) => (
                    <div key={exp.id} className="item-card" style={{ alignItems: "flex-start", flexDirection: "column", gap: 6 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", width: "100%" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ fontSize: "1.2rem" }}>{getCategoryIcon(exp.category)}</span>
                          <div>
                            <strong style={{ fontFamily: "Outfit", fontSize: "1rem" }}>{exp.description}</strong>
                            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>{exp.date}</div>
                          </div>
                        </div>
                        <span className="amount text-primary">₹{exp.amount.toFixed(2)}</span>
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", paddingLeft: 36 }}>
                        <i className="fas fa-circle-user" style={{ fontSize: "0.7rem" }}></i> <b>{exp.paidBy}</b> paid • {exp.participants.length} Split
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>

          {/* Settlement Tab */}
          <div className={`tab-content ${activeTab === "settlement" ? "active" : ""}`}>
            <div className="glass-card" style={{ padding: "1.5rem" }}>
              <h3 className="section-title" style={{ fontSize: "1.1rem", marginBottom: "1.2rem" }}><i className="fas fa-wand-magic-sparkles"></i> Optimal Settle Up</h3>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 15 }}>
                <p className="text-muted" style={{ fontSize: "0.8rem" }}>Algorithmically optimized payments.</p>
                <button className="btn btn-theme" onClick={copySettlementSummary} style={{ padding: "6px 12px", fontSize: "0.7rem" }}>
                  <i className="fas fa-copy"></i> Copy Summary
                </button>
              </div>
              {(() => {
                const debtors = [];
                const creditors = [];
                for (const [name, p] of people) {
                  if (p.balance < -0.01) debtors.push({ name, amount: Math.abs(p.balance) });
                  else if (p.balance > 0.01) creditors.push({ name, amount: p.balance });
                }
                const settlements = getSettlementList(debtors, creditors);
                if (settlements.length === 0) {
                  return (
                    <div style={{ textAlign: "center", padding: 40, color: "var(--success)" }}>
                      <i className="fas fa-check-circle" style={{ fontSize: "3rem", marginBottom: 20 }}></i>
                      <p>Everyone is settled up! Zero debts.</p>
                    </div>
                  );
                }
                return settlements.map((s, idx) => (
                  <div key={idx} className="item-card">
                    <div style={{ display: "flex", alignItems: "center", gap: 15 }}>
                      <div className="avatar-sm" style={{ background: people.get(s.from).color }}>{s.from.charAt(0)}</div>
                      <i className="fas fa-arrow-right text-muted" style={{ fontSize: "0.8rem" }}></i>
                      <div className="avatar-sm" style={{ background: people.get(s.to).color }}>{s.to.charAt(0)}</div>
                      <span><b>{s.from}</b> owes <b>{s.to}</b></span>
                    </div>
                    <span className="amount" style={{ color: "var(--secondary)" }}>₹{s.amount.toFixed(2)}</span>
                  </div>
                ));
              })()}
            </div>
          </div>

          {/* Analysis Tab */}
          <div className={`tab-content ${activeTab === "stats" ? "active" : ""}`}>
            <div className="dashboard-grid">
              <div className="glass-card">
                <h2 className="section-title"><i className="fas fa-chart-pie"></i> Spending by Category</h2>
                {expenses.length === 0 ? (
                  <p className="text-muted">No data for insights yet.</p>
                ) : (
                  <canvas ref={chartRefAnalysis} height="300"></canvas>
                )}
              </div>
              <div className="glass-card" style={{ padding: "1.5rem" }}>
                <h3 className="section-title" style={{ fontSize: "1.1rem", marginBottom: "1.2rem" }}><i className="fas fa-bolt"></i> Activity Metrics</h3>
                {expenses.length === 0 ? (
                  <p className="text-muted">No data for insights yet.</p>
                ) : (
                  <div className="stats-grid">
                    <div className="stat-box">
                      <i className="fas fa-wallet"></i>
                      <span className="stat-val">₹{expenses.reduce((s, e) => s + e.amount, 0).toFixed(0)}</span>
                      <span className="stat-label">Total Volume</span>
                    </div>
                    <div className="stat-box">
                      <i className="fas fa-fire"></i>
                      <span className="stat-val">{getTopCategory().icon} {getTopCategory().name}</span>
                      <span className="stat-label">Top Category</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Toasts */}
      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className={`custom-toast ${t.type} show`}>
            <i className={`fas fa-${t.type === "success" ? "check-circle" : "exclamation-circle"}`}></i>
            {t.message}
          </div>
        ))}
      </div>
    </>
  );
}
