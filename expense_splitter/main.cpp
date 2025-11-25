#include <iostream>
#include <vector>
#include <map>
#include <string>
#include <iomanip>
#include <cmath>

using namespace std;

// Person structure
struct Person {
    string name;
    double balance;
    Person(string n = "", double b = 0.0) : name(n), balance(b) {}
};

// Expense structure
struct Expense {
    string description;
    double amount;
    string paidBy;
    vector<string> participants;
};

class ExpenseSplitter {
private:
    map<string, Person> people;    // Map for O(log n) lookup
    vector<Expense> expenses;      // Vector for dynamic storage
    
public:
    // Add person - Map insertion
    void addPerson(const string& name) {
        if (people.find(name) == people.end()) {
            people[name] = Person(name, 0.0);
            cout << "Added: " << name << endl;
        } else {
            cout << "Person already exists!" << endl;
        }
    }
    
    // Add expense - Vector insertion + Map updates
    void addExpense(const string& desc, double amount, const string& payer, 
                   const vector<string>& participants) {
        
        // Validate payer exists
        if (people.find(payer) == people.end()) {
            cout << "Payer not found!" << endl;
            return;
        }
        
        // Split amount equally
        double splitAmount = amount / participants.size();
        
        // Update balances
        people[payer].balance += amount;  // Payer gets credited
        
        for (const string& person : participants) {
            if (people.find(person) != people.end()) {
                people[person].balance -= splitAmount;  // Everyone pays their share
            }
        }
        
        // Store expense
        Expense exp = {desc, amount, payer, participants};
        expenses.push_back(exp);
        
        cout << "Expense added: " << desc << " ($" << amount << ")" << endl;
        cout << "Split: $" << fixed << setprecision(2) << splitAmount << " each" << endl;
    }
    
    // Display balances - Map traversal
    void showBalances() {
        cout << "\n=== BALANCES ===" << endl;
        for (const auto& p : people) {
            cout << p.first << ": $" << fixed << setprecision(2) << p.second.balance;
            if (p.second.balance > 0) cout << " (gets back)";
            else if (p.second.balance < 0) cout << " (owes)";
            cout << endl;
        }
    }
    
    // Show expense history - Vector traversal
    void showExpenses() {
        cout << "\n=== EXPENSES ===" << endl;
        if (expenses.empty()) {
            cout << "No expenses recorded." << endl;
            return;
        }
        
        for (size_t i = 0; i < expenses.size(); i++) {
            cout << i+1 << ". " << expenses[i].description 
                 << " - $" << expenses[i].amount 
                 << " (paid by " << expenses[i].paidBy << ")" << endl;
        }
    }
    
    // Simple settlement - shows who owes whom
    void settleUp() {
        cout << "\n=== SETTLEMENT ===" << endl;
        
        // Find who owes money and who should receive
        vector<pair<string, double>> debtors, creditors;
        
        for (const auto& p : people) {
            if (p.second.balance < -0.01) {
                debtors.push_back(make_pair(p.first, fabs(p.second.balance)));
            } else if (p.second.balance > 0.01) {
                creditors.push_back(make_pair(p.first, p.second.balance));
            }
        }
        
        if (debtors.empty() && creditors.empty()) {
            cout << "All settled up!" << endl;
            return;
        }
        
        // Simple settlement logic
        for (const auto& debtor : debtors) {
            for (const auto& creditor : creditors) {
                double amount = min(debtor.second, creditor.second);
                if (amount > 0.01) {
                    cout << debtor.first << " pays " << creditor.first 
                         << " $" << fixed << setprecision(2) << amount << endl;
                }
            }
        }
    }
    
    // Statistics using STL algorithms
    void getStats() {
        cout << "\n=== STATISTICS ===" << endl;
        
        if (expenses.empty()) {
            cout << "No data available." << endl;
            return;
        }
        
        double total = 0;
        for (const auto& exp : expenses) {
            total += exp.amount;
        }
        
        cout << "Total expenses: $" << fixed << setprecision(2) << total << endl;
        cout << "Number of expenses: " << expenses.size() << endl;
        cout << "Average expense: $" << total / expenses.size() << endl;
    }
};

int main() {
    ExpenseSplitter app;
    int choice;
    
    cout << "=== EXPENSE SPLITTER ===" << endl;
    cout << "DSA Features: Maps, Vectors, STL Algorithms" << endl;
    
    while (true) {
        cout << "\n1. Add Person" << endl;
        cout << "2. Add Expense" << endl;
        cout << "3. Show Balances" << endl;
        cout << "4. Show Expenses" << endl;
        cout << "5. Settle Up" << endl;
        cout << "6. Statistics" << endl;
        cout << "7. Exit" << endl;
        cout << "Choice: ";
        cin >> choice;
        
        switch (choice) {
            case 1: {
                string name;
                cout << "Enter name: ";
                cin >> name;
                app.addPerson(name);
                break;
            }
            case 2: {
                string desc, payer;
                double amount;
                int count;
                
                cout << "Description: ";
                cin.ignore();
                getline(cin, desc);
                
                cout << "Amount: $";
                cin >> amount;
                
                cout << "Paid by: ";
                cin >> payer;
                
                cout << "Number of people: ";
                cin >> count;
                
                vector<string> participants(count);
                for (int i = 0; i < count; i++) {
                    cout << "Person " << i+1 << ": ";
                    cin >> participants[i];
                }
                
                app.addExpense(desc, amount, payer, participants);
                break;
            }
            case 3:
                app.showBalances();
                break;
            case 4:
                app.showExpenses();
                break;
            case 5:
                app.settleUp();
                break;
            case 6:
                app.getStats();
                break;
            case 7:
                cout << "Thanks for using Expense Splitter!" << endl;
                return 0;
            default:
                cout << "Invalid choice!" << endl;
        }
    }
    
    return 0;
}