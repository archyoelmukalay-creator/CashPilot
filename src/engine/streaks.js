/* ============================================================
   CashPilot — Streak Tracking & Badge Logic
   Engagement system with frost protection
   ============================================================ */

import { BADGES } from '../utils/constants.js';

/**
 * Process a daily check-in and update the streak.
 *
 * @param {object} engagement - Current engagement data from storage
 * @returns {object} Updated engagement + newBadges array
 */
export function processCheckIn(engagement) {
  const today = _dateStr(new Date());
  const result = { ...(engagement || _defaultEngagement()) };
  const newBadges = [];

  // Already checked in today
  if (result.lastCheckIn === today) {
    return { ...result, newBadges: [] };
  }

  const lastDate = result.lastCheckIn ? new Date(result.lastCheckIn) : null;
  const todayDate = new Date(today);

  if (lastDate) {
    const daysDiff = Math.floor((todayDate - lastDate) / (1000 * 60 * 60 * 24));

    if (daysDiff === 1) {
      // Consecutive day — increment streak
      result.currentStreak = (result.currentStreak || 0) + 1;
    } else if (daysDiff === 2 && result.frostAvailable) {
      // Missed 1 day but frost is available — protect streak
      result.currentStreak = (result.currentStreak || 0) + 1;
      result.frostAvailable = false;
    } else {
      // Streak broken
      result.currentStreak = 1;
    }
  } else {
    // First ever check-in
    result.currentStreak = 1;
  }

  // Update records
  result.lastCheckIn = today;
  result.totalCheckIns = (result.totalCheckIns || 0) + 1;

  if (result.currentStreak > (result.longestStreak || 0)) {
    result.longestStreak = result.currentStreak;
  }

  // Reset frost on Mondays
  if (todayDate.getDay() === 1) {
    result.frostAvailable = true;
  }

  // Check badge unlocks
  if (!result.badges) result.badges = [];

  if (result.currentStreak >= 7 && !result.badges.includes('week_streak')) {
    result.badges.push('week_streak');
    newBadges.push('week_streak');
  }

  if (result.currentStreak >= 30 && !result.badges.includes('month_streak')) {
    result.badges.push('month_streak');
    newBadges.push('month_streak');
  }

  if (result.totalCheckIns === 1 && !result.badges.includes('first_budget')) {
    result.badges.push('first_budget');
    newBadges.push('first_budget');
  }

  return { ...result, newBadges };
}

/**
 * Check goals for milestone achievements (25%, 50%, 75%, 100%).
 *
 * @param {Array} goals - Array of goal objects
 * @returns {object} { updatedGoals, celebrations }
 */
export function checkGoalMilestones(goals) {
  const celebrations = [];
  const updatedGoals = (goals || []).map(goal => {
    if (!goal.targetAmount || goal.targetAmount <= 0) return goal;

    const progress = ((goal.currentAmount || 0) / goal.targetAmount) * 100;
    const milestones = goal.milestones || { '25': false, '50': false, '75': false, '100': false };
    const updatedMilestones = { ...milestones };

    const thresholds = [
      { key: '25', value: 25, icon: '🎯' },
      { key: '50', value: 50, icon: '🏔️' },
      { key: '75', value: 75, icon: '🚀' },
      { key: '100', value: 100, icon: '🏆' }
    ];

    thresholds.forEach(({ key, value, icon }) => {
      if (progress >= value && !milestones[key]) {
        updatedMilestones[key] = true;
        celebrations.push({
          goalName: goal.name,
          goalId: goal.id,
          milestone: value,
          icon,
          message: value === 100
            ? `🏆 Incredible! You've reached your "${goal.name}" goal!`
            : `${icon} ${value}% milestone reached for "${goal.name}"!`
        });
      }
    });

    return { ...goal, milestones: updatedMilestones };
  });

  return { updatedGoals, celebrations };
}

/**
 * Get badge info for display.
 * @param {string} badgeId
 * @returns {object} Badge definition
 */
export function getBadgeInfo(badgeId) {
  return BADGES[badgeId] || { name: badgeId, icon: '⭐', description: '' };
}

// ── Helpers ─────────────────────────────────────────────────

function _dateStr(date) {
  return date.toISOString().split('T')[0];
}

function _defaultEngagement() {
  return {
    currentStreak: 0,
    longestStreak: 0,
    lastCheckIn: null,
    frostAvailable: true,
    totalCheckIns: 0,
    badges: []
  };
}
