/* ============================================================
   CashPilot — Expenses Page
   Full CRUD expense manager grouped by priority tier
   ============================================================ */

import { loadData, saveData, getAllCategories, addCustomCategory, deleteCustomCategory, getEmoji3DHTML } from '../utils/storage.js';
import { formatCurrency } from '../utils/format.js';
import { generateId } from '../utils/id.js';
import { TIERS, CATEGORIES, UI_ICONS } from '../utils/constants.js';
import { showModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';

/**
 * Render the expenses page.
 * @param {HTMLElement} container
 */
export function renderExpenses(container) {
  const data = loadData();
  if (!data) {
    container.innerHTML = '<p class="cp-text-muted cp-text-center">No data found.</p>';
    return;
  }

  const currency = data.profile?.currency || 'EUR';
  const totalIncome = (data.income?.salary || 0) + (data.income?.sideIncome || 0);
  const expenses = data.expenses || [];
  const allCats = getAllCategories(data);

  // Calculate tier sums
  const tierSums = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let totalActive = 0;
  expenses.filter(e => e.isActive).forEach(e => {
    const monthly = e.isAnnual ? e.amount / 12 : e.amount;
    tierSums[e.tier] = (tierSums[e.tier] || 0) + monthly;
    totalActive += monthly;
  });

  // Group expenses by tier
  const grouped = { 1: [], 2: [], 3: [], 4: [] };
  expenses.forEach(e => {
    if (!grouped[e.tier]) grouped[e.tier] = [];
    grouped[e.tier].push(e);
  });

  container.innerHTML = `
    <!-- Header -->
    <div class="cp-page-header cp-animate-fade-in-up">
      <div>
        <h1 class="cp-heading-lg">Expenses</h1>
        <p class="cp-text-muted">Manage your monthly commitments</p>
      </div>
      <div class="cp-page-header-actions" style="display: flex; gap: var(--space-3);">
        <button class="cp-btn cp-btn-secondary" id="expenses-custom-cats-btn">
          ✨ Custom Categories
        </button>
        <button class="cp-btn cp-btn-primary" id="expenses-add-btn">
          ${UI_ICONS.plus} Add Expense
        </button>
      </div>
    </div>

    <!-- Summary Bar -->
    <div class="cp-grid cp-grid--4 cp-animate-fade-in-up cp-stagger-1">
      <div class="cp-stat-card cp-glass">
        <div class="cp-stat-content">
          <span class="cp-stat-label">Total</span>
          <span class="cp-stat-value">${formatCurrency(totalActive, currency)}</span>
        </div>
      </div>
      <div class="cp-stat-card cp-glass">
        <div class="cp-stat-content">
          <span class="cp-stat-label">Tier 1 · Essentials</span>
          <span class="cp-stat-value" style="color: ${TIERS[1].colorHex}">${formatCurrency(tierSums[1], currency)}</span>
        </div>
      </div>
      <div class="cp-stat-card cp-glass">
        <div class="cp-stat-content">
          <span class="cp-stat-label">Tier 2 · Obligations</span>
          <span class="cp-stat-value" style="color: ${TIERS[2].colorHex}">${formatCurrency(tierSums[2], currency)}</span>
        </div>
      </div>
      <div class="cp-stat-card cp-glass">
        <div class="cp-stat-content">
          <span class="cp-stat-label">Tier 4 · Lifestyle</span>
          <span class="cp-stat-value" style="color: ${TIERS[4].colorHex}">${formatCurrency(tierSums[4], currency)}</span>
        </div>
      </div>
    </div>

    <!-- Expense List by Tier -->
    <div class="cp-expenses-grouped cp-animate-fade-in-up cp-stagger-2" id="expenses-list">
      ${renderGroupedExpenses(grouped, currency, totalIncome, allCats)}
    </div>
  `;

  // Bind events
  container.querySelector('#expenses-add-btn').addEventListener('click', () => {
    openExpenseModal(null, data, currency, container);
  });

  container.querySelector('#expenses-custom-cats-btn').addEventListener('click', () => {
    openCustomCategoriesModal(data, container);
  });

  bindExpenseListEvents(container, data, currency);
}

// ─── Grouped Expense List ──────────────────────────────────
function renderGroupedExpenses(grouped, currency, totalIncome, allCats) {
  return Object.entries(TIERS).map(([tier, info]) => {
    const expenses = grouped[tier] || [];
    if (expenses.length === 0) return '';

    const tierTotal = expenses
      .filter(e => e.isActive)
      .reduce((sum, e) => sum + (e.isAnnual ? e.amount / 12 : e.amount), 0);

    return `
      <div class="cp-expense-tier-group">
        <div class="cp-expense-tier-header">
          <span class="cp-tier-badge cp-tier-badge--${tier}">${getEmoji3DHTML(info.icon, '20px')} ${info.name}</span>
          <span class="cp-text-muted cp-text-sm">${formatCurrency(tierTotal, currency)} · ${expenses.length} item${expenses.length !== 1 ? 's' : ''}</span>
        </div>
        <div class="cp-expense-cards">
          ${expenses.map(e => renderExpenseCard(e, currency, totalIncome, allCats)).join('')}
        </div>
      </div>
    `;
  }).join('');
}

// ─── Single Expense Card ───────────────────────────────────
function renderExpenseCard(expense, currency, totalIncome, allCats) {
  const monthlyAmount = expense.isAnnual ? expense.amount / 12 : expense.amount;
  const cat = allCats[expense.category] || allCats.other;
  const tier = TIERS[expense.tier] || TIERS[4];

  // Check vs recommended range
  const pctOfIncome = totalIncome > 0 ? (monthlyAmount / totalIncome) * 100 : 0;
  const recMax = cat.recMax !== undefined ? cat.recMax : 100;
  const inRange = pctOfIncome <= recMax;
  const rangeIndicator = inRange
    ? `<span class="cp-range-ok" title="Within recommended range (${cat.recMin || 0}-${recMax}%)">${UI_ICONS.check}</span>`
    : `<span class="cp-range-warn" title="Above recommended ${recMax}% (currently ${Math.round(pctOfIncome)}%)">⚠️</span>`;

  return `
    <div class="cp-expense-card ${!expense.isActive ? 'cp-expense-card--inactive' : ''}" data-expense-id="${expense.id}">
      <div class="cp-expense-card-left">
        <span class="cp-expense-icon">${getEmoji3DHTML(expense.icon || cat.icon, '36px')}</span>
        <div class="cp-expense-info">
          <span class="cp-expense-name">${expense.name}</span>
          <div class="cp-expense-tags">
            <span class="cp-tag">${cat.name}</span>
            <span class="cp-tier-badge cp-tier-badge--${expense.tier} cp-tier-badge--sm">${getEmoji3DHTML(tier.icon, '12px')} ${tier.name}</span>
            ${expense.isAnnual ? '<span class="cp-tag cp-tag--dim">Annual</span>' : ''}
            ${expense.dueDay ? `<span class="cp-tag cp-tag--dim">Due: ${expense.dueDay}th</span>` : ''}
          </div>
        </div>
      </div>
      <div class="cp-expense-card-right">
        <span class="cp-expense-amount">${formatCurrency(monthlyAmount, currency)}</span>
        ${rangeIndicator}
        <div class="cp-expense-actions">
          <label class="cp-toggle cp-toggle--sm" title="Active/Inactive">
            <input type="checkbox" data-toggle-id="${expense.id}" ${expense.isActive ? 'checked' : ''}>
            <span class="cp-toggle-slider"></span>
          </label>
          <button class="cp-btn-icon-only" data-edit-id="${expense.id}" title="Edit">
            ${UI_ICONS.edit}
          </button>
          <button class="cp-btn-icon-only cp-btn-danger" data-delete-id="${expense.id}" title="Delete">
            ${UI_ICONS.trash}
          </button>
        </div>
      </div>
    </div>
  `;
}

// ─── Event Bindings ────────────────────────────────────────
function bindExpenseListEvents(container, data, currency) {
  const listEl = container.querySelector('#expenses-list');
  if (!listEl) return;

  // Edit buttons
  listEl.addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-edit-id]');
    if (editBtn) {
      const expense = data.expenses.find(ex => ex.id === editBtn.dataset.editId);
      if (expense) openExpenseModal(expense, data, currency, container);
      return;
    }

    const deleteBtn = e.target.closest('[data-delete-id]');
    if (deleteBtn) {
      openDeleteConfirm(deleteBtn.dataset.deleteId, data, container);
      return;
    }
  });

  // Toggle active/inactive
  listEl.addEventListener('change', (e) => {
    const toggle = e.target.closest('[data-toggle-id]');
    if (toggle) {
      const expense = data.expenses.find(ex => ex.id === toggle.dataset.toggleId);
      if (expense) {
        expense.isActive = toggle.checked;
        saveData(data);
        renderExpenses(container);
        showToast(`${expense.name} ${expense.isActive ? 'activated' : 'deactivated'}`, 'info');
      }
    }
  });
}

