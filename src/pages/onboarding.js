/* ============================================================
   CashPilot — Onboarding Wizard
   3-step setup: Income → Expenses → Goals
   ============================================================ */

import { loadData, saveData, getEmoji3DHTML } from '../utils/storage.js';
import { showModal, closeModal } from '../components/modal.js';
import { formatCurrency } from '../utils/format.js';
import { generateId } from '../utils/id.js';
import { CATEGORIES, GOAL_ICONS, BUDGET_PRESETS, TIERS } from '../utils/constants.js';

// ─── State ─────────────────────────────────────────────────
let state = {
  currentStep: 1,
  familyMode: false,
  payFrequency: 'monthly',
  salary: 0,
  sideIncome: 0,
  expenses: [],
  goals: []
};

// Default categories to pre-load
const DEFAULT_CATEGORIES = ['housing', 'utilities', 'groceries', 'transport', 'debt', 'contributions'];
const FAMILY_CATEGORIES = ['baby'];

// Default goals to pre-suggest
const DEFAULT_GOALS = ['emergency', 'investment'];
const FAMILY_GOALS = ['baby'];

/**
 * Render the onboarding wizard.
 * @param {HTMLElement} container - The app container
 * @param {Function} onComplete - Callback when onboarding is complete
 */
export function renderOnboarding(container, onComplete) {
  // Reset state
  state = {
    currentStep: 1,
    familyMode: false,
    payFrequency: 'monthly',
    salary: 0,
    sideIncome: 0,
    expenses: [],
    goals: []
  };

  // Initialize default expenses
  state.expenses = DEFAULT_CATEGORIES.map(key => ({
    key,
    amount: '',
    tier: CATEGORIES[key].defaultTier
  }));

  // Initialize default goals
  state.goals = DEFAULT_GOALS.map(key => ({
    key,
    name: GOAL_ICONS[key].name,
    icon: GOAL_ICONS[key].icon,
    color: GOAL_ICONS[key].color,
    targetAmount: '',
    monthlyAllocation: '',
    deadline: ''
  }));

  container.innerHTML = '';
  const wrapper = document.createElement('div');
  wrapper.className = 'cp-onboarding';
  wrapper.innerHTML = `
    <div class="cp-onboarding-inner">
      <div class="cp-step-indicator" id="step-indicator"></div>
      <div class="cp-onboarding-steps" id="onboarding-steps"></div>
    </div>
  `;
  container.appendChild(wrapper);

  renderStepIndicator();
  renderCurrentStep();

  // Store onComplete for later use
  wrapper._onComplete = onComplete;
}

// ─── Step Indicator ────────────────────────────────────────
function renderStepIndicator() {
  const indicator = document.getElementById('step-indicator');
  if (!indicator) return;
  indicator.innerHTML = [1, 2, 3].map(step => `
    <div class="cp-step-dot ${step === state.currentStep ? 'cp-step-dot--active' : ''} ${step < state.currentStep ? 'cp-step-dot--completed' : ''}">
      <span>${step < state.currentStep ? '✓' : step}</span>
    </div>
    ${step < 3 ? '<div class="cp-step-line ' + (step < state.currentStep ? 'cp-step-line--completed' : '') + '"></div>' : ''}
  `).join('');
}

// ─── Step Rendering Router ─────────────────────────────────
function renderCurrentStep(direction = 'right') {
  const stepsContainer = document.getElementById('onboarding-steps');
  if (!stepsContainer) return;

  const newStep = document.createElement('div');
  newStep.className = 'cp-onboarding-step';

  switch (state.currentStep) {
    case 1: renderStep1(newStep); break;
    case 2: renderStep2(newStep); break;
    case 3: renderStep3(newStep); break;
  }

  // Animate transition
  const oldStep = stepsContainer.querySelector('.cp-onboarding-step');
  if (oldStep) {
    oldStep.classList.add(direction === 'right' ? 'cp-slide-out-left' : 'cp-slide-out-right');
    newStep.classList.add(direction === 'right' ? 'cp-slide-in-right' : 'cp-slide-in-left');
    setTimeout(() => {
      oldStep.remove();
      newStep.classList.remove('cp-slide-in-right', 'cp-slide-in-left');
    }, 350);
  } else {
    newStep.classList.add('cp-animate-fade-in-up');
  }

  stepsContainer.appendChild(newStep);
  renderStepIndicator();
}

