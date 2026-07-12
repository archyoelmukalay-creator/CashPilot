import { supabase, isCloudConnected } from '../utils/supabase.js';
import { showToast } from './toast.js';

let activePaywall = null;

/**
 * Display the Premium Paywall Lock Screen.
 * @param {string} userId - Supabase User ID to append to the checkout
 * @param {Function} onUnlockCallback - Invoked after payment is verified and app unlocks
 */
export function initPaywall(userId, onUnlockCallback) {
  // Prevent duplicate paywalls
  if (document.getElementById('cp-paywall-screen')) return;

  const overlay = document.createElement('div');
  overlay.id = 'cp-paywall-screen';
  overlay.className = 'cp-lock-screen cp-paywall-screen cp-animate-fade-in';

  // Customize this URL with your real Lemon Squeezy store checkout link
  const baseCheckoutUrl = import.meta.env.VITE_LEMON_SQUEEZY_CHECKOUT_URL || 'https://cashpilot.lemonsqueezy.com/buy/7c5ce7ff-0c9f-4318-8f88-123456789abc';
  const finalCheckoutUrl = `${baseCheckoutUrl}?checkout[custom][user_id]=${userId}`;

  overlay.innerHTML = `
    <div class="cp-lock-container cp-glass cp-paywall-container cp-animate-fade-in-up" style="max-width: 480px; padding: var(--space-8); text-align: center;">
      <!-- Premium Badge / Crown -->
      <div class="cp-paywall-crown" style="font-size: 48px; margin-bottom: var(--space-4); filter: drop-shadow(0 0 10px rgba(232, 144, 208, 0.4)); animation: float 3s ease-in-out infinite;">
        👑
      </div>

      <!-- Title / Marketing Copy -->
      <h2 class="cp-lock-title" style="font-size: var(--text-2xl); font-weight: var(--weight-bold); background: linear-gradient(135deg, #7c5ce7, #e890d0); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">
        Upgrade to CashPilot Pro
      </h2>
      <p class="cp-text-muted" style="margin-top: var(--space-2); margin-bottom: var(--space-6); line-height: 1.5; font-size: var(--text-sm);">
        Your 7-day free trial has expired. Upgrade to Pro to continue logging transactions, tracking savings milestones, and syncing across all your devices.
      </p>

      <!-- Pricing Plans -->
      <div class="cp-paywall-pricing cp-card" style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-default); border-radius: var(--radius-lg); padding: var(--space-5); margin-bottom: var(--space-6); text-align: left; position: relative; overflow: hidden;">
        <div class="cp-badge cp-badge-success" style="position: absolute; top: var(--space-4); right: var(--space-4); font-size: 10px; background: rgba(46, 196, 160, 0.15); color: var(--color-success);">
          Popular
        </div>
        <h3 style="font-size: var(--text-md); font-weight: var(--weight-bold); color: var(--text-primary); padding-right: 60px;">
          Monthly Subscription
        </h3>
        <p class="cp-text-muted" style="font-size: var(--text-xs); margin-top: 2px;">Cancel anytime, no lock-in.</p>
        <div class="cp-price" style="font-size: var(--text-3xl); font-weight: var(--weight-bold); color: var(--text-primary); margin-top: var(--space-4); display: flex; align-items: baseline; gap: var(--space-1);">
          €5.00 <span style="font-size: var(--text-sm); font-weight: var(--weight-normal); color: var(--text-muted);">/ month</span>
        </div>
      </div>

      <!-- Call to Actions -->
      <div style="display: flex; flex-direction: column; gap: var(--space-3);">
        <a href="${finalCheckoutUrl}" target="_blank" id="cp-paywall-checkout-btn" class="cp-btn cp-btn-primary cp-btn-lg" style="width: 100%; text-decoration: none; justify-content: center;">
          Upgrade Now
        </a>

        <button id="cp-paywall-verify-btn" class="cp-btn cp-btn-outline" style="width: 100%; justify-content: center;">
          Verify Payment Status
        </button>

        <button id="cp-paywall-logout-btn" class="cp-btn cp-btn-ghost" style="width: 100%; justify-content: center; font-size: var(--text-xs); color: var(--text-muted);">
          Sign Out
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  activePaywall = overlay;

  // Disable browser back button / keyboard interactions on paywall
  const blockKeys = (e) => {
    if (document.getElementById('cp-paywall-screen') && e.key === 'Escape') {
      e.preventDefault();
    }
  };
  window.addEventListener('keydown', blockKeys);

  // ── Verify Status Handler ──
  const verifyBtn = overlay.querySelector('#cp-paywall-verify-btn');
  if (verifyBtn) {
    verifyBtn.addEventListener('click', async () => {
      verifyBtn.disabled = true;
      verifyBtn.textContent = 'Verifying...';
      showToast('Checking payment status...', 'info');

      try {
        const { data, error } = await supabase
          .from('user_subscriptions')
          .select('status')
          .maybeSingle();

        if (error) throw error;

        if (data && data.status === 'active') {
          showToast('Payment verified! Welcome to Pro.', 'success');
          unlockPaywall();
        } else {
          showToast('No active subscription found yet. If you just paid, please wait a moment and try again.', 'warning');
          verifyBtn.disabled = false;
          verifyBtn.textContent = 'Verify Payment Status';
        }
      } catch (err) {
        console.error('Verify error:', err);
        showToast(err.message || 'Status check failed', 'error');
        verifyBtn.disabled = false;
        verifyBtn.textContent = 'Verify Payment Status';
      }
    });
  }

  // ── Logout Handler ──
  const logoutBtn = overlay.querySelector('#cp-paywall-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try {
        await supabase.auth.signOut();
        unlockPaywall(); // Clears overlay and goes back to login page via auth listener
      } catch (err) {
        showToast('Logout failed', 'error');
      }
    });
  }

  function unlockPaywall() {
    window.removeEventListener('keydown', blockKeys);
    overlay.classList.add('cp-lock-screen--unlocking');
    setTimeout(() => {
      overlay.remove();
      activePaywall = null;
      if (onUnlockCallback) onUnlockCallback();
    }, 450);
  }
}
