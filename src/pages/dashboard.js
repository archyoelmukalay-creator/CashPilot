/* ============================================================
   CashPilot — Dashboard Page
   The main financial command center
   ============================================================ */

import { loadData, saveData, addTransaction, deleteTransaction, getAllCategories, getEmoji3DHTML } from '../utils/storage.js';
import { formatCurrency, formatPercent, getDaysRemaining, getToday, monthsUntil, getCurrentMonthKey, formatDate } from '../utils/format.js';
import { TIERS, CATEGORIES, HEALTH_LABELS } from '../utils/constants.js';
import { calculateAllocation } from '../engine/allocator.js';
import { calculateHealthScore } from '../engine/health.js';
import { generateSuggestions } from '../engine/suggestions.js';
import { processCheckIn, checkGoalMilestones } from '../engine/streaks.js';
import { createDonutChart } from '../components/charts.js';
import { renderWaterfall } from '../components/waterfall.js';
import { renderLeakyBucket } from '../components/bucket.js';
import { showToast } from '../components/toast.js';
import { launchConfetti } from '../components/confetti.js';
import { showModal, closeModal } from '../components/modal.js';

/**
 * Resolve priority tier for a given category key (copied for local calculations).
 */
function getCategoryTier(categoryKey, data) {
  const std = CATEGORIES[categoryKey];
  if (std) return std.defaultTier;
  const custom = (data.customCategories || []).find(c => c.id === categoryKey);
  if (custom) return custom.defaultTier;
  const key = categoryKey.toLowerCase();
  if (['housing', 'groceries', 'transport', 'utilities', 'insurance', 'baby', 'medical'].some(k => key.includes(k))) return 1;
  if (['contributions', 'debt', 'tithe', 'loan', 'family'].some(k => key.includes(k))) return 2;
  if (['emergency', 'saving', 'investment', 'travel', 'education'].some(k => key.includes(k))) return 3;
  return 4;
}

/**
 * Get next month key (YYYY-MM).
 */