// ─── Add / Edit Modal ──────────────────────────────────────
function openExpenseModal(expense, data, currency, container) {
  const isEdit = !!expense;
  const title = isEdit ? 'Edit Expense' : 'Add Expense';
  const allCats = getAllCategories(data);

  // Category options
  const categoryOptions = Object.entries(allCats).map(([key, cat]) =>
    `<option value="${key}" ${expense?.category === key ? 'selected' : ''}>${cat.icon} ${cat.name}</option>`
  ).join('');

  // Tier options
  const tierOptions = Object.entries(TIERS).map(([key, tier]) =>
    `<option value="${key}" ${String(expense?.tier) === String(key) ? 'selected' : ''}>${tier.icon} ${tier.name}</option>`
  ).join('');

  const content = `
    <form id="expense-form" class="cp-form">
      <div class="cp-field">
        <label class="cp-label" for="exp-name">Name</label>
        <input type="text" id="exp-name" class="cp-input" placeholder="e.g. Rent" 
               value="${expense?.name || ''}" required>
      </div>

      <div class="cp-field">
        <label class="cp-label" for="exp-amount">Amount</label>
        <div class="cp-input-currency">
          <span class="cp-input-currency-symbol">€</span>
          <input type="number" id="exp-amount" class="cp-input" placeholder="0.00" 
                 min="0" step="0.01" value="${expense?.amount || ''}" required>
        </div>
      </div>

      <div class="cp-field-row">
        <div class="cp-field">
          <label class="cp-label" for="exp-category">Category</label>
          <select id="exp-category" class="cp-select">${categoryOptions}</select>
        </div>
        <div class="cp-field">
          <label class="cp-label" for="exp-tier">Tier</label>
          <select id="exp-tier" class="cp-select">${tierOptions}</select>
        </div>
      </div>

      <div class="cp-field-row">
        <div class="cp-field">
          <label class="cp-label" for="exp-due-day">Due Day <span class="cp-text-muted">(optional)</span></label>
          <input type="number" id="exp-due-day" class="cp-input" placeholder="1-31" 
                 min="1" max="31" value="${expense?.dueDay || ''}">
        </div>
        <div class="cp-field">
          <label class="cp-label">&nbsp;</label>
          <div class="cp-toggle-row">
            <span class="cp-text-sm">Annual amount</span>
            <label class="cp-toggle">
              <input type="checkbox" id="exp-annual" ${expense?.isAnnual ? 'checked' : ''}>
              <span class="cp-toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>

      <div id="exp-annual-note" class="cp-text-sm cp-text-muted" style="display: ${expense?.isAnnual ? 'block' : 'none'}">
        Monthly equivalent will be calculated automatically.
      </div>

      <div class="cp-modal-actions">
        <button type="button" class="cp-btn cp-btn-ghost" id="exp-cancel">Cancel</button>
        <button type="submit" class="cp-btn cp-btn-primary">${isEdit ? 'Save Changes' : 'Add Expense'}</button>
      </div>
    </form>
  `;

  showModal({ title, content });

  // Auto-fill tier from category default
  const categorySelect = document.getElementById('exp-category');
  const tierSelect = document.getElementById('exp-tier');

  categorySelect.addEventListener('change', () => {
    const cat = allCats[categorySelect.value];
    if (cat && !isEdit) {
      tierSelect.value = cat.defaultTier;
    }
    // Auto-fill name if empty
    const nameInput = document.getElementById('exp-name');
    if (!nameInput.value && cat) {
      nameInput.value = cat.name;
    }
  });

  // Annual toggle
  document.getElementById('exp-annual').addEventListener('change', (e) => {
    document.getElementById('exp-annual-note').style.display = e.target.checked ? 'block' : 'none';
  });

  // Cancel
  document.getElementById('exp-cancel').addEventListener('click', closeModal);

  // Submit
  document.getElementById('expense-form').addEventListener('submit', (e) => {
    e.preventDefault();

    const name = document.getElementById('exp-name').value.trim();
    const amount = parseFloat(document.getElementById('exp-amount').value);
    const category = document.getElementById('exp-category').value;
    const tier = parseInt(document.getElementById('exp-tier').value);
    const dueDay = parseInt(document.getElementById('exp-due-day').value) || null;
    const isAnnual = document.getElementById('exp-annual').checked;

    if (!name || isNaN(amount) || amount <= 0) {
      showToast('Please fill in all required fields', 'error');
      return;
    }

    const cat = allCats[category] || allCats.other;

    if (isEdit) {
      // Update existing
      const idx = data.expenses.findIndex(ex => ex.id === expense.id);
      if (idx !== -1) {
        data.expenses[idx] = {
          ...data.expenses[idx],
          name,
          amount,
          category,
          tier,
          icon: cat.icon,
          dueDay,
          isAnnual
        };
      }
      showToast(`${name} updated`, 'success');
    } else {
      // Add new
      if (!data.expenses) data.expenses = [];
      data.expenses.push({
        id: generateId(),
        name,
        amount,
        category,
        tier,
        icon: cat.icon,
        dueDay,
        isActive: true,
        isAnnual
      });
      showToast(`${name} added`, 'success');
    }

    saveData(data);
    closeModal();
    renderExpenses(container);
  });
}

