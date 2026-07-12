/* ============================================================
   CashPilot — Data Seed
   Pre-loads real financial data into localStorage so that the
   dashboard, reports, and all pages show real content from the
   Kime Family budget on the very first visit.
   ============================================================ */

import { generateId } from './id.js';
import { loadData, saveData } from './storage.js';

/**
 * Build the complete seed dataset.
 * Called fresh each time so every expense/goal gets a unique ID.
 * @returns {object} Full CashPilot data object
 */
function buildSeedData() {
  // ── Current month key ────────────────────────────────────
  const currentMonth = '2026-06';

  // ── Income ───────────────────────────────────────────────
  // Default salary matching the Ideal Budget of €2,072.00
  const income = {
    salary: 2072,
    sideIncome: 0,
    targetSalary: 2072
  };

  // ── Expenses (June 2026) ─────────────────────────────────
  const expenses = [
    // Tier 1 — Essentials
    { id: generateId(), name: 'Rent & Utilities',            amount: 730, category: 'housing',       tier: 1, month: currentMonth, isActive: true },
    { id: generateId(), name: 'Groceries',                   amount: 350, category: 'groceries',     tier: 1, month: currentMonth, isActive: true },
    { id: generateId(), name: 'Transport',                   amount: 60,  category: 'transport',     tier: 1, month: currentMonth, isActive: true },
    { id: generateId(), name: 'Phone & Internet',            amount: 16,  category: 'utilities',     tier: 1, month: currentMonth, isActive: true },
    { id: generateId(), name: 'Health Insurance',            amount: 30,  category: 'insurance',     tier: 1, month: currentMonth, isActive: true },

    // Tier 2 — Obligations
    { id: generateId(), name: 'Tithe',                       amount: 180, category: 'contributions', tier: 2, month: currentMonth, isActive: true },
    { id: generateId(), name: 'DL (Debt/Loan)',              amount: 120, category: 'debt',          tier: 2, month: currentMonth, isActive: true },

    // Tier 4 — Lifestyle
    { id: generateId(), name: 'Gym for wife',                amount: 40,  category: 'personal',      tier: 4, month: currentMonth, isActive: true },
    { id: generateId(), name: 'Entertainment',               amount: 20,  category: 'entertainment', tier: 4, month: currentMonth, isActive: true },
    { id: generateId(), name: 'Clothes, beauty, hobbies',    amount: 50,  category: 'shopping',      tier: 4, month: currentMonth, isActive: true },
    { id: generateId(), name: 'Dining out',                  amount: 50,  category: 'dining',        tier: 4, month: currentMonth, isActive: true },
    { id: generateId(), name: 'Couple time / surprises',     amount: 50,  category: 'personal',      tier: 4, month: currentMonth, isActive: true },
    { id: generateId(), name: 'Flexible buffer',             amount: 100, category: 'other',         tier: 4, month: currentMonth, isActive: true }
  ];

  // ── Goals / Savings (Tier 3) ─────────────────────────────
  const goals = [
    { id: generateId(), name: 'Emergency Fund',              monthlyAllocation: 100, targetAmount: 6000, currentAmount: 400,  icon: '🛡️', color: '#2ec4a0' },
    { id: generateId(), name: 'Baby Preparation',            monthlyAllocation: 100, targetAmount: 3000, currentAmount: 300,  icon: '👶',  color: '#e890d0' },
    { id: generateId(), name: 'Career Development',          monthlyAllocation: 50,  targetAmount: 2000, currentAmount: 150,  icon: '🎓',  color: '#e8913a' },
    { id: generateId(), name: 'Debt Repayment / Investments', monthlyAllocation: 100, targetAmount: 5000, currentAmount: 500, icon: '📈',  color: '#5b8def' },
    { id: generateId(), name: 'Travel savings',              monthlyAllocation: 200, targetAmount: 2400, currentAmount: 600,  icon: '✈️',  color: '#3db8e8' }
  ];

  // ── History (13 Months: May 2025 – May 2026) ──────────────
  const history = [
  {
    "monthKey": "2025-05",
    "healthScore": 72,
    "totalIncome": 2072.0,
    "totalExpenses": 1776.0,
    "savings": 600.0
  },
  {
    "monthKey": "2025-06",
    "healthScore": 71,
    "totalIncome": 2072.0,
    "totalExpenses": 1822.0,
    "savings": 600.0
  },
  {
    "monthKey": "2025-07",
    "healthScore": 80,
    "totalIncome": 2072.0,
    "totalExpenses": 1444.0,
    "savings": 600.0
  },
  {
    "monthKey": "2025-08",
    "healthScore": 66,
    "totalIncome": 2072.0,
    "totalExpenses": 3042.9,
    "savings": 600.0
  },
  {
    "monthKey": "2025-09",
    "healthScore": 81,
    "totalIncome": 2072.0,
    "totalExpenses": 1416.0,
    "savings": 600.0
  },
  {
    "monthKey": "2025-10",
    "healthScore": 81,
    "totalIncome": 2072.0,
    "totalExpenses": 1466.0,
    "savings": 550.0
  },
  {
    "monthKey": "2025-11",
    "healthScore": 77,
    "totalIncome": 2072.0,
    "totalExpenses": 1576.0,
    "savings": 550.0
  },
  {
    "monthKey": "2025-12",
    "healthScore": 61,
    "totalIncome": 2072.0,
    "totalExpenses": 2376.0,
    "savings": 350.0
  },
  {
    "monthKey": "2026-01",
    "healthScore": 70,
    "totalIncome": 2072.0,
    "totalExpenses": 1936.5,
    "savings": 550.0
  },
  {
    "monthKey": "2026-02",
    "healthScore": 74,
    "totalIncome": 2072.0,
    "totalExpenses": 1719.0,
    "savings": 550.0
  },
  {
    "monthKey": "2026-03",
    "healthScore": 71,
    "totalIncome": 2072.0,
    "totalExpenses": 1879.0,
    "savings": 550.0
  },
  {
    "monthKey": "2026-04",
    "healthScore": 66,
    "totalIncome": 2072.0,
    "totalExpenses": 3846.0,
    "savings": 550.0
  },
  {
    "monthKey": "2026-05",
    "healthScore": 73,
    "totalIncome": 2072.0,
    "totalExpenses": 1796.0,
    "savings": 550.0
  }
];

  // ── Transactions ─────────────────────────────────────────
  const transactions = [
  {
    "id": "tx-seed-1",
    "description": "Rent & Utilities",
    "amount": 660.0,
    "category": "housing",
    "date": "2025-05-01",
    "type": "expense"
  },
  {
    "id": "tx-seed-2",
    "description": "Groceries",
    "amount": 300.0,
    "category": "groceries",
    "date": "2025-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-3",
    "description": "Tithe",
    "amount": 150.0,
    "category": "contributions",
    "date": "2025-05-10",
    "type": "expense"
  },
  {
    "id": "tx-seed-4",
    "description": "Transport",
    "amount": 60.0,
    "category": "transport",
    "date": "2025-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-5",
    "description": "Phone & Internet",
    "amount": 32.0,
    "category": "utilities",
    "date": "2025-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-6",
    "description": "Health Insurance",
    "amount": 30.0,
    "category": "insurance",
    "date": "2025-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-7",
    "description": "Gym for wife",
    "amount": 40.0,
    "category": "personal",
    "date": "2025-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-8",
    "description": "Entertainment",
    "amount": 20.0,
    "category": "entertainment",
    "date": "2025-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-9",
    "description": "Clothes, beauty, hobbies",
    "amount": 80.0,
    "category": "shopping",
    "date": "2025-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-10",
    "description": "Dining out",
    "amount": 50.0,
    "category": "dining",
    "date": "2025-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-11",
    "description": "Couple time / surprises",
    "amount": 50.0,
    "category": "personal",
    "date": "2025-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-12",
    "description": "Flexible buffer",
    "amount": 100.0,
    "category": "other",
    "date": "2025-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-13",
    "description": "Savings - Travel savings",
    "amount": 200.0,
    "category": "travel",
    "date": "2025-05-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-14",
    "description": "Savings - Emergency Fund",
    "amount": 100.0,
    "category": "emergency",
    "date": "2025-05-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-15",
    "description": "Savings - Baby Preparation",
    "amount": 100.0,
    "category": "baby",
    "date": "2025-05-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-16",
    "description": "Savings - Career Development",
    "amount": 50.0,
    "category": "education",
    "date": "2025-05-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-17",
    "description": "Savings - Debt Repayment / Investments",
    "amount": 150.0,
    "category": "investment",
    "date": "2025-05-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-18",
    "description": "Tallinn Trip - Flight Tickets",
    "amount": 20.0,
    "category": "other",
    "date": "2025-05-12",
    "type": "expense"
  },
  {
    "id": "tx-seed-19",
    "description": "Tallinn Trip - Apartment Rent",
    "amount": 64.0,
    "category": "other",
    "date": "2025-05-13",
    "type": "expense"
  },
  {
    "id": "tx-seed-20",
    "description": "Tallinn Trip - Food & Transport",
    "amount": 120.0,
    "category": "other",
    "date": "2025-05-14",
    "type": "expense"
  },
  {
    "id": "tx-seed-21",
    "description": "Rent & Utilities",
    "amount": 660.0,
    "category": "housing",
    "date": "2025-06-01",
    "type": "expense"
  },
  {
    "id": "tx-seed-22",
    "description": "Groceries",
    "amount": 300.0,
    "category": "groceries",
    "date": "2025-06-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-23",
    "description": "Tithe",
    "amount": 150.0,
    "category": "contributions",
    "date": "2025-06-10",
    "type": "expense"
  },
  {
    "id": "tx-seed-24",
    "description": "Transport",
    "amount": 60.0,
    "category": "transport",
    "date": "2025-06-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-25",
    "description": "Phone & Internet",
    "amount": 32.0,
    "category": "utilities",
    "date": "2025-06-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-26",
    "description": "Health Insurance",
    "amount": 30.0,
    "category": "insurance",
    "date": "2025-06-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-27",
    "description": "Gym for wife",
    "amount": 40.0,
    "category": "personal",
    "date": "2025-06-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-28",
    "description": "Entertainment",
    "amount": 20.0,
    "category": "entertainment",
    "date": "2025-06-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-29",
    "description": "Clothes, beauty, hobbies",
    "amount": 80.0,
    "category": "shopping",
    "date": "2025-06-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-30",
    "description": "Dining out",
    "amount": 50.0,
    "category": "dining",
    "date": "2025-06-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-31",
    "description": "Couple time / surprises",
    "amount": 50.0,
    "category": "personal",
    "date": "2025-06-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-32",
    "description": "Flexible buffer",
    "amount": 100.0,
    "category": "other",
    "date": "2025-06-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-33",
    "description": "Savings - Travel savings",
    "amount": 200.0,
    "category": "travel",
    "date": "2025-06-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-34",
    "description": "Savings - Emergency Fund",
    "amount": 100.0,
    "category": "emergency",
    "date": "2025-06-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-35",
    "description": "Savings - Baby Preparation",
    "amount": 100.0,
    "category": "baby",
    "date": "2025-06-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-36",
    "description": "Savings - Career Development",
    "amount": 50.0,
    "category": "education",
    "date": "2025-06-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-37",
    "description": "Savings - Debt Repayment / Investments",
    "amount": 150.0,
    "category": "investment",
    "date": "2025-06-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-38",
    "description": "Tallinn Trip - Hospital",
    "amount": 100.0,
    "category": "other",
    "date": "2025-06-12",
    "type": "expense"
  },
  {
    "id": "tx-seed-39",
    "description": "Tallinn Trip - Residence permit cards",
    "amount": 150.0,
    "category": "other",
    "date": "2025-06-13",
    "type": "expense"
  },
  {
    "id": "tx-seed-40",
    "description": "Rent & Utilities",
    "amount": 532.0,
    "category": "housing",
    "date": "2025-07-01",
    "type": "expense"
  },
  {
    "id": "tx-seed-41",
    "description": "Groceries",
    "amount": 300.0,
    "category": "groceries",
    "date": "2025-07-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-42",
    "description": "Tithe",
    "amount": 150.0,
    "category": "contributions",
    "date": "2025-07-10",
    "type": "expense"
  },
  {
    "id": "tx-seed-43",
    "description": "Transport",
    "amount": 60.0,
    "category": "transport",
    "date": "2025-07-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-44",
    "description": "Phone & Internet",
    "amount": 32.0,
    "category": "utilities",
    "date": "2025-07-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-45",
    "description": "Health Insurance",
    "amount": 30.0,
    "category": "insurance",
    "date": "2025-07-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-46",
    "description": "Gym for wife",
    "amount": 40.0,
    "category": "personal",
    "date": "2025-07-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-47",
    "description": "Entertainment",
    "amount": 20.0,
    "category": "entertainment",
    "date": "2025-07-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-48",
    "description": "Clothes, beauty, hobbies",
    "amount": 80.0,
    "category": "shopping",
    "date": "2025-07-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-49",
    "description": "Dining out",
    "amount": 50.0,
    "category": "dining",
    "date": "2025-07-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-50",
    "description": "Couple time / surprises",
    "amount": 50.0,
    "category": "personal",
    "date": "2025-07-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-51",
    "description": "Flexible buffer",
    "amount": 100.0,
    "category": "other",
    "date": "2025-07-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-52",
    "description": "Savings - Travel savings",
    "amount": 200.0,
    "category": "travel",
    "date": "2025-07-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-53",
    "description": "Savings - Emergency Fund",
    "amount": 100.0,
    "category": "emergency",
    "date": "2025-07-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-54",
    "description": "Savings - Baby Preparation",
    "amount": 100.0,
    "category": "baby",
    "date": "2025-07-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-55",
    "description": "Savings - Career Development",
    "amount": 50.0,
    "category": "education",
    "date": "2025-07-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-56",
    "description": "Savings - Debt Repayment / Investments",
    "amount": 150.0,
    "category": "investment",
    "date": "2025-07-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-57",
    "description": "Rent & Utilities",
    "amount": 569.0,
    "category": "housing",
    "date": "2025-08-01",
    "type": "expense"
  },
  {
    "id": "tx-seed-58",
    "description": "Groceries",
    "amount": 100.0,
    "category": "groceries",
    "date": "2025-08-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-59",
    "description": "Tithe",
    "amount": 199.0,
    "category": "contributions",
    "date": "2025-08-10",
    "type": "expense"
  },
  {
    "id": "tx-seed-60",
    "description": "Transport",
    "amount": 15.0,
    "category": "transport",
    "date": "2025-08-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-61",
    "description": "Phone & Internet",
    "amount": 16.0,
    "category": "utilities",
    "date": "2025-08-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-62",
    "description": "Health Insurance",
    "amount": 30.0,
    "category": "insurance",
    "date": "2025-08-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-63",
    "description": "Gym for wife",
    "amount": 40.0,
    "category": "personal",
    "date": "2025-08-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-64",
    "description": "Entertainment",
    "amount": 20.0,
    "category": "entertainment",
    "date": "2025-08-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-65",
    "description": "Clothes, beauty, hobbies",
    "amount": 30.0,
    "category": "shopping",
    "date": "2025-08-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-66",
    "description": "Dining out",
    "amount": 50.0,
    "category": "dining",
    "date": "2025-08-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-67",
    "description": "Couple time / surprises",
    "amount": 50.0,
    "category": "personal",
    "date": "2025-08-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-68",
    "description": "Flexible buffer",
    "amount": 100.0,
    "category": "other",
    "date": "2025-08-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-69",
    "description": "Savings - Travel savings",
    "amount": 200.0,
    "category": "travel",
    "date": "2025-08-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-70",
    "description": "Savings - Emergency Fund",
    "amount": 100.0,
    "category": "emergency",
    "date": "2025-08-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-71",
    "description": "Savings - Baby Preparation",
    "amount": 100.0,
    "category": "baby",
    "date": "2025-08-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-72",
    "description": "Savings - Career Development",
    "amount": 50.0,
    "category": "education",
    "date": "2025-08-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-73",
    "description": "Savings - Debt Repayment / Investments",
    "amount": 150.0,
    "category": "investment",
    "date": "2025-08-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-74",
    "description": "Belgium & Italy Trip - Transport",
    "amount": 400.0,
    "category": "other",
    "date": "2025-08-12",
    "type": "expense"
  },
  {
    "id": "tx-seed-75",
    "description": "Belgium & Italy Trip - Food",
    "amount": 300.0,
    "category": "other",
    "date": "2025-08-13",
    "type": "expense"
  },
  {
    "id": "tx-seed-76",
    "description": "Belgium & Italy Trip - Housing",
    "amount": 649.0,
    "category": "other",
    "date": "2025-08-14",
    "type": "expense"
  },
  {
    "id": "tx-seed-77",
    "description": "Belgium & Italy Trip - Flights",
    "amount": 374.9,
    "category": "other",
    "date": "2025-08-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-78",
    "description": "Belgium & Italy Trip - Buffer Zone",
    "amount": 100.0,
    "category": "other",
    "date": "2025-08-16",
    "type": "expense"
  },
  {
    "id": "tx-seed-79",
    "description": "Rent & Utilities",
    "amount": 570.0,
    "category": "housing",
    "date": "2025-09-01",
    "type": "expense"
  },
  {
    "id": "tx-seed-80",
    "description": "Groceries",
    "amount": 250.0,
    "category": "groceries",
    "date": "2025-09-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-81",
    "description": "Tithe",
    "amount": 180.0,
    "category": "contributions",
    "date": "2025-09-10",
    "type": "expense"
  },
  {
    "id": "tx-seed-82",
    "description": "Transport",
    "amount": 60.0,
    "category": "transport",
    "date": "2025-09-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-83",
    "description": "Phone & Internet",
    "amount": 16.0,
    "category": "utilities",
    "date": "2025-09-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-84",
    "description": "Health Insurance",
    "amount": 30.0,
    "category": "insurance",
    "date": "2025-09-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-85",
    "description": "Gym for wife",
    "amount": 40.0,
    "category": "personal",
    "date": "2025-09-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-86",
    "description": "Entertainment",
    "amount": 20.0,
    "category": "entertainment",
    "date": "2025-09-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-87",
    "description": "Clothes, beauty, hobbies",
    "amount": 50.0,
    "category": "shopping",
    "date": "2025-09-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-88",
    "description": "Dining out",
    "amount": 50.0,
    "category": "dining",
    "date": "2025-09-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-89",
    "description": "Couple time / surprises",
    "amount": 50.0,
    "category": "personal",
    "date": "2025-09-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-90",
    "description": "Flexible buffer",
    "amount": 100.0,
    "category": "other",
    "date": "2025-09-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-91",
    "description": "Savings - Travel savings",
    "amount": 200.0,
    "category": "travel",
    "date": "2025-09-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-92",
    "description": "Savings - Emergency Fund",
    "amount": 100.0,
    "category": "emergency",
    "date": "2025-09-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-93",
    "description": "Savings - Baby Preparation",
    "amount": 100.0,
    "category": "baby",
    "date": "2025-09-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-94",
    "description": "Savings - Career Development",
    "amount": 50.0,
    "category": "education",
    "date": "2025-09-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-95",
    "description": "Savings - Debt Repayment / Investments",
    "amount": 150.0,
    "category": "investment",
    "date": "2025-09-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-96",
    "description": "Rent & Utilities",
    "amount": 570.0,
    "category": "housing",
    "date": "2025-10-01",
    "type": "expense"
  },
  {
    "id": "tx-seed-97",
    "description": "Groceries",
    "amount": 300.0,
    "category": "groceries",
    "date": "2025-10-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-98",
    "description": "Tithe",
    "amount": 180.0,
    "category": "contributions",
    "date": "2025-10-10",
    "type": "expense"
  },
  {
    "id": "tx-seed-99",
    "description": "Transport",
    "amount": 60.0,
    "category": "transport",
    "date": "2025-10-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-100",
    "description": "Phone & Internet",
    "amount": 16.0,
    "category": "utilities",
    "date": "2025-10-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-101",
    "description": "Health Insurance",
    "amount": 30.0,
    "category": "insurance",
    "date": "2025-10-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-102",
    "description": "Gym for wife",
    "amount": 40.0,
    "category": "personal",
    "date": "2025-10-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-103",
    "description": "Entertainment",
    "amount": 20.0,
    "category": "entertainment",
    "date": "2025-10-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-104",
    "description": "Clothes, beauty, hobbies",
    "amount": 50.0,
    "category": "shopping",
    "date": "2025-10-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-105",
    "description": "Dining out",
    "amount": 50.0,
    "category": "dining",
    "date": "2025-10-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-106",
    "description": "Couple time / surprises",
    "amount": 50.0,
    "category": "personal",
    "date": "2025-10-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-107",
    "description": "Flexible buffer",
    "amount": 100.0,
    "category": "other",
    "date": "2025-10-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-108",
    "description": "Savings - Travel savings",
    "amount": 200.0,
    "category": "travel",
    "date": "2025-10-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-109",
    "description": "Savings - Emergency Fund",
    "amount": 100.0,
    "category": "emergency",
    "date": "2025-10-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-110",
    "description": "Savings - Baby Preparation",
    "amount": 100.0,
    "category": "baby",
    "date": "2025-10-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-111",
    "description": "Savings - Career Development",
    "amount": 50.0,
    "category": "education",
    "date": "2025-10-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-112",
    "description": "Savings - Debt Repayment / Investments",
    "amount": 100.0,
    "category": "investment",
    "date": "2025-10-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-113",
    "description": "Rent & Utilities",
    "amount": 630.0,
    "category": "housing",
    "date": "2025-11-01",
    "type": "expense"
  },
  {
    "id": "tx-seed-114",
    "description": "Groceries",
    "amount": 300.0,
    "category": "groceries",
    "date": "2025-11-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-115",
    "description": "Tithe",
    "amount": 180.0,
    "category": "contributions",
    "date": "2025-11-10",
    "type": "expense"
  },
  {
    "id": "tx-seed-116",
    "description": "Transport",
    "amount": 60.0,
    "category": "transport",
    "date": "2025-11-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-117",
    "description": "Phone & Internet",
    "amount": 16.0,
    "category": "utilities",
    "date": "2025-11-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-118",
    "description": "Health Insurance",
    "amount": 30.0,
    "category": "insurance",
    "date": "2025-11-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-119",
    "description": "DL",
    "amount": 50.0,
    "category": "debt",
    "date": "2025-11-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-120",
    "description": "Gym for wife",
    "amount": 40.0,
    "category": "personal",
    "date": "2025-11-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-121",
    "description": "Entertainment",
    "amount": 20.0,
    "category": "entertainment",
    "date": "2025-11-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-122",
    "description": "Clothes, beauty, hobbies",
    "amount": 50.0,
    "category": "shopping",
    "date": "2025-11-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-123",
    "description": "Dining out",
    "amount": 50.0,
    "category": "dining",
    "date": "2025-11-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-124",
    "description": "Couple time / surprises",
    "amount": 50.0,
    "category": "personal",
    "date": "2025-11-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-125",
    "description": "Flexible buffer",
    "amount": 100.0,
    "category": "other",
    "date": "2025-11-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-126",
    "description": "Savings - Travel savings",
    "amount": 200.0,
    "category": "travel",
    "date": "2025-11-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-127",
    "description": "Savings - Emergency Fund",
    "amount": 100.0,
    "category": "emergency",
    "date": "2025-11-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-128",
    "description": "Savings - Baby Preparation",
    "amount": 100.0,
    "category": "baby",
    "date": "2025-11-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-129",
    "description": "Savings - Career Development",
    "amount": 50.0,
    "category": "education",
    "date": "2025-11-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-130",
    "description": "Savings - Debt Repayment / Investments",
    "amount": 100.0,
    "category": "investment",
    "date": "2025-11-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-131",
    "description": "Rent & Utilities",
    "amount": 670.0,
    "category": "housing",
    "date": "2025-12-01",
    "type": "expense"
  },
  {
    "id": "tx-seed-132",
    "description": "Groceries",
    "amount": 300.0,
    "category": "groceries",
    "date": "2025-12-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-133",
    "description": "Tithe",
    "amount": 180.0,
    "category": "contributions",
    "date": "2025-12-10",
    "type": "expense"
  },
  {
    "id": "tx-seed-134",
    "description": "Transport",
    "amount": 60.0,
    "category": "transport",
    "date": "2025-12-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-135",
    "description": "Phone & Internet",
    "amount": 16.0,
    "category": "utilities",
    "date": "2025-12-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-136",
    "description": "Health Insurance",
    "amount": 30.0,
    "category": "insurance",
    "date": "2025-12-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-137",
    "description": "Gym for wife",
    "amount": 40.0,
    "category": "personal",
    "date": "2025-12-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-138",
    "description": "Entertainment",
    "amount": 20.0,
    "category": "entertainment",
    "date": "2025-12-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-139",
    "description": "Dining out",
    "amount": 50.0,
    "category": "dining",
    "date": "2025-12-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-140",
    "description": "Couple time / surprises",
    "amount": 50.0,
    "category": "personal",
    "date": "2025-12-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-141",
    "description": "Savings - Travel savings",
    "amount": 200.0,
    "category": "travel",
    "date": "2025-12-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-142",
    "description": "Savings - Career Development",
    "amount": 50.0,
    "category": "education",
    "date": "2025-12-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-143",
    "description": "Savings - Debt Repayment / Investments",
    "amount": 100.0,
    "category": "investment",
    "date": "2025-12-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-144",
    "description": "Germany & Czech Republic Trip - Transport",
    "amount": 400.0,
    "category": "other",
    "date": "2025-12-12",
    "type": "expense"
  },
  {
    "id": "tx-seed-145",
    "description": "Germany & Czech Republic Trip - Food",
    "amount": 60.0,
    "category": "other",
    "date": "2025-12-13",
    "type": "expense"
  },
  {
    "id": "tx-seed-146",
    "description": "Germany & Czech Republic Trip - Housing",
    "amount": 100.0,
    "category": "other",
    "date": "2025-12-14",
    "type": "expense"
  },
  {
    "id": "tx-seed-147",
    "description": "Germany & Czech Republic Trip - Flights",
    "amount": 350.0,
    "category": "other",
    "date": "2025-12-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-148",
    "description": "Germany & Czech Republic Trip - Buffer Zone",
    "amount": 50.0,
    "category": "other",
    "date": "2025-12-16",
    "type": "expense"
  },
  {
    "id": "tx-seed-149",
    "description": "Rent & Utilities",
    "amount": 690.0,
    "category": "housing",
    "date": "2026-01-01",
    "type": "expense"
  },
  {
    "id": "tx-seed-150",
    "description": "Groceries",
    "amount": 350.0,
    "category": "groceries",
    "date": "2026-01-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-151",
    "description": "Tithe",
    "amount": 180.0,
    "category": "contributions",
    "date": "2026-01-10",
    "type": "expense"
  },
  {
    "id": "tx-seed-152",
    "description": "Transport",
    "amount": 60.0,
    "category": "transport",
    "date": "2026-01-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-153",
    "description": "Phone & Internet",
    "amount": 16.0,
    "category": "utilities",
    "date": "2026-01-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-154",
    "description": "Health Insurance",
    "amount": 30.0,
    "category": "insurance",
    "date": "2026-01-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-155",
    "description": "Gym for wife",
    "amount": 40.0,
    "category": "personal",
    "date": "2026-01-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-156",
    "description": "Entertainment",
    "amount": 20.0,
    "category": "entertainment",
    "date": "2026-01-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-157",
    "description": "Clothes, beauty, hobbies",
    "amount": 50.0,
    "category": "shopping",
    "date": "2026-01-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-158",
    "description": "Dining out",
    "amount": 50.0,
    "category": "dining",
    "date": "2026-01-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-159",
    "description": "Couple time / surprises",
    "amount": 50.0,
    "category": "personal",
    "date": "2026-01-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-160",
    "description": "Flexible buffer",
    "amount": 100.0,
    "category": "other",
    "date": "2026-01-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-161",
    "description": "Savings - Travel savings",
    "amount": 200.0,
    "category": "travel",
    "date": "2026-01-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-162",
    "description": "Savings - Emergency Fund",
    "amount": 100.0,
    "category": "emergency",
    "date": "2026-01-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-163",
    "description": "Savings - Baby Preparation",
    "amount": 100.0,
    "category": "baby",
    "date": "2026-01-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-164",
    "description": "Savings - Career Development",
    "amount": 50.0,
    "category": "education",
    "date": "2026-01-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-165",
    "description": "Savings - Debt Repayment / Investments",
    "amount": 100.0,
    "category": "investment",
    "date": "2026-01-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-166",
    "description": "Nissim Hospital Expenses - Appointments",
    "amount": 160.0,
    "category": "medical",
    "date": "2026-01-12",
    "type": "expense"
  },
  {
    "id": "tx-seed-167",
    "description": "Nissim Hospital Expenses - Consultation & Checking",
    "amount": 60.0,
    "category": "medical",
    "date": "2026-01-13",
    "type": "expense"
  },
  {
    "id": "tx-seed-168",
    "description": "Nissim Hospital Expenses - Medical Exams",
    "amount": 131.5,
    "category": "medical",
    "date": "2026-01-14",
    "type": "expense"
  },
  {
    "id": "tx-seed-169",
    "description": "Nissim Hospital Expenses - Medicines",
    "amount": 80.0,
    "category": "medical",
    "date": "2026-01-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-170",
    "description": "Nissim Hospital Expenses - Insurance Refund",
    "amount": -131.0,
    "category": "medical",
    "date": "2026-01-16",
    "type": "expense"
  },
  {
    "id": "tx-seed-171",
    "description": "Rent & Utilities",
    "amount": 690.0,
    "category": "housing",
    "date": "2026-02-01",
    "type": "expense"
  },
  {
    "id": "tx-seed-172",
    "description": "Groceries",
    "amount": 350.0,
    "category": "groceries",
    "date": "2026-02-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-173",
    "description": "Tithe",
    "amount": 180.0,
    "category": "contributions",
    "date": "2026-02-10",
    "type": "expense"
  },
  {
    "id": "tx-seed-174",
    "description": "Transport",
    "amount": 60.0,
    "category": "transport",
    "date": "2026-02-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-175",
    "description": "Phone & Internet",
    "amount": 16.0,
    "category": "utilities",
    "date": "2026-02-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-176",
    "description": "Health Insurance",
    "amount": 30.0,
    "category": "insurance",
    "date": "2026-02-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-177",
    "description": "Gym for wife",
    "amount": 40.0,
    "category": "personal",
    "date": "2026-02-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-178",
    "description": "Entertainment",
    "amount": 20.0,
    "category": "entertainment",
    "date": "2026-02-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-179",
    "description": "Clothes, beauty, hobbies",
    "amount": 50.0,
    "category": "shopping",
    "date": "2026-02-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-180",
    "description": "Dining out",
    "amount": 50.0,
    "category": "dining",
    "date": "2026-02-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-181",
    "description": "Couple time / surprises",
    "amount": 50.0,
    "category": "personal",
    "date": "2026-02-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-182",
    "description": "Flexible buffer",
    "amount": 100.0,
    "category": "other",
    "date": "2026-02-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-183",
    "description": "Savings - Travel savings",
    "amount": 200.0,
    "category": "travel",
    "date": "2026-02-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-184",
    "description": "Savings - Emergency Fund",
    "amount": 100.0,
    "category": "emergency",
    "date": "2026-02-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-185",
    "description": "Savings - Baby Preparation",
    "amount": 100.0,
    "category": "baby",
    "date": "2026-02-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-186",
    "description": "Savings - Career Development",
    "amount": 50.0,
    "category": "education",
    "date": "2026-02-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-187",
    "description": "Savings - Debt Repayment / Investments",
    "amount": 100.0,
    "category": "investment",
    "date": "2026-02-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-188",
    "description": "Nissim Hospital Expenses - Appointments",
    "amount": 50.0,
    "category": "medical",
    "date": "2026-02-12",
    "type": "expense"
  },
  {
    "id": "tx-seed-189",
    "description": "Nissim Hospital Expenses - Consultation & Checking",
    "amount": 0.0,
    "category": "medical",
    "date": "2026-02-13",
    "type": "expense"
  },
  {
    "id": "tx-seed-190",
    "description": "Nissim Hospital Expenses - Medical Exams",
    "amount": 0.0,
    "category": "medical",
    "date": "2026-02-14",
    "type": "expense"
  },
  {
    "id": "tx-seed-191",
    "description": "Nissim Hospital Expenses - Medicines",
    "amount": 33.0,
    "category": "medical",
    "date": "2026-02-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-192",
    "description": "Rent & Utilities",
    "amount": 730.0,
    "category": "housing",
    "date": "2026-03-01",
    "type": "expense"
  },
  {
    "id": "tx-seed-193",
    "description": "Groceries",
    "amount": 350.0,
    "category": "groceries",
    "date": "2026-03-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-194",
    "description": "Tithe",
    "amount": 180.0,
    "category": "contributions",
    "date": "2026-03-10",
    "type": "expense"
  },
  {
    "id": "tx-seed-195",
    "description": "Transport",
    "amount": 60.0,
    "category": "transport",
    "date": "2026-03-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-196",
    "description": "Phone & Internet",
    "amount": 16.0,
    "category": "utilities",
    "date": "2026-03-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-197",
    "description": "Health Insurance",
    "amount": 30.0,
    "category": "insurance",
    "date": "2026-03-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-198",
    "description": "DL",
    "amount": 120.0,
    "category": "debt",
    "date": "2026-03-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-199",
    "description": "Gym for wife",
    "amount": 40.0,
    "category": "personal",
    "date": "2026-03-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-200",
    "description": "Entertainment",
    "amount": 20.0,
    "category": "entertainment",
    "date": "2026-03-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-201",
    "description": "Clothes, beauty, hobbies",
    "amount": 50.0,
    "category": "shopping",
    "date": "2026-03-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-202",
    "description": "Dining out",
    "amount": 50.0,
    "category": "dining",
    "date": "2026-03-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-203",
    "description": "Couple time / surprises",
    "amount": 50.0,
    "category": "personal",
    "date": "2026-03-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-204",
    "description": "Flexible buffer",
    "amount": 100.0,
    "category": "other",
    "date": "2026-03-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-205",
    "description": "Savings - Travel savings",
    "amount": 200.0,
    "category": "travel",
    "date": "2026-03-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-206",
    "description": "Savings - Emergency Fund",
    "amount": 100.0,
    "category": "emergency",
    "date": "2026-03-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-207",
    "description": "Savings - Baby Preparation",
    "amount": 100.0,
    "category": "baby",
    "date": "2026-03-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-208",
    "description": "Savings - Career Development",
    "amount": 50.0,
    "category": "education",
    "date": "2026-03-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-209",
    "description": "Savings - Debt Repayment / Investments",
    "amount": 100.0,
    "category": "investment",
    "date": "2026-03-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-210",
    "description": "Nissim Hospital Expenses - Appointments",
    "amount": 50.0,
    "category": "medical",
    "date": "2026-03-12",
    "type": "expense"
  },
  {
    "id": "tx-seed-211",
    "description": "Nissim Hospital Expenses - Consultation & Checking",
    "amount": 0.0,
    "category": "medical",
    "date": "2026-03-13",
    "type": "expense"
  },
  {
    "id": "tx-seed-212",
    "description": "Nissim Hospital Expenses - Medical Exams",
    "amount": 0.0,
    "category": "medical",
    "date": "2026-03-14",
    "type": "expense"
  },
  {
    "id": "tx-seed-213",
    "description": "Nissim Hospital Expenses - Medicines",
    "amount": 33.0,
    "category": "medical",
    "date": "2026-03-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-214",
    "description": "Rent & Utilities",
    "amount": 730.0,
    "category": "housing",
    "date": "2026-04-01",
    "type": "expense"
  },
  {
    "id": "tx-seed-215",
    "description": "Groceries",
    "amount": 350.0,
    "category": "groceries",
    "date": "2026-04-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-216",
    "description": "Tithe",
    "amount": 180.0,
    "category": "contributions",
    "date": "2026-04-10",
    "type": "expense"
  },
  {
    "id": "tx-seed-217",
    "description": "Transport",
    "amount": 60.0,
    "category": "transport",
    "date": "2026-04-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-218",
    "description": "Phone & Internet",
    "amount": 16.0,
    "category": "utilities",
    "date": "2026-04-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-219",
    "description": "Health Insurance",
    "amount": 30.0,
    "category": "insurance",
    "date": "2026-04-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-220",
    "description": "DL",
    "amount": 120.0,
    "category": "debt",
    "date": "2026-04-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-221",
    "description": "Gym for wife",
    "amount": 40.0,
    "category": "personal",
    "date": "2026-04-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-222",
    "description": "Entertainment",
    "amount": 20.0,
    "category": "entertainment",
    "date": "2026-04-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-223",
    "description": "Clothes, beauty, hobbies",
    "amount": 50.0,
    "category": "shopping",
    "date": "2026-04-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-224",
    "description": "Dining out",
    "amount": 50.0,
    "category": "dining",
    "date": "2026-04-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-225",
    "description": "Couple time / surprises",
    "amount": 50.0,
    "category": "personal",
    "date": "2026-04-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-226",
    "description": "Flexible buffer",
    "amount": 100.0,
    "category": "other",
    "date": "2026-04-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-227",
    "description": "Savings - Travel savings",
    "amount": 200.0,
    "category": "travel",
    "date": "2026-04-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-228",
    "description": "Savings - Emergency Fund",
    "amount": 100.0,
    "category": "emergency",
    "date": "2026-04-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-229",
    "description": "Savings - Baby Preparation",
    "amount": 100.0,
    "category": "baby",
    "date": "2026-04-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-230",
    "description": "Savings - Career Development",
    "amount": 50.0,
    "category": "education",
    "date": "2026-04-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-231",
    "description": "Savings - Debt Repayment / Investments",
    "amount": 100.0,
    "category": "investment",
    "date": "2026-04-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-232",
    "description": "Burial of Papa Trip - Flight Tickets",
    "amount": 1750.0,
    "category": "other",
    "date": "2026-04-12",
    "type": "expense"
  },
  {
    "id": "tx-seed-233",
    "description": "Burial of Papa Trip - Travel Cash",
    "amount": 300.0,
    "category": "other",
    "date": "2026-04-13",
    "type": "expense"
  },
  {
    "id": "tx-seed-234",
    "description": "Rent & Utilities",
    "amount": 730.0,
    "category": "housing",
    "date": "2026-05-01",
    "type": "expense"
  },
  {
    "id": "tx-seed-235",
    "description": "Groceries",
    "amount": 350.0,
    "category": "groceries",
    "date": "2026-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-236",
    "description": "Tithe",
    "amount": 180.0,
    "category": "contributions",
    "date": "2026-05-10",
    "type": "expense"
  },
  {
    "id": "tx-seed-237",
    "description": "Transport",
    "amount": 60.0,
    "category": "transport",
    "date": "2026-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-238",
    "description": "Phone & Internet",
    "amount": 16.0,
    "category": "utilities",
    "date": "2026-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-239",
    "description": "Health Insurance",
    "amount": 30.0,
    "category": "insurance",
    "date": "2026-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-240",
    "description": "DL",
    "amount": 120.0,
    "category": "debt",
    "date": "2026-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-241",
    "description": "Gym for wife",
    "amount": 40.0,
    "category": "personal",
    "date": "2026-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-242",
    "description": "Entertainment",
    "amount": 20.0,
    "category": "entertainment",
    "date": "2026-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-243",
    "description": "Clothes, beauty, hobbies",
    "amount": 50.0,
    "category": "shopping",
    "date": "2026-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-244",
    "description": "Dining out",
    "amount": 50.0,
    "category": "dining",
    "date": "2026-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-245",
    "description": "Couple time / surprises",
    "amount": 50.0,
    "category": "personal",
    "date": "2026-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-246",
    "description": "Flexible buffer",
    "amount": 100.0,
    "category": "other",
    "date": "2026-05-15",
    "type": "expense"
  },
  {
    "id": "tx-seed-247",
    "description": "Savings - Travel savings",
    "amount": 200.0,
    "category": "travel",
    "date": "2026-05-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-248",
    "description": "Savings - Emergency Fund",
    "amount": 100.0,
    "category": "emergency",
    "date": "2026-05-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-249",
    "description": "Savings - Baby Preparation",
    "amount": 100.0,
    "category": "baby",
    "date": "2026-05-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-250",
    "description": "Savings - Career Development",
    "amount": 50.0,
    "category": "education",
    "date": "2026-05-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-251",
    "description": "Savings - Debt Repayment / Investments",
    "amount": 100.0,
    "category": "investment",
    "date": "2026-05-05",
    "type": "saving"
  },
  {
    "id": "tx-seed-252",
    "description": "Hospital Fees & RP - RP Medication",
    "amount": 0.0,
    "category": "medical",
    "date": "2026-05-12",
    "type": "expense"
  }
];

  // ── Profile ──────────────────────────────────────────────
  const profile = {
    name: 'Kime Family',
    currency: 'EUR',
    currencySymbol: '€',
    payFrequency: 'monthly',
    createdAt: '2025-05-01T00:00:00.000Z',
    setupComplete: true,
    familyMode: true,
    budgetStyle: 'new-parent'
  };

  // ── Engagement ───────────────────────────────────────────
  const engagement = {
    currentStreak: 3,
    longestStreak: 12,
    lastCheckIn: '2026-06-09',
    frostAvailable: true,
    totalCheckIns: 45,
    badges: ['first_budget', 'week_streak']
  };

  // ── Settings ─────────────────────────────────────────────
  const settings = {
    goalMinPercent: 15,
    theme: 'dark',
    showStreak: true,
    enableCelebrations: true
  };

  // ── Assemble ─────────────────────────────────────────────
  return {
    profile,
    income,
    expenses,
    goals,
    history,
    transactions,
    engagement,
    settings,
    currentMonth
  };
}

// ─── Public API ────────────────────────────────────────────

/**
 * Seed data only if localStorage is empty (first visit).
 * Safe to call on every page load.
 */
export function seedData() {
  const existing = loadData();
  if (existing && (existing.expenses?.length > 0 || existing.goals?.length > 0)) return; // already has real data — do nothing
  const data = buildSeedData();
  saveData(data);
  console.info('CashPilot: Seed data loaded (first visit or empty profile)');
}

/**
 * Force-overwrite localStorage with seed data.
 * Useful for demos or resetting to a known state.
 */
export function forceSeedData() {
  const data = buildSeedData();
  saveData(data);
  console.info('CashPilot: Seed data force-loaded');
}
