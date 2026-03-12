// Data Structures
let people = new Map();
let expenses = [];
let selectedParticipants = [];
let expenseChart = null;

// Initialize the application
function init() {
    loadFromStorage();
    updatePayerDropdown();
    renderParticipantGrid();
    updateBalances();
    updateExpenses();
    updateSettlement();
    updateStats();
    renderDashboardActivity();

    
    // Set current date
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('current-date').innerText = new Date().toLocaleDateString(undefined, options);

    // Initialize theme
    if (localStorage.getItem('theme') === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
        document.getElementById('theme-icon').className = 'fas fa-sun';
    }

    // Input listener for Enter key
    document.getElementById('personName')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addPerson();
    });
}

// Theme Toggle
function toggleTheme() {
    const body = document.body;
    const icon = document.getElementById('theme-icon');
    
    if (body.getAttribute('data-theme') === 'dark') {
        body.removeAttribute('data-theme');
        icon.className = 'fas fa-moon';
        localStorage.setItem('theme', 'light');
    } else {
        body.setAttribute('data-theme', 'dark');
        icon.className = 'fas fa-sun';
        localStorage.setItem('theme', 'dark');
    }
}

// Navigation Logic
function showTab(tabName, event) {
    // Update Nav UI
    document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
    if (event) {
        event.currentTarget.classList.add('active');
    } else {
        // Find the link by data or text if called programmatically
        const links = document.querySelectorAll('.nav-link');
        links.forEach(l => {
            if(l.onclick && l.onclick.toString().includes(tabName)) l.classList.add('active');
        });
    }

    // Update Content UI
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.getElementById(tabName).classList.add('active');

    // Special handling for stats to re-render chart if needed
    if (tabName === 'stats') {
        setTimeout(renderChart, 100);
    }
}

// Storage Logic
function loadFromStorage() {
    const pData = localStorage.getItem('es_people');
    if (pData) {
        const rawPeople = JSON.parse(pData);
        people = new Map(rawPeople);
        // Migration: Add colors for old data
        for (let [name, p] of people) {
            if (!p.color) p.color = getAvatarColor(name);
        }
    }
    
    const eData = localStorage.getItem('es_expenses');
    if (eData) {
        expenses = JSON.parse(eData);
        // Migration: Add default category for old data
        expenses.forEach(e => {
            if (!e.category) e.category = 'General';
        });
    }
}

function saveToStorage() {
    localStorage.setItem('es_people', JSON.stringify(Array.from(people.entries())));
    localStorage.setItem('es_expenses', JSON.stringify(expenses));
}


// Core Functions
function addPerson() {
    const nameInput = document.getElementById('personName');
    const name = nameInput.value.trim();
    
    if (!name) return showToast('Please enter a name!', 'warning');
    if (people.has(name)) return showToast('This person already exists!', 'warning');

    const avatarColor = getAvatarColor(name);
    people.set(name, { name, balance: 0.0, color: avatarColor });
    nameInput.value = '';
    
    renderParticipantGrid();
    updatePayerDropdown();
    updateBalances();
    showToast(`Registered: ${name}`, 'success');
    saveToStorage();
}

