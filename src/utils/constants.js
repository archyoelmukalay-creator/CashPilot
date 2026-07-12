/* ============================================================
   CashPilot — Constants & Configuration
   Categories, tiers, presets, badges, and recommended ranges
   ============================================================ */

// ─── Priority Tiers ────────────────────────────────────────
export const TIERS = {
  1: {
    name: 'Needs',
    description: 'Essentials for daily life',
    color: 'var(--tier-1)',
    colorHex: '#e67e22',
    icon: '🏠'
  },
  2: {
    name: 'Wants',
    description: 'Enjoyment and hobbies (potential leaks)',
    color: 'var(--tier-2)',
    colorHex: '#d4ac0d',
    icon: '🛍️'
  },
  3: {
    name: 'Culture',
    description: 'Books, museums, and self-enrichment',
    color: 'var(--tier-3)',
    colorHex: '#5b8def',
    icon: '📚'
  },
  4: {
    name: 'Unexpected',
    description: 'Emergencies and unplanned expenses',
    color: 'var(--tier-4)',
    colorHex: '#e8596e',
    icon: '⚠️'
  }
};

// ─── Expense Categories ────────────────────────────────────
export const CATEGORIES = {
  housing:       { name: 'Housing',        icon: '🏠', defaultTier: 1, recMin: 25, recMax: 35 },
  utilities:     { name: 'Utilities',       icon: '⚡', defaultTier: 1, recMin: 5,  recMax: 10 },
  groceries:     { name: 'Groceries',       icon: '🍎', defaultTier: 1, recMin: 10, recMax: 15 },
  transport:     { name: 'Transport',       icon: '🚗', defaultTier: 1, recMin: 10, recMax: 15 },
  insurance:     { name: 'Insurance',       icon: '🛡️', defaultTier: 1, recMin: 5,  recMax: 10 },
  debt:          { name: 'Debt Payments',   icon: '💳', defaultTier: 1, recMin: 5,  recMax: 15 },
  contributions: { name: 'Contributions',   icon: '🤝', defaultTier: 2, recMin: 5,  recMax: 15 },
  family:        { name: 'Family Support',  icon: '👨‍👩‍👧', defaultTier: 1, recMin: 0,  recMax: 10 },
  medical:       { name: 'Medical',         icon: '🏥', defaultTier: 4, recMin: 3,  recMax: 8  },
  subscriptions: { name: 'Subscriptions',   icon: '📱', defaultTier: 2, recMin: 0,  recMax: 5  },
  dining:        { name: 'Dining Out',      icon: '🍽️', defaultTier: 2, recMin: 0,  recMax: 8  },
  entertainment: { name: 'Entertainment',   icon: '🎬', defaultTier: 2, recMin: 0,  recMax: 5  },
  shopping:      { name: 'Shopping',        icon: '🛍️', defaultTier: 2, recMin: 0,  recMax: 5  },
  personal:      { name: 'Personal',        icon: '🎯', defaultTier: 2, recMin: 3,  recMax: 8  },
  baby:          { name: 'Baby/Childcare',  icon: '👶', defaultTier: 1, recMin: 0,  recMax: 15 },
  education:     { name: 'Education',       icon: '🎓', defaultTier: 3, recMin: 0,  recMax: 10 },
  other:         { name: 'Other',           icon: '📦', defaultTier: 4, recMin: 0,  recMax: 5  }
};

// ─── Goal Icons ────────────────────────────────────────────
export const GOAL_ICONS = {
  emergency:  { name: 'Emergency Fund',    icon: '🛡️', color: '#2ec4a0' },
  baby:       { name: 'Baby Fund',         icon: '👶', color: '#e890d0' },
  investment: { name: 'Investment',        icon: '📈', color: '#5b8def' },
  education:  { name: 'Education Fund',    icon: '🎓', color: '#e8913a' },
  home:       { name: 'Home / Property',   icon: '🏠', color: '#7c5ce7' },
  business:   { name: 'Business / Startup',icon: '🚀', color: '#e8596e' },
  travel:     { name: 'Travel',            icon: '✈️', color: '#3db8e8' },
  vehicle:    { name: 'Vehicle',           icon: '🚗', color: '#a0a0a0' },
  custom:     { name: 'Custom Goal',       icon: '⭐', color: '#e8c83a' }
};