function getNextMonthKey(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}`;
}

/**
 * Render the dashboard page.
 * @param {HTMLElement} container
 * @param {string}      selectedMonthKey - Selected month key YYYY-MM
 */
export function renderDashboard(container, selectedMonthKey = null) {
  const data = loadData();
  if (!data) {
    container.innerHTML = '<p class="cp-text-muted cp-text-center">No data found. Please complete setup.</p>';
    return;
  }

  const allCats = getAllCategories(data);
  const currency = data.profile?.currency || 'EUR';

  // ── Month Selection Resolution ──
  const currentMonthKey = getCurrentMonthKey();
  if (!selectedMonthKey) {
    selectedMonthKey = currentMonthKey;
  }
  const nextMonthKey = getNextMonthKey(currentMonthKey);
  const isCurrentMonth = selectedMonthKey === currentMonthKey;
  const isFutureMonth = selectedMonthKey === nextMonthKey;
  const isPastMonth = selectedMonthKey < currentMonthKey;

  // Build dropdown options
  const monthOptions = (data.history || []).map(h => h.monthKey).filter(Boolean);
  if (!monthOptions.includes(currentMonthKey)) {
    monthOptions.push(currentMonthKey);
  }
  if (!monthOptions.includes(nextMonthKey)) {
    monthOptions.push(nextMonthKey);
  }
  monthOptions.sort().reverse();

  // ── Compute monthly budget variables ──
  let totalIncome = 0;
  let totalExpenses = 0;
  let totalGoalAlloc = 0;
  let healthScore = 0;
  const tierSums = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const transactions = data.transactions || [];
  const currentMonthTx = transactions.filter(tx => tx.date.startsWith(selectedMonthKey));
  const categorySpent = {};
  currentMonthTx.forEach(tx => {
    if (tx.category) {
      categorySpent[tx.category] = (categorySpent[tx.category] || 0) + Number(tx.amount);
    }
  });

  let allocation = null;
  let healthResult = null;
  let suggestions = [];
  const activeExpenses = (data.expenses || []).filter(e => e.isActive);

  if (isCurrentMonth) {
    totalIncome = (data.income?.salary || 0) + (data.income?.sideIncome || 0);
    totalExpenses = activeExpenses.reduce((sum, e) => sum + (e.isAnnual ? e.amount / 12 : e.amount), 0);
    totalGoalAlloc = (data.goals || []).reduce((sum, g) => sum + (g.monthlyAllocation || 0), 0);
    
    // Engine calculations
    allocation = calculateAllocation(data.income, data.expenses, data.goals, data.settings);
    healthResult = calculateHealthScore(data.income, data.expenses, data.goals, data.settings);
    healthScore = healthResult?.overall ?? 0;
    suggestions = generateSuggestions(data.income, data.expenses, data.goals, allocation, healthResult);

    // Process check-in & milestones (only on active month load)
    const checkInResult = processCheckIn(data.engagement);
    if (checkInResult) {
      data.engagement = checkInResult;
      saveData(data);
    }

    const milestoneResults = checkGoalMilestones(data.goals);
    if (milestoneResults?.celebrations?.length > 0) {
      data.goals = milestoneResults.updatedGoals;
      saveData(data);
      setTimeout(() => {
        milestoneResults.celebrations.forEach(m => {
          showToast(`🎉 ${m.goalName}: ${m.milestone}% milestone reached!`, 'success');
        });
        launchConfetti();
      }, 600);
    }

    activeExpenses.forEach(e => {
      const monthly = e.isAnnual ? e.amount / 12 : e.amount;
      tierSums[e.tier] = (tierSums[e.tier] || 0) + monthly;
    });
  } else if (isFutureMonth) {
    totalIncome = (data.income?.salary || 0) + (data.income?.sideIncome || 0);
    totalExpenses = activeExpenses.reduce((sum, e) => sum + (e.isAnnual ? e.amount / 12 : e.amount), 0);
    totalGoalAlloc = (data.goals || []).reduce((sum, g) => sum + (g.monthlyAllocation || 0), 0);

    allocation = calculateAllocation(data.income, data.expenses, data.goals, data.settings);
    healthResult = calculateHealthScore(data.income, data.expenses, data.goals, data.settings);
    healthScore = healthResult?.overall ?? 0;

    activeExpenses.forEach(e => {
      const monthly = e.isAnnual ? e.amount / 12 : e.amount;
      tierSums[e.tier] = (tierSums[e.tier] || 0) + monthly;
    });
  } else {
    // Past archived month
    const historyEntry = (data.history || []).find(h => h.monthKey === selectedMonthKey);
    if (historyEntry) {
      totalIncome = historyEntry.totalIncome || 0;
      totalExpenses = historyEntry.totalExpenses || 0;
      totalGoalAlloc = historyEntry.savings || 0;
      healthScore = historyEntry.healthScore || 0;
    }

    // Distribute actual spending
    currentMonthTx.forEach(t => {
      if (t.type === 'saving') {
        tierSums[3] = (tierSums[3] || 0) + Number(t.amount);
      } else {
        const tier = getCategoryTier(t.category, data);
        tierSums[tier] = (tierSums[tier] || 0) + Number(t.amount);
      }
    });

    const totalTierSpent = Object.values(tierSums).reduce((sum, v) => sum + v, 0);
    if (totalTierSpent === 0) {
      tierSums[1] = totalExpenses * 0.6;
      tierSums[2] = totalExpenses * 0.15;
      tierSums[3] = totalGoalAlloc;
      tierSums[4] = totalExpenses * 0.25;
    }

    allocation = {
      totalIncome: totalIncome,
      tiers: {
        1: { total: tierSums[1], percent: totalIncome > 0 ? (tierSums[1] / totalIncome) * 100 : 0, expenses: [] },
        2: { total: tierSums[2], percent: totalIncome > 0 ? (tierSums[2] / totalIncome) * 100 : 0, expenses: [] },
        3: { total: tierSums[3], percent: totalIncome > 0 ? (tierSums[3] / totalIncome) * 100 : 0, expenses: [] },
        4: { total: tierSums[4], percent: totalIncome > 0 ? (tierSums[4] / totalIncome) * 100 : 0, expenses: [] }
      }
    };
  }

  // ── Calculated metrics ──
  const daysLeft = getDaysRemaining();
  const freeAmount = Math.max(0, totalIncome - totalExpenses - totalGoalAlloc);

  let totalLifestyleSpent = 0;
  let totalOverspentEssentials = 0;
  activeExpenses.forEach(e => {
    const plannedAmount = e.isAnnual ? e.amount / 12 : e.amount;
    const spent = categorySpent[e.category] || 0;
    if (e.tier === 4) {
      totalLifestyleSpent += spent;
    } else if (e.tier === 1 || e.tier === 2) {
      if (spent > plannedAmount) {
        totalOverspentEssentials += (spent - plannedAmount);
      }
    }
  });

  let totalMiscSpent = 0;
  currentMonthTx.forEach(tx => {
    const isPlannedExpense = activeExpenses.some(e => e.category === tx.category);
    if (!isPlannedExpense) {
      totalMiscSpent += Number(tx.amount);
    }
  });

  const totalDiscretionarySpent = totalLifestyleSpent + totalOverspentEssentials + totalMiscSpent;
  const plannedSafeToSpend = allocation?.safeToSpend ?? freeAmount;
  const monthlyRemaining = Math.max(0, plannedSafeToSpend - totalDiscretionarySpent);
  const dailySafe = daysLeft > 0 ? monthlyRemaining / daysLeft : 0;
  const surplus = totalIncome - totalExpenses - totalGoalAlloc;

  // Health label
  const healthLabel = getHealthLabel(healthScore);

  // ── Build HTML ──
  container.innerHTML = `
    <!-- Dashboard Header Controls -->
    <div class="cp-page-header cp-animate-fade-in-up" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-5);">
      <div>
        <h1 class="cp-heading-lg" style="margin: 0;">Command Center</h1>
        <p class="cp-text-muted" style="margin: 0;">Track your safe-to-spend allowance and prioritize goals</p>
      </div>
      <div style="display: flex; align-items: center; gap: var(--space-3);">
        <select class="cp-select cp-select--compact" id="dashboard-month-select" style="min-width: 140px; margin-bottom: 0;">
          ${monthOptions.map(m => `
            <option value="${m}" ${m === selectedMonthKey ? 'selected' : ''}>📆 ${formatDate(m)}</option>
          `).join('')}
        </select>
        
        ${isCurrentMonth ? `
          <button class="cp-btn cp-btn-secondary cp-btn-sm" id="dashboard-close-month-btn">
            🔒 Close Month
          </button>
        ` : ''}
        
        ${isFutureMonth ? `
          <button class="cp-btn cp-btn-primary cp-btn-sm" id="dashboard-start-month-btn">
            🚀 Start Month
          </button>
        ` : ''}
      </div>
    </div>

    <!-- Safe-to-Spend Hero / Archival / Preview WELCOME block -->
    ${isCurrentMonth ? `
      <section class="cp-safe-to-spend cp-animate-fade-in-up">
        <div class="cp-safe-to-spend-glow"></div>
        <div class="cp-safe-to-spend-content">
          <p class="cp-safe-to-spend-label">Daily Safe-to-Spend</p>
          <h1 class="cp-safe-to-spend-amount">${formatCurrency(dailySafe, currency)}</h1>
          <p class="cp-safe-to-spend-sub">
            ${formatCurrency(monthlyRemaining, currency)} remaining this month · ${daysLeft} day${daysLeft !== 1 ? 's' : ''} left
          </p>
        </div>
      </section>
    ` : isFutureMonth ? `
      <section class="cp-safe-to-spend cp-animate-fade-in-up" style="background: linear-gradient(135deg, var(--bg-elevated), var(--bg-secondary)); border: 1px dashed var(--border-default);">
        <div class="cp-safe-to-spend-content" style="padding-block: var(--space-4);">
          <p class="cp-safe-to-spend-label">${formatDate(selectedMonthKey)} Preview</p>
          <h1 class="cp-safe-to-spend-amount" style="font-size: var(--text-2xl); margin-block: var(--space-2);">Not Yet Active</h1>
          <p class="cp-safe-to-spend-sub" style="max-width: 480px; margin: 0 auto; opacity: 0.8;">
            This month's budget is in preparation. Click "Start Month" to activate it, which will archive ${formatDate(currentMonthKey)} and reset your safe-to-spend tracking.
          </p>
        </div>
      </section>
    ` : `
      <section class="cp-safe-to-spend cp-animate-fade-in-up" style="background: linear-gradient(135deg, hsla(270, 60%, 65%, 0.1), hsla(200, 75%, 55%, 0.08)); border: 1px solid var(--border-subtle);">
        <div class="cp-safe-to-spend-glow"></div>
        <div class="cp-safe-to-spend-content">
          <p class="cp-safe-to-spend-label">${formatDate(selectedMonthKey)} Archived Report</p>
          <h1 class="cp-safe-to-spend-amount">${formatCurrency(surplus, currency)}</h1>
          <p class="cp-safe-to-spend-sub">
            Final Monthly Surplus achieved · Health Score: ${healthScore}/100
          </p>
        </div>
      </section>
    `}

    <!-- Kakeibo Leaky Bucket -->
    <section class="cp-card cp-glass cp-animate-fade-in-up cp-stagger-1" style="margin-top: var(--space-6);">
      ${renderLeakyBucket(totalIncome, tierSums[1], totalDiscretionarySpent, currency)}
    </section>

    <!-- Stats Row -->
    <section class="cp-grid cp-grid--4 cp-animate-fade-in-up cp-stagger-1">
      ${renderStatCard('💰', 'Total Income', `
        <span style="display: inline-flex; align-items: center; gap: 8px;">
          ${formatCurrency(totalIncome, currency)}
          ${isCurrentMonth ? `<button class="cp-btn-edit-income" id="dashboard-edit-income-btn" title="Edit Net Salary" style="background: none; border: none; cursor: pointer; padding: 2px; font-size: 14px; display: inline-flex; align-items: center; transition: transform var(--duration-fast);">📝</button>` : ''}
        </span>
      `, isCurrentMonth ? data.history : null)}
      ${renderStatCard('🔒', isPastMonth ? 'Total Spent' : 'Total Committed', formatCurrency(isPastMonth ? totalExpenses : (tierSums[1] + tierSums[2]), currency))}
      ${renderStatCard('🎯', isPastMonth ? 'Savings Saved' : 'Goals Funded', formatCurrency(totalGoalAlloc, currency))}
      ${renderStatCard('✨', 'Free Cash', formatCurrency(freeAmount, currency))}
    </section>

    <!-- Two Column: Budget Progress + Transaction Logger -->
    <section class="cp-grid cp-grid--2 cp-animate-fade-in-up cp-stagger-1-5" style="margin-top: var(--space-6);">
      <!-- Budget Progress -->
      <div class="cp-card cp-glass" id="dashboard-progress">
        <h3 class="cp-card-title">${isPastMonth ? 'Actual Spending Distribution' : 'Monthly Budget Progress'}</h3>
        <p class="cp-text-muted cp-text-sm" style="margin-bottom: var(--space-4);">${isPastMonth ? 'How much you actually spent per category.' : 'Real-time spending vs your planned budget.'}</p>
        <div class="cp-progress-list">
          ${renderCategoryProgress(data.expenses || [], categorySpent, currency, allCats, isCurrentMonth)}
        </div>
      </div>

      <!-- Transaction Logger Card -->
      ${isCurrentMonth ? `
        <div class="cp-card cp-glass" id="dashboard-logger">
          <h3 class="cp-card-title">Log Transaction</h3>
          <p class="cp-text-muted cp-text-sm" style="margin-bottom: var(--space-4);">Record new expenses to track your safe-to-spend allowance.</p>
          <form id="tx-log-form" class="cp-tx-form">
            <div class="cp-input-group">
              <label class="cp-input-label cp-input-label-required" for="tx-description">Description</label>
              <input type="text" id="tx-description" class="cp-input" placeholder="e.g. Groceries supermarket" required />
            </div>
            <div class="cp-grid cp-grid--2" style="gap: var(--space-4); margin-bottom: 0; grid-template-columns: 1fr 1fr;">
              <div class="cp-input-group">
                <label class="cp-input-label cp-input-label-required" for="tx-amount">Amount</label>
                <input type="number" id="tx-amount" class="cp-input" placeholder="e.g. 42.50" step="0.01" min="0.01" required />
              </div>
              <div class="cp-input-group">
                <label class="cp-input-label cp-input-label-required" for="tx-category">Category</label>
                <select id="tx-category" class="cp-select" required>
                  <option value="" disabled selected>Select category</option>
                  ${Object.entries(allCats).map(([key, cat]) => `
                    <option value="${key}">${cat.icon} ${cat.name}</option>
                  `).join('')}
                </select>
              </div>
            </div>
            <div class="cp-input-group">
              <label class="cp-input-label cp-input-label-required" for="tx-date">Date</label>
              <input type="date" id="tx-date" class="cp-input" value="${getToday()}" required />
            </div>
            <button type="submit" class="cp-btn cp-btn-primary" style="margin-top: var(--space-2);">Log Spending</button>
          </form>
        </div>
      ` : `
        <div class="cp-card cp-glass" id="dashboard-logger" style="display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 250px; text-align: center; padding: var(--space-6);">
          <span style="font-size: var(--text-2xl); margin-bottom: var(--space-3);">${getEmoji3DHTML('🔒', '44px')}</span>
          <h4 style="font-weight: 600; margin-bottom: var(--space-2); color: var(--text-primary);">Month is Locked</h4>
          <p class="cp-text-muted cp-text-sm" style="max-width: 280px; margin: 0 auto;">
            ${isPastMonth 
              ? `This month (${formatDate(selectedMonthKey)}) has been completed and archived. Logging is disabled.` 
              : `This month (${formatDate(selectedMonthKey)}) is not yet active. You must activate it to start tracking.`}
          </p>
        </div>
      `}
    </section>

    <!-- Two Column: Health + Allocation -->
    <section class="cp-grid cp-grid--2 cp-animate-fade-in-up cp-stagger-2">
      <!-- Financial Pulse -->
      <div class="cp-card cp-glass" id="dashboard-health">
        <h3 class="cp-card-title">Financial Pulse</h3>
        <div style="display: flex; justify-content: center; margin-block: var(--space-5);">
          <div class="cp-gauge" style="--gauge-value: ${healthScore}; --gauge-color: ${healthLabel.color}">
            <div class="cp-gauge-inner">
              <span class="cp-gauge-value">${healthScore}</span>
              <span class="cp-gauge-label">${healthLabel.label}</span>
            </div>
          </div>
        </div>
        <p class="cp-text-muted cp-text-center cp-text-sm">${healthLabel.message}</p>
        <div class="cp-health-bars">
          ${renderHealthBars(healthResult)}
        </div>
      </div>

      <!-- Allocation Overview -->
      <div class="cp-card cp-glass" id="dashboard-allocation">
        <h3 class="cp-card-title">${isPastMonth ? 'Spending Distribution' : 'Allocation Overview'}</h3>
        <div class="cp-chart-container">
          <canvas id="allocation-chart" width="280" height="280"></canvas>
        </div>
        <div class="cp-allocation-legend">
          ${Object.entries(TIERS).map(([tier, info]) => {
            const amount = tierSums[tier] || 0;
            const pct = totalIncome > 0 ? (amount / totalIncome) * 100 : 0;
            return `
              <div class="cp-allocation-legend-item">
                <span class="cp-allocation-legend-dot" style="background: ${info.colorHex}"></span>
                <span class="cp-allocation-legend-name">${info.name}</span>
                <span class="cp-allocation-legend-value">${formatCurrency(amount, currency, true)}</span>
                <span class="cp-allocation-legend-pct">${formatPercent(pct)}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </section>

    <!-- Priority Waterfall -->
    <section class="cp-card cp-glass cp-animate-fade-in-up cp-stagger-3" id="dashboard-waterfall">
      <h3 class="cp-card-title">${isPastMonth ? 'Waterfall of Actual Spending' : 'Priority Waterfall'}</h3>
      <div id="waterfall-container"></div>
    </section>

    <!-- Recent Transactions -->
    <section class="cp-card cp-glass cp-animate-fade-in-up cp-stagger-3-5" id="dashboard-transactions" style="margin-top: var(--space-6);">
      <h3 class="cp-card-title">${isPastMonth ? 'Transaction History' : 'Recent Transactions'}</h3>
      <p class="cp-text-muted cp-text-sm" style="margin-bottom: var(--space-4);">${isPastMonth ? `Transactions logged in ${formatDate(selectedMonthKey)}.` : 'Track and review your logged expenses for this month.'}</p>
      <div class="cp-tx-list">
        ${renderRecentTransactions(currentMonthTx, currency, allCats)}
      </div>
    </section>

    <!-- Goals Progress -->
    <section class="cp-card cp-glass cp-animate-fade-in-up cp-stagger-4" id="dashboard-goals">
      <h3 class="cp-card-title">Goals Progress</h3>
      <div class="cp-grid cp-grid--responsive" id="goals-progress-grid">
        ${renderGoalsProgress(data.goals || [], currency)}
      </div>
      ${(!data.goals || data.goals.length === 0) ? '<p class="cp-text-muted cp-text-center">No goals set yet. <a href="#goals" class="cp-link">Add a goal</a></p>' : ''}
    </section>

    <!-- Smart Suggestions (Only visible on current active month) -->
    ${isCurrentMonth && suggestions.length > 0 ? `
      <section class="cp-card cp-glass cp-animate-fade-in-up cp-stagger-5" id="dashboard-suggestions">
        <h3 class="cp-card-title">Smart Suggestions</h3>
        <div class="cp-suggestions-list">
          ${renderSuggestions(suggestions)}
        </div>
      </section>
    ` : ''}
  `;

  // ── Post-render: draw charts ──
  requestAnimationFrame(() => {
    // Donut chart
    const chartCanvas = document.getElementById('allocation-chart');
    if (chartCanvas) {
      const tierEntries = Object.entries(TIERS);
      const chartData = {
        labels: tierEntries.map(([, info]) => info.name),
        values: tierEntries.map(([tier]) => tierSums[tier] || 0),
        colors: tierEntries.map(([, info]) => info.colorHex)
      };
      createDonutChart(chartCanvas, chartData);
    }

    // Waterfall
    const waterfallContainer = document.getElementById('waterfall-container');
    if (waterfallContainer) {
      renderWaterfall(waterfallContainer, allocation, currency);
    }

    // Animate progress bars
    document.querySelectorAll('.cp-goal-progress-fill').forEach(bar => {
      const target = bar.dataset.progress;
      requestAnimationFrame(() => {
        bar.style.width = `${target}%`;
      });
    });

    // Form submission binding
    const logForm = container.querySelector('#tx-log-form');
    if (logForm) {
      logForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const desc = container.querySelector('#tx-description').value.trim();
        const amount = Number(container.querySelector('#tx-amount').value);
        const cat = container.querySelector('#tx-category').value;
        const date = container.querySelector('#tx-date').value;

        if (!desc || isNaN(amount) || amount <= 0 || !cat || !date) {
          showToast('Please fill in all fields correctly', 'error');
          return;
        }

        addTransaction({
          description: desc,
          amount: amount,
          category: cat,
          date: date
        });

        showToast('Transaction logged successfully!', 'success');
        renderDashboard(container);
      });
    }

    // Delete button binding
    container.querySelectorAll('.cp-tx-delete-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const txId = btn.dataset.id;
        if (txId) {
          deleteTransaction(txId);
          showToast('Transaction deleted', 'info');
          renderDashboard(container, selectedMonthKey);
        }
      });
    });

    // Month select dropdown
    const monthSelect = container.querySelector('#dashboard-month-select');
    if (monthSelect) {
      monthSelect.addEventListener('change', (e) => {
        renderDashboard(container, e.target.value);
      });
    }

    // Close month button
    const closeMonthBtn = container.querySelector('#dashboard-close-month-btn');
    if (closeMonthBtn) {
      closeMonthBtn.addEventListener('click', () => {
        openRolloverModal(data, selectedMonthKey, nextMonthKey, container);
      });
    }

    // Start month button
    const startMonthBtn = container.querySelector('#dashboard-start-month-btn');
    if (startMonthBtn) {
      startMonthBtn.addEventListener('click', () => {
        openStartMonthModal(data, selectedMonthKey, container);
      });
    }

    // Edit income button
    const editIncomeBtn = container.querySelector('#dashboard-edit-income-btn');
    if (editIncomeBtn) {
      editIncomeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        openEditIncomeModal(data, currency, container);
      });
    }

    // Clickable progress rows for direct expense logging
    container.querySelectorAll('.cp-progress-row--clickable').forEach(row => {
      row.addEventListener('click', () => {
        const catKey = row.dataset.categoryKey;
        const catName = allCats[catKey]?.name || catKey;
        const catIcon = allCats[catKey]?.icon || '📦';
        openQuickLogModal(catKey, catName, catIcon, data, currency, container);
      });
    });
  });
}

