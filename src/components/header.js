/* ============================================================
   CashPilot — Header & Navigation Component
   Logo, nav tabs, streak badge
   ============================================================ */

import { UI_ICONS } from '../utils/constants.js';
import { loadData, toggleTheme } from '../utils/storage.js';
import { showSecurityModal } from './securitymodal.js';

/** @type {{ page: string, label: string, iconKey: keyof UI_ICONS }[]} */
const NAV_ITEMS = [
  { page: 'dashboard', label: 'Dashboard', iconKey: 'dashboard' },
  { page: 'journal',   label: 'Journal',   iconKey: 'edit'      },
  { page: 'expenses',  label: 'Expenses',  iconKey: 'expenses'  },
  { page: 'goals',     label: 'Goals',     iconKey: 'goals'     },
  { page: 'simulator', label: 'Simulator', iconKey: 'sliders'   },
  { page: 'reports',   label: 'Reports',   iconKey: 'reports'   }
];

/**
 * Render the main app header with navigation.
 * @param {HTMLElement} container  - Element to render into
 * @param {string}      activePage - Currently active page name
 * @param {Function}    onNavigate - Callback invoked with the target page name
 * @param {HTMLElement} mobileNavContainer - Optional container for bottom mobile nav
 */
export function renderHeader(container, activePage, onNavigate, mobileNavContainer = null, isLoggedIn = false) {
  const data    = loadData();
  const streak  = data?.engagement?.currentStreak ?? 0;
  const showStreak = data?.settings?.showStreak !== false;
  const currentTheme = data?.settings?.theme || 'light';

  const header = document.createElement('header');
  header.className = 'cp-header';

  // ── Build nav buttons (Desktop version) ────────────────────
  const navButtonsDesktop = NAV_ITEMS.map(({ page, label, iconKey }) => {
    const isActive = page === activePage;
    return `
      <button
        class="cp-nav-item${isActive ? ' active' : ''}"
        data-page="${page}"
        aria-current="${isActive ? 'page' : 'false'}"
        title="${label}"
      >
        <span class="cp-nav-icon">${UI_ICONS[iconKey]}</span>
        <span class="cp-nav-label">${label}</span>
      </button>`;
  }).join('');

  // ── Build nav buttons (Mobile version) ─────────────────────
  const navButtonsMobile = NAV_ITEMS.map(({ page, label, iconKey }) => {
    const isActive = page === activePage;
    return `
      <button
        class="cp-mobile-nav-item${isActive ? ' active' : ''}"
        data-page="${page}"
        aria-current="${isActive ? 'page' : 'false'}"
        title="${label}"
      >
        <span class="cp-mobile-nav-icon">${UI_ICONS[iconKey]}</span>
        <span class="cp-mobile-nav-label">${label}</span>
      </button>`;
  }).join('');

  // ── Streak badge ───────────────────────────────────────────
  const streakHTML = showStreak
    ? `<div class="cp-streak-badge" title="Check-in streak: ${streak} day${streak !== 1 ? 's' : ''}">
         🔥 <span id="streak-count">${streak}</span>-day streak
       </div>`
    : '';

  const passcodeEnabled = data?.settings?.passcodeEnabled;
  const lockIcon = passcodeEnabled
    ? `<svg class="cp-lock-icon cp-lock-active" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--accent-primary); filter: drop-shadow(0 0 5px rgba(124, 92, 231, 0.5));"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`
    : `<svg class="cp-lock-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>`;

  const lockHTML = `
    <button id="security-vault-toggle" class="cp-btn-icon-only" title="Security Settings (${passcodeEnabled ? 'Active' : 'Inactive'})" aria-label="Security Settings">
      ${lockIcon}
    </button>
  `;

  const themeIcon = currentTheme === 'light'
    ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`
    : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;

  const themeHTML = `
    <button id="theme-toggle" class="cp-btn-icon-only" title="Toggle theme (currently ${currentTheme})" aria-label="Toggle theme">
      ${themeIcon}
    </button>
  `;

  const logoutHTML = isLoggedIn
    ? `<button id="auth-logout-btn" class="cp-btn-icon-only cp-btn-danger" title="Sign Out" aria-label="Sign Out" style="margin-left: var(--space-1);">
         <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
       </button>`
    : '';

  header.innerHTML = `
    <div class="cp-header-inner cp-container">
      <div class="cp-logo">
        <svg class="cp-logo-svg" width="28" height="28" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12,32 L18,28 L24,25 L30,20 L34,21 M34,21 L44,24 L36,27 L45,45 L40,54 M40,54 L33,52 L31,43 L23,37 L15,34 L12,32 M24,25 L27,29 M18,28 L27,29 M12,32 L27,29 M15,34 L27,29 M15,34 L23,37 M23,37 L27,29 M23,37 L30,34 M31,43 L30,34 M23,37 L31,43 M30,34 L27,29 M30,20 L27,29 M34,21 L27,29 M34,21 L36,27 M36,27 L27,29 M36,27 L30,34 M36,27 L31,43 M36,27 L45,45 M31,43 L45,45 M31,43 L33,52 M33,52 L40,54 M45,45 L40,54 M34,21 L37,16 M37,16 L32,13 M34,21 L32,13 M37,16 L42,12 M42,12 L38,7 M37,16 L38,7 M42,12 L47,9 M47,9 L47,4 M42,12 L47,4 M47,9 L53,7 M42,12 L43,3 M30,20 L28,15 M28,15 L23,12 M30,20 L23,12 M28,15 L31,10 M31,10 L28,5 M28,15 L28,5 M31,10 L35,7" />
        </svg>
        <span class="cp-logo-text">Cash<span class="cp-logo-accent">Pilot</span></span>
      </div>

      <nav class="cp-nav cp-desktop-only" role="navigation" aria-label="Main navigation">
        ${navButtonsDesktop}
      </nav>

      <div class="cp-header-actions">
        ${streakHTML}
        ${lockHTML}
        ${themeHTML}
        ${logoutHTML}
      </div>
    </div>`;

  // ── Attach click handlers (Desktop) ────────────────────────
  header.querySelectorAll('.cp-nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const page = btn.dataset.page;
      if (page && page !== activePage) {
        onNavigate(page);
      }
    });
  });

  // ── Logo click handler (navigates to dashboard) ─────────────
  const logoBtn = header.querySelector('.cp-logo');
  if (logoBtn) {
    logoBtn.addEventListener('click', () => {
      if (activePage !== 'dashboard') {
        onNavigate('dashboard');
      }
    });
  }

  // ── Render Mobile Navigation ───────────────────────────────
  if (mobileNavContainer) {
    mobileNavContainer.innerHTML = `
      <nav class="cp-mobile-nav cp-mobile-only" role="navigation" aria-label="Mobile navigation">
        ${navButtonsMobile}
      </nav>`;

    mobileNavContainer.querySelectorAll('.cp-mobile-nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const page = btn.dataset.page;
        if (page && page !== activePage) {
          onNavigate(page);
        }
      });
    });
  }

  const themeToggleBtn = header.querySelector('#theme-toggle');
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      toggleTheme();
      renderHeader(container, activePage, onNavigate, mobileNavContainer, isLoggedIn);
    });
  }

  const logoutBtn = header.querySelector('#auth-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      const { supabase } = await import('../utils/supabase.js');
      if (supabase) {
        await supabase.auth.signOut();
      }
    });
  }

  const lockToggleBtn = header.querySelector('#security-vault-toggle');
  if (lockToggleBtn) {
    lockToggleBtn.addEventListener('click', () => {
      showSecurityModal();
    });
  }
  container.innerHTML = '';
  container.appendChild(header);
}

/**
 * Update streak count in an already-rendered header without full re-render.
 * @param {number} count
 */
export function updateStreakBadge(count) {
  const el = document.getElementById('streak-count');
  if (el) el.textContent = count;
}