// ─── Budget Style Presets ──────────────────────────────────
export const BUDGET_PRESETS = {
  'balanced': {
    name: 'Balanced (50/30/20)',
    description: 'The classic framework by Elizabeth Warren',
    essentials: 50,
    obligations: 0, // included in essentials or wants
    goals: 20,
    lifestyle: 30,
    goalMinPercent: 15
  },
  'new-parent': {
    name: 'New Parent (60/15/25)',
    description: 'Adjusted for growing families',
    essentials: 45,
    obligations: 15,
    goals: 25,
    lifestyle: 15,
    goalMinPercent: 20
  },
  'debt-payoff': {
    name: 'Debt Payoff Mode',
    description: 'Aggressive debt reduction',
    essentials: 50,
    obligations: 30,
    goals: 10,
    lifestyle: 10,
    goalMinPercent: 10
  },
  'custom': {
    name: 'Custom',
    description: 'Full manual control over all allocations',
    essentials: null,
    obligations: null,
    goals: null,
    lifestyle: null,
    goalMinPercent: 15
  }
};

// ─── Health Score Labels ───────────────────────────────────
export const HEALTH_LABELS = {
  thriving: { min: 80, label: 'Thriving',  emoji: '💚', color: 'var(--health-thriving)', message: "You're in great shape — keep it up!" },
  growing:  { min: 60, label: 'Growing',   emoji: '💛', color: 'var(--health-growing)',  message: 'Solid progress! Room to optimize.' },
  building: { min: 40, label: 'Building',  emoji: '🟠', color: 'var(--health-building)', message: 'Getting there — stay consistent.' },
  starting: { min: 0,  label: 'Starting',  emoji: '🔵', color: 'var(--health-starting)', message: "Let's build your foundation together." }
};

// ─── Badge Definitions ────────────────────────────────────
export const BADGES = {
  first_budget:  { name: 'First Budget',     icon: '🌟', description: 'Created your first budget' },
  week_streak:   { name: '7-Day Streak',      icon: '🔥', description: 'Checked in 7 days in a row' },
  month_streak:  { name: '30-Day Streak',     icon: '⚡', description: 'Checked in 30 days in a row' },
  goal_25:       { name: 'Quarter Way',       icon: '🎯', description: 'Reached 25% of a goal' },
  goal_50:       { name: 'Halfway There',     icon: '🏔️', description: 'Reached 50% of a goal' },
  goal_75:       { name: 'Almost There',      icon: '🚀', description: 'Reached 75% of a goal' },
  goal_100:      { name: 'Goal Achieved!',    icon: '🏆', description: 'Completed a financial goal' },
  saver:         { name: 'Smart Saver',       icon: '💰', description: 'Savings rate above 20%' },
  optimizer:     { name: 'Optimizer',         icon: '⚙️', description: 'All categories within recommended ranges' }
};

// ─── SVG Icons for UI ──────────────────────────────────────
export const UI_ICONS = {
  sliders: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="2" y1="14" x2="6" y2="14"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="18" y1="16" x2="22" y2="16"/></svg>',
  dashboard: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
  expenses: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>',
  goals: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',
  reports: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
  settings: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>',
  plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  edit: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
  trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  close: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  chevronRight: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
  fire: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c.5 3.5 3 6 3 9a6 6 0 1 1-12 0c0-3 2.5-5.5 3-9 1.5 1.5 3 3 3 3s1.5-1.5 3-3z"/></svg>',
  arrowUp: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>',
  arrowDown: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>',
  lock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  rocket: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>'
};

// ─── Default Data Template ────────────────────────────────
export const DEFAULT_DATA = {
  profile: {
    name: '',
    currency: 'EUR',
    currencySymbol: '€',
    payFrequency: 'monthly',
    createdAt: null,
    setupComplete: false,
    familyMode: false,
    budgetStyle: 'custom'
  },
  income: {
    salary: 0,
    sideIncome: 0,
    get totalMonthly() { return this.salary + this.sideIncome; }
  },
  expenses: [],
  goals: [],
  transactions: [],
  settings: {
    goalMinPercent: 15,
    theme: 'dark',
    showStreak: true,
    enableCelebrations: true
  },
  engagement: {
    currentStreak: 0,
    longestStreak: 0,
    lastCheckIn: null,
    frostAvailable: true,
    totalCheckIns: 0,
    badges: []
  },
  history: [],
  customCategories: []
};

// ─── Month names ──────────────────────────────────────────
export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