/**
 * Modal to edit the monthly net salary and side income.
 */
function openEditIncomeModal(data, currency, container) {
  const content = `
    <form id="edit-income-form" class="cp-form" style="display: flex; flex-direction: column; gap: var(--space-4);">
      <div class="cp-field">
        <label class="cp-label" for="edit-salary-input">Monthly Net Salary (${currency})</label>
        <div class="cp-input-currency">
          <span class="cp-input-currency-symbol">€</span>
          <input type="number" id="edit-salary-input" class="cp-input" value="${data.income?.salary || 0}" min="0" step="50" required />
        </div>
      </div>
      <div class="cp-field">
        <label class="cp-label" for="edit-sideincome-input">Side Income (${currency})</label>
        <div class="cp-input-currency">
          <span class="cp-input-currency-symbol">€</span>
          <input type="number" id="edit-sideincome-input" class="cp-input" value="${data.income?.sideIncome || 0}" min="0" step="50" required />
        </div>
      </div>
      <div class="cp-modal-actions">
        <button type="button" class="cp-btn cp-btn-ghost" id="edit-income-cancel">Cancel</button>
        <button type="submit" class="cp-btn cp-btn-primary">Save Changes</button>
      </div>
    </form>
  `;

  showModal({ title: 'Edit Monthly Income', content });

  document.getElementById('edit-income-cancel').addEventListener('click', closeModal);
  document.getElementById('edit-income-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const newSalary = parseFloat(document.getElementById('edit-salary-input').value) || 0;
    const newSideIncome = parseFloat(document.getElementById('edit-sideincome-input').value) || 0;

    if (!data.income) data.income = {};
    data.income.salary = newSalary;
    data.income.sideIncome = newSideIncome;
    saveData(data);
    closeModal();
    showToast('Monthly income updated!', 'success');
    renderDashboard(container);
  });
}

