/* ============================================================
   CashPilot — Toast Notification Component
   Stacking, auto-dismiss, type-based styling
   ============================================================ */

/** Emoji icons per toast type. */
const TOAST_ICONS = {
  success: '✅',
  info:    'ℹ️',
  warning: '⚠️',
  error:   '❌'
};

/**
 * Show a toast notification.
 *
 * @param {string} message  - Text to display
 * @param {'success'|'info'|'warning'|'error'} [type='success'] - Visual style
 * @param {number} [duration=4000] - Auto-dismiss delay in ms (0 = manual only)
 */
export function showToast(message, type = 'success', duration = 4000) {
  // Ensure #toast-root exists
  let root = document.getElementById('toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'toast-root';
    root.className = 'cp-toast-root';
    document.body.appendChild(root);
  }

  // ── Build toast element ────────────────────────────────────
  const toast = document.createElement('div');
  toast.className = `cp-toast cp-toast-${type} cp-animate-fade-in-down`;
  toast.setAttribute('role', 'alert');
  toast.setAttribute('aria-live', 'polite');

  toast.innerHTML = `
    <span class="cp-toast-icon">${TOAST_ICONS[type] || TOAST_ICONS.info}</span>
    <span class="cp-toast-message">${escapeHTML(message)}</span>`;

  root.appendChild(toast);

  // ── Auto-dismiss ───────────────────────────────────────────
  if (duration > 0) {
    setTimeout(() => dismissToast(toast), duration);
  }
}

/**
 * Dismiss and remove a single toast with a fade-out animation.
 * @param {HTMLElement} toast
 */
function dismissToast(toast) {
  if (!toast || !toast.parentElement) return;

  toast.classList.remove('cp-animate-fade-in-down');
  toast.classList.add('cp-animate-fade-out-up');

  toast.addEventListener('animationend', () => toast.remove(), { once: true });

  // Safety net: remove after 400ms even if animationend doesn't fire
  setTimeout(() => {
    if (toast.parentElement) toast.remove();
  }, 400);
}

/**
 * Minimal HTML escaping.
 * @param {string} str
 * @returns {string}
 */
function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
