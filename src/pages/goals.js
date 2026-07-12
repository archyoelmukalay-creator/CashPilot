/* ============================================================
   CashPilot — Goals Page
   Goal tracker with milestones, boost, and savings transfer
   ============================================================ */

import { loadData, saveData, getEmoji3DHTML } from '../utils/storage.js';
import { formatCurrency, monthsUntil } from '../utils/format.js';
import { generateId } from '../utils/id.js';
import { GOAL_ICONS, UI_ICONS } from '../utils/constants.js';
import { checkGoalMilestones } from '../engine/streaks.js';
import { showModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { launchConfetti } from '../components/confetti.js';
import { initCustomSelects } from '../components/select.js';

/**
 * Render the goals page.
 * @param {HTMLElement} container
 */
export function renderGoals(container) {
  const data = loadData();
  if (!data) {
    container.innerHTML = '<p class="cp-text-muted cp-text-center">No data found.</p>';
    return;
  }

  const currency = data.profile?.currency || 'EUR';
  const goals = data.goals || [];

  container.innerHTML = `
    <!-- Header -->
    <div class="cp-page-header cp-animate-fade-in-up">
      <div>
        <h1 class="cp-heading-lg">Financial Goals</h1>
        <p class="cp-text-muted">Track your progress and build your future</p>
      </div>
      <button class="cp-btn cp-btn-primary" id="goals-add-btn">
        ${UI_ICONS.plus} Add Goal
      </button>
    </div>

    <!-- Goals Grid -->
    <div class="cp-grid cp-grid--responsive cp-animate-fade-in-up cp-stagger-1" id="goals-grid">
      ${goals.length > 0 ? goals.map((g, i) => renderGoalCard(g, currency, i)).join('') : `
        <div class="cp-empty-state">
          <span class="cp-empty-icon" style="display: flex; align-items: center; justify-content: center; width: 64px; height: 64px; margin: 0 auto var(--space-4);">${getEmoji3DHTML('🎯', '56px')}</span>
          <h3>No goals yet</h3>
          <p class="cp-text-muted">Set your first financial goal to start tracking progress</p>
        </div>
      `}
    </div>

    <!-- Transfer the Savings Card -->
    <div class="cp-card cp-glass cp-animate-fade-in-up cp-stagger-2" id="goals-transfer-section">
      <div class="cp-transfer-card">
        <div class="cp-transfer-header">
          <span class="cp-transfer-icon" style="display: flex; align-items: center; justify-content: center; width: 40px; height: 40px;">${getEmoji3DHTML('💡', '32px')}</span>
          <div>
            <h3 class="cp-transfer-title">Transfer the Savings</h3>
            <p class="cp-text-muted cp-text-sm">Skipped a purchase? Redirect that money to a goal!</p>
          </div>
        </div>
        ${goals.length > 0 ? `
          <div class="cp-transfer-form">
            <div class="cp-input-currency cp-input-currency--sm">
              <span class="cp-input-currency-symbol">€</span>
              <input type="number" id="transfer-amount" class="cp-input" placeholder="0.00" min="0" step="1">
            </div>
            <select id="transfer-goal" class="cp-select">
              ${goals.map(g => `<option value="${g.id}">${g.icon} ${g.name}</option>`).join('')}
            </select>
            <button class="cp-btn cp-btn-primary" id="transfer-btn">Transfer</button>
          </div>
        ` : '<p class="cp-text-muted cp-text-sm">Add a goal first to use transfers.</p>'}
      </div>
    </div>
  `;

  // ── Post-render: animate progress bars ──
  requestAnimationFrame(() => {
    container.querySelectorAll('.cp-goal-progress-fill').forEach(bar => {
      const target = bar.dataset.progress;
      requestAnimationFrame(() => {
        bar.style.width = `${target}%`;
      });
    });
  });

  // ── Event Bindings ──
  bindGoalEvents(container, data, currency);

  // Initialize custom select dropdowns on the page
  initCustomSelects(container);
}

// ─── Goal Card ─────────────────────────────────────────────
function renderGoalCard(goal, currency, index) {
  const pct = goal.targetAmount > 0
    ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
    : 0;

  // ETA calculation
  let etaText = '';
  if (pct >= 100) {
    etaText = '🎉 Goal achieved!';
  } else if (goal.monthlyAllocation > 0 && goal.targetAmount > goal.currentAmount) {
    const remaining = goal.targetAmount - goal.currentAmount;
    const monthsLeft = Math.ceil(remaining / goal.monthlyAllocation);
    const eta = new Date();
    eta.setMonth(eta.getMonth() + monthsLeft);
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    etaText = `ETA: ${monthNames[eta.getMonth()]} ${eta.getFullYear()}`;
  } else {
    etaText = 'Set an allocation to see ETA';
  }

  const milestones = goal.milestones || {};

  return `
    <div class="cp-goal-card cp-glass cp-stagger-${index + 1}" data-goal-id="${goal.id}">
      <div class="cp-goal-card-header">
        <span class="cp-goal-icon cp-goal-icon--lg" style="background: ${goal.color}20; display: flex; align-items: center; justify-content: center; width: 48px; height: 48px; border-radius: var(--radius-lg);">
          ${getEmoji3DHTML(goal.icon, '32px')}
        </span>
        <div class="cp-goal-card-info">
          <h3 class="cp-goal-name">${goal.name}</h3>
          <span class="cp-text-sm cp-text-muted">${etaText}</span>
        </div>
      </div>

      <!-- Progress Bar with Milestones -->
      <div class="cp-goal-progress-bar-container">
        <div class="cp-goal-progress-bar">
          <div class="cp-goal-progress-fill" data-progress="${pct}" style="background: ${goal.color}; width: 0%"></div>
        </div>
        <div class="cp-goal-milestones">
          ${[25, 50, 75, 100].map(m => `
            <div class="cp-milestone-dot ${milestones[m] ? 'cp-milestone-dot--achieved' : ''}" 
                 style="left: ${m}%" title="${m}%">
              <span class="cp-milestone-label">${m}%</span>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Amounts -->
      <div class="cp-goal-card-amounts">
        <div>
          <span class="cp-goal-current">${formatCurrency(goal.currentAmount, currency, true)}</span>
          <span class="cp-text-muted"> / ${formatCurrency(goal.targetAmount, currency, true)}</span>
        </div>
        <span class="cp-goal-pct-badge" style="color: ${goal.color}">${pct}%</span>
      </div>

      <!-- Monthly Allocation -->
      <div class="cp-goal-allocation">
        <span class="cp-text-sm cp-text-muted">Monthly: ${formatCurrency(goal.monthlyAllocation || 0, currency)}</span>
      </div>

      <!-- Actions -->
      <div class="cp-goal-card-actions">
        <button class="cp-btn cp-btn-sm cp-btn-outline" data-boost-id="${goal.id}">
          🚀 Boost
        </button>
        <button class="cp-btn-icon-only" data-edit-goal="${goal.id}" title="Edit">
          ${UI_ICONS.edit}
        </button>
        <button class="cp-btn-icon-only cp-btn-danger" data-delete-goal="${goal.id}" title="Delete">
          ${UI_ICONS.trash}
        </button>
      </div>
    </div>
  `;
}

// ─── Event Bindings ────────────────────────────────────────
function bindGoalEvents(container, data, currency) {
  // Add goal
  container.querySelector('#goals-add-btn').addEventListener('click', () => {
    openGoalModal(null, data, currency, container);
  });

  // Goal grid actions (delegation)
  const grid = container.querySelector('#goals-grid');
  if (grid) {
    grid.addEventListener('click', (e) => {
      const boostBtn = e.target.closest('[data-boost-id]');
      if (boostBtn) {
        const goal = data.goals.find(g => g.id === boostBtn.dataset.boostId);
        if (goal) openBoostModal(goal, data, currency, container);
        return;
      }

      const editBtn = e.target.closest('[data-edit-goal]');
      if (editBtn) {
        const goal = data.goals.find(g => g.id === editBtn.dataset.editGoal);
        if (goal) openGoalModal(goal, data, currency, container);
        return;
      }

      const deleteBtn = e.target.closest('[data-delete-goal]');
      if (deleteBtn) {
        openDeleteGoalConfirm(deleteBtn.dataset.deleteGoal, data, container);
        return;
      }
    });
  }

  // Transfer
  const transferBtn = container.querySelector('#transfer-btn');
  if (transferBtn) {
    transferBtn.addEventListener('click', () => {
      handleTransfer(data, currency, container);
    });
  }
}

// ─── Add / Edit Goal Modal ─────────────────────────────────
function openGoalModal(goal, data, currency, container) {
  const isEdit = !!goal;
  const title = isEdit ? 'Edit Goal' : 'Add Goal';

  const goalTypeOptions = Object.entries(GOAL_ICONS).map(([key, g]) =>
    `<option value="${key}" ${goal?.icon === g.icon ? 'selected' : ''}>${g.icon} ${g.name}</option>`
  ).join('');

  const colorOptions = Object.entries(GOAL_ICONS).map(([key, g]) =>
    `<option value="${g.color}" ${goal?.color === g.color ? 'selected' : ''} style="color: ${g.color}">${g.name} (${g.color})</option>`
  ).join('');

  const content = `
    <form id="goal-form" class="cp-form">
      <div class="cp-field">
        <label class="cp-label" for="goal-type">Goal Type</label>
        <select id="goal-type" class="cp-select">${goalTypeOptions}</select>
      </div>

      <div class="cp-field">
        <label class="cp-label" for="goal-name">Name</label>
        <input type="text" id="goal-name" class="cp-input" placeholder="e.g. Emergency Fund" 
               value="${goal?.name || ''}" required>
      </div>

      <div class="cp-field-row">
        <div class="cp-field">
          <label class="cp-label" for="goal-target">Target Amount</label>
          <div class="cp-input-currency">
            <span class="cp-input-currency-symbol">€</span>
            <input type="number" id="goal-target" class="cp-input" placeholder="0" 
                   min="0" step="100" value="${goal?.targetAmount || ''}" required>
          </div>
        </div>
        <div class="cp-field">
          <label class="cp-label" for="goal-monthly">Monthly Allocation</label>
          <div class="cp-input-currency">
            <span class="cp-input-currency-symbol">€</span>
            <input type="number" id="goal-monthly" class="cp-input" placeholder="0" 
                   min="0" step="25" value="${goal?.monthlyAllocation || ''}">
          </div>
        </div>
      </div>

      <div class="cp-field-row">
        <div class="cp-field">
          <label class="cp-label" for="goal-deadline">Deadline <span class="cp-text-muted">(optional)</span></label>
          <input type="date" id="goal-deadline" class="cp-input" value="${goal?.deadline || ''}">
        </div>
        <div class="cp-field">
          <label class="cp-label" for="goal-color">Color</label>
          <select id="goal-color" class="cp-select">${colorOptions}</select>
        </div>
      </div>

      ${isEdit ? `
        <div class="cp-field">
          <label class="cp-label" for="goal-current">Current Amount</label>
          <div class="cp-input-currency">
            <span class="cp-input-currency-symbol">€</span>
            <input type="number" id="goal-current" class="cp-input" placeholder="0" 
                   min="0" step="1" value="${goal.currentAmount || 0}">
          </div>
        </div>
      ` : ''}

      <div class="cp-modal-actions">
        <button type="button" class="cp-btn cp-btn-ghost" id="goal-cancel">Cancel</button>
        <button type="submit" class="cp-btn cp-btn-primary">${isEdit ? 'Save Changes' : 'Add Goal'}</button>
      </div>
    </form>
  `;

  showModal({ title, content });

  // Auto-fill name from type
  const typeSelect = document.getElementById('goal-type');
  const nameInput = document.getElementById('goal-name');
  const colorSelect = document.getElementById('goal-color');

  typeSelect.addEventListener('change', () => {
    const selected = GOAL_ICONS[typeSelect.value];
    if (selected) {
      if (!nameInput.value || Object.values(GOAL_ICONS).some(g => g.name === nameInput.value)) {
        nameInput.value = selected.name;
      }
      colorSelect.value = selected.color;
    }
  });

  // Auto-fill on initial render if adding new
  if (!isEdit) {
    const selected = GOAL_ICONS[typeSelect.value];
    if (selected && !nameInput.value) {
      nameInput.value = selected.name;
      colorSelect.value = selected.color;
    }
  }

  // Cancel
  document.getElementById('goal-cancel').addEventListener('click', closeModal);

  // Submit
  document.getElementById('goal-form').addEventListener('submit', (e) => {
    e.preventDefault();

    const type = typeSelect.value;
    const name = nameInput.value.trim();
    const targetAmount = parseFloat(document.getElementById('goal-target').value);
    const monthlyAllocation = parseFloat(document.getElementById('goal-monthly').value) || 0;
    const deadline = document.getElementById('goal-deadline').value || null;
    const color = colorSelect.value;
    const goalDef = GOAL_ICONS[type] || GOAL_ICONS.custom;

    if (!name || isNaN(targetAmount) || targetAmount <= 0) {
      showToast('Please fill in all required fields', 'error');
      return;
    }

    if (isEdit) {
      const idx = data.goals.findIndex(g => g.id === goal.id);
      if (idx !== -1) {
        const currentAmount = parseFloat(document.getElementById('goal-current')?.value) || data.goals[idx].currentAmount;
        data.goals[idx] = {
          ...data.goals[idx],
          name,
          targetAmount,
          currentAmount,
          monthlyAllocation,
          deadline,
          icon: goalDef.icon,
          color
        };
      }
      showToast(`${name} updated`, 'success');
    } else {
      if (!data.goals) data.goals = [];
      data.goals.push({
        id: generateId(),
        name,
        targetAmount,
        currentAmount: 0,
        monthlyAllocation,
        deadline,
        icon: goalDef.icon,
        color,
        milestones: { 25: false, 50: false, 75: false, 100: false }
      });
      showToast(`${name} created`, 'success');
    }

    saveData(data);
    closeModal();
    renderGoals(container);
  });
}

// ─── Boost Modal ───────────────────────────────────────────
function openBoostModal(goal, data, currency, container) {
  const pct = goal.targetAmount > 0
    ? Math.round((goal.currentAmount / goal.targetAmount) * 100)
    : 0;

  const content = `
    <div class="cp-boost-modal">
      <div class="cp-boost-goal-info">
        <span class="cp-goal-icon" style="background: ${goal.color}20; display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: var(--radius-lg);">${getEmoji3DHTML(goal.icon, '28px')}</span>
        <div>
          <h4>${goal.name}</h4>
          <p class="cp-text-muted cp-text-sm">${pct}% complete · ${formatCurrency(goal.currentAmount, currency)} of ${formatCurrency(goal.targetAmount, currency)}</p>
        </div>
      </div>

      <div class="cp-field">
        <label class="cp-label" for="boost-amount">Boost Amount</label>
        <div class="cp-input-currency">
          <span class="cp-input-currency-symbol">€</span>
          <input type="number" id="boost-amount" class="cp-input cp-input--large" 
                 placeholder="0" min="1" step="1" autofocus>
        </div>
      </div>

      <div class="cp-modal-actions">
        <button class="cp-btn cp-btn-ghost" id="boost-cancel">Cancel</button>
        <button class="cp-btn cp-btn-primary" id="boost-confirm">
          Add to ${goal.name} 🚀
        </button>
      </div>
    </div>
  `;

  showModal({ title: 'Boost Goal', content });

  document.getElementById('boost-cancel').addEventListener('click', closeModal);
  document.getElementById('boost-confirm').addEventListener('click', () => {
    const amount = parseFloat(document.getElementById('boost-amount').value);
    if (!amount || amount <= 0) {
      showToast('Enter a valid amount', 'error');
      return;
    }

    const goalIdx = data.goals.findIndex(g => g.id === goal.id);
    if (goalIdx !== -1) {
      data.goals[goalIdx].currentAmount += amount;

      // Check milestones
      const milestoneResults = checkGoalMilestones(data.goals);
      if (milestoneResults) {
        data.goals = milestoneResults.updatedGoals;
        saveData(data);
      }

      closeModal();
      showToast(`${formatCurrency(amount, currency)} added to ${goal.name}!`, 'success');

      const milestoneHits = milestoneResults?.celebrations;
      if (milestoneHits && milestoneHits.length > 0) {
        setTimeout(() => {
          milestoneHits.forEach(m => {
            showToast(`🎉 ${m.goalName}: ${m.milestone}% milestone reached!`, 'success');
          });
          if (data.settings?.enableCelebrations) {
            launchConfetti();
          }
        }, 300);
      }

      renderGoals(container);
    }
  });
}

// ─── Delete Confirmation ───────────────────────────────────
function openDeleteGoalConfirm(goalId, data, container) {
  const goal = data.goals.find(g => g.id === goalId);
  if (!goal) return;

  const content = `
    <div class="cp-delete-confirm">
      <p>Are you sure you want to delete <strong>${goal.name}</strong>?</p>
      <p class="cp-text-muted cp-text-sm">
        You've saved ${formatCurrency(goal.currentAmount, data.profile?.currency || 'EUR')} toward this goal.
        This action cannot be undone.
      </p>
      <div class="cp-modal-actions">
        <button class="cp-btn cp-btn-ghost" id="del-goal-cancel">Cancel</button>
        <button class="cp-btn cp-btn-danger" id="del-goal-confirm">Delete Goal</button>
      </div>
    </div>
  `;

  showModal({ title: 'Delete Goal', content });

  document.getElementById('del-goal-cancel').addEventListener('click', closeModal);
  document.getElementById('del-goal-confirm').addEventListener('click', () => {
    data.goals = data.goals.filter(g => g.id !== goalId);
    saveData(data);
    closeModal();
    renderGoals(container);
    showToast(`${goal.name} deleted`, 'info');
  });
}

// ─── Transfer Handler ──────────────────────────────────────
function handleTransfer(data, currency, container) {
  const amountInput = document.getElementById('transfer-amount');
  const goalSelect = document.getElementById('transfer-goal');

  if (!amountInput || !goalSelect) return;

  const amount = parseFloat(amountInput.value);
  const goalId = goalSelect.value;

  if (!amount || amount <= 0) {
    showToast('Enter a valid amount', 'error');
    return;
  }

  const goalIdx = data.goals.findIndex(g => g.id === goalId);
  if (goalIdx === -1) {
    showToast('Select a valid goal', 'error');
    return;
  }

  data.goals[goalIdx].currentAmount += amount;

  // Check milestones
  const milestoneResults = checkGoalMilestones(data.goals);
  if (milestoneResults) {
    data.goals = milestoneResults.updatedGoals;
    saveData(data);
  }

  const goalName = data.goals[goalIdx].name;
  showToast(`${formatCurrency(amount, currency)} transferred to ${goalName}!`, 'success');

  const milestoneHits = milestoneResults?.celebrations;
  if (milestoneHits && milestoneHits.length > 0) {
    setTimeout(() => {
      milestoneHits.forEach(m => {
        showToast(`🎉 ${m.goalName}: ${m.milestone}% milestone reached!`, 'success');
      });
      if (data.settings?.enableCelebrations) {
        launchConfetti();
      }
    }, 300);
  }

  renderGoals(container);
}
