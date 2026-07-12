/* ============================================================
   CashPilot — Interactive Budget Simulator
   Visual playground for testing changes in real time
   ============================================================ */

import { loadData, saveData, getAllCategories, getEmoji3DHTML } from '../utils/storage.js';
import { formatCurrency, formatPercent } from '../utils/format.js';
import { TIERS, CATEGORIES, HEALTH_LABELS } from '../utils/constants.js';
import { calculateAllocation } from '../engine/allocator.js';
import { calculateHealthScore } from '../engine/health.js';
import { renderWaterfall } from '../components/waterfall.js';
import { showModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';

/**
 * Render the Simulator page.
 * @param {HTMLElement} container
 */
export function renderSimulator(container) {
  const liveData = loadData();
  if (!liveData) {
    container.innerHTML = '<p class="cp-text-muted cp-text-center">No data found. Please complete onboarding first.</p>';
    return;
  }

  const currency = liveData.profile?.currency || 'EUR';

  // Clone live data as initial simulated state
  let simData = JSON.parse(JSON.stringify(liveData));
  const allCats = getAllCategories(simData);

  // Render Page Layout
  container.innerHTML = `
    <div class="cp-page-header cp-animate-fade-in-up">
      <div>
        <h1 class="cp-heading-lg">Interactive Simulator</h1>
        <p class="cp-text-muted">Adjust sliders to visually experiment with your budget and see the impact instantly.</p>
      </div>
    </div>

    <div class="cp-grid cp-grid--2 cp-animate-fade-in-up cp-stagger-1">
      <!-- Left Column: Controls -->
      <div class="cp-card cp-glass" style="max-height: 85vh; overflow-y: auto; padding-right: var(--space-4);">
        <h3 class="cp-card-title" style="margin-bottom: var(--space-5);">Simulation Tuning</h3>

        <!-- Section: Income -->
        <div class="cp-sim-section" style="margin-bottom: var(--space-6);">
          <h4 style="margin-bottom: var(--space-3); color: var(--accent-primary); font-size: var(--text-md); border-bottom: 1px solid var(--border-subtle); padding-bottom: 4px;">💰 Income</h4>
          
          <div class="cp-slider-group">
            <div class="cp-slider-header">
              <span>Salary</span>
              <span class="cp-slider-value" id="val-salary">${formatCurrency(simData.income.salary, currency, true)}</span>
            </div>
            <input type="range" class="cp-slider sim-input" data-key="salary" min="0" max="10000" step="100" value="${simData.income.salary}">
          </div>

          <div class="cp-slider-group">
            <div class="cp-slider-header">
              <span>Side Income</span>
              <span class="cp-slider-value" id="val-sideincome">${formatCurrency(simData.income.sideIncome, currency, true)}</span>
            </div>
            <input type="range" class="cp-slider sim-input" data-key="sideIncome" min="0" max="5000" step="50" value="${simData.income.sideIncome}">
          </div>
        </div>

        <!-- Section: Expenses -->
        <div class="cp-sim-section" style="margin-bottom: var(--space-6);">
          <h4 style="margin-bottom: var(--space-3); color: var(--tier-1); font-size: var(--text-md); border-bottom: 1px solid var(--border-subtle); padding-bottom: 4px;">💸 Expenses</h4>
          
          <div id="sim-expenses-list">
            ${renderExpenseSliders(simData.expenses || [], currency, allCats)}
          </div>
        </div>

        <!-- Section: Goals -->
        <div class="cp-sim-section">
          <h4 style="margin-bottom: var(--space-3); color: var(--tier-3); font-size: var(--text-md); border-bottom: 1px solid var(--border-subtle); padding-bottom: 4px;">🎯 Goals</h4>
          
          <div id="sim-goals-list">
            ${renderGoalSliders(simData.goals || [], currency)}
          </div>
        </div>
      </div>

      <!-- Right Column: Results & Graphs -->
      <div class="cp-card cp-glass" style="display: flex; flex-direction: column; gap: var(--space-5);">
        <h3 class="cp-card-title">Simulated Forecast</h3>

        <!-- Health Pulse -->
        <div style="display: flex; flex-direction: column; align-items: center; gap: var(--space-4); margin-bottom: var(--space-2);">
          <div class="cp-gauge" id="sim-gauge" style="--gauge-value: 0; --gauge-color: var(--accent-primary)">
            <div class="cp-gauge-inner">
              <span class="cp-gauge-value" id="sim-gauge-value">0</span>
              <span class="cp-gauge-label" id="sim-gauge-label">Starting</span>
            </div>
          </div>
          <p class="cp-text-muted cp-text-center cp-text-sm" id="sim-gauge-message" style="max-width: 320px;"></p>
        </div>

        <!-- Component bars -->
        <div class="cp-health-bars" id="sim-health-bars" style="margin-bottom: var(--space-2);"></div>

        <!-- Warning Alerts -->
        <div id="sim-alert-panel" style="margin-bottom: var(--space-2);"></div>

        <!-- Goal Completion Timeline -->
        <div>
          <h4 style="margin-bottom: var(--space-3); font-size: var(--text-sm); font-weight: var(--weight-semibold); color: var(--text-secondary);">Goal Completion Timeline</h4>
          <div id="sim-timeline-container" style="display: flex; flex-direction: column; gap: var(--space-3); margin-bottom: var(--space-4);"></div>
        </div>

        <!-- Waterfall Visualization -->
        <div>
          <h4 style="margin-bottom: var(--space-3); font-size: var(--text-sm); font-weight: var(--weight-semibold); color: var(--text-secondary);">Priority Waterfall</h4>
          <div id="sim-waterfall-container"></div>
        </div>

        <!-- Actions -->
        <div class="cp-card-footer" style="margin-top: auto; border-top: 1px solid var(--border-subtle); padding-top: var(--space-4);">
          <button class="cp-btn cp-btn-outline" id="sim-reset-btn">Reset Simulation</button>
          <button class="cp-btn cp-btn-primary" id="sim-apply-btn">Apply to Live Budget</button>
        </div>
      </div>
    </div>
  `;

  // ── Attach Event Listeners ──
  const sliders = container.querySelectorAll('.sim-input');
  sliders.forEach(slider => {
    slider.addEventListener('input', (e) => {
      handleSliderInput(e.target, simData, currency);
    });
  });

  container.querySelector('#sim-reset-btn').addEventListener('click', () => {
    renderSimulator(container);
    showToast('Simulation reset to live settings', 'info');
  });

  container.querySelector('#sim-apply-btn').addEventListener('click', () => {
    handleApplySim(simData);
  });

  // Run initial calculation update
  updateSimulationOutput(simData, container, currency);
}

// ─── Slider Layout Generators ──────────────────────────────

function renderExpenseSliders(expenses, currency, allCats) {
  const active = expenses.filter(e => e.isActive);
  if (active.length === 0) {
    return '<p class="cp-text-muted cp-text-sm">No active planned expenses. Go to the Expenses tab to add them.</p>';
  }

  // Sort by Tier then by category name
  const sorted = [...active].sort((a, b) => {
    if (a.tier !== b.tier) return a.tier - b.tier;
    return a.category.localeCompare(b.category);
  });

  return sorted.map(e => {
    const planned = e.isAnnual ? e.amount / 12 : e.amount;
    const catIcon = allCats[e.category]?.icon || '📦';
    const catName = allCats[e.category]?.name || e.category;
    const maxVal = Math.max(1000, Math.ceil(planned * 2.5 / 100) * 100);

    return `
      <div class="cp-slider-group">
        <div class="cp-slider-header">
          <div class="cp-slider-title-wrap" style="display: inline-flex; align-items: center; gap: var(--space-2);">
            <span>${getEmoji3DHTML(catIcon, '22px')}</span>
            <span>${catName} <span class="cp-text-xs cp-text-muted">(Tier ${e.tier})</span></span>
          </div>
          <span class="cp-slider-value" id="val-${e.id}">${formatCurrency(planned, currency, true)}</span>
        </div>
        <input type="range" class="cp-slider sim-input" data-id="${e.id}" data-type="expense" min="0" max="${maxVal}" step="10" value="${planned}">
      </div>
    `;
  }).join('');
}

function renderGoalSliders(goals, currency) {
  if (!goals || goals.length === 0) {
    return '<p class="cp-text-muted cp-text-sm">No savings goals created. Go to the Goals tab to add them.</p>';
  }

  return goals.map(g => {
    const planned = g.monthlyAllocation || 0;
    const maxVal = Math.max(1000, Math.ceil(planned * 2.5 / 100) * 100);

    return `
      <div class="cp-slider-group">
        <div class="cp-slider-header">
          <div class="cp-slider-title-wrap" style="display: inline-flex; align-items: center; gap: var(--space-2);">
            <span>${getEmoji3DHTML(g.icon || '🎯', '22px')}</span>
            <span>${g.name}</span>
          </div>
          <span class="cp-slider-value" id="val-${g.id}">${formatCurrency(planned, currency, true)}</span>
        </div>
        <input type="range" class="cp-slider sim-input" data-id="${g.id}" data-type="goal" min="0" max="${maxVal}" step="10" value="${planned}">
      </div>
    `;
  }).join('');
}

// ─── Simulation Event Handlers ─────────────────────────────

function handleSliderInput(slider, simData, currency) {
  const type = slider.dataset.type;
  const key = slider.dataset.key;
  const id = slider.dataset.id;
  const val = Number(slider.value);

  // 1. Update matching value inside simulated data
  if (key) {
    if (key === 'salary') {
      simData.income.salary = val;
      document.getElementById('val-salary').textContent = formatCurrency(val, currency, true);
    } else if (key === 'sideIncome') {
      simData.income.sideIncome = val;
      document.getElementById('val-sideincome').textContent = formatCurrency(val, currency, true);
    }
  } else if (type === 'expense') {
    const expense = simData.expenses.find(e => e.id === id);
    if (expense) {
      if (expense.isAnnual) {
        expense.amount = val * 12;
      } else {
        expense.amount = val;
      }
      document.getElementById(`val-${id}`).textContent = formatCurrency(val, currency, true);
    }
  } else if (type === 'goal') {
    const goal = simData.goals.find(g => g.id === id);
    if (goal) {
      goal.monthlyAllocation = val;
      document.getElementById(`val-${id}`).textContent = formatCurrency(val, currency, true);
    }
  }

  // 2. Refresh output panels
  updateSimulationOutput(simData, document.getElementById('page-container'), currency);
}

function updateSimulationOutput(simData, container, currency) {
  // Engines
  const allocation = calculateAllocation(simData.income, simData.expenses, simData.goals, simData.settings);
  const health = calculateHealthScore(simData.income, simData.expenses, simData.goals, simData.settings);

  // Score
  const score = health?.overall ?? 0;
  const healthLabel = getHealthLabel(score);

  // Update Gauge
  const gauge = container.querySelector('#sim-gauge');
  const gaugeVal = container.querySelector('#sim-gauge-value');
  const gaugeLabel = container.querySelector('#sim-gauge-label');
  const gaugeMsg = container.querySelector('#sim-gauge-message');

  if (gauge) {
    gauge.style.setProperty('--gauge-value', score);
    gauge.style.setProperty('--gauge-color', healthLabel.color);
  }
  if (gaugeVal) gaugeVal.textContent = score;
  if (gaugeLabel) gaugeLabel.textContent = healthLabel.label;
  if (gaugeMsg) gaugeMsg.textContent = healthLabel.message;

  // Update component bars
  const bars = container.querySelector('#sim-health-bars');
  if (bars) {
    bars.innerHTML = renderHealthBars(health);
  }

  // Update warning alerts
  const totalIncome = (simData.income.salary || 0) + (simData.income.sideIncome || 0);
  const totalExpenses = (simData.expenses || [])
    .filter(e => e.isActive)
    .reduce((sum, e) => sum + (e.isAnnual ? e.amount / 12 : e.amount), 0);
  const totalGoalAlloc = (simData.goals || [])
    .reduce((sum, g) => sum + (g.monthlyAllocation || 0), 0);
  const totalCommits = totalExpenses + totalGoalAlloc;
  const surplus = totalIncome - totalCommits;

  const alertPanel = container.querySelector('#sim-alert-panel');
  if (alertPanel) {
    if (surplus < 0) {
      alertPanel.innerHTML = `
        <div class="cp-alert cp-alert-danger cp-animate-fade-in" style="display: flex; align-items: flex-start; gap: var(--space-3); border-left: 4px solid var(--color-danger); padding: var(--space-3) var(--space-4); border-radius: var(--radius-md); background: hsla(350, 70%, 58%, 0.04);">
          <span style="font-size: var(--text-lg); line-height: 1;">⚠️</span>
          <div>
            <h5 style="margin-bottom: 2px; font-weight: var(--weight-bold); font-size: var(--text-sm); color: var(--color-danger);">Allocation Deficit: ${formatCurrency(surplus, currency)}</h5>
            <p class="cp-text-muted cp-text-xs">Your simulated budget commitments exceed your simulated monthly income. Lower your expenses or increase income to balance the budget.</p>
          </div>
        </div>
      `;
    } else {
      alertPanel.innerHTML = `
        <div class="cp-alert cp-alert-success cp-animate-fade-in" style="display: flex; align-items: flex-start; gap: var(--space-3); border-left: 4px solid var(--color-success); padding: var(--space-3) var(--space-4); border-radius: var(--radius-md); background: hsla(150, 60%, 40%, 0.04);">
          <span style="font-size: var(--text-lg); line-height: 1;">✨</span>
          <div>
            <h5 style="margin-bottom: 2px; font-weight: var(--weight-bold); font-size: var(--text-sm); color: var(--color-success);">Balanced Budget! Surplus: ${formatCurrency(surplus, currency)}</h5>
            <p class="cp-text-muted cp-text-xs">Congratulations! Your simulated monthly commitments fit within your simulated income. The surplus will accumulate as safe-to-spend cash.</p>
          </div>
        </div>
      `;
    }
  }

  // Redraw Timeline
  const timelineContainer = container.querySelector('#sim-timeline-container');
  if (timelineContainer) {
    const liveData = loadData() || { goals: [] };
    timelineContainer.innerHTML = renderGoalTimeline(simData.goals, liveData.goals, currency);
  }

  // Redraw Waterfall
  const waterfallContainer = container.querySelector('#sim-waterfall-container');
  if (waterfallContainer) {
    renderWaterfall(waterfallContainer, allocation, currency);
  }
}

// ─── Health Helper Handlers ────────────────────────────────

function getHealthLabel(score) {
  if (score >= 80) return HEALTH_LABELS.thriving;
  if (score >= 60) return HEALTH_LABELS.growing;
  if (score >= 40) return HEALTH_LABELS.building;
  return HEALTH_LABELS.starting;
}

function renderHealthBars(healthResult) {
  const components = [
    { key: 'spending', label: 'Spending', color: 'var(--tier-1)' },
    { key: 'saving', label: 'Saving', color: 'var(--tier-3)' },
    { key: 'debt', label: 'Debt', color: 'var(--tier-2)' },
    { key: 'planning', label: 'Planning', color: 'var(--tier-4)' }
  ];

  return components.map(c => {
    const score = healthResult?.components?.[c.key]?.score ?? 0;
    return `
      <div class="cp-health-bar-row">
        <span class="cp-health-bar-label" style="font-size: var(--text-xs); width: 60px;">${c.label}</span>
        <div class="cp-health-bar-track" style="height: 6px; background: var(--bg-primary); border-radius: var(--radius-full); overflow: hidden; flex: 1;">
          <div class="cp-health-bar-fill" style="width: ${score}%; background: ${c.color}; height: 100%;"></div>
        </div>
        <span class="cp-health-bar-score" style="font-size: var(--text-xs); min-width: 20px; text-align: right;">${score}</span>
      </div>
    `;
  }).join('');
}

// ─── Apply to Live Budget ──────────────────────────────────

function handleApplySim(simData) {
  const content = `
    <div style="display: flex; flex-direction: column; gap: var(--space-4);">
      <p>⚠️ <strong>Are you sure you want to overwrite your active budget?</strong></p>
      <p class="cp-text-muted cp-text-sm">
        This will apply your simulated values directly to your actual live profile, overriding your active monthly planned income, expenses, and savings goals.
      </p>
      <p class="cp-text-sm">
        Your logged transactions, historical data, and check-in streaks will not be affected.
      </p>
      <div class="cp-modal-actions" style="margin-top: var(--space-4); display: flex; justify-content: flex-end; gap: var(--space-3);">
        <button class="cp-btn cp-btn-ghost" id="sim-apply-cancel">Cancel</button>
        <button class="cp-btn cp-btn-primary" id="sim-apply-confirm">Apply Changes</button>
      </div>
    </div>
  `;

  showModal({ title: 'Apply Simulation', content });

  document.getElementById('sim-apply-cancel').addEventListener('click', closeModal);
  document.getElementById('sim-apply-confirm').addEventListener('click', () => {
    // Write simulated data to live storage
    const live = loadData();
    if (live) {
      live.income = simData.income;
      live.expenses = simData.expenses;
      live.goals = simData.goals;
      saveData(live);
    }
    closeModal();
    showToast('Simulation settings applied to your live budget!', 'success');
    
    // Redirect to dashboard to see the active changes
    setTimeout(() => {
      window.location.hash = 'dashboard';
    }, 600);
  });
}

// ─── Goal Forecast Timeline Helpers ──────────────────────────

function getCompletionDateStr(months) {
  if (months === Infinity || isNaN(months) || months <= 0) return '';
  const now = new Date();
  now.setMonth(now.getMonth() + months);
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${monthNames[now.getMonth()]} ${now.getFullYear()}`;
}

function renderGoalTimeline(simGoals, liveGoals, currency) {
  if (!simGoals || simGoals.length === 0) {
    return '<p class="cp-text-muted cp-text-sm">No savings goals created.</p>';
  }

  return simGoals.map(g => {
    const remaining = Math.max(0, g.targetAmount - g.currentAmount);
    const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
    
    let simMonths = Infinity;
    if (g.monthlyAllocation > 0 && remaining > 0) {
      simMonths = Math.ceil(remaining / g.monthlyAllocation);
    }
    
    const liveGoal = liveGoals?.find(lg => lg.id === g.id);
    const liveAllocation = liveGoal ? (liveGoal.monthlyAllocation || 0) : 0;
    let liveMonths = Infinity;
    if (liveAllocation > 0 && remaining > 0) {
      liveMonths = Math.ceil(remaining / liveAllocation);
    }

    let etaHtml = '';
    let badgeHtml = '';

    if (remaining <= 0) {
      etaHtml = '<span style="color: var(--color-success); font-weight: 600;">🎉 Completed!</span>';
    } else if (simMonths === Infinity) {
      etaHtml = '<span class="cp-text-muted">No funding (Never)</span>';
    } else {
      const dateStr = getCompletionDateStr(simMonths);
      etaHtml = `<span>ETA: <strong style="color: var(--text-primary);">${dateStr}</strong> (${simMonths} mo)</span>`;

      if (liveMonths !== Infinity) {
        const diff = liveMonths - simMonths;
        if (diff > 0) {
          badgeHtml = `<span class="cp-badge" style="background: hsla(150, 60%, 40%, 0.15); color: #2ec4a0; font-size: var(--text-xs); padding: 2px 6px; border-radius: var(--radius-sm); font-weight: 600; white-space: nowrap;">${diff} mo faster 🚀</span>`;
        } else if (diff < 0) {
          badgeHtml = `<span class="cp-badge" style="background: hsla(350, 70%, 58%, 0.15); color: #ff5252; font-size: var(--text-xs); padding: 2px 6px; border-radius: var(--radius-sm); font-weight: 600; white-space: nowrap;">${Math.abs(diff)} mo slower 🐢</span>`;
        }
      } else {
        badgeHtml = `<span class="cp-badge" style="background: hsla(200, 75%, 55%, 0.15); color: #3db8e8; font-size: var(--text-xs); padding: 2px 6px; border-radius: var(--radius-sm); font-weight: 600; white-space: nowrap;">New funding 🌟</span>`;
      }
    }

    return `
      <div class="cp-timeline-item" style="padding: var(--space-3); background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-subtle); border-radius: var(--radius-md);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-2);">
          <div style="display: flex; align-items: center; gap: var(--space-2);">
            <span>${getEmoji3DHTML(g.icon || '🎯', '20px')}</span>
            <span style="font-weight: 600; font-size: var(--text-sm);">${g.name}</span>
          </div>
          <div style="display: flex; align-items: center; gap: var(--space-2);">
            ${badgeHtml}
            <span style="font-size: var(--text-xs); color: var(--text-muted); font-weight: 500;">${formatCurrency(g.currentAmount, currency, true)} / ${formatCurrency(g.targetAmount, currency, true)}</span>
          </div>
        </div>
        
        <div class="cp-goal-progress-bar" style="height: 6px; background: var(--bg-primary); border-radius: var(--radius-full); overflow: hidden; margin-bottom: var(--space-2); position: relative;">
          <div style="width: ${pct}%; background: ${g.color || 'var(--accent-primary)'}; height: 100%; border-radius: var(--radius-full);"></div>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; font-size: var(--text-xs); color: var(--text-secondary);">
          <span>Simulated: <strong style="color: var(--text-primary);">${formatCurrency(g.monthlyAllocation, currency)}/mo</strong></span>
          ${etaHtml}
        </div>
      </div>
    `;
  }).join('');
}
