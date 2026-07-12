/* ============================================================
   CashPilot — Formatting Utilities
   Currency, numbers, percentages, dates
   ============================================================ */

/**
 * Format a number as currency.
 * @param {number} amount
 * @param {string} currency - ISO 4217 code (default EUR)
 * @param {boolean} compact - Use compact notation for large numbers
 * @returns {string}
 */
export function formatCurrency(amount, currency = 'EUR', compact = false) {
  const numericAmount = (amount === null || amount === undefined || isNaN(Number(amount))) ? 0 : Number(amount);
  const opts = {
    style: 'currency',
    currency,
    minimumFractionDigits: compact ? 0 : 2,
    maximumFractionDigits: compact ? 0 : 2
  };
  if (compact && Math.abs(numericAmount) >= 1000) {
    opts.notation = 'compact';
  }
  try {
    return new Intl.NumberFormat('en-US', opts).format(numericAmount);
  } catch {
    // Fallback
    const symbol = currency === 'EUR' ? '€' : currency === 'USD' ? '$' : currency;
    return `${symbol}${numericAmount.toFixed(compact ? 0 : 2)}`;
  }
}

/**
 * Format a number as percentage.
 * @param {number} value - Decimal value (e.g., 0.15 for 15%) or percentage value
 * @param {boolean} isDecimal - If true, value is treated as decimal (0.15 = 15%)
 * @returns {string}
 */
export function formatPercent(value, isDecimal = false) {
  const pct = isDecimal ? value * 100 : value;
  return `${Math.round(pct)}%`;
}

/**
 * Format a number with commas.
 * @param {number} num
 * @returns {string}
 */
export function formatNumber(num) {
  return new Intl.NumberFormat('en-US').format(num);
}

/**
 * Get the current month key (YYYY-MM).
 * Checks localStorage for programmatic active month, falling back to system calendar.
 * @returns {string}
 */
export function getCurrentMonthKey() {
  try {
    const raw = localStorage.getItem('cashpilot_data');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.profile?.activeMonthKey) {
        return parsed.profile.activeMonthKey;
      }
    }
  } catch (e) {
    console.error('Failed to read activeMonthKey from localStorage:', e);
  }
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Get days remaining in the current month.
 * @returns {number}
 */
export function getDaysRemaining() {
  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return lastDay - now.getDate() + 1; // Include today
}

/**
 * Format a date string to a readable format.
 * @param {string} dateStr - ISO date string or YYYY-MM
 * @returns {string}
 */
export function formatDate(dateStr) {
  if (!dateStr) return '';
  if (dateStr.length === 7) {
    // YYYY-MM format
    const [year, month] = dateStr.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[parseInt(month) - 1]} ${year}`;
  }
  try {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return dateStr;
  }
}

/**
 * Calculate months between now and a target date.
 * @param {string} targetDate - ISO date string
 * @returns {number} - Number of months (positive = future, negative = past)
 */
export function monthsUntil(targetDate) {
  const now = new Date();
  const target = new Date(targetDate);
  return (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth());
}

/**
 * Get today's date as ISO string (YYYY-MM-DD).
 * @returns {string}
 */
export function getToday() {
  return new Date().toISOString().split('T')[0];
}