function getAvatarColor(name) {
    const colors = ['#6366f1', '#f43f5e', '#8b5cf6', '#10b981', '#f59e0b', '#06b6d4', '#ec4899'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
}

function updatePayerDropdown() {
    const payerSelect = document.getElementById('expensePayer');
    if(!payerSelect) return;
    payerSelect.innerHTML = '<option value="">Who paid?</option>';
    for (const [name] of people) {
        payerSelect.innerHTML += `<option value="${name}">${name}</option>`;
    }
}

function renderParticipantGrid() {
    const grid = document.getElementById('participantGrid');
    if(!grid) return;
    
    if (people.size === 0) {
        grid.innerHTML = '<p class="text-muted" style="font-size: 0.8rem; grid-column: 1/-1;">Add members first!</p>';
        return;
    }

    grid.innerHTML = '';
    for (const [name, person] of people) {
        const chip = document.createElement('div');
        chip.className = `selectable-member-chip ${selectedParticipants.includes(name) ? 'selected' : ''}`;
        chip.onclick = () => toggleParticipant(name, chip);
        chip.innerHTML = `
            <div class="chip-avatar" style="background: ${person.color}">${name.charAt(0)}</div>
            <div class="chip-name">${name}</div>
        `;
        grid.appendChild(chip);
    }
}

function toggleParticipant(name, element) {
    if (selectedParticipants.includes(name)) {
        selectedParticipants = selectedParticipants.filter(p => p !== name);
        element.classList.remove('selected');
    } else {
        selectedParticipants.push(name);
        element.classList.add('selected');
    }
}

function selectAllParticipants(e) {
    if (e) e.preventDefault();
    selectedParticipants = Array.from(people.keys());
    renderParticipantGrid();
}

function clearParticipants(e) {
    if (e) e.preventDefault();
    selectedParticipants = [];
    renderParticipantGrid();
}


function addExpense() {
    const desc = document.getElementById('expenseDesc').value.trim();
    const amount = parseFloat(document.getElementById('expenseAmount').value);
    const category = document.getElementById('expenseCategory').value;
    const payer = document.getElementById('expensePayer').value;
    
    if (!desc || isNaN(amount) || !payer || selectedParticipants.length === 0) {
        return showToast('Details & participants required!', 'warning');
    }
    
    const splitAmount = amount / selectedParticipants.length;
    
    // Update Data
    people.get(payer).balance += amount;
    selectedParticipants.forEach(p => {
        if (people.has(p)) people.get(p).balance -= splitAmount;
    });
    
    expenses.push({
        id: Date.now(),
        date: new Date().toLocaleDateString(),
        description: desc,
        amount,
        category,
        paidBy: payer,
        participants: [...selectedParticipants]
    });
    
    // Reset Form
    document.getElementById('expenseDesc').value = '';
    document.getElementById('expenseAmount').value = '';
    document.getElementById('expenseCategory').value = 'General';
    document.getElementById('expensePayer').value = '';
    selectedParticipants = [];
    renderParticipantGrid();
    
    // Refresh Views
    updateBalances();
    updateExpenses();
    updateSettlement();
    updateStats();
    renderDashboardActivity();
    saveToStorage();
    
    showToast(`Shared ₹${amount.toFixed(0)} split with ${selectedParticipants.length} friends`, 'success');
    if (amount > 500) triggerConfetti();
}

function renderDashboardActivity() {
    const container = document.getElementById('dashboardRecentActivity');
    if (!container) return;

    if (expenses.length === 0) {
        container.innerHTML = '<p class="text-muted" style="text-align: center; padding: 40px; font-size: 0.8rem;">No activity found. Start splitting!</p>';
        return;
    }

    const recent = expenses.slice(-3).reverse();
    container.innerHTML = recent.map(exp => `
        <div class="item-card" style="margin-bottom: 8px; padding: 10px 15px;">
            <div style="display: flex; align-items: center; gap: 10px;">
                <span style="font-size: 1.1rem;">${getCategoryIcon(exp.category)}</span>
                <div style="line-height: 1.2;">
                    <strong style="display: block; font-size: 0.9rem;">${exp.description}</strong>
                    <span style="font-size: 0.65rem; color: var(--text-muted); opacity: 0.8;">${exp.paidBy} paid</span>
                </div>
            </div>
            <span style="font-size: 0.95rem; font-weight: 700; color: var(--primary);">₹${exp.amount.toFixed(0)}</span>
        </div>
    `).join('') + `
        <div style="text-align: center; margin-top: 15px;">
             <p style="font-size: 0.7rem; color: var(--text-muted); display: flex; align-items: center; justify-content: center; gap: 5px;">
                <i class="fas fa-shield-halved"></i> Data Secured Locally
             </p>
        </div>
    `;
}

// Display Updates
function updateBalances() {
    const content = document.getElementById('balancesContent');
    if (people.size === 0) {
        content.innerHTML = '<p class="text-muted">No members yet. Add someone to start!</p>';
        return;
    }
    
    let html = '';
    for (const [name, person] of people) {
        const bal = person.balance;
        const status = bal > 0.01 ? 'gets back' : (bal < -0.01 ? 'owes' : 'settled');
        const colorClass = bal > 0.01 ? 'positive' : (bal < -0.01 ? 'negative' : 'text-muted');
        
        html += `
            <div class="item-card">
                <div style="display: flex; align-items: center; gap: 12px;">
                    <div class="avatar" style="background: ${person.color}">${name.charAt(0).toUpperCase()}</div>
                    <div>
                        <strong>${name}</strong>
                        <div style="font-size: 0.8rem; color: var(--text-muted)">${status}</div>
                    </div>
                </div>
                <div class="amount ${colorClass}" style="display: flex; flex-direction: column; align-items: flex-end; gap: 4px;">
                    <span>${bal > 0.01 ? '+' : ''}₹${Math.abs(bal).toFixed(2)}</span>
                    ${bal !== 0 ? `<button class="btn-notify" onclick="notifyPerson('${name}', ${bal})"><i class="fas fa-envelope"></i></button>` : ''}
                </div>
            </div>
        `;
    }
    content.innerHTML = html;
}

function getCategoryIcon(cat) {
    const icons = {
        'Food': '🍕',
        'Travel': '✈️',
        'Bills': '🏠',
        'Shopping': '🛍️',
        'Entertainment': '🎮',
        'General': '🏷️'
    };
    return icons[cat] || '📋';
}

function filterLedger() {
    const term = document.getElementById('ledgerSearch').value.toLowerCase();
    updateExpenses(term);
}

function updateExpenses(filter = '') {
    const content = document.getElementById('expensesContent');
    if (expenses.length === 0) {
        content.innerHTML = '<p class="text-muted">No recent activity found.</p>';
        return;
    }
    
    const filtered = expenses.slice().reverse().filter(exp => 
        exp.description.toLowerCase().includes(filter) || 
        exp.paidBy.toLowerCase().includes(filter) ||
        exp.category.toLowerCase().includes(filter)
    );

    if (filtered.length === 0) {
        content.innerHTML = '<p class="text-muted">No matches found.</p>';
        return;
    }

    content.innerHTML = filtered.map(exp => `
        <div class="item-card" style="align-items: flex-start; flex-direction: column; gap: 6px;">
            <div style="display: flex; justify-content: space-between; width: 100%;">
                <div style="display: flex; align-items: center; gap: 10px;">
                    <span style="font-size: 1.2rem;">${getCategoryIcon(exp.category)}</span>
                    <div>
                        <strong style="font-family: Outfit; font-size: 1rem;">${exp.description}</strong>
                        <div style="font-size: 0.7rem; color: var(--text-muted)">${exp.date}</div>
                    </div>
                </div>
                <span class="amount text-primary">₹${exp.amount.toFixed(2)}</span>
            </div>
            <div style="font-size: 0.75rem; color: var(--text-muted); padding-left: 36px;">
                <i class="fas fa-circle-user" style="font-size: 0.7rem;"></i> <b>${exp.paidBy}</b> paid • ${exp.participants.length} Split
            </div>
        </div>
    `).join('');
}

function updateSettlement() {
    const content = document.getElementById('settlementContent');
    const debtors = [];
    const creditors = [];
    
    for (const [name, p] of people) {
        if (p.balance < -0.01) debtors.push({ name, amount: Math.abs(p.balance) });
        else if (p.balance > 0.01) creditors.push({ name, amount: p.balance });
    }
    
    if (!debtors.length && !creditors.length) {
        content.innerHTML = '<div style="text-align: center; padding: 40px; color: var(--success);"><i class="fas fa-check-circle" style="font-size: 3rem; margin-bottom: 20px;"></i><p>Everyone is settled up! Zero debts.</p></div>';
        return;
    }
    
    let html = '';
    const settlements = getSettlementList(debtors, creditors);
    
    settlements.forEach(s => {
        html += `
            <div class="item-card">
                <div style="display: flex; align-items: center; gap: 15px;">
                    <div class="avatar-sm" style="background: ${people.get(s.from).color}">${s.from.charAt(0)}</div>
                    <i class="fas fa-arrow-right text-muted" style="font-size: 0.8rem;"></i>
                    <div class="avatar-sm" style="background: ${people.get(s.to).color}">${s.to.charAt(0)}</div>
                    <span><b>${s.from}</b> owes <b>${s.to}</b></span>
                </div>
                <span class="amount" style="color: var(--secondary)">₹${s.amount.toFixed(2)}</span>
            </div>
        `;
    });
    content.innerHTML = html;
}

function getSettlementList(debtors, creditors) {
    const list = [];
    const tempDebtors = JSON.parse(JSON.stringify(debtors));
    const tempCreditors = JSON.parse(JSON.stringify(creditors));
    
    tempDebtors.forEach(d => {
        tempCreditors.forEach(c => {
            if (d.amount <= 0 || c.amount <= 0) return;
            const pay = Math.min(d.amount, c.amount);
            list.push({ from: d.name, to: c.name, amount: pay });
            d.amount -= pay;
            c.amount -= pay;
        });
    });
    return list;
}

function copySettlementSummary() {
    const debtors = [];
    const creditors = [];
    for (const [name, p] of people) {
        if (p.balance < -0.01) debtors.push({ name, amount: Math.abs(p.balance) });
        else if (p.balance > 0.01) creditors.push({ name, amount: p.balance });
    }
    
    const list = getSettlementList(debtors, creditors);
    if (!list.length) return showToast('Nothing to settle!', 'warning');
    
    const text = "🚀 FairShare Settlement Summary:\n\n" + 
        list.map(s => `• ${s.from} pays ${s.to}: ₹${s.amount.toFixed(2)}`).join('\n') + 
        "\n\nSplit smarter with FairShare!";
        
    navigator.clipboard.writeText(text).then(() => {
        showToast('Summary copied to clipboard!', 'success');
    });
}

function notifyPerson(name, balance) {
    const subject = balance < 0 ? `Regarding your debt on FairShare` : `Regarding your credit on FairShare`;
    const message = balance < 0 ? 
        `Hey ${name}, just a friendly reminder that you owe ₹${Math.abs(balance).toFixed(2)} based on our latest splits on FairShare.` :
        `Hey ${name}, you're actually owed ₹${Math.abs(balance).toFixed(2)} from the group! Check out FairShare for details.`;
    
    const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    window.location.href = mailto;
    showToast(`Opening mail client for ${name}...`, 'success');
}

function updateStats() {
    const content = document.getElementById('statsContent');
    if (!expenses.length) {
        content.innerHTML = '<p class="text-muted">No data for insights yet.</p>';
        return;
    }
    
    const total = expenses.reduce((s, e) => s + e.amount, 0);
    const topCategory = getTopCategory();
    
    content.innerHTML = `
        <div class="stats-grid">
            <div class="stat-box">
                <i class="fas fa-wallet"></i>
                <span class="stat-val">₹${total.toFixed(0)}</span>
                <span class="stat-label">Total Volume</span>
            </div>
            <div class="stat-box">
                <i class="fas fa-fire"></i>
                <span class="stat-val">${topCategory.icon} ${topCategory.name}</span>
                <span class="stat-label">Top Category</span>
            </div>
        </div>
    `;
}

function getTopCategory() {
    const cats = {};
    expenses.forEach(e => cats[e.category] = (cats[e.category] || 0) + e.amount);
    let top = 'General';
    let max = 0;
    for (let c in cats) {
        if (cats[c] > max) { max = cats[c]; top = c; }
    }
    return { name: top, icon: getCategoryIcon(top) };
}

function renderChart() {
    const ctx = document.getElementById('expenseChart');
    if (!ctx || !expenses.length) return;

    const dataMap = new Map();
    expenses.forEach(e => {
        dataMap.set(e.category, (dataMap.get(e.category) || 0) + e.amount);
    });

    const categories = ['Food', 'Travel', 'Bills', 'Shopping', 'Entertainment', 'General'];
    const labels = Array.from(dataMap.keys());
    const values = Array.from(dataMap.values());

    if (expenseChart) expenseChart.destroy();

    expenseChart = new Chart(ctx, {
        type: 'polarArea',
        data: {
            labels,
            datasets: [{
                data: values,
                backgroundColor: [
                    'rgba(99, 102, 241, 0.7)', 
                    'rgba(244, 63, 94, 0.7)', 
                    'rgba(139, 92, 246, 0.7)', 
                    'rgba(16, 185, 129, 0.7)', 
                    'rgba(245, 158, 11, 0.7)',
                    'rgba(148, 163, 184, 0.7)'
                ],
                borderColor: '#fff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            scales: {
                r: {
                    angleLines: { display: false },
                    suggestedMin: 0,
                    grid: { color: 'rgba(0,0,0,0.05)' },
                    ticks: { display: false }
                }
            },
            plugins: {
                legend: { position: 'bottom', labels: { usePointStyle: true, color: getComputedStyle(document.body).getPropertyValue('--text-main') } }
            }
        }
    });
}


// Utilities
function showToast(msg, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `custom-toast ${type}`;
    const icon = type === 'success' ? 'check-circle' : 'exclamation-circle';
    toast.innerHTML = `<i class="fas fa-${icon}"></i> ${msg}`;
    
    container.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
    }, 3000);
}

function triggerConfetti() {
    confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#6366f1', '#f43f5e', '#ffffff']
    });
}

function clearData() {
    if (confirm('Erase all data? This cannot be undone.')) {
        localStorage.clear();
        location.reload();
    }
}

// Start App
init();