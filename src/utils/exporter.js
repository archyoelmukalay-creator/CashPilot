/* ============================================================
   CashPilot — CSV & Spreadsheet Exporter Utility
   ============================================================ */

/**
 * Helper to escape CSV values (wrap in quotes if needed, escape internal quotes).
 * @param {*} val
 * @returns {string}
 */
function escapeCSV(val) {
  if (val === undefined || val === null) return '""';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generate a complete CSV content string for a given month's data.
 * @param {object} data - Full localStorage database object
 * @param {string} monthKey - E.g. '2026-06'
 * @param {object} stats - { totalIncome, totalExpenses, totalGoalAlloc, surplus, currency }
 * @returns {string} - CSV file content
 */
export function generateCSVReport(data, monthKey, stats) {
  const lines = [];
  const currency = stats.currency || 'EUR';
  const dateStr = new Date().toISOString().split('T')[0];

  // 1. Report Header
  lines.push(`"CASHPILOT BUDGET REPORT - ${monthKey}"`);
  lines.push(`"Generated:",${escapeCSV(dateStr)}`);
  lines.push(`"Currency:",${escapeCSV(currency)}`);
  lines.push('');

  // 2. Summary Card
  lines.push('"=== MONTHLY FINANCIAL SUMMARY ==="');
  lines.push('"Metric","Amount"');
  lines.push(`"Total Net Income",${stats.totalIncome.toFixed(2)}`);
  lines.push(`"Total Expenses",${stats.totalExpenses.toFixed(2)}`);
  lines.push(`"Savings Goals Funded",${stats.totalGoalAlloc.toFixed(2)}`);
  lines.push(`"Monthly Surplus / Deficit",${stats.surplus.toFixed(2)}`);
  lines.push('');

  // 3. Planned Expenses
  lines.push('"=== PLANNED MONTHLY BUDGET ITEMS ==="');
  lines.push('"Expense Name","Amount","Tier","Category","Interval"');
  const expenses = data.expenses || [];
  expenses.forEach(e => {
    const amount = e.isAnnual ? e.amount / 12 : e.amount;
    lines.push(`${escapeCSV(e.name)},${amount.toFixed(2)},${escapeCSV('Tier ' + e.tier)},${escapeCSV(e.category)},${escapeCSV(e.isAnnual ? 'Annual' : 'Monthly')}`);
  });
  if (expenses.length === 0) {
    lines.push('"No planned expenses found for this month",0,"","", ""');
  }
  lines.push('');

  // 4. Savings Goals
  lines.push('"=== SAVINGS GOALS PROGRESS ==="');
  lines.push('"Goal Name","Target Amount","Current Saved","Monthly Allocation","Deadline"');
  const goals = data.goals || [];
  goals.forEach(g => {
    lines.push(`${escapeCSV(g.name)},${g.targetAmount.toFixed(2)},${g.currentAmount.toFixed(2)},${g.monthlyAllocation.toFixed(2)},${escapeCSV(g.deadline || 'No Deadline')}`);
  });
  if (goals.length === 0) {
    lines.push('"No active savings goals found",0,0,0,""');
  }
  lines.push('');

  // 5. Detailed Transactions Log for this specific month
  lines.push('"=== DETAILED TRANSACTIONS LOG ==="');
  lines.push('"Date","Type","Category","Description","Amount"');
  const txList = (data.transactions || []).filter(t => t.date.startsWith(monthKey));
  txList.forEach(t => {
    lines.push(`${escapeCSV(t.date)},${escapeCSV(t.type)},${escapeCSV(t.category)},${escapeCSV(t.description || '')},${t.amount.toFixed(2)}`);
  });
  if (txList.length === 0) {
    lines.push('"No transactions recorded for this month","","","",0');
  }

  return lines.join('\n');
}
