/* ============================================================
   CashPilot — Security Settings Modal
   Passcode setup (6-digit PIN), biometrics, and auto-lock timeout
   ============================================================ */

import { loadData, saveData, enablePasscode, disablePasscode, verifyPasscode, isLocalBiometricsSupported, registerBiometrics } from '../utils/storage.js';
import { showModal, closeModal } from './modal.js';
import { showToast } from './toast.js';

/**
 * Update the header lock button icon state based on active configuration.
 */
function updateHeaderLockIcon() {
  const btn = document.getElementById('security-vault-toggle');
  if (!btn) return;
  const data = loadData();
  const passcodeEnabled = data?.settings?.passcodeEnabled;
  btn.innerHTML = passcodeEnabled
    ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 5px rgba(124, 92, 231, 0.4));"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`
    : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>`;
  btn.title = passcodeEnabled ? "Security Vault: Active" : "Security Vault: Inactive";
}

/**
 * Display the Security Configuration Modal.
 */
export function showSecurityModal() {
  const data = loadData();
  if (!data) return;

  const passcodeEnabled = !!data.settings?.passcodeEnabled;
  const biometricsEnabled = !!data.settings?.biometricsEnabled;
  const autoLockTimeout = data.settings?.autoLockTimeout !== undefined ? Number(data.settings.autoLockTimeout) : 5;

  const content = `
    <div class="cp-security-modal-content" style="display: flex; flex-direction: column; gap: var(--space-4); min-width: 280px; max-width: 400px;">
      <p class="cp-text-muted cp-text-sm">
        Configure local hardware protection and passcode levels for your financial vault.
      </p>

      <!-- 6-Digit Passcode Toggle -->
      <div class="cp-toggle-row" style="display: flex; align-items: center; justify-content: space-between; padding: var(--space-3); background: var(--bg-secondary); border-radius: var(--radius-lg); border: 1px solid var(--border-subtle);">
        <div>
          <span class="cp-text-sm" style="font-weight: var(--weight-semibold); display: block; color: var(--text-primary);">6-Digit Passcode Lock</span>
          <span class="cp-text-muted cp-text-xs">Require a PIN on startup and return</span>
        </div>
        <label class="cp-toggle">
          <input type="checkbox" id="modal-passcode-toggle" ${passcodeEnabled ? 'checked' : ''}>
          <span class="cp-toggle-track"></span>
          <span class="cp-toggle-thumb"></span>
        </label>
      </div>

      <!-- Config Area (only displayed if passcode is active) -->
      <div id="modal-passcode-config" style="display: ${passcodeEnabled ? 'flex' : 'none'}; flex-direction: column; gap: var(--space-3); padding-left: var(--space-2); margin-top: var(--space-1);">
        <!-- Change PIN -->
        <div style="display: flex; gap: var(--space-3); align-items: center;">
          <button class="cp-btn cp-btn-outline cp-btn-sm" id="modal-change-pin-btn" style="flex-shrink: 0;">Change PIN Code</button>
        </div>

        <!-- Timeout Select -->
        <div class="cp-form-group">
          <label class="cp-label cp-text-xs" for="modal-autolock-select" style="font-weight: var(--weight-semibold); color: var(--text-secondary);">Auto-Lock Inactivity Timeout</label>
          <select class="cp-select cp-select--compact" id="modal-autolock-select" style="margin-top: var(--space-1); width: 100%; max-width: 180px;">
            <option value="0" ${autoLockTimeout === 0 ? 'selected' : ''}>Immediately</option>
            <option value="1" ${autoLockTimeout === 1 ? 'selected' : ''}>1 minute</option>
            <option value="5" ${autoLockTimeout === 5 ? 'selected' : ''}>5 minutes</option>
            <option value="15" ${autoLockTimeout === 15 ? 'selected' : ''}>15 minutes</option>
            <option value="30" ${autoLockTimeout === 30 ? 'selected' : ''}>30 minutes</option>
          </select>
        </div>
      </div>

      <!-- Biometrics Toggle (displayed if supported) -->
      <div id="modal-biometrics-container" style="display: none;">
        <div class="cp-toggle-row" style="display: flex; align-items: center; justify-content: space-between; padding: var(--space-3); background: var(--bg-secondary); border-radius: var(--radius-lg); border: 1px solid var(--border-subtle);">
          <div>
            <span class="cp-text-sm" style="font-weight: var(--weight-semibold); display: block; color: var(--text-primary);">Touch ID / Face ID</span>
            <span class="cp-text-muted cp-text-xs">Unlock instantly using device biometrics</span>
          </div>
          <label class="cp-toggle">
            <input type="checkbox" id="modal-biometrics-toggle" ${biometricsEnabled ? 'checked' : ''} ${!passcodeEnabled ? 'disabled' : ''}>
            <span class="cp-toggle-track"></span>
            <span class="cp-toggle-thumb"></span>
          </label>
        </div>
      </div>

      <div class="cp-modal-actions" style="margin-top: var(--space-2); display: flex; justify-content: flex-end;">
        <button class="cp-btn cp-btn-primary" id="modal-security-done-btn">Done</button>
      </div>
    </div>
  `;

  showModal({ title: '🔒 Security Vault Configuration', content });

  // Bind references
  const passcodeToggle = document.getElementById('modal-passcode-toggle');
  const passcodeConfig = document.getElementById('modal-passcode-config');
  const changePinBtn = document.getElementById('modal-change-pin-btn');
  const autolockSelect = document.getElementById('modal-autolock-select');
  const biometricsToggle = document.getElementById('modal-biometrics-toggle');
  const biometricsContainer = document.getElementById('modal-biometrics-container');
  const doneBtn = document.getElementById('modal-security-done-btn');

  // Check and show biometrics if supported
  isLocalBiometricsSupported().then(supported => {
    if (supported && biometricsContainer) {
      biometricsContainer.style.display = 'block';
    }
  });

  // 1. Passcode Toggle
  passcodeToggle.addEventListener('change', (e) => {
    const dataCurrent = loadData();
    if (e.target.checked) {
      // Prompt for NEW 6-digit passcode
      const setupPINModal = `
        <div style="display: flex; flex-direction: column; gap: var(--space-4); max-width: 320px;">
          <p><strong>Set 6-Digit Passcode PIN</strong></p>
          <input type="password" id="modal-set-pin-input" class="cp-input" placeholder="••••••" maxlength="6" pattern="[0-9]*" inputmode="numeric" style="text-align: center; font-size: 24px; letter-spacing: 12px;" />
          <p class="cp-text-muted cp-text-xs" id="modal-set-pin-error" style="color: var(--color-danger); display: none; margin: 0;"></p>
          <div class="cp-modal-actions">
            <button class="cp-btn cp-btn-ghost" id="modal-set-pin-cancel">Cancel</button>
            <button class="cp-btn cp-btn-primary" id="modal-set-pin-confirm">Save Passcode</button>
          </div>
        </div>
      `;
      
      showModal({ title: 'Enable Security Passcode', content: setupPINModal });
      const pinInput = document.getElementById('modal-set-pin-input');
      pinInput.focus();

      document.getElementById('modal-set-pin-cancel').addEventListener('click', () => {
        // Re-open main security modal and reset toggle
        showSecurityModal();
      });

      document.getElementById('modal-set-pin-confirm').addEventListener('click', () => {
        const pin = pinInput.value.trim();
        if (pin.length !== 6 || isNaN(Number(pin))) {
          const err = document.getElementById('modal-set-pin-error');
          err.textContent = 'Passcode must be exactly 6 digits.';
          err.style.display = 'block';
          pinInput.classList.add('cp-input--error');
          pinInput.focus();
          return;
        }
        enablePasscode(pin);
        showToast('6-digit passcode enabled successfully!', 'success');
        updateHeaderLockIcon();
        showSecurityModal(); // refresh main modal
      });
    } else {
      // Require current PIN to disable
      const disablePINModal = `
        <div style="display: flex; flex-direction: column; gap: var(--space-4); max-width: 320px;">
          <p><strong>Enter Current 6-Digit Passcode to Disable</strong></p>
          <input type="password" id="modal-verify-pin-input" class="cp-input" placeholder="••••••" maxlength="6" pattern="[0-9]*" inputmode="numeric" style="text-align: center; font-size: 24px; letter-spacing: 12px;" />
          <p class="cp-text-muted cp-text-xs" id="modal-verify-pin-error" style="color: var(--color-danger); display: none; margin: 0;"></p>
          <div class="cp-modal-actions">
            <button class="cp-btn cp-btn-ghost" id="modal-verify-pin-cancel">Cancel</button>
            <button class="cp-btn cp-btn-danger" id="modal-verify-pin-confirm">Disable Security</button>
          </div>
        </div>
      `;

      showModal({ title: 'Disable Security Passcode', content: disablePINModal });
      const pinInput = document.getElementById('modal-verify-pin-input');
      pinInput.focus();

      document.getElementById('modal-verify-pin-cancel').addEventListener('click', () => {
        showSecurityModal();
      });

      document.getElementById('modal-verify-pin-confirm').addEventListener('click', () => {
        const pin = pinInput.value.trim();
        if (verifyPasscode(pin)) {
          disablePasscode();
          showToast('Security passcode disabled.', 'info');
          updateHeaderLockIcon();
          showSecurityModal();
        } else {
          const err = document.getElementById('modal-verify-pin-error');
          err.textContent = 'Incorrect passcode.';
          err.style.display = 'block';
          pinInput.classList.add('cp-input--error');
          pinInput.focus();
        }
      });
    }
  });

  // 2. Change PIN Button
  if (changePinBtn) {
    changePinBtn.addEventListener('click', () => {
      const changePINModal = `
        <div style="display: flex; flex-direction: column; gap: var(--space-4); max-width: 320px;">
          <div style="display: flex; flex-direction: column; gap: var(--space-2);">
            <label class="cp-label cp-text-sm" for="modal-change-pin-current">Current Passcode</label>
            <input type="password" id="modal-change-pin-current" class="cp-input" placeholder="••••••" maxlength="6" pattern="[0-9]*" inputmode="numeric" style="text-align: center; font-size: 18px; letter-spacing: 6px;" />
          </div>
          <div style="display: flex; flex-direction: column; gap: var(--space-2);">
            <label class="cp-label cp-text-sm" for="modal-change-pin-new">New 6-Digit Passcode</label>
            <input type="password" id="modal-change-pin-new" class="cp-input" placeholder="••••••" maxlength="6" pattern="[0-9]*" inputmode="numeric" style="text-align: center; font-size: 18px; letter-spacing: 6px;" />
          </div>
          <p class="cp-text-muted cp-text-xs" id="modal-change-pin-error" style="color: var(--color-danger); display: none; margin: 0;"></p>
          <div class="cp-modal-actions">
            <button class="cp-btn cp-btn-ghost" id="modal-change-pin-cancel">Cancel</button>
            <button class="cp-btn cp-btn-primary" id="modal-change-pin-confirm">Change Passcode</button>
          </div>
        </div>
      `;

      showModal({ title: 'Change Passcode PIN', content: changePINModal });
      const currentInput = document.getElementById('modal-change-pin-current');
      const newInput = document.getElementById('modal-change-pin-new');
      currentInput.focus();

      document.getElementById('modal-change-pin-cancel').addEventListener('click', () => {
        showSecurityModal();
      });

      document.getElementById('modal-change-pin-confirm').addEventListener('click', () => {
        const currentPin = currentInput.value.trim();
        const newPin = newInput.value.trim();
        const err = document.getElementById('modal-change-pin-error');

        if (!verifyPasscode(currentPin)) {
          err.textContent = 'Current passcode is incorrect.';
          err.style.display = 'block';
          currentInput.classList.add('cp-input--error');
          currentInput.focus();
          return;
        }

        if (newPin.length !== 6 || isNaN(Number(newPin))) {
          err.textContent = 'New passcode must be exactly 6 digits.';
          err.style.display = 'block';
          newInput.classList.add('cp-input--error');
          newInput.focus();
          return;
        }

        enablePasscode(newPin);
        showToast('Passcode updated successfully!', 'success');
        showSecurityModal();
      });
    });
  }

  // 3. Auto-Lock Timeout Dropdown
  if (autolockSelect) {
    autolockSelect.addEventListener('change', (e) => {
      const minutes = Number(e.target.value);
      const dataCurrent = loadData();
      if (!dataCurrent.settings) dataCurrent.settings = {};
      dataCurrent.settings.autoLockTimeout = minutes;
      saveData(dataCurrent);
      showToast(`Auto-lock timeout updated to ${minutes === 0 ? 'Immediately' : minutes + ' min'}.`, 'success');
    });
  }

  // 4. Biometrics Toggle
  if (biometricsToggle) {
    biometricsToggle.addEventListener('change', async (e) => {
      if (e.target.checked) {
        showToast('Registering device biometrics...', 'info');
        try {
          await registerBiometrics();
          showToast('Biometrics registered successfully!', 'success');
          showSecurityModal();
        } catch (err) {
          showToast(`Registration failed: ${err.message}`, 'error');
          e.target.checked = false;
        }
      } else {
        const dataCurrent = loadData();
        if (!dataCurrent.settings) dataCurrent.settings = {};
        dataCurrent.settings.biometricsEnabled = false;
        dataCurrent.settings.biometricsCredentialId = null;
        saveData(dataCurrent);
        showToast('Biometric unlock disabled.', 'info');
        showSecurityModal();
      }
    });
  }

  // 5. Done Button
  doneBtn.addEventListener('click', closeModal);
}
