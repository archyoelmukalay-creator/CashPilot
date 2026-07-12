/* ============================================================
   CashPilot — Local Security Lock Screen Overlay
   Tactile passcode keypad + WebAuthn platform biometrics (Face ID)
   ============================================================ */

import { isAppLocked, verifyPasscode, setAppUnlocked, authenticateBiometrics, getEmoji3DHTML } from '../utils/storage.js';
import { showToast } from './toast.js';

let activeLockScreen = null;

/**
 * Show the lock screen if the app is currently locked.
 *
 * @param {Function} onUnlockCallback - Invoked after successful authentication
 */
export function initLockScreen(onUnlockCallback) {
  if (!isAppLocked()) {
    if (onUnlockCallback) onUnlockCallback();
    return;
  }

  // Prevent multiple lock screens
  if (document.getElementById('cp-lock-screen')) return;

  const overlay = document.createElement('div');
  overlay.id = 'cp-lock-screen';
  overlay.className = 'cp-lock-screen';

  overlay.innerHTML = `
    <div class="cp-lock-container cp-glass">
      <!-- Logo -->
      <div class="cp-lock-logo">
        <svg class="cp-logo-svg" width="36" height="36" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12,32 L18,28 L24,25 L30,20 L34,21 M34,21 L44,24 L36,27 L45,45 L40,54 M40,54 L33,52 L31,43 L23,37 L15,34 L12,32 M24,25 L27,29 M18,28 L27,29 M12,32 L27,29 M15,34 L27,29 M15,34 L23,37 M23,37 L27,29 M23,37 L30,34 M31,43 L30,34 M23,37 L31,43 M30,34 L27,29 M30,20 L27,29 M34,21 L27,29 M34,21 L36,27 M36,27 L27,29 M36,27 L30,34 M36,27 L31,43 M36,27 L45,45 M31,43 L45,45 M31,43 L33,52 M33,52 L40,54 M45,45 L40,54 M34,21 L37,16 M37,16 L32,13 M34,21 L32,13 M37,16 L42,12 M42,12 L38,7 M37,16 L38,7 M42,12 L47,9 M47,9 L47,4 M42,12 L47,4 M47,9 L53,7 M42,12 L43,3 M30,20 L28,15 M28,15 L23,12 M30,20 L23,12 M28,15 L31,10 M31,10 L28,5 M28,15 L28,5 M31,10 L35,7" />
        </svg>
        <span class="cp-logo-text">Cash<span class="cp-logo-accent">Pilot</span></span>
      </div>

      <!-- Title / Status -->
      <h2 class="cp-lock-title">Security Vault Locked</h2>
      <p class="cp-lock-status" id="cp-lock-msg">Enter 6-digit passcode to access your details</p>

      <!-- Code Indicators -->
      <div class="cp-lock-dots" id="cp-lock-dots-container">
        <div class="cp-lock-dot"></div>
        <div class="cp-lock-dot"></div>
        <div class="cp-lock-dot"></div>
        <div class="cp-lock-dot"></div>
        <div class="cp-lock-dot"></div>
        <div class="cp-lock-dot"></div>
      </div>

      <!-- Keypad -->
      <div class="cp-lock-keypad">
        <button class="cp-keypad-btn" data-val="1">1</button>
        <button class="cp-keypad-btn" data-val="2">2</button>
        <button class="cp-keypad-btn" data-val="3">3</button>

        <button class="cp-keypad-btn" data-val="4">4</button>
        <button class="cp-keypad-btn" data-val="5">5</button>
        <button class="cp-keypad-btn" data-val="6">6</button>

        <button class="cp-keypad-btn" data-val="7">7</button>
        <button class="cp-keypad-btn" data-val="8">8</button>
        <button class="cp-keypad-btn" data-val="9">9</button>

        <button class="cp-keypad-btn cp-keypad-action" id="cp-keypad-bio" title="Biometric Unlock" style="visibility: hidden;">
          Fingerprint
        </button>
        <button class="cp-keypad-btn" data-val="0">0</button>
        <button class="cp-keypad-btn cp-keypad-action" id="cp-keypad-del" title="Delete">
          ⌫
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  activeLockScreen = overlay;

  let currentPin = '';

  // ── Keypad Event Handler ──
  const dots = overlay.querySelectorAll('.cp-lock-dot');
  const msg = overlay.querySelector('#cp-lock-msg');

  function updateDots() {
    dots.forEach((dot, idx) => {
      if (idx < currentPin.length) {
        dot.classList.add('cp-lock-dot--filled');
      } else {
        dot.classList.remove('cp-lock-dot--filled');
      }
    });
  }

  async function handleInput(digit) {
    if (currentPin.length >= 6) return;
    currentPin += digit;
    updateDots();

    if (currentPin.length === 6) {
      // Small pause to let the last dot fill
      setTimeout(() => {
        if (verifyPasscode(currentPin)) {
          unlockApp();
        } else {
          // Shake dots and fail
          const dotsContainer = overlay.querySelector('#cp-lock-dots-container');
          dotsContainer.classList.add('cp-lock-shake');
          msg.textContent = 'Incorrect passcode. Try again.';
          msg.style.color = 'var(--color-danger)';
          currentPin = '';
          updateDots();

          setTimeout(() => {
            dotsContainer.classList.remove('cp-lock-shake');
            msg.textContent = 'Enter 6-digit passcode to access your details';
            msg.style.color = 'var(--text-secondary)';
          }, 1000);
        }
      }, 150);
    }
  }

  function handleDelete() {
    if (currentPin.length > 0) {
      currentPin = currentPin.slice(0, -1);
      updateDots();
    }
  }

  // Keypad click listeners
  overlay.querySelectorAll('.cp-keypad-btn[data-val]').forEach(btn => {
    btn.addEventListener('click', () => {
      handleInput(btn.dataset.val);
    });
  });

  overlay.querySelector('#cp-keypad-del').addEventListener('click', handleDelete);

  // Keyboard support
  const keyHandler = (e) => {
    if (!document.getElementById('cp-lock-screen')) {
      window.removeEventListener('keydown', keyHandler);
      return;
    }
    if (e.key >= '0' && e.key <= '9') {
      handleInput(e.key);
    } else if (e.key === 'Backspace') {
      handleDelete();
    }
  };
  window.addEventListener('keydown', keyHandler);

  // ── Biometric Integration ──
  const rawData = localStorage.getItem('cashpilot_data');
  let data = null;
  try {
    data = rawData ? JSON.parse(rawData) : null;
  } catch {}

  const bioBtn = overlay.querySelector('#cp-keypad-bio');
  if (data?.settings?.biometricsEnabled && data?.settings?.biometricsCredentialId) {
    // Render the 3D lock emoji inside biometric button
    bioBtn.innerHTML = getEmoji3DHTML('🔒', '24px');
    bioBtn.style.visibility = 'visible';
    bioBtn.style.display = 'inline-flex';
    bioBtn.style.alignItems = 'center';
    bioBtn.style.justifyContent = 'center';

    // Trigger biometrics automatically on load
    triggerBiometricAuth();

    bioBtn.addEventListener('click', () => {
      triggerBiometricAuth();
    });
  }

  async function triggerBiometricAuth() {
    msg.textContent = 'Authenticating via Face ID / Touch ID...';
    const success = await authenticateBiometrics();
    if (success) {
      unlockApp();
    } else {
      msg.textContent = 'Biometric authentication failed. Enter PIN.';
      showToast('Biometric unlock failed or cancelled', 'error');
    }
  }

  function unlockApp() {
    setAppUnlocked(true);
    // Slide out animation
    overlay.classList.add('cp-lock-screen--unlocking');
    
    setTimeout(() => {
      overlay.remove();
      activeLockScreen = null;
      showToast('Welcome back, Pilot! Vault unlocked.', 'success');
      if (onUnlockCallback) onUnlockCallback();
    }, 450);
  }
}