// ─── Delete Confirmation ───────────────────────────────────
function openDeleteConfirm(expenseId, data, container) {
  const expense = data.expenses.find(e => e.id === expenseId);
  if (!expense) return;

  const content = `
    <div class="cp-delete-confirm">
      <p>Are you sure you want to delete <strong>${expense.name}</strong>?</p>
      <p class="cp-text-muted cp-text-sm">This action cannot be undone.</p>
      <div class="cp-modal-actions">
        <button class="cp-btn cp-btn-ghost" id="del-cancel">Cancel</button>
        <button class="cp-btn cp-btn-danger" id="del-confirm">Delete</button>
      </div>
    </div>
  `;

  showModal({ title: 'Delete Expense', content });

  document.getElementById('del-cancel').addEventListener('click', closeModal);
  document.getElementById('del-confirm').addEventListener('click', () => {
    data.expenses = data.expenses.filter(e => e.id !== expenseId);
    saveData(data);
    closeModal();
    renderExpenses(container);
    showToast(`${expense.name} deleted`, 'info');
  });
}

// ─── Custom Categories Manager Modal ────────────────────────

const PICKER_EMOJIS = [
  '🏠', '🍎', '🚗', '🛡️', '💳', '🛍️', '🍽️', '🎬',
  '🎯', '👶', '🎓', '📦', '✈️', '🚀', '🎁', '💰',
  '🎮', '🍕', '☕', '🚲', '💊', '🐾', '🧸', '💻',
  '🎵', '🎨', '👟', '🛒', '💡', '🍿', '🌴', '❤️'
];

