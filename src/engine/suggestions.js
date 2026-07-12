/* ============================================================
   CashPilot — Smart Suggestion Generator
   Produces actionable, positively-framed financial advice
   ============================================================ */

import { CATEGORIES } from '../utils/constants.js';
import { formatCurrency, monthsUntil } from '../utils/format.js';

/**
 * Generate smart, actionable suggestions based on the user's financial data.
 *
 * @param {object} income       - { salary, sideIncome }
 * @param {Array}  expenses     - expense objects
 * @param {Array}  goals        - goal objects
 * @param {object} allocation   - result from calculateAllocation()
 * @param {object} healthScore  - result from calculateHealthScore()
 * @returns {Array} Sorted array of suggestion objects
 */
export function generateSuggestions(income, expenses, goals, allocation, healthScore) {
  const suggestions = [];
  const totalIncome = (income?.salary || 0) + (income?.sideIncome || 0);

  if (totalIncome <= 0) {
    suggestions.push({
      id: 'no-income',
      type: 'warning',
      icon: '💡',
      title: 'Set Your Income',
      message: 'Add your monthly salary to start getting personalized insights.',
      priority: 1
    });
    return suggestions;
  }

  // ── Celebration: Good savings rate ────────────────────────
  const savingsRate = allocation?.tiers?.[3]?.percent || 0;
  if (savingsRate >= 20) {
    suggestions.push({
      id: 'great-savings',
      type: 'celebration',
      icon: '🎉',
      title: 'Excellent Savings Rate!',
      message: `Your savings rate is ${Math.round(savingsRate)}% — above the recommended 20%. You're building real financial strength.`,
      priority: 5
    });
  } else if (savingsRate >= 10) {
    suggestions.push({
      id: 'good-savings',
      type: 'insight',
      icon: '📈',
      title: 'Growing Your Savings',
      message: `You're saving ${Math.round(savingsRate)}% of your income. Bump it to 20% to hit the expert-recommended target — that's just ${formatCurrency((20 - savingsRate) / 100 * totalIncome)} more per month.`,
      priority: 3
    });
  }

  // ── Warning: Deficit ──────────────────────────────────────
  if (allocation?.isDeficit) {
    suggestions.push({
      id: 'deficit',
      type: 'warning',
      icon: '⚠️',
      title: 'Budget Exceeds Income',
      message: `Your commitments exceed your income by ${formatCurrency(Math.abs(allocation.surplus))}. Review your Tier 2 obligations for potential adjustments.`,
      priority: 1
    });
  }

  // ── Warning: No emergency fund ────────────────────────────
  const hasEmergencyGoal = (goals || []).some(g =>
    g.name?.toLowerCase().includes('emergency') ||
    g.icon === '🛡️'
  );
  if (!hasEmergencyGoal && (goals || []).length > 0) {
    suggestions.push({
      id: 'no-emergency',
      type: 'warning',
      icon: '🛡️',
      title: 'Consider an Emergency Fund',
      message: 'Financial experts recommend having 3-6 months of essential expenses saved. This is your safety net for unexpected events.',
      priority: 2
    });
  }

  // ── Optimization: Category over recommended range ─────────
  const activeExpenses = (expenses || []).filter(e => e.isActive !== false);
  activeExpenses.forEach(exp => {
    const cat = CATEGORIES[exp.category];
    if (!cat || !cat.recMax) return;

    const monthlyAmount = exp.isAnnual ? (exp.amount || 0) / 12 : (exp.amount || 0);
    const pctOfIncome = totalIncome > 0 ? (monthlyAmount / totalIncome) * 100 : 0;

    if (pctOfIncome > cat.recMax * 1.2) { // 20% above recommended max
      const savings = monthlyAmount - (cat.recMax / 100) * totalIncome;
      suggestions.push({
        id: `over-${exp.category}`,
        type: 'optimization',
        icon: '💡',
        title: `${cat.name} Above Average`,
        message: `Your ${cat.name.toLowerCase()} is ${Math.round(pctOfIncome)}% of income (recommended: ${cat.recMin}-${cat.recMax}%). Reducing to ${cat.recMax}% could free up ${formatCurrency(savings)}/month for your goals.`,
        priority: 3
      });
    }
  });

  // ── Insight: Goal ETA ─────────────────────────────────────
  (goals || []).forEach(goal => {
    if (!goal.monthlyAllocation || goal.monthlyAllocation <= 0) return;
    const remaining = (goal.targetAmount || 0) - (goal.currentAmount || 0);
    if (remaining <= 0) return;

    const monthsNeeded = Math.ceil(remaining / goal.monthlyAllocation);
    const etaDate = new Date();
    etaDate.setMonth(etaDate.getMonth() + monthsNeeded);
    const etaStr = etaDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    suggestions.push({
      id: `eta-${goal.id}`,
      type: 'insight',
      icon: '🎯',
      title: `${goal.name} Timeline`,
      message: `At your current rate of ${formatCurrency(goal.monthlyAllocation)}/month, you'll reach your ${formatCurrency(goal.targetAmount)} target by ${etaStr}.`,
      priority: 4
    });
  });

  // ── Insight: Close to milestone ───────────────────────────
  (goals || []).forEach(goal => {
    if (!goal.targetAmount || goal.targetAmount <= 0) return;
    const progress = ((goal.currentAmount || 0) / goal.targetAmount) * 100;
    const milestones = [25, 50, 75, 100];

    milestones.forEach(ms => {
      const achieved = goal.milestones?.[String(ms)];
      if (!achieved && progress >= ms - 5 && progress < ms) {
        suggestions.push({
          id: `close-${goal.id}-${ms}`,
          type: 'insight',
          icon: ms === 100 ? '🏆' : '🚀',
          title: `Almost at ${ms}%!`,
          message: `Your "${goal.name}" is just ${Math.round(ms - progress)}% away from the ${ms === 50 ? 'halfway' : ms === 100 ? 'finish' : ms + '%'} mark!`,
          priority: 2
        });
      }
    });
  });

  // ── Celebration: Health score ──────────────────────────────
  if (healthScore?.overall >= 80) {
    suggestions.push({
      id: 'health-great',
      type: 'celebration',
      icon: '💚',
      title: 'Financial Health: Thriving',
      message: `Your financial health score is ${healthScore.overall}/100. You're in the top tier — keep up the excellent work!`,
      priority: 5
    });
  }

  // ── Warning: Low safe-to-spend ────────────────────────────
  if (allocation?.safeToSpendDaily < 10 && allocation?.safeToSpendDaily >= 0 && !allocation?.isDeficit) {
    suggestions.push({
      id: 'low-daily',
      type: 'warning',
      icon: '📊',
      title: 'Tight Daily Budget',
      message: `Your daily safe-to-spend is ${formatCurrency(allocation.safeToSpendDaily)}. Consider reviewing discretionary expenses to create more breathing room.`,
      priority: 2
    });
  }

  // ── Ensure minimum 2, maximum 5 ───────────────────────────
  // If we have too few, add a default insight
  if (suggestions.length < 2) {
    if (savingsRate < 10 && !allocation?.isDeficit) {
      suggestions.push({
        id: 'start-saving',
        type: 'insight',
        icon: '💰',
        title: 'Start Building Wealth',
        message: 'Even saving 10% of your income can grow significantly over time. The key is consistency — start small and increase gradually.',
        priority: 3
      });
    }
    suggestions.push({
      id: 'keep-going',
      type: 'celebration',
      icon: '✨',
      title: 'You\'re Taking Control',
      message: 'Just by tracking your finances, you\'re ahead of most people. Consistency is the key to financial freedom.',
      priority: 5
    });
  }

  // Sort by priority (1 = highest) and limit to 5
  suggestions.sort((a, b) => a.priority - b.priority);
  return suggestions.slice(0, 5);
}
