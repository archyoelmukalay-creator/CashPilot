/* ============================================================
   CashPilot — Priority Waterfall Visualization
   Pure DOM vertical flow: Salary → Tier 1 → Tier 2 → Tier 3 → Tier 4
   ============================================================ */

import { TIERS } from '../utils/constants.js';
import { formatCurrency, formatPercent } from '../utils/format.js';
import { getEmoji3DHTML } from '../utils/storage.js';

/**
 * Render the priority waterfall into a container.
 *
 * @param {HTMLElement} container  - Element to render into
 * @param {object}      allocation - Result from allocator.js calculateAllocation()
 *   Expected shape:
 *     { totalIncome, tiers: { 1: { total, percent, items:[] }, 2: …, 3: …, 4: … },
 *       remaining, goalLocked }
 * @param {string}      currency   - ISO 4217 code (e.g. 'EUR')
 */
export function renderWaterfall(container, allocation, currency = 'EUR') {
  if (!allocation) {
    container.innerHTML = '<p class="cp-waterfall-empty">No allocation data available.</p>';
    return;
  }

  const totalIncome = allocation.totalIncome ?? 0;
  const wrapper = document.createElement('div');
  wrapper.className = 'cp-waterfall';

  // ── Income header ────────────────────────────────────────
  wrapper.appendChild(createIncomeBlock(totalIncome, currency));

  // ── Tier blocks ──────────────────────────────────────────
  let remaining = totalIncome;
  const tierKeys = [1, 2, 3, 4];

  tierKeys.forEach((tierNum, idx) => {
    const tierData = allocation.tiers?.[tierNum];
    if (!tierData) return;

    const tierTotal   = tierData.total ?? 0;
    const tierPercent = tierData.percent ?? (totalIncome > 0 ? (tierTotal / totalIncome) * 100 : 0);
    const items       = tierData.expenses ?? [];
    const isGoalLocked = tierNum === 3 && allocation.goalLocked;

    // Connector arrow showing remaining before this tier (except before Tier 1)
    if (idx > 0) {
      wrapper.appendChild(createConnector(remaining, currency));
    }

    // Tier block
    remaining -= tierTotal;
    wrapper.appendChild(
      createTierBlock(tierNum, tierTotal, tierPercent, items, currency, isGoalLocked, idx)
    );
  });

  // ── Final remaining ──────────────────────────────────────
  if (remaining > 0) {
    wrapper.appendChild(createConnector(remaining, currency, true));
  }

  container.innerHTML = '';
  container.appendChild(wrapper);
}

// ─── Block builders ────────────────────────────────────────

/**
 * Top-level income block.
 */
function createIncomeBlock(totalIncome, currency) {
  const el = document.createElement('div');
  el.className = 'cp-waterfall-income';
  el.innerHTML = `
    <span class="cp-waterfall-income-label">Monthly Income</span>
    <span class="cp-waterfall-income-amount">${formatCurrency(totalIncome, currency)}</span>`;
  return el;
}

/**
 * Connector arrow between tiers.
 */
function createConnector(remaining, currency, isFinal = false) {
  const el = document.createElement('div');
  el.className = `cp-waterfall-connector${isFinal ? ' cp-waterfall-connector--final' : ''}`;
  el.innerHTML = `
    <div class="cp-waterfall-connector-line"></div>
    <div class="cp-waterfall-connector-badge">
      <span class="cp-waterfall-connector-amount">${formatCurrency(remaining, currency)}</span>
      <span class="cp-waterfall-connector-text">remaining</span>
    </div>`;
  return el;
}

/**
 * Individual tier block.
 */
function createTierBlock(tierNum, total, percent, items, currency, isGoalLocked, staggerIdx) {
  const tier = TIERS[tierNum] || {};
  const el   = document.createElement('div');
  el.className = `cp-waterfall-tier cp-waterfall-tier--${tierNum}`;
  el.style.animationDelay  = `${staggerIdx * 120}ms`;

  // Render items as a beautiful split list (Name on Left, Amount on Right)
  const itemsList = items.map(it => `
    <div class="cp-waterfall-tier-item" style="display: flex; justify-content: space-between; font-size: var(--text-sm); padding-block: var(--space-1); border-bottom: 1px dashed var(--border-subtle);">
      <span style="color: var(--text-secondary);">${it.name}</span>
      <span style="font-weight: 600; color: var(--text-primary);">${formatCurrency(it.monthlyAmount || it.amount || 0, currency, true)}</span>
    </div>
  `).join('');

  const lockIcon = isGoalLocked
    ? ` <span class="cp-waterfall-lock" title="Goal minimum locked" style="display: inline-flex; align-items: center; margin-left: var(--space-1);">${getEmoji3DHTML('🔒', '14px')}</span>`
    : '';

  el.innerHTML = `
    <div class="cp-waterfall-tier-bar"></div>
    <div class="cp-waterfall-tier-content">
      <div class="cp-waterfall-tier-header">
        <span class="cp-waterfall-tier-title" style="display: inline-flex; align-items: center; gap: var(--space-2);">
          ${getEmoji3DHTML(tier.icon, '20px')} Tier ${tierNum}: ${tier.name || ''}${lockIcon}
        </span>
        <span class="cp-waterfall-tier-amount">
          ${formatCurrency(total, currency)}
          <span class="cp-waterfall-tier-percent" style="font-weight: 500; font-size: var(--text-xs); color: var(--text-muted);">(${formatPercent(percent)})</span>
        </span>
      </div>
      <div class="cp-waterfall-tier-items" style="margin-top: var(--space-2); display: flex; flex-direction: column;">
        ${itemsList || '<div style="color: var(--text-muted); font-size: var(--text-sm);">No active items in this tier</div>'}
      </div>
    </div>`;

  return el;
}