/**
 * Modal to archive/close the active month and transition to the next.
 */
function openRolloverModal(data, monthKey, nextMonthKey, container) {
  const currency = data.profile?.currency || 'EUR';
  
  // Compute final values
  const totalIncome = (data.income?.salary || 0) + (data.income?.sideIncome || 0);
  
  // Actual expenses from transactions
  const transactions = data.transactions || [];
  const monthTx = transactions.filter(t => t.date.startsWith(monthKey));
  const totalActualSpent = monthTx.reduce((sum, t) => sum + Number(t.amount), 0);
  
  const totalGoalAlloc = (data.goals || []).reduce((sum, g) => sum + (g.monthlyAllocation || 0), 0);
  const healthResult = calculateHealthScore(data.income, data.expenses, data.goals, data.settings);
  const healthScore = healthResult?.overall ?? 0;

  const content = `
    <div style="display: flex; flex-direction: column; gap: var(--space-4);">
      <p>⚠️ <strong>Are you ready to close ${formatDate(monthKey)}?</strong></p>
      <p class="cp-text-muted cp-text-sm">
        This will snapshot your actual financial figures for ${formatDate(monthKey)} and archive them to your reports history.
      </p>
      
      <!-- Summary Table -->
      <div style="background: var(--bg-secondary); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: var(--space-3); font-size: var(--text-sm);">
        <div style="display: flex; justify-content: space-between; padding-block: 4px; border-bottom: 1px solid var(--border-subtle);">
          <span class="cp-text-muted">Total Income</span>
          <span style="font-weight: 600; color: var(--text-primary);">${formatCurrency(totalIncome, currency)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; padding-block: 4px; border-bottom: 1px solid var(--border-subtle);">
          <span class="cp-text-muted">Actual Spent</span>
          <span style="font-weight: 600; color: var(--text-primary);">${formatCurrency(totalActualSpent, currency)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; padding-block: 4px; border-bottom: 1px solid var(--border-subtle);">
          <span class="cp-text-muted">Savings Allocated</span>
          <span style="font-weight: 600; color: var(--text-primary);">${formatCurrency(totalGoalAlloc, currency)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; padding-block: 4px;">
          <span class="cp-text-muted">Final Health Score</span>
          <span style="font-weight: 600; color: var(--accent-primary);">${healthScore} / 100</span>
        </div>
      </div>
      
      <p class="cp-text-sm">
        Once closed, your transactions for ${formatDate(monthKey)} will be archived, and the active month will advance to <strong>${formatDate(nextMonthKey)}</strong>. Your planned recurring expenses and goals will carry forward.
      </p>
      
      <div class="cp-modal-actions">
        <button class="cp-btn cp-btn-ghost" id="rollover-cancel">Cancel</button>
        <button class="cp-btn cp-btn-primary" id="rollover-confirm">Close Month & Start ${formatDate(nextMonthKey)}</button>
      </div>
    </div>
  `;

  showModal({ title: `Close ${formatDate(monthKey)}`, content });

  document.getElementById('rollover-cancel').addEventListener('click', closeModal);
  document.getElementById('rollover-confirm').addEventListener('click', () => {
    // 1. Save snapshot to history
    if (!data.history) data.history = [];
    const existingIdx = data.history.findIndex(h => h.monthKey === monthKey);
    const snapshot = {
      monthKey: monthKey,
      healthScore: healthScore,
      totalIncome: totalIncome,
      totalExpenses: totalActualSpent,
      savings: totalGoalAlloc
    };
    
    if (existingIdx !== -1) {
      data.history[existingIdx] = snapshot;
    } else {
      data.history.push(snapshot);
    }
    
    // Sort history chronologically
    data.history.sort((a, b) => a.monthKey.localeCompare(b.monthKey));
    
    // 2. Set active month to next month
    if (!data.profile) data.profile = {};
    data.profile.activeMonthKey = nextMonthKey;
    
    // 3. Save database
    saveData(data);
    closeModal();
    showToast(`${formatDate(monthKey)} archived! ${formatDate(nextMonthKey)} is now active.`, 'success');
    
    // 4. Re-render Dashboard
    renderDashboard(container, nextMonthKey);
  });
}