// ─── Step 1: Income ────────────────────────────────────────
function renderStep1(stepEl) {
  stepEl.innerHTML = `
    <div class="cp-onboarding-header cp-animate-fade-in-up">
      <h1 class="cp-heading-xl">Welcome to CashPilot</h1>
      <p class="cp-text-muted cp-text-lg">Let's set up your financial command center</p>
    </div>

    <div class="cp-card cp-glass cp-animate-fade-in-up cp-stagger-1">
      <label class="cp-label" for="onb-salary">Monthly Net Salary</label>
      <div class="cp-input-currency">
        <span class="cp-input-currency-symbol">€</span>
        <input type="number" id="onb-salary" class="cp-input cp-input--large" 
               placeholder="0.00" min="0" step="100" value="${state.salary || ''}">
      </div>
    </div>

    <div class="cp-card cp-glass cp-animate-fade-in-up cp-stagger-2">
      <label class="cp-label" for="onb-side-income">Side Income <span class="cp-text-muted">(optional)</span></label>
      <div class="cp-input-currency">
        <span class="cp-input-currency-symbol">€</span>
        <input type="number" id="onb-side-income" class="cp-input" 
               placeholder="0.00" min="0" step="50" value="${state.sideIncome || ''}">
      </div>
    </div>

    <div class="cp-card cp-glass cp-animate-fade-in-up cp-stagger-3">
      <label class="cp-label">Pay Frequency</label>
      <div class="cp-pill-group" id="onb-pay-frequency">
        <button class="cp-pill ${state.payFrequency === 'monthly' ? 'cp-pill--active' : ''}" data-value="monthly">Monthly</button>
        <button class="cp-pill ${state.payFrequency === 'bi-weekly' ? 'cp-pill--active' : ''}" data-value="bi-weekly">Bi-weekly</button>
        <button class="cp-pill ${state.payFrequency === 'weekly' ? 'cp-pill--active' : ''}" data-value="weekly">Weekly</button>
      </div>
    </div>

    <div class="cp-card cp-glass cp-animate-fade-in-up cp-stagger-4">
      <div class="cp-toggle-row">
        <div style="display: flex; align-items: center; justify-content: space-between; width: 100%;">
          <div style="display: flex; align-items: center; gap: var(--space-2);">
            <span class="cp-label">Family Mode</span>
            ${getEmoji3DHTML('👶', '20px')}
          </div>
          <p class="cp-text-muted cp-text-sm" style="margin-top: 2px;">Expecting or have children?</p>
        </div>
        <label class="cp-toggle">
          <input type="checkbox" id="onb-family-mode" ${state.familyMode ? 'checked' : ''}>
          <span class="cp-toggle-slider"></span>
        </label>
      </div>
    </div>

    <div class="cp-onboarding-actions cp-animate-fade-in-up cp-stagger-5" style="display: flex; gap: var(--space-3); justify-content: center; flex-wrap: wrap;">
      <button class="cp-btn cp-btn-primary cp-btn-lg" id="onb-next-1" style="flex: 1; min-width: 150px; justify-content: center;">
        Next <span class="cp-btn-icon">→</span>
      </button>
      <button class="cp-btn cp-btn-outline cp-btn-lg" id="onb-demo-btn" style="flex: 1; min-width: 180px; justify-content: center; border-color: rgba(124, 92, 231, 0.4); color: var(--text-primary);">
        Preview with Demo Data
      </button>
    </div>
  `;

  // Event Listeners
  stepEl.querySelector('#onb-demo-btn').addEventListener('click', () => {
    import('../utils/seed.js').then(({ forceSeedData }) => {
      forceSeedData();
      const data = loadData();
      if (data && data.profile) {
        data.profile.setupComplete = true;
        saveData(data);
      }
      const onComplete = stepEl.closest('.cp-onboarding')._onComplete;
      if (onComplete) onComplete();
    });
  });

  stepEl.querySelector('#onb-next-1').addEventListener('click', () => {
    state.salary = parseFloat(stepEl.querySelector('#onb-salary').value) || 0;
    state.sideIncome = parseFloat(stepEl.querySelector('#onb-side-income').value) || 0;

    if (state.salary <= 0) {
      stepEl.querySelector('#onb-salary').classList.add('cp-input--error');
      stepEl.querySelector('#onb-salary').focus();
      return;
    }

    goToStep(2, 'right');
  });

  // Pay frequency pills
  stepEl.querySelector('#onb-pay-frequency').addEventListener('click', (e) => {
    const pill = e.target.closest('.cp-pill');
    if (!pill) return;
    stepEl.querySelectorAll('#onb-pay-frequency .cp-pill').forEach(p => p.classList.remove('cp-pill--active'));
    pill.classList.add('cp-pill--active');
    state.payFrequency = pill.dataset.value;
  });

  // Family mode toggle
  stepEl.querySelector('#onb-family-mode').addEventListener('change', (e) => {
    state.familyMode = e.target.checked;
    updateExpensesForFamilyMode();
    updateGoalsForFamilyMode();
  });
}

