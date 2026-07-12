/* ============================================================
   CashPilot — Main Entry Point
   App initialization, routing, and page orchestration
   ============================================================ */

import './styles/index.css';
import './styles/components.css';
import './styles/animations.css';

import { loadData, saveData, isSetupComplete, syncWithServer, initTheme, isAppLocked, setAppUnlocked } from './utils/storage.js';
import { seedData, forceSeedData } from './utils/seed.js';
import { renderHeader } from './components/header.js';
import { renderOnboarding } from './pages/onboarding.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderExpenses } from './pages/expenses.js';
import { renderGoals } from './pages/goals.js';
import { renderSimulator } from './pages/simulator.js';
import { renderReports, scheduleDailyReminder } from './pages/reports.js';
import { initLockScreen } from './components/lockscreen.js';
import { renderAuth } from './pages/auth.js';
import { renderJournal } from './pages/journal.js';
import { supabase, isCloudConnected } from './utils/supabase.js';

// ─── Valid Pages ───────────────────────────────────────────
const VALID_PAGES = ['auth', 'dashboard', 'journal', 'expenses', 'goals', 'simulator', 'reports'];

// ─── Global Auth Session State ──────────────────────────────
let currentSession = null;
let userSubscription = null;

async function fetchSubscriptionStatus(user) {
  if (!isCloudConnected() || !user) return { status: 'active' };

  try {
    let { data, error } = await supabase
      .from('user_subscriptions')
      .select('*')
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      const signupDate = user.created_at || new Date().toISOString();
      const { data: inserted, error: insertError } = await supabase
        .from('user_subscriptions')
        .insert({
          user_id: user.id,
          status: 'trial',
          created_at: signupDate,
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (insertError) throw insertError;
      data = inserted;
    }

    userSubscription = data;
    return data;
  } catch (err) {
    console.error('Error fetching subscription status:', err);
    return { status: 'trial', created_at: user.created_at || new Date().toISOString() };
  }
}

function isSubscriptionValid() {
  if (!isCloudConnected()) return true;
  if (localStorage.getItem('cashpilot_guest_mode') === 'true') return true;
  if (!currentSession) return false;
  if (!userSubscription) return true; // Allow initial load while fetching

  if (userSubscription.status === 'active') return true;

  if (userSubscription.status === 'trial') {
    const signupDate = new Date(userSubscription.created_at);
    const msDiff = Date.now() - signupDate.getTime();
    const daysDiff = msDiff / (1000 * 60 * 60 * 24);
    return daysDiff <= 7; // 7-day trial limit
  }

  return false;
}

function isUserAuthenticated() {
  if (!isCloudConnected()) return true;
  return currentSession !== null || localStorage.getItem('cashpilot_guest_mode') === 'true';
}

// ─── Navigation ────────────────────────────────────────────
/**
 * Navigate to a page by updating the hash.
 * @param {string} page - Page name (dashboard, expenses, goals, reports)
 */
function navigate(page) {
  window.location.hash = page;
}

// Helper to render skeleton loader placeholders
function showSkeletonLoader(container, pageName) {
  let skeletonHTML = '';
  if (pageName === 'dashboard') {
    skeletonHTML = `
      <div class="cp-skeleton-dashboard">
        <div class="cp-skeleton-header cp-skeleton-shimmer"></div>
        <div class="cp-skeleton-grid">
          <div class="cp-skeleton-card cp-skeleton-shimmer" style="height: 120px;"></div>
          <div class="cp-skeleton-card cp-skeleton-shimmer" style="height: 120px;"></div>
          <div class="cp-skeleton-card cp-skeleton-shimmer" style="height: 120px;"></div>
        </div>
        <div class="cp-skeleton-card cp-skeleton-shimmer" style="height: 380px; margin-top: var(--space-6);"></div>
      </div>
    `;
  } else if (pageName === 'reports') {
    skeletonHTML = `
      <div class="cp-skeleton-reports">
        <div class="cp-skeleton-header cp-skeleton-shimmer"></div>
        <div class="cp-skeleton-grid">
          <div class="cp-skeleton-card cp-skeleton-shimmer" style="height: 250px;"></div>
          <div class="cp-skeleton-card cp-skeleton-shimmer" style="height: 250px;"></div>
        </div>
      </div>
    `;
  } else {
    skeletonHTML = `
      <div class="cp-skeleton-generic">
        <div class="cp-skeleton-header cp-skeleton-shimmer"></div>
        <div class="cp-skeleton-card cp-skeleton-shimmer" style="height: 160px; margin-bottom: var(--space-6);"></div>
        <div class="cp-skeleton-card cp-skeleton-shimmer" style="height: 220px;"></div>
      </div>
    `;
  }
  container.innerHTML = `<div class="cp-skeleton-container">${skeletonHTML}</div>`;
}

// Helper to execute page-specific rendering scripts
function executePageRender(pageName, pageContainer) {
  const headerContainer = document.getElementById('header-container');
  const mobileNavContainer = document.getElementById('mobile-nav-container');

  if (pageName === 'auth') {
    renderAuth(pageContainer, (session) => {
      localStorage.setItem('cashpilot_guest_mode', 'false');
      window.location.hash = 'dashboard';
      renderPage('dashboard');
    }, () => {
      localStorage.setItem('cashpilot_guest_mode', 'true');
      window.location.hash = 'dashboard';
      renderPage('dashboard');
    });
    // Hide headers on auth page
    if (headerContainer) headerContainer.innerHTML = '';
    if (mobileNavContainer) mobileNavContainer.innerHTML = '';
    return;
  }

  switch (pageName) {
    case 'dashboard':
      renderDashboard(pageContainer);
      break;
    case 'journal':
      renderJournal(pageContainer);
      break;
    case 'expenses':
      renderExpenses(pageContainer);
      break;
    case 'goals':
      renderGoals(pageContainer);
      break;
    case 'simulator':
      renderSimulator(pageContainer);
      break;
    case 'reports':
      renderReports(pageContainer);
      break;
    default:
      renderDashboard(pageContainer);
      break;
  }
}

// ─── Page Renderer ─────────────────────────────────────────
/**
 * Render the header and active page into the #app container with smooth page transitions.
 * @param {string} pageName - The page to render
 */
function renderPage(pageName) {
  // Authentication Guard Check
  if (!isUserAuthenticated()) {
    pageName = 'auth';
  } else if (pageName === 'auth') {
    pageName = 'dashboard';
  }

  // Subscription Paywall Guard Check
  if (isUserAuthenticated() && pageName !== 'auth' && !isSubscriptionValid()) {
    import('./components/paywall.js').then(({ initPaywall }) => {
      initPaywall(currentSession.user.id, () => {
        fetchSubscriptionStatus(currentSession.user).then(() => {
          renderPage(pageName);
        });
      });
    });
    return;
  }

  if (!VALID_PAGES.includes(pageName)) {
    pageName = 'dashboard';
  }

  const app = document.getElementById('app');
  if (!app) return;

  let headerContainer = document.getElementById('header-container');
  let pageContainer = document.getElementById('page-container');
  let mobileNavContainer = document.getElementById('mobile-nav-container');

  if (!headerContainer || !pageContainer || !mobileNavContainer) {
    app.innerHTML = `
      <div id="header-container"></div>
      <div id="page-container" class="cp-container cp-page-content"></div>
      <div id="mobile-nav-container"></div>
    `;
    headerContainer = document.getElementById('header-container');
    pageContainer = document.getElementById('page-container');
    mobileNavContainer = document.getElementById('mobile-nav-container');
  }

  // Render persistent header (passing isLoggedIn flag)
  const isLoggedIn = currentSession !== null;
  renderHeader(headerContainer, pageName, navigate, mobileNavContainer, isLoggedIn);

  // Transition flow: fade out -> show skeleton -> render page -> fade in
  if (pageContainer.innerHTML !== '') {
    pageContainer.classList.add('cp-page-transition-out');
    
    setTimeout(() => {
      showSkeletonLoader(pageContainer, pageName);
      pageContainer.classList.remove('cp-page-transition-out');
      pageContainer.classList.add('cp-page-transition-in');
      
      setTimeout(() => {
        executePageRender(pageName, pageContainer);
        void pageContainer.offsetWidth; // Trigger reflow
        pageContainer.classList.remove('cp-page-transition-in');
      }, 100);
    }, 150);
  } else {
    executePageRender(pageName, pageContainer);
  }
}

// ─── Hash-based Routing ────────────────────────────────────
/**
 * Extract the current page name from the URL hash.
 * @returns {string} - The page name (defaults to 'dashboard')
 */
function getPageFromHash() {
  const hash = window.location.hash.slice(1); // Remove leading '#'
  return hash || 'dashboard';
}

// Listen for hash changes (back/forward navigation, link clicks)
window.addEventListener('hashchange', () => {
  const page = getPageFromHash();
  // Only render if auth page, or setup is complete (don't interrupt onboarding)
  if (page === 'auth' || isSetupComplete()) {
    renderPage(page);
  }
});

// ─── Security Lock Manager ───
let inactivityTimer = null;

function resetInactivityTimer() {
  if (inactivityTimer) clearTimeout(inactivityTimer);
  
  // Do not run inactivity lock if user is not authenticated
  if (!isUserAuthenticated()) return;
  
  const data = loadData();
  if (!data?.settings?.passcodeEnabled) return;
  
  const timeoutMins = data.settings.autoLockTimeout !== undefined ? Number(data.settings.autoLockTimeout) : 5;
  if (timeoutMins === 0) return;
  
  const timeoutMs = timeoutMins * 60 * 1000;
  inactivityTimer = setTimeout(() => {
    const dataCurrent = loadData();
    if (dataCurrent?.settings?.passcodeEnabled) {
      setAppUnlocked(false);
      initLockScreen(() => {
        const page = getPageFromHash();
        renderPage(page);
      });
    }
  }, timeoutMs);
}

function initSecurityEvents() {
  const events = ['mousemove', 'keydown', 'click', 'touchstart'];
  events.forEach(evt => {
    window.addEventListener(evt, resetInactivityTimer, { passive: true });
  });

  // Track visibility change
  let hiddenTime = 0;
  document.addEventListener('visibilitychange', () => {
    // Do not run visibility lock if user is not authenticated
    if (!isUserAuthenticated()) return;
    
    const data = loadData();
    if (!data?.settings?.passcodeEnabled) return;
    
    if (document.hidden) {
      hiddenTime = Date.now();
      if (inactivityTimer) clearTimeout(inactivityTimer);
    } else {
      const elapsedMins = (Date.now() - hiddenTime) / (60 * 1000);
      const timeoutMins = data.settings.autoLockTimeout !== undefined ? Number(data.settings.autoLockTimeout) : 5;
      
      if (timeoutMins === 0 || elapsedMins >= timeoutMins) {
        setAppUnlocked(false);
        initLockScreen(() => {
          const page = getPageFromHash();
          renderPage(page);
        });
      } else {
        resetInactivityTimer();
      }
    }
  });

  resetInactivityTimer();
}

// ─── Premium UI Interactions ────────────────────────────────
function initPremiumInteractions() {
  // Cursor tracking for card spotlight glows
  document.addEventListener('mousemove', (e) => {
    const card = e.target.closest('.cp-card, .cp-glass, .cp-goal-card, .cp-stat-card');
    if (card) {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mouse-x', `${x}px`);
      card.style.setProperty('--mouse-y', `${y}px`);
      if (!card.classList.contains('cp-spotlight-card')) {
        card.classList.add('cp-spotlight-card');
      }
    }

    // Magnetic buttons pull effect
    const btn = e.target.closest('.cp-btn, .cp-btn-primary, .cp-btn-icon-only');
    if (btn) {
      const rect = btn.getBoundingClientRect();
      const btnX = rect.left + rect.width / 2;
      const btnY = rect.top + rect.height / 2;
      const dist = Math.hypot(e.clientX - btnX, e.clientY - btnY);
      
      if (dist < 40) {
        const pullX = (e.clientX - btnX) * 0.25;
        const pullY = (e.clientY - btnY) * 0.25;
        btn.style.transform = `translate(${pullX}px, ${pullY}px) scale(1.02)`;
        btn.style.transition = 'transform 0.1s ease-out';
      } else {
        btn.style.transform = '';
        btn.style.transition = 'transform 0.3s var(--ease-out)';
      }
    }
  });

  // Reset button offsets on mouseout/mouseleave
  document.addEventListener('mouseout', (e) => {
    const btn = e.target.closest('.cp-btn, .cp-btn-primary, .cp-btn-icon-only');
    if (btn && (!e.relatedTarget || !e.relatedTarget.closest || e.relatedTarget.closest('.cp-btn, .cp-btn-primary, .cp-btn-icon-only') !== btn)) {
      btn.style.transform = '';
      btn.style.transition = 'transform 0.3s var(--ease-out)';
    }
  });

  document.addEventListener('mouseleave', () => {
    document.querySelectorAll('.cp-btn, .cp-btn-primary, .cp-btn-icon-only').forEach(btn => {
      btn.style.transform = '';
      btn.style.transition = 'transform 0.3s var(--ease-out)';
    });
  }, { capture: true });
}

// ─── App Initialization ────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Register Service Worker for PWA support
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .then(reg => console.log('CashPilot Service Worker registered successfully:', reg.scope))
        .catch(err => console.error('CashPilot Service Worker registration failed:', err));
    });
  }

  syncWithServer(async () => {
    // Resolve initial Supabase auth session if connected
    if (isCloudConnected()) {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        currentSession = session;
        if (session) {
          await fetchSubscriptionStatus(session.user);
        }
      } catch (e) {
        console.error('Error fetching Supabase session on startup:', e);
      }

      // Set up authentication listener
      supabase.auth.onAuthStateChange(async (event, session) => {
        currentSession = session;
        if (event === 'SIGNED_IN') {
          localStorage.setItem('cashpilot_guest_mode', 'false');
          if (session) {
            await fetchSubscriptionStatus(session.user);
          }
          const page = getPageFromHash();
          if (page === 'auth') {
            window.location.hash = 'dashboard';
            renderPage('dashboard');
          } else {
            renderPage(page);
          }
        } else if (event === 'SIGNED_OUT') {
          localStorage.removeItem('cashpilot_guest_mode');
          userSubscription = null;
          window.location.hash = 'auth';
          renderPage('auth');
        }
      });
    }

    // Only force-seed the Kime Family dataset if logged in under the Kime family emails.
    // Otherwise, other users or offline guests should experience the clean onboarding flow.
    const existing = loadData();
    const userEmail = currentSession?.user?.email;
    const KIME_FAMILY_EMAILS = ['railrdc1890@gmail.com', 'archyoelmukalay@gmail.com'];
    const isKimeFamily = userEmail && KIME_FAMILY_EMAILS.includes(userEmail);

    if (isKimeFamily) {
      const needsForceSeed = !existing || 
                           !existing.history || 
                           existing.history.length < 13 || 
                           !existing.history.some(h => h.monthKey === '2025-05') ||
                           (existing.income && existing.income.salary === 1500);

      if (needsForceSeed || (existing && existing.profile && (existing.profile.name === "" || !existing.profile.name))) {
        console.info('CashPilot: Seeding Kime Family dashboard dataset...');
        forceSeedData();
      } else {
        seedData();
      }
    } else {
      if (!existing) {
        console.info('CashPilot: Initializing empty workspace for new user...');
      }
    }
    initTheme();
    const app = document.getElementById('app');

    if (!app) {
      console.error('CashPilot: #app container not found');
      return;
    }

    const startAppFlow = () => {
      initSecurityEvents();
      initPremiumInteractions();
      
      // Auto-schedule notification reminders if enabled
      try {
        const data = loadData();
        if (data?.settings?.notificationsEnabled) {
          scheduleDailyReminder();
        }
      } catch (e) {
        console.error("Notification auto-schedule error:", e);
      }

      if (!isSetupComplete()) {
        // ── First-time user: show onboarding (no header) ──
        renderOnboarding(app, () => {
          // Onboarding complete — navigate to dashboard
          window.location.hash = 'dashboard';
          renderPage('dashboard');
        });
      } else {
        // ── Returning user: render current page ──
        const page = getPageFromHash();
        renderPage(page);
      }
    };

    if (isAppLocked() && isUserAuthenticated()) {
      initLockScreen(startAppFlow);
    } else {
      startAppFlow();
    }
  });
});