/**
 * Modal to start a future month by archiving the current active month.
 */
function openStartMonthModal(data, selectedMonthKey, container) {
  const currentActive = getCurrentMonthKey();
  const content = `
    <div style="display: flex; flex-direction: column; gap: var(--space-4);">
      <p>🚀 <strong>Start ${formatDate(selectedMonthKey)}?</strong></p>
      <p class="cp-text-muted cp-text-sm">
        This will close and archive your active month (${formatDate(currentActive)}) and set <strong>${formatDate(selectedMonthKey)}</strong> as your new active tracking month.
      </p>
      <div class="cp-modal-actions">
        <button class="cp-btn cp-btn-ghost" id="start-month-cancel">Cancel</button>
        <button class="cp-btn cp-btn-primary" id="start-month-confirm">Start Month</button>
      </div>
    </div>
  `;

  showModal({ title: `Start ${formatDate(selectedMonthKey)}`, content });

  document.getElementById('start-month-cancel').addEventListener('click', closeModal);
  document.getElementById('start-month-confirm').addEventListener('click', () => {
    // 1. Calculate values for current active month
    const totalIncome = (data.income?.salary || 0) + (data.income?.sideIncome || 0);
    const transactions = data.transactions || [];
    const monthTx = transactions.filter(t => t.date.startsWith(currentActive));
    const totalActualSpent = monthTx.reduce((sum, t) => sum + Number(t.amount), 0);
    const totalGoalAlloc = (data.goals || []).reduce((sum, g) => sum + (g.monthlyAllocation || 0), 0);
    const healthResult = calculateHealthScore(data.income, data.expenses, data.goals, data.settings);
    const healthScore = healthResult?.overall ?? 0;

    if (!data.history) data.history = [];
    const existingIdx = data.history.findIndex(h => h.monthKey === currentActive);
    const snapshot = {
      monthKey: currentActive,
      healthScore: healthScore,
      totalIncome: totalIncome,
      totalExpenses: totalActualSpent,
      savings: totalGoalAlloc
    };
    
    if (existingIdx !== -1) {
      data.history[existingIdx] = snapshot;
    } else {
      data.history.push(snapshot);
    }
    
    data.history.sort((a, b) => a.monthKey.localeCompare(b.monthKey));
    
    // 2. Set active month to future month
    if (!data.profile) data.profile = {};
    data.profile.activeMonthKey = selectedMonthKey;
    
    saveData(data);
    closeModal();
    showToast(`${formatDate(currentActive)} archived! ${formatDate(selectedMonthKey)} is now active.`, 'success');
    renderDashboard(container, selectedMonthKey);
  });
}

