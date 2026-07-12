/* ============================================================
   CashPilot — Modal Dialog Component
   Accessible overlay with backdrop-close, Escape-close, scroll lock
   ============================================================ */

import { UI_ICONS } from '../utils/constants.js';
import { initCustomSelects } from './select.js';

/** Reference to the currently open modal backdrop (if any). */
let activeBackdrop = null;
let activeOnClose  = null;

/**
 * Show a modal dialog.
 *
 * @param {object}               opts
 * @param {string}               opts.title   - Header text
 * @param {string|HTMLElement}   opts.content - HTML string or DOM element for the body
 * @param {string|HTMLElement}   [opts.footer] - HTML string or DOM element for the footer
 * @param {Function}             [opts.onClose] - Callback when modal is closed
 * @param {'sm'|'md'|'lg'}      [opts.size='md'] - Width class
 */
export function showModal({ title, content, footer, onClose, size = 'md' } = {}) {
  // Close any existing modal first
  if (activeBackdrop) closeModal();

  // Ensure #modal-root exists
  let root = document.getElementById('modal-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'modal-root';
    document.body.appendChild(root);
  }

  activeOnClose = onClose || null;

  // ── Build DOM ──────────────────────────────────────────────
  const backdrop = document.createElement('div');
  backdrop.className = 'cp-modal-backdrop cp-animate-fade-in';

  const modal = document.createElement('div');
  modal.className = `cp-modal cp-modal-${size} cp-animate-slide-up`;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', title);

  // Header
  const headerEl = document.createElement('div');
  headerEl.className = 'cp-modal-header';
  headerEl.innerHTML = `
    <h3 class="cp-modal-title">${escapeHTML(title)}</h3>
    <button class="cp-btn-ghost cp-modal-close" aria-label="Close dialog">
      ${UI_ICONS.close}
    </button>`;

  // Body
  const bodyEl = document.createElement('div');
  bodyEl.className = 'cp-modal-body';
  appendContent(bodyEl, content);

  modal.appendChild(headerEl);
  modal.appendChild(bodyEl);

  // Footer (optional)
  if (footer) {
    const footerEl = document.createElement('div');
    footerEl.className = 'cp-modal-footer';
    appendContent(footerEl, footer);
    modal.appendChild(footerEl);
  }

  backdrop.appendChild(modal);
  root.appendChild(backdrop);
  activeBackdrop = backdrop;

  // Initialize any custom selects within the modal
  initCustomSelects(backdrop);

  // ── Lock body scroll ───────────────────────────────────────
  document.body.style.overflow = 'hidden';

  // ── Event listeners ────────────────────────────────────────
  // Close button
  headerEl.querySelector('.cp-modal-close')
    .addEventListener('click', closeModal);

  // Backdrop click (only the backdrop itself, not inner modal)
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });

  // Escape key
  document.addEventListener('keydown', handleEscape);

  // Focus trap – focus the close button initially
  requestAnimationFrame(() => {
    headerEl.querySelector('.cp-modal-close')?.focus();
  });
}

/**
 * Programmatically close the currently open modal.
 */
export function closeModal() {
  if (!activeBackdrop) return;

  // Animate out
  activeBackdrop.classList.remove('cp-animate-fade-in');
  activeBackdrop.classList.add('cp-animate-fade-out');

  const modal = activeBackdrop.querySelector('.cp-modal');
  if (modal) {
    modal.classList.remove('cp-animate-slide-up');
    modal.classList.add('cp-animate-slide-down');
  }

  const onCloseRef = activeOnClose;
  const backdropRef = activeBackdrop;

  // Wait for animation then remove
  setTimeout(() => {
    backdropRef.remove();
    document.body.style.overflow = '';
    if (onCloseRef) onCloseRef();
  }, 200);

  // Clean up
  document.removeEventListener('keydown', handleEscape);
  activeBackdrop = null;
  activeOnClose  = null;
}

// ─── Internal helpers ──────────────────────────────────────

function handleEscape(e) {
  if (e.key === 'Escape') {
    e.preventDefault();
    closeModal();
  }
}

/**
 * Append content that may be a string or HTMLElement.
 */
function appendContent(parent, content) {
  if (typeof content === 'string') {
    parent.innerHTML = content;
  } else if (content instanceof HTMLElement) {
    parent.appendChild(content);
  }
}

/**
 * Minimal HTML escaping for untrusted title text.
 */
function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