// ─── Step 2: Expenses ──────────────────────────────────────
function renderStep2(stepEl) {
  const totalIncome = state.salary + state.sideIncome;

  stepEl.innerHTML = `
    <div class="cp-onboarding-header cp-animate-fade-in-up">
      <h1 class="cp-heading-lg">What are your monthly commitments?</h1>
      <p class="cp-text-muted">Set up your recurring expenses — we'll help you prioritize them</p>
    </div>

    <div class="cp-preset-bar cp-animate-fade-in-up cp-stagger-1">
      <span class="cp-text-sm cp-text-muted">Quick Setup:</span>
      <button class="cp-chip" data-preset="balanced">Balanced 50/30/20</button>
      <button class="cp-chip" data-preset="new-parent">New Parent</button>
      <button class="cp-chip" data-preset="debt-payoff">Debt Payoff</button>
    </div>

    <div class="cp-expense-setup-list cp-animate-fade-in-up cp-stagger-2" id="onb-expense-list">
    </div>

    <div class="cp-animate-fade-in-up cp-stagger-3">
      <button class="cp-btn cp-btn-ghost" id="onb-add-expense">
        <span class="cp-btn-icon">+</span> Add more
      </button>
    </div>

    <div class="cp-onboarding-actions cp-animate-fade-in-up cp-stagger-4">
      <button class="cp-btn cp-btn-ghost" id="onb-back-2">← Back</button>
      <button class="cp-btn cp-btn-primary cp-btn-lg" id="onb-next-2">Next →</button>
    </div>
  `;

  renderExpenseCards(stepEl);
  bindStep2Events(stepEl, totalIncome);
}

