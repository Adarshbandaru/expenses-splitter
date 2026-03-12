// Data Structures (implementing the same logic as C++)
let people = new Map(); // Map for O(log n) lookup
let expenses = []; // Vector for dynamic storage
let selectedParticipants = []; // Array for selected participants

// Load from LocalStorage on mount
function loadFromStorage() {
    const pData = localStorage.getItem('es_people');
    if (pData) {
        const arr = JSON.parse(pData);
        people = new Map(arr);
    }
    const eData = localStorage.getItem('es_expenses');
    if (eData) {
        expenses = JSON.parse(eData);
    }
}

// Save to LocalStorage
function saveToStorage() {
    localStorage.setItem('es_people', JSON.stringify(Array.from(people.entries())));
    localStorage.setItem('es_expenses', JSON.stringify(expenses));
}

// Add Person Function
function addPerson() {
    const name = document.getElementById('personName').value.trim();
    if (!name) {
        alert('Please enter a person name');
        return;
    }

    if (people.has(name)) {
        alert('Person already exists!');
        return;
    }

    // Map insertion - O(log n)
    people.set(name, { name: name, balance: 0.0 });
    document.getElementById('personName').value = '';
    
    updatePersonDropdowns();
    updateBalances();
    saveToStorage();
    
    // Create a temporary toast for feedback
    showToast(`Added: ${name}`);
}

// Update dropdown menus
function updatePersonDropdowns() {
    const payerSelect = document.getElementById('expensePayer');
    const participantSelect = document.getElementById('participantSelect');
    
    payerSelect.innerHTML = '<option value="">Select person</option>';
    participantSelect.innerHTML = '<option value="">Select participant</option><option value="ALL">--- SELECT ALL ---</option>';
    
    // Map traversal - O(n)
    for (const [name, person] of people) {
        payerSelect.innerHTML += `<option value="${name}">${name}</option>`;
        participantSelect.innerHTML += `<option value="${name}">${name}</option>`;
    }
}

// Add participant to expense
function addParticipant() {
    const select = document.getElementById('participantSelect');
    const participant = select.value;
    
    if (!participant) {
        alert('Please select a participant');
        return;
    }

    if (participant === 'ALL') {
        selectedParticipants = Array.from(people.keys());
        updateParticipantsDisplay();
        select.value = '';
        return;
    }
    
    if (selectedParticipants.includes(participant)) {
        alert('Participant already added');
        return;
    }
    
    selectedParticipants.push(participant);
    updateParticipantsDisplay();
    select.value = '';
}

// Update participants display
function updateParticipantsDisplay() {
    const container = document.getElementById('participantsContainer');
    container.innerHTML = '';
    
    selectedParticipants.forEach((participant, index) => {
        const chip = document.createElement('div');
        chip.className = 'participant-chip';
        chip.innerHTML = `
            ${participant}
            <button class="remove-participant" onclick="removeParticipant(${index})">×</button>
        `;
        container.appendChild(chip);
    });
}

// Remove participant
function removeParticipant(index) {
    selectedParticipants.splice(index, 1);
    updateParticipantsDisplay();
}

// Add Expense Function
function addExpense() {
    const desc = document.getElementById('expenseDesc').value.trim();
    const amount = parseFloat(document.getElementById('expenseAmount').value);
    const payer = document.getElementById('expensePayer').value;
    
    if (!desc || !amount || !payer || selectedParticipants.length === 0) {
        alert('Please fill all fields and add at least one participant');
        return;
    }
    
    if (!people.has(payer)) {
        alert('Payer not found!');
        return;
    }
    
    // Calculate split amount
    const splitAmount = amount / selectedParticipants.length;
    
    // Update balances (same logic as C++)
    people.get(payer).balance += amount; // Payer gets credited
    
    for (const participant of selectedParticipants) {
        if (people.has(participant)) {
            people.get(participant).balance -= splitAmount; // Everyone pays their share
        }
    }
    
    // Store expense in vector
    expenses.push({
        id: Date.now(),
        date: new Date().toLocaleDateString(),
        description: desc,
        amount: amount,
        paidBy: payer,
        participants: [...selectedParticipants]
    });
    
    // Clear form
    document.getElementById('expenseDesc').value = '';
    document.getElementById('expenseAmount').value = '';
    document.getElementById('expensePayer').value = '';
    selectedParticipants = [];
    updateParticipantsDisplay();
    
    // Update displays and save
    updateBalances();
    updateExpenses();
    updateSettlement();
    updateStats();
    saveToStorage();
    
    showToast(`Expense Added! Split: ₹${splitAmount.toFixed(2)} each`);
}