function openCustomCategoriesModal(data, pageContainer) {
  const title = 'Custom Categories';
  const content = `
    <div class="cp-custom-cats-modal-layout" style="display: grid; grid-template-columns: 1.2fr 1fr; gap: var(--space-6); min-width: min(100%, 720px); align-items: start;">
      <!-- Left Column: Custom Categories List -->
      <div class="cp-custom-cats-list-section">
        <h3 class="cp-card-title" style="margin-bottom: var(--space-3); font-size: var(--text-md);">Active Custom Categories</h3>
        <div class="cp-custom-cat-list" id="custom-cat-list-container">
          <!-- Rendered dynamically -->
        </div>
      </div>
      <!-- Right Column: Create New Category Form -->
      <div class="cp-custom-cats-create-section" style="border-left: 1px solid var(--border-subtle); padding-left: var(--space-6);">
        <h3 class="cp-card-title" style="margin-bottom: var(--space-3); font-size: var(--text-md);">Create Category</h3>
        <form id="custom-cat-form" class="cp-form">
          <div class="cp-field" style="margin-bottom: var(--space-3);">
            <label class="cp-label" for="custom-cat-name" style="margin-bottom: 4px;">Category Name</label>
            <input type="text" id="custom-cat-name" class="cp-input" placeholder="e.g. Gifts or Pets" required>
          </div>
          <div class="cp-field" style="margin-bottom: var(--space-3);">
            <label class="cp-label" for="custom-cat-tier" style="margin-bottom: 4px;">Default Priority Tier</label>
            <select id="custom-cat-tier" class="cp-select">
              <option value="1">🟠 1 · Essentials</option>
              <option value="2">🟡 2 · Obligations</option>
              <option value="4">🔵 4 · Lifestyle</option>
            </select>
          </div>
          <div class="cp-field" style="margin-bottom: var(--space-3);">
            <label class="cp-label" style="margin-bottom: 4px;">Choose 3D Icon</label>
            <div class="cp-icon-picker-grid" id="custom-cat-icon-picker">
              <!-- Grid rendered dynamically -->
            </div>
            <input type="hidden" id="custom-cat-selected-icon" value="🎁">
          </div>
          <button type="submit" class="cp-btn cp-btn-primary" style="width: 100%; margin-top: var(--space-4);">Create Category</button>
        </form>
      </div>
    </div>
  `;

  showModal({ title, content });

  const updatedData = loadData();
  renderCustomCategoriesInModal(updatedData, pageContainer);

  // Render picker grid
  const pickerGrid = document.getElementById('custom-cat-icon-picker');
  const selectedIconInput = document.getElementById('custom-cat-selected-icon');
  if (pickerGrid) {
    pickerGrid.innerHTML = PICKER_EMOJIS.map(emoji => `
      <button type="button" class="cp-icon-picker-btn ${emoji === '🎁' ? 'selected' : ''}" data-emoji="${emoji}">
        ${getEmoji3DHTML(emoji, '28px')}
      </button>
    `).join('');

    pickerGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.cp-icon-picker-btn');
      if (btn) {
        pickerGrid.querySelectorAll('.cp-icon-picker-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        selectedIconInput.value = btn.dataset.emoji;
      }
    });
  }

  // Handle Form submit
  const form = document.getElementById('custom-cat-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameInput = document.getElementById('custom-cat-name');
      const name = nameInput.value.trim();
      const defaultTier = document.getElementById('custom-cat-tier').value;
      const icon = selectedIconInput.value;

      if (!name) {
        showToast('Please enter a category name', 'error');
        return;
      }

      try {
        addCustomCategory({ name, icon, defaultTier });
        showToast(`Category "${name}" created!`, 'success');
        nameInput.value = '';
        
        // Refresh list
        const refreshedData = loadData();
        renderCustomCategoriesInModal(refreshedData, pageContainer);
        // Re-render main page
        renderExpenses(pageContainer);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }
}