function renderExpenseCards(stepEl) {
  const listEl = stepEl.querySelector('#onb-expense-list');
  if (!listEl) return;

  listEl.innerHTML = state.expenses.map((exp, i) => {
    const cat = CATEGORIES[exp.key];
    const tier = TIERS[exp.tier];
    return `
      <div class="cp-expense-setup-card cp-glass" data-index="${i}">
        <div class="cp-expense-setup-card-header">
          <span class="cp-expense-setup-icon" style="display: flex; align-items: center; justify-content: center; width: 36px; height: 36px;">${getEmoji3DHTML(cat.icon, '28px')}</span>
          <span class="cp-expense-setup-name">${cat.name}</span>
          <span class="cp-tier-badge cp-tier-badge--${exp.tier}">${tier.name}</span>
          <button class="cp-btn-icon-only cp-btn-remove" data-remove="${i}" title="Remove">✕</button>
        </div>
        <div class="cp-input-currency cp-input-currency--sm">
          <span class="cp-input-currency-symbol">€</span>
          <input type="number" class="cp-input cp-input--compact" 
                 data-expense-input="${i}" placeholder="0" 
                 min="0" step="10" value="${exp.amount}">
        </div>
      </div>
    `;
  }).join('');

  // Re-bind input change handlers
  listEl.querySelectorAll('[data-expense-input]').forEach(input => {
    input.addEventListener('input', (e) => {
      const idx = parseInt(e.target.dataset.expenseInput);
      state.expenses[idx].amount = e.target.value;
    });
  });

  // Remove button handlers
  listEl.querySelectorAll('[data-remove]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = parseInt(e.target.dataset.remove);
      state.expenses.splice(idx, 1);
      renderExpenseCards(stepEl);
    });
  });
}

function bindStep2Events(stepEl, totalIncome) {
  // Preset buttons
  stepEl.querySelectorAll('[data-preset]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const presetKey = e.target.dataset.preset;
      applyPreset(presetKey, totalIncome);
      renderExpenseCards(stepEl);
    });
  });

  // Add more expense
  stepEl.querySelector('#onb-add-expense').addEventListener('click', () => {
    showAddCategoryMenu(stepEl);
  });

  // Navigation
  stepEl.querySelector('#onb-back-2').addEventListener('click', () => goToStep(1, 'left'));
  stepEl.querySelector('#onb-next-2').addEventListener('click', () => {
    // Save amounts from inputs
    syncExpenseInputs(stepEl);
    goToStep(3, 'right');
  });
}

function showAddCategoryMenu(stepEl) {
  // Find categories not yet added
  const usedKeys = new Set(state.expenses.map(e => e.key));
  const available = Object.entries(CATEGORIES).filter(([key]) => !usedKeys.has(key));

  if (available.length === 0) return;

  // Create a simple dropdown/popover
  let menu = stepEl.querySelector('.cp-add-category-menu');
  if (menu) { menu.remove(); return; }

  menu = document.createElement('div');
  menu.className = 'cp-add-category-menu cp-card cp-glass cp-animate-fade-in-up';
  menu.innerHTML = available.map(([key, cat]) => `
    <button class="cp-add-category-item" data-cat-key="${key}" style="display: flex; align-items: center; gap: var(--space-2);">
      <span>${getEmoji3DHTML(cat.icon, '20px')}</span> ${cat.name}
    </button>
  `).join('');

  stepEl.querySelector('#onb-add-expense').insertAdjacentElement('afterend', menu);

  menu.addEventListener('click', (e) => {
    const item = e.target.closest('[data-cat-key]');
    if (!item) return;
    const key = item.dataset.catKey;
    state.expenses.push({
      key,
      amount: '',
      tier: CATEGORIES[key].defaultTier
    });
    menu.remove();
    renderExpenseCards(stepEl);
  });

  // Close on outside click
  setTimeout(() => {
    document.addEventListener('click', function handler(ev) {
      if (!menu.contains(ev.target) && ev.target.id !== 'onb-add-expense') {
        menu.remove();
        document.removeEventListener('click', handler);
      }
    });
  }, 10);
}

