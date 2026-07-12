/* ============================================================
   CashPilot — Priority Waterfall Allocation Engine
   The brain of the app: allocates income across priority tiers
   ============================================================ */

import { getDaysRemaining } from '../utils/format.js';
import { BUDGET_PRESETS } from '../utils/constants.js';

/**
 * Calculate allocation of income across priority tiers.
 * Tier 1 (Essentials) → Tier 2 (Obligations) → Tier 3 (Goals) → Tier 4 (Lifestyle)
 *
 * @param {object} income   - { salary: number, sideIncome: number }
 * @param {Array}  expenses - [{ id, name, amount, category, tier, isActive, isAnnual }]
 * @param {Array}  goals    - [{ id, name, monthlyAllocation, targetAmount, currentAmount }]
 * @param {object} settings - { goalMinPercent: number }
 * @returns {object} Full allocation breakdown
 */
export function calculateAllocation(income, expenses, goals, settings) {
  const totalIncome = (income?.salary || 0) + (income?.sideIncome || 0);
  const warnings = [];

  // Filter active expenses and normalize annual → monthly
  const activeExpenses = (expenses || [])
    .filter(e => e.isActive !== false)
    .map(e => ({
      ...e,
      monthlyAmount: e.isAnnual ? (e.amount || 0) / 12 : (e.amount || 0)
    }));

  // Group expenses by tier
  const tierExpenses = { 1: [], 2: [], 3: [], 4: [] };
  activeExpenses.forEach(e => {
    const tier = e.tier >= 1 && e.tier <= 4 ? e.tier : 4;
    tierExpenses[tier].push(e);
  });

  // Calculate tier totals
  const tier1Total = tierExpenses[1].reduce((sum, e) => sum + e.monthlyAmount, 0);
  const tier2Total = tierExpenses[2].reduce((sum, e) => sum + e.monthlyAmount, 0);

  // Tier 3 = goal allocations
  const activeGoals = (goals || []).map(g => ({
    ...g,
    monthlyAmount: g.monthlyAllocation || 0
  }));
  const tier3Total = activeGoals.reduce((sum, g) => sum + g.monthlyAmount, 0);

  // Tier 4 = discretionary expenses + whatever remains
  const tier4Expenses = tierExpenses[4].reduce((sum, e) => sum + e.monthlyAmount, 0);
  const totalCommitted = tier1Total + tier2Total + tier3Total + tier4Expenses;

  // Safe-to-spend = what's left after all tiers
  const safeToSpend = Math.max(0, totalIncome - tier1Total - tier2Total - tier3Total);
  const daysRemaining = getDaysRemaining();
  const safeToSpendDaily = daysRemaining > 0 ? safeToSpend / daysRemaining : 0;

  // Tier 4 total is the lifestyle budget (what remains after tiers 1-3)
  const tier4Total = Math.max(0, totalIncome - tier1Total - tier2Total - tier3Total);
  const surplus = totalIncome - totalCommitted;
  const isDeficit = surplus < 0;

  // Generate warnings
  if (totalIncome <= 0) {
    warnings.push('No income set — add your salary to get started.');
  }

  if (totalIncome > 0 && tier1Total > totalIncome) {
    warnings.push(`Your essential expenses (€${Math.round(tier1Total)}) exceed your income. Consider reviewing housing and utility costs.`);
  } else if (totalIncome > 0 && tier1Total + tier2Total > totalIncome) {
    warnings.push(`Your essentials + obligations (€${Math.round(tier1Total + tier2Total)}) exceed your income. Review your Tier 2 commitments.`);
  }

  if (totalIncome > 0 && isDeficit) {
    warnings.push(`Your total commitments exceed your income by €${Math.round(Math.abs(surplus))}. Consider adjusting your budget.`);
  }

  // Goal minimum enforcement
  const goalMinPercent = settings?.goalMinPercent || 15;
  const goalMinAmount = (goalMinPercent / 100) * totalIncome;
  if (totalIncome > 0 && activeGoals.length > 0 && tier3Total < goalMinAmount) {
    warnings.push(`Your goal funding (${_pct(tier3Total, totalIncome)}) is below your ${goalMinPercent}% minimum lock. Consider increasing goal allocations.`);
  }

  // Build tier status
  const tier3Status = activeGoals.length > 0 && tier3Total >= goalMinAmount ? 'locked' :
                      activeGoals.length > 0 ? 'underfunded' : 'funded';

  return {
    totalIncome,
    tiers: {
      1: {
        total: tier1Total,
        percent: totalIncome > 0 ? (tier1Total / totalIncome) * 100 : 0,
        expenses: tierExpenses[1],
        status: tier1Total <= totalIncome ? 'funded' : 'underfunded'
      },
      2: {
        total: tier2Total,
        percent: totalIncome > 0 ? (tier2Total / totalIncome) * 100 : 0,
        expenses: tierExpenses[2],
        status: tier1Total + tier2Total <= totalIncome ? 'funded' : 'underfunded'
      },
      3: {
        total: tier3Total,
        percent: totalIncome > 0 ? (tier3Total / totalIncome) * 100 : 0,
        expenses: activeGoals,
        status: tier3Status,
        goalMinPercent,
        goalMinAmount
      },
      4: {
        total: tier4Total,
        percent: totalIncome > 0 ? (tier4Total / totalIncome) * 100 : 0,
        expenses: tierExpenses[4],
        remaining: safeToSpend
      }
    },
    safeToSpend,
    safeToSpendDaily,
    warnings,
    isDeficit,
    surplus
  };
}

/**
 * Get recommended allocation split based on a budget style preset.
 * @param {object} income - { salary, sideIncome }
 * @param {string} budgetStyle - Key from BUDGET_PRESETS
 * @returns {object} Recommended amounts per tier
 */
export function getRecommendedAllocation(income, budgetStyle) {
  const totalIncome = (income?.salary || 0) + (income?.sideIncome || 0);
  const preset = BUDGET_PRESETS[budgetStyle] || BUDGET_PRESETS['balanced'];

  return {
    essentials: preset.essentials !== null ? (preset.essentials / 100) * totalIncome : null,
    obligations: preset.obligations !== null ? (preset.obligations / 100) * totalIncome : null,
    goals: preset.goals !== null ? (preset.goals / 100) * totalIncome : null,
    lifestyle: preset.lifestyle !== null ? (preset.lifestyle / 100) * totalIncome : null,
    percentages: {
      essentials: preset.essentials,
      obligations: preset.obligations,
      goals: preset.goals,
      lifestyle: preset.lifestyle
    },
    goalMinPercent: preset.goalMinPercent
  };
}

// Helper: format percentage
function _pct(amount, total) {
  if (total <= 0) return '0%';
  return `${Math.round((amount / total) * 100)}%`;
}