function renderCustomCategoriesInModal(data, pageContainer) {
  const container = document.getElementById('custom-cat-list-container');
  if (!container) return;
  const list = data.customCategories || [];
  if (list.length === 0) {
    container.innerHTML = `<p class="cp-text-muted cp-text-center cp-text-sm" style="padding: var(--space-6);">No custom categories created yet.</p>`;
    return;
  }
  container.innerHTML = list.map(cat => {
    return `
      <div class="cp-custom-cat-item">
        <div class="cp-custom-cat-info">
          <span>${getEmoji3DHTML(cat.icon, '32px')}</span>
          <div class="cp-custom-cat-details">
            <span class="cp-custom-cat-name">${cat.name}</span>
            <span class="cp-custom-cat-tier">Tier ${cat.defaultTier} · ${TIERS[cat.defaultTier]?.name || ''}</span>
          </div>
        </div>
        <button class="cp-btn-icon-only cp-btn-danger cp-custom-cat-delete-btn" data-delete-cat-id="${cat.id}" title="Delete Category">
          ${UI_ICONS.trash}
        </button>
      </div>
    `;
  }).join('');

  // Bind deletes
  container.querySelectorAll('.cp-custom-cat-delete-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const catId = btn.dataset.deleteCatId;
      deleteCustomCategory(catId);
      showToast('Custom category deleted', 'info');
      // Reload lists
      const updatedData = loadData();
      renderCustomCategoriesInModal(updatedData, pageContainer);
      renderExpenses(pageContainer);
    });
  });
}
