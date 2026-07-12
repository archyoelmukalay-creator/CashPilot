/* ============================================================
   CashPilot — Reports Page
   Monthly reports, trends, wins, and data export
   ============================================================ */

import { loadData, saveData, exportData, clearData, getEmoji3DHTML, isLocalBiometricsSupported, registerBiometrics, enablePasscode, disablePasscode, verifyPasscode, getAllCategories } from '../utils/storage.js';
import { formatCurrency, formatPercent, getCurrentMonthKey, formatDate } from '../utils/format.js';
import { TIERS, MONTH_NAMES, CATEGORIES } from '../utils/constants.js';
import { calculateHealthScore } from '../engine/health.js';
import { generateSuggestions } from '../engine/suggestions.js';
import { createBarChart, createLineChart } from '../components/charts.js';
import { showModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { initCustomSelects } from '../components/select.js';
import { generateCSVReport } from '../utils/exporter.js';
import { parseCSVText, suggestCategory, normalizeDate } from '../utils/importer.js';
import { generateId } from '../utils/id.js';

/**
 * Resolve priority tier for a given category key.
 * @param {string} categoryKey
 * @param {object} data
 * @returns {number}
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
 * Render the reports page.
 * @param {HTMLElement} container
 */
export function renderReports(container, selectedMonthKey = null) {
  const data = loadData();
  if (!data) {
    container.innerHTML = '<p class="cp-text-muted cp-text-center">No data found.</p>';
    return;
  }

  const currentMonthKey = getCurrentMonthKey();
  if (!selectedMonthKey) {
    selectedMonthKey = currentMonthKey;
  }

  const currency = data.profile?.currency || 'EUR';
  const history = data.history || [];

  // Build month options from history
  const monthOptions = history.map(h => h.monthKey).filter(Boolean);
  if (!monthOptions.includes(currentMonthKey)) {
    monthOptions.push(currentMonthKey);
  }
  monthOptions.sort().reverse();

  // Tier sums and total income/expense/savings for selected month
  let totalIncome = 0;
  let totalExpenses = 0;
  let totalGoalAlloc = 0;
  const tierSums = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let healthScore = 0;

  if (selectedMonthKey === currentMonthKey) {
    // Current month calculations (live budget settings)
    totalIncome = (data.income?.salary || 0) + (data.income?.sideIncome || 0);
    
    // Sum active planned expenses
    (data.expenses || []).filter(e => e.isActive).forEach(e => {
      const monthly = e.isAnnual ? e.amount / 12 : e.amount;
      tierSums[e.tier] = (tierSums[e.tier] || 0) + monthly;
      totalExpenses += monthly;
    });

    totalGoalAlloc = (data.goals || []).reduce((sum, g) => sum + (g.monthlyAllocation || 0), 0);
    
    const healthResult = calculateHealthScore(data.income, data.expenses, data.goals, data.settings);
    healthScore = healthResult?.overall ?? 0;
  } else {
    // Historical month calculations
    const historyEntry = history.find(h => h.monthKey === selectedMonthKey);
    if (historyEntry) {
      totalIncome = historyEntry.totalIncome || 0;
      totalExpenses = historyEntry.totalExpenses || 0;
      totalGoalAlloc = historyEntry.savings || 0;
      healthScore = historyEntry.healthScore || 0;
    }

    // Distribute actual spending among tiers based on transaction logs
    const monthTransactions = (data.transactions || []).filter(t => t.date.startsWith(selectedMonthKey));
    monthTransactions.forEach(t => {
      if (t.type === 'saving') {
        tierSums[3] = (tierSums[3] || 0) + t.amount;
      } else {
        const tier = getCategoryTier(t.category, data);
        tierSums[tier] = (tierSums[tier] || 0) + t.amount;
      }
    });

    // If transactions are empty for this month, fallback to distributing totals
    const totalTierSpent = Object.values(tierSums).reduce((sum, v) => sum + v, 0);
    if (totalTierSpent === 0) {
      tierSums[1] = totalExpenses * 0.6; // fallback approximation
      tierSums[2] = totalExpenses * 0.15;
      tierSums[3] = totalGoalAlloc;
      tierSums[4] = totalExpenses * 0.25;
    }
  }

  const surplus = totalIncome - totalExpenses - totalGoalAlloc;

  // Suggestions (only active for current month)
  let suggestions = [];
  if (selectedMonthKey === currentMonthKey) {
    const healthResult = calculateHealthScore(data.income, data.expenses, data.goals, data.settings);
    suggestions = generateSuggestions(data.income, data.expenses, data.goals, null, healthResult);
  }

  // Wins calculations
  const savingsRate = totalIncome > 0 ? ((totalGoalAlloc / totalIncome) * 100) : 0;
  const essentialsCoverage = totalIncome > 0 ? ((tierSums[1] / totalIncome) * 100) : 0;
  const checkIns = data.engagement?.totalCheckIns || 0;

  container.innerHTML = `
    <!-- Header -->
    <div class="cp-page-header cp-animate-fade-in-up">
      <div>
        <h1 class="cp-heading-lg">Monthly Reports</h1>
        <p class="cp-text-muted">Insights and trends for your finances</p>
      </div>
      <select class="cp-select cp-select--compact" id="report-month-select">
        ${monthOptions.map(m => `
          <option value="${m}" ${m === selectedMonthKey ? 'selected' : ''}>📆 ${formatDate(m)}</option>
        `).join('')}
      </select>
    </div>

    <!-- Summary Metrics Grid -->
    <section class="cp-grid cp-grid--4 cp-animate-fade-in-up cp-stagger-1" style="margin-bottom: var(--space-6);">
      <div class="cp-stat-card cp-glass">
        <span class="cp-stat-icon" style="display: flex; align-items: center; justify-content: center; width: 40px; height: 40px;">${getEmoji3DHTML('💰', '32px')}</span>
        <div class="cp-stat-content">
          <span class="cp-stat-label">Total Income</span>
          <span class="cp-stat-value">${formatCurrency(totalIncome, currency)}</span>
        </div>
      </div>
      <div class="cp-stat-card cp-glass">
        <span class="cp-stat-icon" style="display: flex; align-items: center; justify-content: center; width: 40px; height: 40px;">${getEmoji3DHTML('💸', '32px')}</span>
        <div class="cp-stat-content">
          <span class="cp-stat-label">Total Expenses</span>
          <span class="cp-stat-value">${formatCurrency(totalExpenses, currency)}</span>
        </div>
      </div>
      <div class="cp-stat-card cp-glass">
        <span class="cp-stat-icon" style="display: flex; align-items: center; justify-content: center; width: 40px; height: 40px;">${getEmoji3DHTML('🎯', '32px')}</span>
        <div class="cp-stat-content">
          <span class="cp-stat-label">Goals Funded</span>
          <span class="cp-stat-value">${formatCurrency(totalGoalAlloc, currency)}</span>
        </div>
      </div>
      <div class="cp-stat-card cp-glass">
        <span class="cp-stat-icon" style="display: flex; align-items: center; justify-content: center; width: 40px; height: 40px;">${getEmoji3DHTML(surplus >= 0 ? '✨' : '⚠️', '32px')}</span>
        <div class="cp-stat-content">
          <span class="cp-stat-label">${surplus >= 0 ? 'Monthly Surplus' : 'Monthly Deficit'}</span>
          <span class="cp-stat-value ${surplus >= 0 ? 'cp-text-success' : 'cp-text-danger'}">
            ${formatCurrency(surplus, currency)}
          </span>
        </div>
      </div>
    </section>

    <!-- Charts Section -->
    <section class="cp-grid cp-grid--2 cp-animate-fade-in-up cp-stagger-2" style="margin-bottom: var(--space-6);">
      <!-- Allocation Breakdown -->
      <div class="cp-card cp-glass" id="report-allocation-breakdown">
        <h3 class="cp-card-title">Allocation Breakdown</h3>
        <div class="cp-chart-container" style="margin-block: var(--space-4);">
          <canvas id="report-bar-chart" width="280" height="180"></canvas>
        </div>
        <p class="cp-text-muted cp-text-sm cp-text-center">
          Visual representation of spending across Tiers.
        </p>
      </div>

      <!-- Health Score Trend -->
      <div class="cp-card cp-glass" id="report-health-trend">
        <h3 class="cp-card-title">Health Score Trend</h3>
        ${history.length >= 2 ? `
          <div class="cp-chart-container" style="margin-block: var(--space-4);">
            <canvas id="report-line-chart" width="280" height="180"></canvas>
          </div>
          <p class="cp-text-muted cp-text-sm cp-text-center">
            Your financial health progress index tracked month-over-month.
          </p>
        ` : `
          <div class="cp-empty-state cp-empty-state--sm" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; min-height: 220px;">
            <span class="cp-empty-icon" style="display: flex; align-items: center; justify-content: center; width: 48px; height: 48px; margin-bottom: var(--space-2);">${getEmoji3DHTML('📊', '40px')}</span>
            <p class="cp-text-muted cp-text-center">Keep checking in! Trends will appear after your second month.</p>
            <p class="cp-text-muted cp-text-sm cp-text-center">Current score: <strong>${healthScore}</strong></p>
          </div>
        `}
      </div>
    </section>

    <!-- Wins & Advice Section -->
    <section class="cp-grid cp-grid--2 cp-animate-fade-in-up cp-stagger-3" style="margin-bottom: var(--space-6);">
      <!-- Highlights (Wins) -->
      <div class="cp-card cp-glass">
        <h3 class="cp-card-title">Financial Highlights</h3>
        <div class="cp-wins-list">
          <div class="cp-win-item">
            <span class="cp-win-icon" style="display: flex; align-items: center; justify-content: center; width: 24px; height: 24px;">${getEmoji3DHTML('💰', '20px')}</span>
            <div class="cp-win-content">
              <span class="cp-win-label">Savings Rate</span>
              <span class="cp-win-desc">Your monthly savings rate is <strong>${formatPercent(savingsRate)}</strong></span>
            </div>
          </div>
          <div class="cp-win-item">
            <span class="cp-win-icon" style="display: flex; align-items: center; justify-content: center; width: 24px; height: 24px;">${getEmoji3DHTML('🏠', '20px')}</span>
            <div class="cp-win-content">
              <span class="cp-win-label">Essentials Coverage</span>
              <span class="cp-win-desc">Essentials consume <strong>${formatPercent(essentialsCoverage)}</strong> of your income</span>
            </div>
          </div>
          <div class="cp-win-item">
            <span class="cp-win-icon" style="display: flex; align-items: center; justify-content: center; width: 24px; height: 24px;">${getEmoji3DHTML('🔥', '20px')}</span>
            <div class="cp-win-content">
              <span class="cp-win-label">Check-ins</span>
              <span class="cp-win-desc">You've checked in <strong>${checkIns}</strong> time${checkIns !== 1 ? 's' : ''} total</span>
            </div>
          </div>
          ${data.engagement?.currentStreak > 0 ? `
            <div class="cp-win-item">
              <span class="cp-win-icon" style="display: flex; align-items: center; justify-content: center; width: 24px; height: 24px;">${getEmoji3DHTML('⚡', '20px')}</span>
              <div class="cp-win-content">
                <span class="cp-win-label">Active Streak</span>
                <span class="cp-win-desc">Current budget streak is <strong>${data.engagement.currentStreak} day${data.engagement.currentStreak !== 1 ? 's' : ''}</strong></span>
              </div>
            </div>
          ` : ''}
        </div>
      </div>

      <!-- Optimization Advice -->
      <div class="cp-card cp-glass">
        <h3 class="cp-card-title">Actionable Advice</h3>
        ${selectedMonthKey !== currentMonthKey ? `
          <div class="cp-empty-state cp-empty-state--sm" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; min-height: 220px;">
            <span class="cp-empty-icon" style="display: flex; align-items: center; justify-content: center; width: 48px; height: 48px; margin-bottom: var(--space-2);">${getEmoji3DHTML('🔒', '40px')}</span>
            <p class="cp-text-muted cp-text-center">Historical report archived. Real-time suggestions and optimization advice are active for the current month (${formatDate(currentMonthKey)}).</p>
          </div>
        ` : (suggestions && suggestions.length > 0 ? `
          <div class="cp-suggestions-list">
            ${suggestions.map(s => `
              <div class="cp-suggestion-card cp-suggestion-${s.type || 'info'} cp-suggestion-card--compact">
                <span class="cp-suggestion-icon" style="display: flex; align-items: center; justify-content: center; width: 24px; height: 24px;">${getEmoji3DHTML(s.icon || '💡', '20px')}</span>
                <div class="cp-suggestion-content">
                  <h4 class="cp-suggestion-title">${s.title}</h4>
                  <p class="cp-suggestion-message">${s.message}</p>
                </div>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="cp-empty-state cp-empty-state--sm" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; min-height: 220px;">
            <span class="cp-empty-icon" style="font-size: 2.5rem; margin-bottom: var(--space-2);">✨</span>
            <p class="cp-text-muted cp-text-center">You are in perfect balance! No suggestions for improvement this month.</p>
          </div>
        `)}
      </div>
    </section>

    <!-- Export Section (Advanced Settings & Data) -->
    <section class="cp-card cp-glass cp-animate-fade-in-up cp-stagger-4">
      <h3 class="cp-card-title">Advanced Settings & Data</h3>
      <p class="cp-text-muted cp-text-sm" style="margin-top: var(--space-1); margin-bottom: var(--space-4);">
        Manage your local backups, export data for external use, or permanently wipe your account records.
      </p>
      
      <div class="cp-settings-list" style="display: flex; flex-direction: column; gap: var(--space-3);">
        <!-- Export JSON -->
        <div class="cp-setting-item" style="display: flex; justify-content: space-between; align-items: center; padding: var(--space-3); background: var(--bg-secondary); border-radius: var(--radius-md); border: 1px solid var(--border-subtle);">
          <div>
            <h4 style="font-weight: 600; margin-bottom: 2px;">Export Backup (JSON)</h4>
            <p class="cp-text-muted cp-text-xs">Download a raw backup of your complete database.</p>
          </div>
          <button class="cp-btn cp-btn-outline cp-btn-sm" id="report-export-btn">Download</button>
        </div>

        <!-- Export CSV -->
        <div class="cp-setting-item" style="display: flex; justify-content: space-between; align-items: center; padding: var(--space-3); background: var(--bg-secondary); border-radius: var(--radius-md); border: 1px solid var(--border-subtle);">
          <div>
            <h4 style="font-weight: 600; margin-bottom: 2px;">Export Spreadsheet (CSV)</h4>
            <p class="cp-text-muted cp-text-xs">Download transaction history compatible with Excel/Sheets.</p>
          </div>
          <button class="cp-btn cp-btn-outline cp-btn-sm" id="report-export-csv-btn">Download</button>
        </div>

        <!-- Danger Zone -->
        <div class="cp-setting-item" style="display: flex; justify-content: space-between; align-items: center; padding: var(--space-3); background: rgba(229, 62, 62, 0.05); border-radius: var(--radius-md); border: 1px solid rgba(229, 62, 62, 0.2); margin-top: var(--space-2);">
          <div>
            <h4 style="font-weight: 600; color: #fc8181; margin-bottom: 2px;">Reset All Data</h4>
            <p class="cp-text-muted cp-text-xs" style="color: #fc8181;">Irreversibly delete all local and cloud data.</p>
          </div>
          <button class="cp-btn cp-btn-danger cp-btn-sm" id="report-reset-btn">Erase Data</button>
        </div>
      </div>
    </section>

    <!-- Bank Statement Importer Section -->
    <section class="cp-card cp-glass cp-animate-fade-in-up cp-stagger-6" style="margin-top: var(--space-6);">
      <h3 class="cp-card-title">📥 Bank Statement Importer</h3>
      <p class="cp-text-muted cp-text-sm" style="margin-top: var(--space-1);">
        Sync bank statements directly from a CSV file. We'll automatically match payees to category budgets.
      </p>
      <div style="margin-top: var(--space-4);">
        <label class="cp-btn cp-btn-primary" for="csv-file-input" style="display: inline-flex; align-items: center; gap: var(--space-2); cursor: pointer; max-width: 220px; justify-content: center;">
          🔌 Import Bank CSV
          <input type="file" id="csv-file-input" accept=".csv" style="display: none;" />
        </label>
      </div>
    </section>

    <!-- Streak Reminders Card -->
    <section class="cp-card cp-glass cp-animate-fade-in-up cp-stagger-7" style="margin-top: var(--space-6);">
      <h3 class="cp-card-title">🔔 Streak Reminder Notifications</h3>
      <p class="cp-text-muted cp-text-sm" style="margin-top: var(--space-1);">
        Keep your budget check-in streak alive! If enabled, we will send you a local push notification at 8:00 PM on days you haven't opened CashPilot.
      </p>
      <div style="margin-top: var(--space-4); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--space-3);">
        <div>
          <span class="cp-text-sm" style="font-weight: var(--weight-semibold);">Status:</span>
          <span class="cp-status-badge" id="notification-status-badge">Checking...</span>
        </div>
        <button class="cp-btn cp-btn-primary" id="notification-toggle-btn" style="min-width: 180px;">
          Enable Reminders
        </button>
      </div>
    </section>
  `;

  // Initialize custom dropdown selects
  initCustomSelects(container);

  // ── Post-render: draw charts ──
  requestAnimationFrame(() => {
    // Bar chart
    const barCanvas = document.getElementById('report-bar-chart');
    if (barCanvas) {
      const tierEntries = Object.entries(TIERS);
      const barLabels = tierEntries.map(([, info]) => info.name);
      const barValues = tierEntries.map(([tier]) => tierSums[tier] || 0);
      const barColors = tierEntries.map(([, info]) => info.colorHex);
      createBarChart(barCanvas, {
        labels: barLabels,
        datasets: [{
          label: 'Allocation',
          values: barValues,
          color: barColors
        }]
      });
    }

    // Line chart (if history exists)
    if (history.length >= 2) {
      const lineCanvas = document.getElementById('report-line-chart');
      if (lineCanvas) {
        const lineLabels = [];
        const lineValues = [];
        history.forEach(h => {
          lineLabels.push(formatDate(h.monthKey));
          lineValues.push(h.healthScore ?? 0);
        });
        const currentInHistory = history.find(h => h.monthKey === currentMonthKey);
        if (!currentInHistory) {
          lineLabels.push(formatDate(currentMonthKey));
          // Always calculate current month health score for the trend line
          const currentHealthResult = calculateHealthScore(data.income, data.expenses, data.goals, data.settings);
          lineValues.push(currentHealthResult?.overall ?? 0);
        }
        createLineChart(lineCanvas, {
          labels: lineLabels,
          datasets: [{
            label: 'Health Score',
            values: lineValues,
            color: '#7c5ce7'
          }]
        });
      }
    }
  });

  // ── Event Bindings ──
  bindReportEvents(container, data, {
    selectedMonthKey,
    totalIncome,
    totalExpenses,
    totalGoalAlloc,
    surplus,
    currency
  });
}

// ─── Event Bindings ────────────────────────────────────────
function bindReportEvents(container, data, stats) {
  // Month selector (reload with selected month data)
  const monthSelect = container.querySelector('#report-month-select');
  if (monthSelect) {
    monthSelect.addEventListener('change', (e) => {
      renderReports(container, e.target.value);
    });
  }

  // Export
  container.querySelector('#report-export-btn').addEventListener('click', () => {
    handleExport();
  });

  // Export CSV
  const exportCsvBtn = container.querySelector('#report-export-csv-btn');
  if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', () => {
      handleExportCSV(data, stats.selectedMonthKey, stats);
    });
  }

  // Reset
  container.querySelector('#report-reset-btn').addEventListener('click', () => {
    handleReset(container);
  });

  // CSV Import Binding
  const csvInput = container.querySelector('#csv-file-input');
  if (csvInput) {
    csvInput.addEventListener('change', (e) => {
      handleCSVImport(e.target, container, data, stats);
    });
  }



  // ── PWA Notification Streaks Bindings ──
  const notifBtn = container.querySelector('#notification-toggle-btn');
  const notifBadge = container.querySelector('#notification-status-badge');

  function updateNotificationUI() {
    if (!notifBtn || !notifBadge) return;

    if (!('Notification' in window)) {
      notifBadge.textContent = '❌ Unsupported';
      notifBadge.className = 'cp-status-badge cp-status-badge--inactive';
      notifBtn.textContent = 'Unsupported';
      notifBtn.disabled = true;
      return;
    }

    const permission = Notification.permission;
    const isEnabled = data.settings?.notificationsEnabled === true;

    if (permission === 'denied') {
      notifBadge.textContent = '🚫 Blocked by browser';
      notifBadge.className = 'cp-status-badge cp-status-badge--inactive';
      notifBtn.textContent = 'Blocked';
      notifBtn.disabled = true;
    } else if (permission === 'granted') {
      if (isEnabled) {
        notifBadge.textContent = '🟢 Enabled';
        notifBadge.className = 'cp-status-badge cp-status-badge--success';
        notifBtn.textContent = 'Disable Reminders';
        notifBtn.className = 'cp-btn cp-btn-outline cp-btn-danger';
      } else {
        notifBadge.textContent = '⚪ Disabled';
        notifBadge.className = 'cp-status-badge cp-status-badge--inactive';
        notifBtn.textContent = 'Enable Reminders';
        notifBtn.className = 'cp-btn cp-btn-primary';
      }
    } else {
      notifBadge.textContent = '⚪ Not Configured';
      notifBadge.className = 'cp-status-badge cp-status-badge--inactive';
      notifBtn.textContent = 'Enable Reminders';
      notifBtn.className = 'cp-btn cp-btn-primary';
    }
  }

  updateNotificationUI();

  if (notifBtn) {
    notifBtn.addEventListener('click', async () => {
      if (!('Notification' in window)) return;

      const permission = Notification.permission;
      const isEnabled = data.settings?.notificationsEnabled === true;

      if (permission === 'default') {
        showToast('Requesting notification permissions...', 'info');
        const result = await Notification.requestPermission();
        if (result === 'granted') {
          if (!data.settings) data.settings = {};
          data.settings.notificationsEnabled = true;
          saveData(data);
          showToast('Notifications enabled! Streak reminders scheduled daily at 8:00 PM.', 'success');
          triggerTestNotification();
          scheduleDailyReminder(true);
        } else {
          showToast('Notification permission denied.', 'warning');
        }
      } else if (permission === 'granted') {
        if (!data.settings) data.settings = {};
        data.settings.notificationsEnabled = !isEnabled;
        saveData(data);
        if (data.settings.notificationsEnabled) {
          showToast('Streak reminders enabled daily at 8:00 PM.', 'success');
          scheduleDailyReminder(true);
        } else {
          showToast('Streak reminders disabled.', 'info');
          cancelAllReminders();
        }
      }
      updateNotificationUI();
    });
  }
}

// ─── Export Handler ─────────────────────────────────────────
function handleExport() {
  try {
    const jsonStr = exportData();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `cashpilot-backup-${getCurrentMonthKey()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast('Data exported successfully!', 'success');
  } catch (err) {
    console.error('Export failed:', err);
    showToast('Export failed. Please try again.', 'error');
  }
}

// ─── Reset Handler ─────────────────────────────────────────
function handleReset(container) {
  const content = `
    <div class="cp-delete-confirm">
      <p>⚠️ <strong>This will delete ALL your CashPilot data.</strong></p>
      <p class="cp-text-muted cp-text-sm">
        This includes your income, expenses, goals, progress, streaks, and history.
        This action cannot be undone.
      </p>
      <p class="cp-text-sm">
        Consider <strong>exporting your data</strong> first.
      </p>
      <div class="cp-modal-actions">
        <button class="cp-btn cp-btn-ghost" id="reset-cancel">Cancel</button>
        <button class="cp-btn cp-btn-danger" id="reset-confirm">Reset Everything</button>
      </div>
    </div>
  `;

  showModal({ title: 'Reset All Data', content });

  document.getElementById('reset-cancel').addEventListener('click', closeModal);
  document.getElementById('reset-confirm').addEventListener('click', () => {
    clearData();
    closeModal();
    showToast('All data has been reset', 'info');
    // Reload the app
    setTimeout(() => {
      window.location.hash = '';
      window.location.reload();
    }, 500);
  });
}

// ─── CSV Export Handler ──────────────────────────────────────
function handleExportCSV(data, monthKey, stats) {
  try {
    const csvContent = generateCSVReport(data, monthKey, stats);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `cashpilot-report-${monthKey}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast('Excel/CSV report exported successfully!', 'success');
  } catch (err) {
    console.error('CSV export failed:', err);
    showToast('CSV export failed. Please try again.', 'error');
  }
}

// ─── CSV Import Wizard Handlers ──────────────────────────────

function handleCSVImport(fileInput, container, data, stats) {
  const file = fileInput.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const text = e.target.result;
    const parsedRows = parseCSVText(text);

    if (parsedRows.length < 2) {
      showToast('CSV file is empty or invalid.', 'error');
      return;
    }

    showMappingWizard(parsedRows, container, data, stats);
  };
  reader.readAsText(file);
  fileInput.value = ''; // Reset input
}

function showMappingWizard(parsedRows, container, data, stats) {
  const headers = parsedRows[0];

  // Auto-detect columns based on name matches
  let autoDateIdx = 0;
  let autoDescIdx = 0;
  let autoAmountIdx = 0;

  headers.forEach((h, idx) => {
    const clean = h.toLowerCase();
    if (clean.includes('date') || clean.includes('datum') || clean.includes('zeit')) autoDateIdx = idx;
    if (clean.includes('desc') || clean.includes('payee') || clean.includes('name') || clean.includes('info') || clean.includes('text') || clean.includes('empf') || clean.includes('verwendungszweck')) autoDescIdx = idx;
    if (clean.includes('amount') || clean.includes('betrag') || clean.includes('sum') || clean.includes('value') || clean.includes('wert')) autoAmountIdx = idx;
  });

  // Ensure unique defaults if possible
  if (autoDescIdx === autoDateIdx && headers.length > 1) autoDescIdx = 1;
  if (autoAmountIdx === autoDescIdx && headers.length > 2) autoAmountIdx = 2;

  const content = `
    <div class="cp-csv-mapping-wizard" style="display: flex; flex-direction: column; gap: var(--space-4); max-width: 500px;">
      <p class="cp-text-muted cp-text-sm">
        Select which columns in your bank statement match these fields.
      </p>

      <div class="cp-form-group">
        <label class="cp-label cp-text-sm" for="csv-map-date">Date Column</label>
        <select id="csv-map-date" class="cp-select" style="margin-top: var(--space-1);">
          ${headers.map((h, idx) => `<option value="${idx}" ${idx === autoDateIdx ? 'selected' : ''}>Col ${idx + 1}: ${h || '(Empty)'}</option>`).join('')}
        </select>
      </div>
      <div class="cp-form-group">
        <label class="cp-label cp-text-sm" for="csv-map-desc">Description / Payee Column</label>
        <select id="csv-map-desc" class="cp-select" style="margin-top: var(--space-1);">
          ${headers.map((h, idx) => `<option value="${idx}" ${idx === autoDescIdx ? 'selected' : ''}>Col ${idx + 1}: ${h || '(Empty)'}</option>`).join('')}
        </select>
      </div>
      <div class="cp-form-group">
        <label class="cp-label cp-text-sm" for="csv-map-amount">Amount Column</label>
        <select id="csv-map-amount" class="cp-select" style="margin-top: var(--space-1);">
          ${headers.map((h, idx) => `<option value="${idx}" ${idx === autoAmountIdx ? 'selected' : ''}>Col ${idx + 1}: ${h || '(Empty)'}</option>`).join('')}
        </select>
      </div>

      <div class="cp-divider" style="height: 1px; background: var(--border-subtle); margin-block: var(--space-2);"></div>
      <p class="cp-text-sm" style="font-weight: var(--weight-semibold); margin: 0;">CSV Data Preview:</p>
      <div style="overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: var(--radius-md); max-height: 150px; background: var(--bg-secondary);">
        <table class="cp-table" style="font-size: var(--text-xs); width: 100%; border-collapse: collapse; text-align: left;">
          <thead>
            <tr style="background: var(--bg-surface); border-bottom: 1px solid var(--border-subtle);">
              ${headers.map((h, i) => `<th style="padding: var(--space-2); font-weight: var(--weight-semibold);">Col ${i+1}: ${h || ''}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${parsedRows.slice(1, 4).map(row => `
              <tr style="border-bottom: 1px solid var(--border-subtle);">
                ${row.map(val => `<td style="padding: var(--space-2); max-width: 120px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${val}</td>`).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="cp-modal-actions" style="margin-top: var(--space-2); display: flex; justify-content: flex-end; gap: var(--space-2);">
        <button class="cp-btn cp-btn-ghost" id="csv-map-cancel">Cancel</button>
        <button class="cp-btn cp-btn-primary" id="csv-map-next">Parse & Review →</button>
      </div>
    </div>
  `;

  showModal({ title: 'Map Bank CSV Columns', content });

  document.getElementById('csv-map-cancel').addEventListener('click', closeModal);
  document.getElementById('csv-map-next').addEventListener('click', () => {
    const dateIdx = parseInt(document.getElementById('csv-map-date').value);
    const descIdx = parseInt(document.getElementById('csv-map-desc').value);
    const amountIdx = parseInt(document.getElementById('csv-map-amount').value);

    // Parse transactions
    const txs = [];
    for (let i = 1; i < parsedRows.length; i++) {
      const row = parsedRows[i];
      if (row.length <= Math.max(dateIdx, descIdx, amountIdx)) continue;

      const rawDate = row[dateIdx];
      const date = normalizeDate(rawDate);
      if (!date) continue; // skip rows with invalid dates

      const description = row[descIdx] || '';
      
      // Parse amount
      let rawAmt = row[amountIdx] || '0';
      rawAmt = rawAmt.replace(/[^\d,.-]/g, ''); // strip symbols
      if (rawAmt.includes(',') && rawAmt.includes('.')) {
        if (rawAmt.indexOf('.') < rawAmt.indexOf(',')) {
          rawAmt = rawAmt.replace(/\./g, '').replace(/,/g, '.');
        } else {
          rawAmt = rawAmt.replace(/,/g, '');
        }
      } else if (rawAmt.includes(',')) {
        rawAmt = rawAmt.replace(/,/g, '.');
      }
      const amountVal = parseFloat(rawAmt) || 0;
      if (amountVal === 0) continue; // skip empty entries

      const isExpense = amountVal < 0;
      const type = isExpense ? 'expense' : 'income';
      const suggestedCategory = isExpense ? suggestCategory(description) : 'income';

      txs.push({
        date,
        description,
        amount: amountVal,
        type,
        suggestedCategory
      });
    }

    if (txs.length === 0) {
      showToast('No valid transactions found in the CSV with the selected column mapping.', 'error');
      return;
    }

    showReviewWizard(txs, container, data, stats);
  });
}

function showReviewWizard(txs, container, data, stats) {
  const categories = getAllCategories(data);
  
  const content = `
    <div class="cp-csv-review-wizard" style="display: flex; flex-direction: column; gap: var(--space-4); width: 100%; max-width: 650px;">
      <p class="cp-text-muted cp-text-sm">
        Review your transactions and adjust categories if needed. Uncheck rows to exclude them from import.
      </p>

      <div style="overflow-y: auto; border: 1px solid var(--border-subtle); border-radius: var(--radius-lg); max-height: 280px; background: var(--bg-secondary);">
        <table class="cp-table" style="font-size: var(--text-sm); width: 100%; border-collapse: collapse; text-align: left;">
          <thead>
            <tr style="background: var(--bg-surface); border-bottom: 1px solid var(--border-subtle); position: sticky; top: 0; z-index: 10;">
              <th style="padding: var(--space-3); width: 40px; text-align: center;">
                <input type="checkbox" id="csv-select-all" checked />
              </th>
              <th style="padding: var(--space-3); width: 120px;">Date</th>
              <th style="padding: var(--space-3);">Description</th>
              <th style="padding: var(--space-3); width: 100px; text-align: right;">Amount</th>
              <th style="padding: var(--space-3); width: 160px;">Category</th>
            </tr>
          </thead>
          <tbody id="csv-review-tbody">
            ${txs.map((tx, idx) => {
              const isExpense = tx.amount < 0;
              const absAmount = Math.abs(tx.amount);
              return `
                <tr style="border-bottom: 1px solid var(--border-subtle);" data-index="${idx}">
                  <td style="padding: var(--space-3); text-align: center;">
                    <input type="checkbox" class="csv-row-check" checked />
                  </td>
                  <td style="padding: var(--space-3);">
                    <input type="date" class="cp-input cp-input--compact csv-row-date" value="${tx.date}" style="font-size: var(--text-xs); padding: 4px;" />
                  </td>
                  <td style="padding: var(--space-3); max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${tx.description}">
                    ${tx.description || '(No payee description)'}
                  </td>
                  <td style="padding: var(--space-3); text-align: right; font-weight: var(--weight-semibold); ${isExpense ? 'color: var(--color-danger);' : 'color: var(--text-success);'}">
                    ${isExpense ? '-' : '+'}${absAmount.toFixed(2)}
                  </td>
                  <td style="padding: var(--space-3);">
                    <select class="cp-select cp-select--compact csv-row-category" style="font-size: var(--text-xs); padding: 4px; width: 100%;">
                      ${tx.type === 'income' ? '<option value="income">💰 Income</option>' : ''}
                      ${tx.type === 'expense' ? `
                        ${Object.entries(categories).map(([key, cat]) => `
                          <option value="${key}" ${key === tx.suggestedCategory ? 'selected' : ''}>${cat.icon} ${cat.name}</option>
                        `).join('')}
                        <option value="saving" ${tx.suggestedCategory === 'saving' ? 'selected' : ''}>🛡️ Goal Saving</option>
                      ` : ''}
                    </select>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>

      <div class="cp-modal-actions" style="margin-top: var(--space-2); display: flex; justify-content: flex-end; gap: var(--space-2);">
        <button class="cp-btn cp-btn-ghost" id="csv-review-back">← Back</button>
        <button class="cp-btn cp-btn-primary" id="csv-review-confirm">Confirm Import (${txs.length} items)</button>
      </div>
    </div>
  `;

  showModal({ title: 'Review Imported Transactions', content });

  const selectAll = document.getElementById('csv-select-all');
  const rowChecks = document.querySelectorAll('.csv-row-check');
  const confirmBtn = document.getElementById('csv-review-confirm');

  // Select all checkbox
  selectAll.addEventListener('change', (e) => {
    rowChecks.forEach(cb => {
      cb.checked = e.target.checked;
    });
    updateConfirmButtonCount();
  });

  rowChecks.forEach(cb => {
    cb.addEventListener('change', updateConfirmButtonCount);
  });

  function updateConfirmButtonCount() {
    const checkedCount = document.querySelectorAll('.csv-row-check:checked').length;
    confirmBtn.textContent = `Confirm Import (${checkedCount} items)`;
    confirmBtn.disabled = checkedCount === 0;
  }

  document.getElementById('csv-review-back').addEventListener('click', closeModal);

  confirmBtn.addEventListener('click', () => {
    const tbody = document.getElementById('csv-review-tbody');
    const rows = tbody.querySelectorAll('tr');
    
    let importCount = 0;
    
    rows.forEach(row => {
      const idx = parseInt(row.dataset.index);
      const isChecked = row.querySelector('.csv-row-check').checked;
      if (!isChecked) return;

      const date = row.querySelector('.csv-row-date').value;
      const category = row.querySelector('.csv-row-category').value;
      const baseTx = txs[idx];

      const txObject = {
        id: generateId(),
        description: baseTx.description,
        amount: Math.abs(baseTx.amount),
        category: category,
        date: date,
        type: category === 'income' ? 'income' : (category === 'saving' ? 'saving' : 'expense'),
        createdAt: new Date().toISOString()
      };

      if (!data.transactions) data.transactions = [];
      data.transactions.push(txObject);
      importCount++;
    });

    if (importCount > 0) {
      saveData(data);
      closeModal();
      showToast(`Successfully imported ${importCount} transactions!`, 'success');
      
      // Re-render reports page
      setTimeout(() => {
        renderReports(container, stats ? stats.selectedMonthKey : null);
        import('../components/confetti.js').then(module => {
          if (module.launchConfetti) module.launchConfetti();
        }).catch(() => {});
      }, 300);
    }
  });
}

// ─── PWA Push Notification Reminder Utilities ────────────────

export function triggerTestNotification() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.ready.then(reg => {
    setTimeout(() => {
      reg.showNotification('CashPilot Reminders Active! 🔔', {
        body: 'Your streak check-in reminder is set up successfully. We will check in at 8:00 PM!',
        icon: '/favicon.svg',
        tag: 'streak-reminder-test'
      });
    }, 2000);
  });
}

export async function scheduleDailyReminder(forceReset = false) {
  if (!('serviceWorker' in navigator) || !('Notification' in window) || Notification.permission !== 'granted') return;
  
  const data = loadData();
  if (!data?.settings?.notificationsEnabled) return;

  const reg = await navigator.serviceWorker.ready;
  
  // Clear existing check-in notifications
  reg.getNotifications({ tag: 'streak-reminder' }).then(notifications => {
    notifications.forEach(n => n.close());
  });

  // Calculate target date: 8:00 PM tomorrow
  const target = new Date();
  target.setDate(target.getDate() + 1);
  target.setHours(20, 0, 0, 0);

  const options = {
    body: "Keep your budget streak alive! Open CashPilot to complete today's check-in. 🔥",
    icon: '/favicon.svg',
    badge: '/favicon.svg',
    tag: 'streak-reminder',
    requireInteraction: true
  };

  if ('showTrigger' in Notification.prototype && window.TimestampTrigger) {
    try {
      options.showTrigger = new TimestampTrigger(target.getTime());
      reg.showNotification("Time to Check In! 💸", options);
    } catch (e) {
      reg.active?.postMessage({
        type: 'SCHEDULE_REMINDER',
        targetTime: target.getTime(),
        options: options
      });
    }
  } else {
    reg.active?.postMessage({
      type: 'SCHEDULE_REMINDER',
      targetTime: target.getTime(),
      options: options
    });
  }
}

export async function cancelAllReminders() {
  if (!('serviceWorker' in navigator)) return;
  const reg = await navigator.serviceWorker.ready;
  
  reg.getNotifications({ tag: 'streak-reminder' }).then(notifications => {
    notifications.forEach(n => n.close());
  });

  reg.active?.postMessage({
    type: 'CANCEL_REMINDERS'
  });
}