// ─── Stat Card ─────────────────────────────────────────────
function renderStatCard(icon, label, value, history) {
  // Simple trend arrow if history exists
  let trend = '';
  if (history && history.length >= 2) {
    const last = history[history.length - 1];
    const prev = history[history.length - 2];
    if (last && prev && last.healthScore !== undefined && prev.healthScore !== undefined) {
      trend = last.healthScore >= prev.healthScore
        ? '<span class="cp-trend cp-trend--up">↑</span>'
        : '<span class="cp-trend cp-trend--down">↓</span>';
    }
  }

  return `
    <div class="cp-stat-card cp-glass">
      <span class="cp-stat-icon" style="display: flex; align-items: center; justify-content: center; width: 40px; height: 40px;">${getEmoji3DHTML(icon, '32px')}</span>
      <div class="cp-stat-content">
        <span class="cp-stat-label">${label}</span>
        <span class="cp-stat-value">${value} ${trend}</span>
      </div>
    </div>
  `;
}

// ─── Health Bars ───────────────────────────────────────────
function renderHealthBars(healthResult) {
  const components = [
    { key: 'spending', label: 'Spending', color: '#e8596e' },
    { key: 'saving', label: 'Saving', color: '#2ec4a0' },
    { key: 'debt', label: 'Debt', color: '#e8913a' },
    { key: 'planning', label: 'Planning', color: '#5b8def' }
  ];

  return components.map(c => {
    const score = healthResult?.components?.[c.key]?.score ?? 0;
    return `
      <div class="cp-health-bar-row">
        <span class="cp-health-bar-label">${c.label}</span>
        <div class="cp-health-bar-track">
          <div class="cp-health-bar-fill" style="width: ${score}%; background: ${c.color}"></div>
        </div>
        <span class="cp-health-bar-score">${score}</span>
      </div>
    `;
  }).join('');
}