function applyPreset(presetKey, totalIncome) {
  const preset = BUDGET_PRESETS[presetKey];
  if (!preset || !totalIncome) return;

  // Distribute amounts across existing expenses by tier
  const tierTotals = {
    1: (preset.essentials / 100) * totalIncome,
    2: (preset.obligations / 100) * totalIncome,
    3: (preset.goals / 100) * totalIncome,
    4: (preset.lifestyle / 100) * totalIncome
  };

  // Count expenses per tier
  const tierCounts = { 1: 0, 2: 0, 3: 0, 4: 0 };
  state.expenses.forEach(exp => { tierCounts[exp.tier]++; });

  // Distribute evenly within each tier
  state.expenses.forEach(exp => {
    const count = tierCounts[exp.tier];
    if (count > 0 && tierTotals[exp.tier] > 0) {
      exp.amount = Math.round(tierTotals[exp.tier] / count);
    }
  });
}

function syncExpenseInputs(stepEl) {
  stepEl.querySelectorAll('[data-expense-input]').forEach(input => {
    const idx = parseInt(input.dataset.expenseInput);
    if (state.expenses[idx]) {
      state.expenses[idx].amount = input.value;
    }
  });
}

function updateExpensesForFamilyMode() {
  const hasFamily = FAMILY_CATEGORIES.some(key =>
    state.expenses.find(e => e.key === key)
  );

  if (state.familyMode && !hasFamily) {
    FAMILY_CATEGORIES.forEach(key => {
      state.expenses.push({
        key,
        amount: '',
        tier: CATEGORIES[key].defaultTier
      });
    });
  } else if (!state.familyMode && hasFamily) {
    state.expenses = state.expenses.filter(e => !FAMILY_CATEGORIES.includes(e.key));
  }
}

function updateGoalsForFamilyMode() {
  const hasFamily = FAMILY_GOALS.some(key =>
    state.goals.find(g => g.key === key)
  );

  if (state.familyMode && !hasFamily) {
    FAMILY_GOALS.forEach(key => {
      state.goals.push({
        key,
        name: GOAL_ICONS[key].name,
        icon: GOAL_ICONS[key].icon,
        color: GOAL_ICONS[key].color,
        targetAmount: '',
        monthlyAllocation: '',
        deadline: ''
      });
    });
  } else if (!state.familyMode && hasFamily) {
    state.goals = state.goals.filter(g => !FAMILY_GOALS.includes(g.key));
  }
}

// ─── Step 3: Goals ─────────────────────────────────────────
function renderStep3(stepEl) {
  stepEl.innerHTML = `
    <div class="cp-onboarding-header cp-animate-fade-in-up">
      <h1 class="cp-heading-lg">What are you building toward?</h1>
      <p class="cp-text-muted">Set savings goals and we'll track your progress</p>
    </div>

    <div class="cp-goals-setup-list cp-animate-fade-in-up cp-stagger-1" id="onb-goals-list">
    </div>

    <div class="cp-animate-fade-in-up cp-stagger-2">
      <button class="cp-btn cp-btn-ghost" id="onb-add-goal">
        <span class="cp-btn-icon">+</span> Add custom goal
      </button>
    </div>

    <div class="cp-onboarding-actions cp-animate-fade-in-up cp-stagger-3">
      <button class="cp-btn cp-btn-ghost" id="onb-back-3">← Back</button>
      <button class="cp-btn cp-btn-primary cp-btn-lg cp-btn-glow" id="onb-launch">
        Launch CashPilot 🚀
      </button>
    </div>
  `;

  renderGoalCards(stepEl);
  bindStep3Events(stepEl);
}

