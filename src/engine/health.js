/* ============================================================
   CashPilot — Financial Health Score Calculator
   Inspired by the FinHealth Network framework
   Components: Spending, Saving, Debt, Planning
   ============================================================ */

import { HEALTH_LABELS } from '../utils/constants.js';

/**
 * Calculate a 0-100 financial health score.
 *
 * @param {object} income   - { salary, sideIncome }
 * @param {Array}  expenses - expense objects with { amount, tier, isActive, isAnnual, category }
 * @param {Array}  goals    - goal objects with { monthlyAllocation, targetAmount, currentAmount, deadline }
 * @param {object} settings - { goalMinPercent }
 * @returns {object} Health score breakdown
 */
export function calculateHealthScore(income, expenses, goals, settings) {
  const totalIncome = (income?.salary || 0) + (income?.sideIncome || 0);

  if (totalIncome <= 0) {
    return _buildResult(0, {
      spending: { score: 0, weight: 30, details: 'No income set' },
      saving:   { score: 0, weight: 30, details: 'No income set' },
      debt:     { score: 0, weight: 20, details: 'No income set' },
      planning: { score: 0, weight: 20, details: 'No income set' }
    });
  }

  // ── Spending Discipline (30%) ─────────────────────────────
  const activeExpenses = (expenses || []).filter(e => e.isActive !== false);
  const totalExpenses = activeExpenses.reduce((sum, e) => {
    return sum + (e.isAnnual ? (e.amount || 0) / 12 : (e.amount || 0));
  }, 0);
  const goalAllocations = (goals || []).reduce((sum, g) => sum + (g.monthlyAllocation || 0), 0);
  const totalOutgoing = totalExpenses + goalAllocations;
  const spendingRatio = totalOutgoing / totalIncome;

  let spendingScore;
  if (spendingRatio <= 0.85) {
    spendingScore = 100; // Spending ≤85% of income — excellent
  } else if (spendingRatio <= 1.0) {
    spendingScore = 100 - ((spendingRatio - 0.85) / 0.15) * 60; // Linear drop 100→40
  } else {
    spendingScore = Math.max(0, 40 - ((spendingRatio - 1.0) / 0.3) * 40); // Over budget
  }

  const spendingDetails = spendingRatio <= 0.85
    ? `Excellent! You're using ${Math.round(spendingRatio * 100)}% of your income`
    : spendingRatio <= 1.0
    ? `Using ${Math.round(spendingRatio * 100)}% of income — aim for under 85%`
    : `Spending exceeds income by ${Math.round((spendingRatio - 1) * 100)}%`;

  // ── Savings Rate (30%) ────────────────────────────────────
  const savingsRate = totalIncome > 0 ? (goalAllocations / totalIncome) * 100 : 0;
  const savingScore = Math.min(100, (savingsRate / 20) * 100); // Full marks at 20%+

  const savingDetails = savingsRate >= 20
    ? `Great! Saving ${Math.round(savingsRate)}% of income (≥20% target)`
    : savingsRate > 0
    ? `Saving ${Math.round(savingsRate)}% — aim for 20% of income`
    : 'No savings goals set — start with even 5%';

  // ── Debt Management (20%) ─────────────────────────────────
  const debtExpenses = activeExpenses.filter(e =>
    e.category === 'debt' || e.tier === 2
  );
  const debtTotal = debtExpenses.reduce((sum, e) => {
    return sum + (e.isAnnual ? (e.amount || 0) / 12 : (e.amount || 0));
  }, 0);
  const debtRatio = totalIncome > 0 ? (debtTotal / totalIncome) * 100 : 0;

  let debtScore;
  if (debtExpenses.length === 0) {
    debtScore = 100; // No debt = perfect
  } else if (debtRatio <= 15) {
    debtScore = 100; // Under 15% — manageable
  } else if (debtRatio <= 36) {
    debtScore = 100 - ((debtRatio - 15) / 21) * 60; // Linear drop
  } else {
    debtScore = Math.max(0, 40 - ((debtRatio - 36) / 20) * 40); // Over 36% — concerning
  }

  const debtDetails = debtExpenses.length === 0
    ? 'No debt obligations — excellent!'
    : debtRatio <= 15
    ? `Debt ratio ${Math.round(debtRatio)}% — well managed`
    : debtRatio <= 36
    ? `Debt ratio ${Math.round(debtRatio)}% — aim for under 15%`
    : `Debt ratio ${Math.round(debtRatio)}% — consider debt reduction strategies`;

  // ── Planning Ahead (20%) ──────────────────────────────────
  const activeGoals = (goals || []).filter(g => g.targetAmount > 0);
  let planningScore = 0;

  if (activeGoals.length === 0) {
    planningScore = 20; // Minimal score for having a budget at all
  } else {
    // Score based on goal progress
    const goalProgressScores = activeGoals.map(g => {
      const progress = g.targetAmount > 0 ? (g.currentAmount || 0) / g.targetAmount : 0;

      // If there's a deadline, check if on track
      if (g.deadline) {
        const now = new Date();
        const deadline = new Date(g.deadline);
        const created = new Date(g.createdAt || now);
        const totalDuration = deadline - created;
        const elapsed = now - created;
        const expectedProgress = totalDuration > 0 ? elapsed / totalDuration : 0;

        if (expectedProgress > 0) {
          const trackRatio = progress / expectedProgress;
          return Math.min(100, trackRatio * 100);
        }
      }

      // No deadline — score based on whether they're actively contributing
      return (g.monthlyAllocation || 0) > 0 ? Math.min(100, progress * 100 + 40) : 20;
    });

    planningScore = goalProgressScores.reduce((sum, s) => sum + s, 0) / goalProgressScores.length;
  }

  const planningDetails = activeGoals.length === 0
    ? 'Set financial goals to improve your score'
    : `${activeGoals.length} active goal${activeGoals.length > 1 ? 's' : ''} being tracked`;

  // ── Composite Score ───────────────────────────────────────
  const components = {
    spending: { score: Math.round(spendingScore), weight: 30, details: spendingDetails },
    saving:   { score: Math.round(savingScore),   weight: 30, details: savingDetails },
    debt:     { score: Math.round(debtScore),     weight: 20, details: debtDetails },
    planning: { score: Math.round(planningScore), weight: 20, details: planningDetails }
  };

  return _buildResult(null, components);
}

/**
 * Build the result object from component scores.
 */
function _buildResult(overrideScore, components) {
  const overall = overrideScore !== null
    ? overrideScore
    : Math.round(
        (components.spending.score * 0.3) +
        (components.saving.score * 0.3) +
        (components.debt.score * 0.2) +
        (components.planning.score * 0.2)
      );

  // Determine label
  let labelData;
  if (overall >= HEALTH_LABELS.thriving.min) {
    labelData = HEALTH_LABELS.thriving;
  } else if (overall >= HEALTH_LABELS.growing.min) {
    labelData = HEALTH_LABELS.growing;
  } else if (overall >= HEALTH_LABELS.building.min) {
    labelData = HEALTH_LABELS.building;
  } else {
    labelData = HEALTH_LABELS.starting;
  }

  return {
    overall,
    label: labelData.label,
    emoji: labelData.emoji,
    color: labelData.color,
    message: labelData.message,
    components
  };
}