// ─── Health Label Resolver ─────────────────────────────────
function getHealthLabel(score) {
  if (score >= 80) return HEALTH_LABELS.thriving;
  if (score >= 60) return HEALTH_LABELS.growing;
  if (score >= 40) return HEALTH_LABELS.building;
  return HEALTH_LABELS.starting;
}

// ─── Goals Progress ────────────────────────────────────────
function renderGoalsProgress(goals, currency) {
  if (!goals || goals.length === 0) return '';

  return goals.map(goal => {
    const pct = goal.targetAmount > 0
      ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
      : 0;

    // Calculate ETA
    let etaText = '';
    if (goal.monthlyAllocation > 0 && goal.targetAmount > goal.currentAmount) {
      const remaining = goal.targetAmount - goal.currentAmount;
      const monthsLeft = Math.ceil(remaining / goal.monthlyAllocation);
      const eta = new Date();
      eta.setMonth(eta.getMonth() + monthsLeft);
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      etaText = `Reaching by ${monthNames[eta.getMonth()]} ${eta.getFullYear()}`;
    } else if (pct >= 100) {
      etaText = '🎉 Goal achieved!';
    }

    // Milestone markers
    const milestones = goal.milestones || {};

    return `
      <div class="cp-goal-progress-card">
        <div class="cp-goal-progress-header">
          <span class="cp-goal-icon" style="background: ${goal.color}20; display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: var(--radius-lg);">${getEmoji3DHTML(goal.icon, '28px')}</span>
          <div>
            <h4 class="cp-goal-name">${goal.name}</h4>
            <span class="cp-text-sm cp-text-muted">${etaText}</span>
          </div>
        </div>
        <div class="cp-goal-progress-bar-container">
          <div class="cp-goal-progress-bar">
            <div class="cp-goal-progress-fill" data-progress="${pct}" style="background: ${goal.color}; width: 0%"></div>
          </div>
          <div class="cp-goal-milestones">
            ${[25, 50, 75, 100].map(m => `
              <div class="cp-milestone-dot ${milestones[m] ? 'cp-milestone-dot--achieved' : ''}" 
                   style="left: ${m}%" title="${m}%">
              </div>
            `).join('')}
          </div>
        </div>
        <div class="cp-goal-progress-footer">
          <span class="cp-goal-amounts">${formatCurrency(goal.currentAmount, currency, true)} / ${formatCurrency(goal.targetAmount, currency, true)}</span>
          <span class="cp-goal-pct">${pct}%</span>
        </div>
      </div>
    `;
  }).join('');
}

// ─── Suggestions ───────────────────────────────────────────
function renderSuggestions(suggestions) {
  if (!suggestions || suggestions.length === 0) {
    return '<p class="cp-text-muted cp-text-center">Looking good! No suggestions right now.</p>';
  }

  return suggestions.slice(0, 3).map(s => {
    return `
      <div class="cp-suggestion-card cp-suggestion-${s.type || 'info'}">
        <span class="cp-suggestion-icon" style="display: flex; align-items: center; justify-content: center; width: 28px; height: 28px;">${getEmoji3DHTML(s.icon || '💡', '24px')}</span>
        <div class="cp-suggestion-content">
          <h4 class="cp-suggestion-title">${s.title}</h4>
          <p class="cp-suggestion-message">${s.message}</p>
        </div>
      </div>
    `;
  }).join('');
}

// ─── Budget Category Progress ──────────────────────────────
function renderCategoryProgress(expenses, categorySpent, currency, allCats, isClickable = false) {
  const activeExpenses = (expenses || []).filter(e => e.isActive);
  if (activeExpenses.length === 0) {
    return `<p class="cp-text-muted cp-text-center cp-text-sm" style="padding-block: var(--space-4);">No active expenses planned yet. Go to <a href="#expenses" class="cp-link">Expenses</a> to add some.</p>`;
  }

  return activeExpenses.map(e => {
    const planned = e.isAnnual ? e.amount / 12 : e.amount;
    const spent = categorySpent[e.category] || 0;
    const remaining = planned - spent;
    const pct = planned > 0 ? Math.round((spent / planned) * 100) : 0;

    let fillClass = 'cp-progress-fill--success';
    if (pct >= 80 && pct <= 100) {
      fillClass = 'cp-progress-fill--warning';
    } else if (pct > 100) {
      fillClass = 'cp-progress-fill--danger';
    }

    const catIcon = allCats[e.category]?.icon || '📦';
    const catName = allCats[e.category]?.name || e.category;
    const clickableClass = isClickable ? 'cp-progress-row--clickable' : '';

    return `
      <div class="cp-progress-row ${clickableClass}" data-category-key="${e.category}">
        <div class="cp-progress-header">
          <div class="cp-progress-label-wrap" style="display: flex; align-items: center; gap: var(--space-2);">
            <span>${getEmoji3DHTML(catIcon, '22px')}</span>
            <span class="cp-progress-label">${catName}</span>
          </div>
          <span class="cp-progress-amount">${formatCurrency(spent, currency, true)} / ${formatCurrency(planned, currency, true)}</span>
        </div>
        <div class="cp-progress-track">
          <div class="cp-progress-fill ${fillClass}" style="width: ${Math.min(100, pct)}%"></div>
        </div>
        <div class="cp-progress-header" style="font-size: var(--text-xs); color: var(--text-muted); margin-top: -2px;">
          <span>${pct}% spent</span>
          <span style="font-weight: var(--weight-medium); color: ${remaining >= 0 ? 'var(--text-secondary)' : 'var(--color-danger)'}">
            ${remaining >= 0 ? `${formatCurrency(remaining, currency, true)} left` : `${formatCurrency(Math.abs(remaining), currency, true)} over`}
          </span>
        </div>
      </div>
    `;
  }).join('');
}

