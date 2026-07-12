import { supabase, isCloudConnected } from '../utils/supabase.js';
import { showToast } from '../components/toast.js';

let isSignUpMode = false;

/**
 * Render the Auth signup/login container.
 * @param {HTMLElement} container - Page container
 * @param {Function} onAuthSuccess - Callback on login/auth success
 * @param {Function} onContinueAsGuest - Callback to bypass auth and use local-only
 */
export function renderAuth(container, onAuthSuccess, onContinueAsGuest) {
  container.innerHTML = '';
  
  const authWrapper = document.createElement('div');
  authWrapper.className = 'cp-auth-page cp-animate-fade-in-up';
  
  renderAuthForm(authWrapper, onAuthSuccess, onContinueAsGuest);
  container.appendChild(authWrapper);
}

function renderAuthForm(wrapper, onAuthSuccess, onContinueAsGuest) {
  const isCloudActive = isCloudConnected();

  wrapper.innerHTML = `
    <div class="cp-auth-container cp-card cp-glass">
      <div class="cp-auth-header">
        <div class="cp-auth-logo">
          <svg class="cp-logo-svg" width="32" height="32" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12,32 L18,28 L24,25 L30,20 L34,21 M34,21 L44,24 L36,27 L45,45 L40,54 M40,54 L33,52 L31,43 L23,37 L15,34 L12,32 M24,25 L27,29 M18,28 L27,29 M12,32 L27,29 M15,34 L27,29 M15,34 L23,37 M23,37 L27,29 M23,37 L30,34 M31,43 L30,34 M23,37 L31,43 M30,34 L27,29 M30,20 L27,29 M34,21 L27,29 M34,21 L36,27 M36,27 L27,29 M36,27 L30,34 M36,27 L31,43 M36,27 L45,45 M31,43 L45,45 M31,43 L33,52 M33,52 L40,54 M45,45 L40,54 M34,21 L37,16 M37,16 L32,13 M34,21 L32,13 M37,16 L42,12 M42,12 L38,7 M37,16 L38,7 M42,12 L47,9 M47,9 L47,4 M42,12 L47,4 M47,9 L53,7 M42,12 L43,3 M30,20 L28,15 M28,15 L23,12 M30,20 L23,12 M28,15 L31,10 M31,10 L28,5 M28,15 L28,5 M31,10 L35,7" />
          </svg>
          <span class="cp-logo-text">Cash<span class="cp-logo-accent">Pilot</span></span>
        </div>
        <h1 class="cp-heading-xl">${isSignUpMode ? 'Create Account' : 'Welcome Back'}</h1>
        <p class="cp-text-muted" style="margin-top: var(--space-2);">${isSignUpMode ? 'Sign up to secure your data and sync across devices' : 'Log in to synchronize your budget command center'}</p>
      </div>

      ${!isCloudActive ? `
        <div class="cp-auth-alert cp-auth-alert--warning" style="margin-top: var(--space-4); margin-bottom: var(--space-4); padding: var(--space-3); background: rgba(212, 172, 13, 0.1); border: 1px solid rgba(212, 172, 13, 0.2); border-radius: var(--radius-md); font-size: var(--text-sm); line-height: 1.4;">
          ⚠️ <strong>Local Mode:</strong> Cloud database credentials are not configured. You can only log in as a Guest (Local Only).
        </div>
      ` : ''}

      <form id="cp-auth-form" class="cp-auth-form" style="margin-top: var(--space-6);">
        <div class="cp-input-group">
          <label class="cp-input-label" for="auth-email">Email Address</label>
          <input type="email" id="auth-email" class="cp-input" placeholder="you@example.com" required ${!isCloudActive ? 'disabled' : ''}>
        </div>

        <div class="cp-input-group" style="margin-top: var(--space-4);">
          <label class="cp-input-label" for="auth-password">Password</label>
          <input type="password" id="auth-password" class="cp-input" placeholder="••••••••" required minlength="6" ${!isCloudActive ? 'disabled' : ''}>
        </div>

        <button type="submit" class="cp-btn cp-btn-primary cp-btn-lg" style="width: 100%; margin-top: var(--space-6);" ${!isCloudActive ? 'disabled' : ''}>
          ${isSignUpMode ? 'Sign Up' : 'Sign In'}
        </button>
      </form>

      ${isCloudActive ? `
        <div class="cp-auth-divider" style="display: flex; align-items: center; margin: var(--space-5) 0; color: var(--text-muted); font-size: var(--text-xs); text-transform: uppercase; letter-spacing: 0.05em;">
          <span style="flex: 1; height: 1px; background: var(--border-subtle);"></span>
          <span style="padding: 0 var(--space-3);">or</span>
          <span style="flex: 1; height: 1px; background: var(--border-subtle);"></span>
        </div>

        <button id="google-auth-btn" class="cp-btn" style="width: 100%; display: flex; align-items: center; justify-content: center; gap: var(--space-2);">
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 6.53l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          Continue with Google
        </button>
      ` : ''}

      <div class="cp-auth-guest-divider" style="margin-top: var(--space-5); border-top: 1px solid var(--border-subtle); padding-top: var(--space-5);">
        <button id="guest-auth-btn" class="cp-btn cp-btn-outline" style="width: 100%;">
          Continue as Guest (Local Only)
        </button>
      </div>

      <div class="cp-auth-footer" style="margin-top: var(--space-6); text-align: center; font-size: var(--text-sm);">
        ${isCloudActive ? `
          <a href="#" id="auth-mode-toggle" class="cp-text-link" style="color: var(--accent-primary); font-weight: var(--weight-semibold); text-decoration: none;">
            ${isSignUpMode ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
          </a>
        ` : ''}
      </div>
    </div>
  `;

  // Attach submit handler for signin/signup
  const form = wrapper.querySelector('#cp-auth-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!isCloudActive) return;

      const email = form.querySelector('#auth-email').value;
      const password = form.querySelector('#auth-password').value;

      showToast(isSignUpMode ? 'Creating account...' : 'Logging in...', 'info');

      try {
        if (isSignUpMode) {
          const { data, error } = await supabase.auth.signUp({ email, password });
          if (error) throw error;
          
          if (data.user && data.session) {
            showToast('Account created successfully!', 'success');
            onAuthSuccess(data.session);
          } else {
            showToast('Signup successful! Please check your email for confirmation.', 'success');
          }
        } else {
          const { data, error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) throw error;

          showToast('Login successful!', 'success');
          onAuthSuccess(data.session);
        }
      } catch (err) {
        showToast(err.message || 'Authentication failed', 'error');
      }
    });
  }

  // Google OAuth handler
  const googleBtn = wrapper.querySelector('#google-auth-btn');
  if (googleBtn) {
    googleBtn.addEventListener('click', async () => {
      try {
        showToast('Connecting to Google...', 'info');
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: window.location.origin
          }
        });
        if (error) throw error;
      } catch (err) {
        showToast(err.message || 'OAuth redirect failed', 'error');
      }
    });
  }

  // Guest Mode handler
  const guestBtn = wrapper.querySelector('#guest-auth-btn');
  if (guestBtn) {
    guestBtn.addEventListener('click', () => {
      showToast('Welcome! Using guest mode.', 'success');
      onContinueAsGuest();
    });
  }

  // Auth toggle mode handler
  const toggleBtn = wrapper.querySelector('#auth-mode-toggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', (e) => {
      e.preventDefault();
      isSignUpMode = !isSignUpMode;
      renderAuthForm(wrapper, onAuthSuccess, onContinueAsGuest);
    });
  }
}