function renderGoalCards(stepEl) {
  const listEl = stepEl.querySelector('#onb-goals-list');
  if (!listEl) return;

  listEl.innerHTML = state.goals.map((goal, i) => `
    <div class="cp-goal-setup-card cp-glass" data-goal-index="${i}" style="--goal-color: ${goal.color}">
      <div class="cp-goal-setup-card-header">
        <span class="cp-goal-setup-icon" style="background: ${goal.color}20; color: ${goal.color}; display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: var(--radius-md);">${getEmoji3DHTML(goal.icon, '24px')}</span>
        <span class="cp-goal-setup-name">${goal.name}</span>
        <button class="cp-btn-icon-only cp-btn-remove" data-remove-goal="${i}" title="Remove">✕</button>
      </div>

      <div class="cp-goal-setup-fields">
        <div class="cp-field">
          <label class="cp-label cp-text-sm">Target Amount</label>
          <div class="cp-input-currency cp-input-currency--sm">
            <span class="cp-input-currency-symbol">€</span>
            <input type="number" class="cp-input cp-input--compact" 
                   data-goal-target="${i}" placeholder="0" 
                   min="0" step="100" value="${goal.targetAmount}">
          </div>
        </div>
        <div class="cp-field">
          <label class="cp-label cp-text-sm">Monthly Allocation</label>
          <div class="cp-input-currency cp-input-currency--sm">
            <span class="cp-input-currency-symbol">€</span>
            <input type="number" class="cp-input cp-input--compact" 
                   data-goal-monthly="${i}" placeholder="Auto" 
                   min="0" step="25" value="${goal.monthlyAllocation}">
          </div>
        </div>
        <div class="cp-field">
          <label class="cp-label cp-text-sm">Deadline</label>
          <input type="date" class="cp-input cp-input--compact" 
                 data-goal-deadline="${i}" value="${goal.deadline}">
        </div>
      </div>
    </div>
  `).join('');

  // Auto-calculate monthly allocation when target + deadline change
  listEl.querySelectorAll('[data-goal-target], [data-goal-deadline]').forEach(input => {
    input.addEventListener('input', (e) => {
      const idx = parseInt(Object.values(e.target.dataset)[0]);
      syncGoalInputs(stepEl, idx);
      autoCalcMonthly(stepEl, idx);
    });
  });

  // Sync monthly input on change
  listEl.querySelectorAll('[data-goal-monthly]').forEach(input => {
    input.addEventListener('input', (e) => {
      const idx = parseInt(e.target.dataset.goalMonthly);
      state.goals[idx].monthlyAllocation = e.target.value;
    });
  });

  // Remove goal
  listEl.querySelectorAll('[data-remove-goal]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = parseInt(e.target.dataset.removeGoal);
      state.goals.splice(idx, 1);
      renderGoalCards(stepEl);
    });
  });
}

function syncGoalInputs(stepEl, idx) {
  const targetInput = stepEl.querySelector(`[data-goal-target="${idx}"]`);
  const deadlineInput = stepEl.querySelector(`[data-goal-deadline="${idx}"]`);
  const monthlyInput = stepEl.querySelector(`[data-goal-monthly="${idx}"]`);

  if (targetInput) state.goals[idx].targetAmount = targetInput.value;
  if (deadlineInput) state.goals[idx].deadline = deadlineInput.value;
  if (monthlyInput) state.goals[idx].monthlyAllocation = monthlyInput.value;
}

function autoCalcMonthly(stepEl, idx) {
  const goal = state.goals[idx];
  const target = parseFloat(goal.targetAmount) || 0;
  const deadline = goal.deadline;

  if (target > 0 && deadline) {
    const now = new Date();
    const deadlineDate = new Date(deadline);
    const months = Math.max(1,
      (deadlineDate.getFullYear() - now.getFullYear()) * 12 +
      (deadlineDate.getMonth() - now.getMonth())
    );
    const monthly = Math.ceil(target / months);
    state.goals[idx].monthlyAllocation = monthly;

    const monthlyInput = stepEl.querySelector(`[data-goal-monthly="${idx}"]`);
    if (monthlyInput && !monthlyInput.matches(':focus')) {
      monthlyInput.value = monthly;
    }
  }
}