// ─── Recent Transactions ──────────────────────────────────
function renderRecentTransactions(monthTransactions, currency, allCats) {
  if (!monthTransactions || monthTransactions.length === 0) {
    return `<p class="cp-text-muted cp-text-center cp-text-sm" style="padding-block: var(--space-6);">No transactions logged for this month yet.</p>`;
  }

  // Sort by date descending, then by creation time descending
  const sorted = [...monthTransactions].sort((a, b) => {
    const dateComp = b.date.localeCompare(a.date);
    if (dateComp !== 0) return dateComp;
    return b.createdAt.localeCompare(a.createdAt);
  });

  return sorted.slice(0, 10).map(tx => {
    const catIcon = allCats[tx.category]?.icon || '📦';
    const catName = allCats[tx.category]?.name || tx.category;

    let badgeClass = 'cp-tx-badge--misc';
    let badgeText = 'Misc';

    if (allCats[tx.category]) {
      const defaultTier = allCats[tx.category].defaultTier;
      if (defaultTier === 1) {
        badgeClass = 'cp-tx-badge--essential';
        badgeText = 'Essential';
      } else if (defaultTier === 2) {
        badgeClass = 'cp-tx-badge--obligation';
        badgeText = 'Obligation';
      } else if (defaultTier === 3) {
        badgeClass = 'cp-tx-badge--savings';
        badgeText = 'Savings';
      } else if (defaultTier === 4) {
        badgeClass = 'cp-tx-badge--lifestyle';
        badgeText = 'Lifestyle';
      }
    }

    return `
      <div class="cp-tx-item">
        <div class="cp-tx-info">
          <span class="cp-tx-title">${tx.description}</span>
          <div class="cp-tx-meta">
            <span>${formatDate(tx.date)}</span>
            <span class="cp-tx-badge ${badgeClass}" style="display: inline-flex; align-items: center; gap: 4px;">${getEmoji3DHTML(catIcon, '14px')} ${badgeText}</span>
          </div>
        </div>
        <div class="cp-tx-right">
          <span class="cp-tx-amount">${formatCurrency(Number(tx.amount), currency)}</span>
          <button class="cp-tx-delete-btn" data-id="${tx.id}" title="Delete transaction">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

// ─── Quick Log Direct Entry Modal ──────────────────────────

function openQuickLogModal(catKey, catName, catIcon, data, currency, container) {
  const today = getToday();
  const content = `
    <form id="quick-log-form" class="cp-form" style="display: flex; flex-direction: column; gap: var(--space-4);">
      <div style="display: flex; align-items: center; gap: var(--space-3); margin-bottom: var(--space-2);">
        <span style="font-size: var(--text-2xl); display: flex; align-items: center; justify-content: center; width: 44px; height: 44px;">${getEmoji3DHTML(catIcon, '36px')}</span>
        <div>
          <h4 style="font-weight: 600; margin: 0; font-size: var(--text-md); color: var(--text-primary);">${catName}</h4>
          <p class="cp-text-muted cp-text-xs" style="margin: 0;">Log a new transaction under this budget</p>
        </div>
      </div>

      <div class="cp-field">
        <label class="cp-label" for="ql-amount">Amount (${currency})</label>
        <div class="cp-input-currency">
          <span class="cp-input-currency-symbol">€</span>
          <input type="number" id="ql-amount" class="cp-input" placeholder="0.00" step="0.01" min="0.01" required />
        </div>
      </div>

      <div class="cp-field">
        <label class="cp-label" for="ql-description">Description (Optional)</label>
        <input type="text" id="ql-description" class="cp-input" placeholder="e.g. Weekly shop" />
      </div>

      <div class="cp-field">
        <label class="cp-label" for="ql-date">Date</label>
        <input type="date" id="ql-date" class="cp-input" value="${today}" required />
      </div>

      <div class="cp-modal-actions" style="margin-top: var(--space-4); display: flex; justify-content: flex-end; gap: var(--space-3);">
        <button type="button" class="cp-btn cp-btn-ghost" id="ql-cancel">Cancel</button>
        <button type="submit" class="cp-btn cp-btn-primary">Log Spending</button>
      </div>
    </form>
  `;

  showModal({ title: `Log ${catName}`, content, size: 'sm' });

  // Auto-focus amount field
  requestAnimationFrame(() => {
    const amtInput = document.getElementById('ql-amount');
    if (amtInput) amtInput.focus();
  });

  document.getElementById('ql-cancel').addEventListener('click', closeModal);
  document.getElementById('quick-log-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = Number(document.getElementById('ql-amount').value);
    let desc = document.getElementById('ql-description').value.trim();
    const date = document.getElementById('ql-date').value;

    if (isNaN(amount) || amount <= 0 || !date) {
      showToast('Please enter a valid amount', 'error');
      return;
    }

    if (!desc) {
      desc = catName; // Default description to category name
    }

    addTransaction({
      description: desc,
      amount: amount,
      category: catKey,
      date: date
    });

    closeModal();
    showToast(`Logged €${amount.toFixed(2)} to ${catName}!`, 'success');
    renderDashboard(container);
  });
}
