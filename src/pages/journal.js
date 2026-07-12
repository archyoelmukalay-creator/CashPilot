/* ============================================================
   CashPilot — Journal Page (Kakeibo)
   Daily logging and reflection of expenses
   ============================================================ */

import { loadData, saveData, addTransaction, getAllCategories, getEmoji3DHTML } from '../utils/storage.js';
import { formatCurrency, getToday } from '../utils/format.js';
import { showToast } from '../components/toast.js';
import { UI_ICONS } from '../utils/constants.js';

export function renderJournal(container) {
  const data = loadData();
  if (!data) return;

  const currency = data.profile?.currency || 'EUR';
  const allCats = getAllCategories(data);
  const transactions = data.transactions || [];
  
  // Sort transactions by date descending
  const recentLogs = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 20);

  container.innerHTML = `
    <div class="cp-page-header cp-animate-fade-in-up">
      <div>
        <h1 class="cp-heading-lg">Expense Journal</h1>
        <p class="cp-text-muted">Mindfully track and reflect on your daily spending.</p>
      </div>
    </div>

    <div class="cp-grid cp-grid--2 cp-animate-fade-in-up cp-stagger-1">
      
      <!-- Entry Form -->
      <div class="cp-card cp-glass">
        <h3 class="cp-card-title">Log a New Entry</h3>
        <p class="cp-text-muted cp-text-sm" style="margin-bottom: var(--space-4);">Writing down your expenses physically creates awareness.</p>
        
        <form id="journal-form" class="cp-tx-form">
          <div class="cp-input-group">
            <label class="cp-input-label cp-input-label-required" for="journal-desc">What did you buy?</label>
            <input type="text" id="journal-desc" class="cp-input" placeholder="e.g. Coffee at Starbucks" required autocomplete="off" />
          </div>

          <div class="cp-grid cp-grid--2" style="gap: var(--space-4); margin-bottom: 0;">
            <div class="cp-input-group">
              <label class="cp-input-label cp-input-label-required" for="journal-amount">Amount</label>
              <input type="number" id="journal-amount" class="cp-input" placeholder="0.00" step="0.01" min="0.01" required />
            </div>
            <div class="cp-input-group">
              <label class="cp-input-label cp-input-label-required" for="journal-date">Date</label>
              <input type="date" id="journal-date" class="cp-input" value="${getToday()}" required />
            </div>
          </div>

          <div class="cp-input-group">
            <label class="cp-input-label cp-input-label-required" for="journal-category">Category</label>
            <select id="journal-category" class="cp-select" required>
              <option value="" disabled selected>Select category...</option>
              ${Object.entries(allCats).map(([key, cat]) => `
                <option value="${key}">${cat.icon} ${cat.name}</option>
              `).join('')}
            </select>
          </div>

          <!-- Kakeibo Reflection -->
          <div class="cp-input-group" style="margin-top: var(--space-5); padding-top: var(--space-4); border-top: 1px solid var(--border-subtle);">
            <label class="cp-input-label">Reflection: Was this a Need or a Leak?</label>
            <div style="display: flex; gap: var(--space-3); margin-top: var(--space-2);">
              <label class="cp-radio-card" style="flex: 1;">
                <input type="radio" name="journal-tag" value="conscious" checked />
                <div class="cp-radio-card-content" style="text-align: center; padding: var(--space-3);">
                  <div style="font-size: 24px; margin-bottom: 4px;">🧘‍♂️</div>
                  <div style="font-weight: 600;">Conscious Spend</div>
                  <div style="font-size: 11px; color: var(--text-muted);">Planned or needed</div>
                </div>
              </label>
              <label class="cp-radio-card" style="flex: 1;">
                <input type="radio" name="journal-tag" value="leak" />
                <div class="cp-radio-card-content" style="text-align: center; padding: var(--space-3); border-color: #fc8181;">
                  <div style="font-size: 24px; margin-bottom: 4px;">💧</div>
                  <div style="font-weight: 600; color: #fc8181;">Leak</div>
                  <div style="font-size: 11px; color: var(--text-muted);">Impulse or unnecessary</div>
                </div>
              </label>
            </div>
          </div>

          <button type="submit" class="cp-btn cp-btn-primary cp-btn-block" style="margin-top: var(--space-4); padding: var(--space-3); font-size: var(--text-md);">
            ✍️ Write it down
          </button>
        </form>
      </div>

      <!-- Recent Entries -->
      <div class="cp-card cp-glass">
        <h3 class="cp-card-title">Recent Logs</h3>
        <div class="cp-tx-list" id="journal-list" style="margin-top: var(--space-4);">
          ${renderJournalList(recentLogs, currency, allCats)}
        </div>
      </div>
    </div>
  `;

  // Bind form submission
  const form = container.querySelector('#journal-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const desc = document.getElementById('journal-desc').value.trim();
    const amt = parseFloat(document.getElementById('journal-amount').value);
    const cat = document.getElementById('journal-category').value;
    const date = document.getElementById('journal-date').value;
    const tag = document.querySelector('input[name="journal-tag"]:checked').value;

    const tx = {
      type: 'expense',
      name: desc,
      amount: amt,
      category: cat,
      date: date,
      isLeak: tag === 'leak'
    };

    addTransaction(tx);
    showToast('Entry logged in your journal!', 'success');
    
    // Reset form and re-render
    form.reset();
    document.getElementById('journal-date').value = getToday();
    document.querySelector('input[name="journal-tag"][value="conscious"]').checked = true;
    
    // Fast re-render of list
    const freshData = loadData();
    const newLogs = [...freshData.transactions].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 20);
    document.getElementById('journal-list').innerHTML = renderJournalList(newLogs, currency, allCats);
  });
}

function renderJournalList(logs, currency, allCats) {
  if (logs.length === 0) {
    return '<p class="cp-text-muted cp-text-center" style="padding: var(--space-4);">No entries yet. Start writing!</p>';
  }

  return logs.map(tx => {
    const cat = allCats[tx.category] || allCats.other;
    const leakBadge = tx.isLeak 
      ? '<span class="cp-tag" style="background: rgba(229,62,62,0.1); color: #fc8181; border: 1px solid rgba(229,62,62,0.2);">💧 Leak</span>' 
      : '<span class="cp-tag cp-tag--dim">🧘‍♂️ Conscious</span>';

    return `
      <div class="cp-tx-item">
        <div class="cp-tx-left">
          <div class="cp-tx-icon">${getEmoji3DHTML(cat.icon, '20px')}</div>
          <div class="cp-tx-info">
            <span class="cp-tx-name">${tx.name || 'Untitled'}</span>
            <div class="cp-tx-meta">
              <span class="cp-text-muted">${tx.date}</span>
              <span style="margin-inline: 4px;">·</span>
              <span class="cp-text-muted">${cat.name}</span>
            </div>
          </div>
        </div>
        <div class="cp-tx-right" style="display: flex; flex-direction: column; align-items: flex-end; gap: 4px;">
          <span class="cp-tx-amount">-${formatCurrency(tx.amount, currency)}</span>
          ${leakBadge}
        </div>
      </div>
    `;
  }).join('');
}