// Clear all data
function clearData() {
    if(confirm('Are you sure you want to clear all data? This cannot be undone.')) {
        localStorage.removeItem('es_people');
        localStorage.removeItem('es_expenses');
        people.clear();
        expenses = [];
        selectedParticipants = [];
        init();
        showToast('All data cleared');
    }
}

// Display Toast Notification
function showToast(msg) {
    const t = document.createElement('div');
    t.className = 'toast show';
    t.innerText = msg;
    document.body.appendChild(t);
    setTimeout(() => {
        t.remove();
    }, 3000);
}

// Update balances display
function updateBalances() {
    const content = document.getElementById('balancesContent');
    
    if (people.size === 0) {
        content.innerHTML = `
            <div class="empty-state">
                <div style="font-size: 3em; margin-bottom: 20px;">💳</div>
                <p>No people added yet. Add some people to get started!</p>
            </div>
        `;
        return;
    }
    
    let html = '';
    // Map traversal - O(n)
    for (const [name, person] of people) {
        const balance = person.balance;
        let cardClass = 'balance-zero';
        let amountClass = 'zero';
        let status = 'settled';
        let amountDisplay = `₹0.00`;
        
        if (balance > 0.01) {
            cardClass = 'balance-positive';
            amountClass = 'positive';
            status = 'gets back';
            amountDisplay = `+₹${Math.abs(balance).toFixed(2)}`;
        } else if (balance < -0.01) {
            cardClass = 'balance-negative';
            amountClass = 'negative';
            status = 'owes';
            amountDisplay = `-₹${Math.abs(balance).toFixed(2)}`;
        }
        
        html += `
            <div class="balance-card ${cardClass}">
                <div class="balance-info">
                    <strong>${name}</strong>
                    <div class="balance-status">${status}</div>
                </div>
                <div class="balance-amount ${amountClass}">
                    ${amountDisplay}
                </div>
            </div>
        `;
    }
    
    content.innerHTML = html;
}

// Update expenses display
function updateExpenses() {
    const content = document.getElementById('expensesContent');
    
    if (expenses.length === 0) {
        content.innerHTML = `
            <div class="empty-state">
                <div style="font-size: 3em; margin-bottom: 20px;">📋</div>
                <p>No expenses recorded yet. Add an expense to see it here!</p>
            </div>
        `;
        return;
    }
    
    // Sort expenses latest first
    const sortedExpenses = [...expenses].reverse();
    
    let html = '';
    // Vector traversal - O(n)
    for (let i = 0; i < sortedExpenses.length; i++) {
        const exp = sortedExpenses[i];
        html += `
            <div class="expense-card">
                <div class="expense-header">
                    <div class="expense-title">
                        <h3>${exp.description}</h3>
                        <span class="expense-date">${exp.date || ''}</span>
                    </div>
                    <div class="expense-amount">₹${exp.amount.toFixed(2)}</div>
                </div>
                <div class="expense-details">
                    Paid by: <strong class="payer-badge">${exp.paidBy}</strong>
                </div>
                <div class="expense-participants">
                    Shared with: <span>${exp.participants.join(', ')}</span>
                </div>
            </div>
        `;
    }
    
    content.innerHTML = html;
}