function bindStep3Events(stepEl) {
  // Add custom goal
  stepEl.querySelector('#onb-add-goal').addEventListener('click', () => {
    showAddGoalMenu(stepEl);
  });

  // Navigation
  stepEl.querySelector('#onb-back-3').addEventListener('click', () => goToStep(2, 'left'));
  stepEl.querySelector('#onb-launch').addEventListener('click', () => {
    syncAllGoalInputs(stepEl);
    showSecurityOnboardingModal();
  });
}

function showAddGoalMenu(stepEl) {
  const usedKeys = new Set(state.goals.map(g => g.key));
  const available = Object.entries(GOAL_ICONS).filter(([key]) => !usedKeys.has(key));

  if (available.length === 0) return;

  let menu = stepEl.querySelector('.cp-add-goal-menu');
  if (menu) { menu.remove(); return; }

  menu = document.createElement('div');
  menu.className = 'cp-add-goal-menu cp-card cp-glass cp-animate-fade-in-up';
  menu.innerHTML = available.map(([key, goal]) => `
    <button class="cp-add-category-item" data-goal-key="${key}" style="display: flex; align-items: center; gap: var(--space-2);">
      <span>${getEmoji3DHTML(goalDef.icon, '20px')}</span> ${goalDef.name}
    </button>
  `).join('');

  stepEl.querySelector('#onb-add-goal').insertAdjacentElement('afterend', menu);

  menu.addEventListener('click', (e) => {
    const item = e.target.closest('[data-goal-key]');
    if (!item) return;
    const key = item.dataset.goalKey;
    const goalDef = GOAL_ICONS[key];
    state.goals.push({
      key,
      name: goalDef.name,
      icon: goalDef.icon,
      color: goalDef.color,
      targetAmount: '',
      monthlyAllocation: '',
      deadline: ''
    });
    menu.remove();
    renderGoalCards(stepEl);
  });

  setTimeout(() => {
    document.addEventListener('click', function handler(ev) {
      if (!menu.contains(ev.target) && ev.target.id !== 'onb-add-goal') {
        menu.remove();
        document.removeEventListener('click', handler);
      }
    });
  }, 10);
}

function syncAllGoalInputs(stepEl) {
  state.goals.forEach((goal, i) => {
    const t = stepEl.querySelector(`[data-goal-target="${i}"]`);
    const m = stepEl.querySelector(`[data-goal-monthly="${i}"]`);
    const d = stepEl.querySelector(`[data-goal-deadline="${i}"]`);
    if (t) goal.targetAmount = t.value;
    if (m) goal.monthlyAllocation = m.value;
    if (d) goal.deadline = d.value;
  });
}

// ─── Step Navigation ───────────────────────────────────────
function goToStep(step, direction) {
  state.currentStep = step;
  renderCurrentStep(direction);
}

// ─── Complete Onboarding ───────────────────────────────────
function showSecurityOnboardingModal() {
  const content = `
    <div style="display: flex; flex-direction: column; gap: var(--space-4);">
      <p>🔐 <strong>Protect Your Financial Data</strong></p>
      <p class="cp-text-muted cp-text-sm">
        All your data stays local on this device. Would you like to set up a 6-digit passcode to protect your vault from anyone physically using this device?
      </p>
      
      <div id="onb-passcode-setup-fields" style="display: none; flex-direction: column; gap: var(--space-3); margin-top: var(--space-2);">
        <label class="cp-label" for="onb-pin-input">Choose 6-Digit Passcode</label>
        <input type="password" id="onb-pin-input" class="cp-input" placeholder="••••••" maxlength="6" pattern="[0-9]*" inputmode="numeric" style="text-align: center; font-size: 24px; letter-spacing: 12px;" />
        <p class="cp-text-muted cp-text-xs" id="onb-pin-error" style="color: var(--color-danger); display: none; margin: 0;"></p>
      </div>

      <div class="cp-modal-actions" style="margin-top: var(--space-4); display: flex; justify-content: flex-end; gap: var(--space-3);">
        <button class="cp-btn cp-btn-ghost" id="onb-sec-skip">Skip Security</button>
        <button class="cp-btn cp-btn-secondary" id="onb-sec-setup-trigger">Setup Passcode</button>
        <button class="cp-btn cp-btn-primary" id="onb-sec-save" style="display: none;">Complete Setup</button>
      </div>
    </div>
  `;

  showModal({ title: 'Security Setup', content });

  const skipBtn = document.getElementById('onb-sec-skip');
  const triggerBtn = document.getElementById('onb-sec-setup-trigger');
  const saveBtn = document.getElementById('onb-sec-save');
  const fields = document.getElementById('onb-passcode-setup-fields');
  const pinInput = document.getElementById('onb-pin-input');
  const errorMsg = document.getElementById('onb-pin-error');

  skipBtn.addEventListener('click', () => {
    closeModal();
    completeOnboarding();
  });

  triggerBtn.addEventListener('click', () => {
    triggerBtn.style.display = 'none';
    saveBtn.style.display = 'block';
    fields.style.display = 'flex';
    pinInput.focus();
  });

  saveBtn.addEventListener('click', (e) => {
    e.preventDefault();
    const pin = pinInput.value.trim();
    if (pin.length !== 6 || isNaN(Number(pin))) {
      errorMsg.textContent = 'Passcode must be exactly 6 digits.';
      errorMsg.style.display = 'block';
      pinInput.classList.add('cp-input--error');
      pinInput.focus();
      return;
    }
    
    closeModal();
    completeOnboarding(pin);
  });
}

// ─── Complete Onboarding ───────────────────────────────────
function completeOnboarding(passcode = null) {
  const now = new Date().toISOString();

  // Build expenses array
  const expenses = state.expenses
    .filter(exp => parseFloat(exp.amount) > 0)
    .map(exp => {
      const cat = CATEGORIES[exp.key];
      return {
        id: generateId(),
        name: cat.name,
        amount: parseFloat(exp.amount),
        category: exp.key,
        tier: exp.tier,
        icon: cat.icon,
        dueDay: null,
        isActive: true,
        isAnnual: false
      };
    });

  // Build goals array
  const goals = state.goals
    .filter(g => parseFloat(g.targetAmount) > 0)
    .map(g => ({
      id: generateId(),
      name: g.name,
      targetAmount: parseFloat(g.targetAmount),
      currentAmount: 0,
      monthlyAllocation: parseFloat(g.monthlyAllocation) || 0,
      deadline: g.deadline || null,
      icon: g.icon,
      color: g.color,
      milestones: { 25: false, 50: false, 75: false, 100: false }
    }));

  // Build full data object
  const data = {
    profile: {
      name: '',
      currency: 'EUR',
      currencySymbol: '€',
      payFrequency: state.payFrequency,
      createdAt: now,
      setupComplete: true,
      familyMode: state.familyMode,
      budgetStyle: 'custom'
    },
    income: {
      salary: state.salary,
      sideIncome: state.sideIncome
    },
    expenses,
    goals,
    settings: {
      goalMinPercent: 15,
      theme: 'dark',
      showStreak: true,
      enableCelebrations: true,
      passcodeEnabled: !!passcode,
      passcode: passcode,
      biometricsEnabled: false
    },
    engagement: {
      currentStreak: 1,
      longestStreak: 1,
      lastCheckIn: now.split('T')[0],
      frostAvailable: true,
      totalCheckIns: 1,
      badges: ['first_budget']
    },
    history: []
  };

  saveData(data);

  if (passcode) {
    sessionStorage.setItem('cashpilot_unlocked', 'true');
  }

  // Call the onComplete callback
  const wrapper = document.querySelector('.cp-onboarding');
  if (wrapper && wrapper._onComplete) {
    // Add exit animation
    wrapper.classList.add('cp-animate-fade-out');
    setTimeout(() => {
      wrapper._onComplete();
    }, 400);
  }
}