// Update settlement display
function updateSettlement() {
    const content = document.getElementById('settlementContent');
    
    // Simple settlement algorithm (same as C++)
    const debtors = [];
    const creditors = [];
    
    for (const [name, person] of people) {
        if (person.balance < -0.01) {
            debtors.push({ name: name, amount: Math.abs(person.balance) });
        } else if (person.balance > 0.01) {
            creditors.push({ name: name, amount: person.balance });
        }
    }
    
    if (debtors.length === 0 && creditors.length === 0) {
        content.innerHTML = `
            <div class="empty-state">
                <div style="font-size: 3em; margin-bottom: 20px;">🤝</div>
                <p>All settled up! No payments needed.</p>
            </div>
        `;
        return;
    }
    
    let html = '';
    
    // Generate transactions
    for (const debtor of debtors) {
        for (const creditor of creditors) {
            if(debtor.amount < 0.01 || creditor.amount < 0.01) continue;
            
            const amount = Math.min(debtor.amount, creditor.amount);
            if (amount > 0.01) {
                html += `
                    <div class="settlement-card">
                        <div class="settler from">${debtor.name}</div>
                        <div class="settlement-arrow"><i class="fas fa-arrow-right"></i> owes</div>
                        <div class="settler to">${creditor.name}</div>
                        <div class="settlement-amount">
                            ₹${amount.toFixed(2)}
                        </div>
                    </div>
                `;
                debtor.amount -= amount;
                creditor.amount -= amount;
            }
        }
    }
    
    content.innerHTML = html || `
        <div class="empty-state">
            <div style="font-size: 3em; margin-bottom: 20px;">🤝</div>
            <p>No settlements needed yet. Add some expenses first!</p>
        </div>
    `;
}

// Update statistics
function updateStats() {
    const content = document.getElementById('statsContent');
    
    if (expenses.length === 0) {
        content.innerHTML = `
            <div class="empty-state">
                <div style="font-size: 3em; margin-bottom: 20px;">📊</div>
                <p>No statistics available yet. Add some expenses to see stats!</p>
            </div>
        `;
        return;
    }
    
    // Calculate statistics using array methods (similar to STL algorithms)
    const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const averageExpense = totalExpenses / expenses.length;
    
    // Find highest spender
    const personExpenses = new Map();
    for (const exp of expenses) {
        personExpenses.set(exp.paidBy, (personExpenses.get(exp.paidBy) || 0) + exp.amount);
    }
    
    let maxSpender = 'None';
    let maxAmount = 0;
    for (const [name, amount] of personExpenses) {
        if (amount > maxAmount) {
            maxAmount = amount;
            maxSpender = name;
        }
    }
    
    content.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card primary-stat">
                <div class="stat-icon">💰</div>
                <div class="stat-number">₹${totalExpenses.toFixed(2)}</div>
                <div class="stat-label">Total Expenses</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">🧾</div>
                <div class="stat-number">${expenses.length}</div>
                <div class="stat-label">Number of Expenses</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">📈</div>
                <div class="stat-number">₹${averageExpense.toFixed(2)}</div>
                <div class="stat-label">Average Expense</div>
            </div>
            <div class="stat-card highlight">
                <div class="stat-icon">👑</div>
                <div class="stat-number">${maxSpender}</div>
                <div class="stat-label">Top Payer (₹${maxAmount.toFixed(2)})</div>
            </div>
        </div>
    `;
}

// Tab switching
function showTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Show selected tab
    document.getElementById(tabName).classList.add('active');
    if (event) {
        event.target.classList.add('active');
    }
}

// Initialize the application
function init() {
    loadFromStorage();
    updatePersonDropdowns();
    updateBalances();
    updateExpenses();
    updateSettlement();
    updateStats();
    
    // Optional shortcut to add participants on enter press
    document.getElementById('personName')?.addEventListener('keypress', function (e) {
        if (e.key === 'Enter') addPerson();
    });
}

// Start the application
init();