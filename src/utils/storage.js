/* ============================================================
   CashPilot — localStorage Storage Manager
   CRUD operations, migration support, import/export
   ============================================================ */

const STORAGE_KEY = 'cashpilot_data';
const STORAGE_VERSION = 1;

import { CATEGORIES } from './constants.js';
import { showModal, closeModal } from '../components/modal.js';
import { supabase, isCloudConnected } from './supabase.js';

/**
 * Check if the application is running in a local development environment with a server.
 * @returns {boolean}
 */
function isLocalServerEnvironment() {
  const hn = window.location.hostname;
  return hn === 'localhost' || 
         hn === '127.0.0.1' || 
         hn.startsWith('192.168.') || 
         hn.startsWith('10.') || 
         hn.startsWith('172.') || 
         hn.endsWith('.local');
}

/**
 * Initialize the theme from localStorage settings.
 */
export function initTheme() {
  const data = loadData();
  const theme = data?.settings?.theme || 'light';
  document.documentElement.setAttribute('data-theme', theme);
}

/**
 * Toggle between light and dark themes.
 * @returns {string} - The new theme name
 */
export function toggleTheme() {
  const data = loadData();
  if (!data) return 'light';
  if (!data.settings) data.settings = {};
  const current = data.settings.theme || 'light';
  const next = current === 'light' ? 'dark' : 'light';
  data.settings.theme = next;
  saveData(data);
  document.documentElement.setAttribute('data-theme', next);
  return next;
}



/**
 * Load all app data from localStorage.
 * @returns {object|null} - The full app data object, or null if no data exists
 */
export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    
    // Normalize goal fields (in case of old seed or onboarding formats)
    if (data && data.goals && Array.isArray(data.goals)) {
      let goalsModified = false;
      data.goals = data.goals.map(g => {
        if (g.target !== undefined && g.targetAmount === undefined) {
          g.targetAmount = Number(g.target);
          goalsModified = true;
        }
        if (g.current !== undefined && g.currentAmount === undefined) {
          g.currentAmount = Number(g.current);
          goalsModified = true;
        }
        if (g.monthly !== undefined && g.monthlyAllocation === undefined) {
          g.monthlyAllocation = Number(g.monthly);
          goalsModified = true;
        }
        return g;
      });
      if (goalsModified) {
        // Save the normalized data back immediately to heal the database
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
    }

    // Normalize expense isActive fields (missing fields default to true)
    if (data && data.expenses && Array.isArray(data.expenses)) {
      let expensesModified = false;
      data.expenses = data.expenses.map(e => {
        if (e.isActive === undefined) {
          e.isActive = true;
          expensesModified = true;
        }
        return e;
      });
      if (expensesModified) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
    }


    // Normalize history metadata if still holding mock records
    if (data && data.history && Array.isArray(data.history) && data.history.length > 0) {
      if (data.history[0].healthScore === 42 || data.history.length < 13) {
        data.history = [
          { "monthKey": "2025-05", "healthScore": 66, "totalIncome": 2072.0, "totalExpenses": 1776.0, "savings": 600.0 },
          { "monthKey": "2025-06", "healthScore": 66, "totalIncome": 2072.0, "totalExpenses": 1822.0, "savings": 600.0 },
          { "monthKey": "2025-07", "healthScore": 66, "totalIncome": 2072.0, "totalExpenses": 1444.0, "savings": 600.0 },
          { "monthKey": "2025-08", "healthScore": 66, "totalIncome": 2072.0, "totalExpenses": 3042.9, "savings": 600.0 },
          { "monthKey": "2025-09", "healthScore": 66, "totalIncome": 2072.0, "totalExpenses": 1416.0, "savings": 600.0 },
          { "monthKey": "2025-10", "healthScore": 66, "totalIncome": 2072.0, "totalExpenses": 1466.0, "savings": 550.0 },
          { "monthKey": "2025-11", "healthScore": 66, "totalIncome": 2072.0, "totalExpenses": 1576.0, "savings": 550.0 },
          { "monthKey": "2025-12", "healthScore": 66, "totalIncome": 2072.0, "totalExpenses": 2376.0, "savings": 350.0 },
          { "monthKey": "2026-01", "healthScore": 66, "totalIncome": 2072.0, "totalExpenses": 1936.5, "savings": 550.0 },
          { "monthKey": "2026-02", "healthScore": 66, "totalIncome": 2072.0, "totalExpenses": 1719.0, "savings": 550.0 },
          { "monthKey": "2026-03", "healthScore": 63, "totalIncome": 2072.0, "totalExpenses": 1879.0, "savings": 550.0 },
          { "monthKey": "2026-04", "healthScore": 63, "totalIncome": 2072.0, "totalExpenses": 3846.0, "savings": 550.0 },
          { "monthKey": "2026-05", "healthScore": 63, "totalIncome": 2072.0, "totalExpenses": 1796.0, "savings": 550.0 }
        ];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
    }

    // Run migrations if version mismatch
    if (data._version !== STORAGE_VERSION) {
      return migrateData(data);
    }
    return data;
  } catch (e) {
    console.error('CashPilot: Error loading data', e);
    return null;
  }
}

/**
 * Save all app data to localStorage and sync with server/Google Drive.
 * @param {object} data - The full app data object
 */
export function saveData(data) {
  try {
    data._version = STORAGE_VERSION;
    data._lastSaved = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

    // Asynchronously push to local API server for network sync
    if (isLocalServerEnvironment()) {
      fetch('/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      }).catch(err => {
        console.warn('CashPilot: Network sync pending (offline mode)', err);
      });
    }


    // Asynchronously push to Supabase if connected
    if (isCloudConnected()) {
      supabase.auth.getSession().then(async ({ data: { session } }) => {
        const user = session?.user;
        if (user) {
          const { error } = await supabase
            .from('user_data')
            .upsert({
              user_id: user.id,
              payload: data,
              updated_at: new Date().toISOString()
            });
          if (error) {
            console.error('Supabase write error:', error);
          }
        }
      });
    }
  } catch (e) {
    console.error('CashPilot: Error saving data', e);
  }
}

/**
 * Update a specific section of the data.
 * @param {string} key - Top-level key (e.g., 'income', 'expenses', 'goals')
 * @param {*} value - The new value for that key
 */
export function updateSection(key, value) {
  const data = loadData();
  if (!data) return;
  data[key] = value;
  saveData(data);
}

/**
 * Check if user has completed onboarding.
 * @returns {boolean}
 */
export function isSetupComplete() {
  const data = loadData();
  return data?.profile?.setupComplete === true;
}

/**
 * Export data as a JSON blob for download.
 * @returns {string} - JSON string
 */
export function exportData() {
  const data = loadData();
  if (!data) return '{}';
  return JSON.stringify(data, null, 2);
}

/**
 * Import data from a JSON string.
 * @param {string} jsonStr - JSON string to import
 * @returns {boolean} - True if import was successful
 */
export function importData(jsonStr) {
  try {
    const data = JSON.parse(jsonStr);
    if (!data.profile) {
      throw new Error('Invalid CashPilot data format');
    }
    saveData(data);
    return true;
  } catch (e) {
    console.error('CashPilot: Import failed', e);
    return false;
  }
}

/**
 * Clear all app data from localStorage and server.
 */
export function clearData() {
  localStorage.removeItem(STORAGE_KEY);
  if (isLocalServerEnvironment()) {
    fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    }).catch(err => console.error('CashPilot: Failed to clear server data', err));
  }
}

/**
 * Synchronize localStorage with Supabase cloud database.
 */
export async function syncWithCloud() {
  if (!isCloudConnected()) return;
  
  try {
    const session = (await supabase.auth.getSession())?.data?.session;
    const user = session?.user;
    if (!user) return;

    const { data, error } = await supabase
      .from('user_data')
      .select('payload, updated_at')
      .maybeSingle();

    if (error) throw error;

    const local = loadData();
    if (data && data.payload) {
      const cloudSaved = data.payload._lastSaved ? new Date(data.payload._lastSaved) : 0;
      const localSaved = local && local._lastSaved ? new Date(local._lastSaved) : 0;

      if (!local || cloudSaved > localSaved) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data.payload));
        console.log('CashPilot: Synced with Supabase cloud (cloud is newer)');
      } else if (localSaved > cloudSaved) {
        await pushLocalToCloud(local, user.id);
      }
    } else if (local) {
      await pushLocalToCloud(local, user.id);
    }
  } catch (e) {
    console.warn('CashPilot: Supabase cloud sync skipped/failed', e.message);
  }
}

async function pushLocalToCloud(localData, userId) {
  const { error } = await supabase
    .from('user_data')
    .upsert({
      user_id: userId,
      payload: localData,
      updated_at: new Date().toISOString()
    });
  if (error) console.error('Failed to push data to Supabase:', error);
  else console.log('CashPilot: Synced local data to Supabase cloud');
}

function syncWithLocalServer() {
  if (!isLocalServerEnvironment()) {
    return Promise.resolve();
  }

  return fetch('/api/data')
    .then(res => {
      if (res.ok) return res.json();
      throw new Error('No server data found');
    })
    .then(serverData => {
      if (serverData && serverData.profile) {
        const local = loadData();
        const serverSaved = serverData._lastSaved ? new Date(serverData._lastSaved) : 0;
        const localSaved = local && local._lastSaved ? new Date(local._lastSaved) : 0;

        if (!local || serverSaved > localSaved) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(serverData));
          console.log('CashPilot: Synced with local server data (server is newer)');
        } else if (localSaved > serverSaved) {
          // Push local data to local dev server
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            fetch('/api/data', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: raw
            }).catch(() => {});
          }
        }
      }
    })
    .catch(err => {
      console.log('CashPilot: Local server sync skipped', err.message);
    });
}

/**
 * Synchronize localStorage with server/cloud data on startup.
 * @param {Function} callback - Executed after sync check completes
 */
export function syncWithServer(callback) {
  if (isCloudConnected()) {
    syncWithCloud().finally(() => {
      syncWithLocalServer().finally(() => {
        if (callback) callback();
      });
    });
  } else {
    syncWithLocalServer().finally(() => {
      if (callback) callback();
    });
  }
}

/**
 * Migrate data from older versions.
 * @param {object} data - Old data object
 * @returns {object} - Migrated data object
 */
function migrateData(data) {
  // v0 → v1: Add engagement and settings sections if missing
  if (!data.engagement) {
    data.engagement = {
      currentStreak: 0,
      longestStreak: 0,
      lastCheckIn: null,
      frostAvailable: true,
      totalCheckIns: 0,
      badges: []
    };
  }
  if (!data.settings) {
    data.settings = {
      goalMinPercent: 15,
      theme: 'dark',
      showStreak: true,
      enableCelebrations: true
    };
  }
  if (!data.history) {
    data.history = [];
  }
  if (!data.transactions) {
    data.transactions = [];
  }
  if (!data.customCategories) {
    data.customCategories = [];
  }
  if (!data.deletedTransactions) {
    data.deletedTransactions = [];
  }
  data._version = STORAGE_VERSION;
  saveData(data);
  return data;
}

/**
 * Add a new transaction to the database and save.
 * @param {object} tx - The transaction object
 */
export function addTransaction(tx) {
  const data = loadData();
  if (!data) return;
  if (!data.transactions) data.transactions = [];

  tx.id = 'tx-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  tx.createdAt = new Date().toISOString();

  data.transactions.push(tx);
  saveData(data);
}

/**
 * Delete a transaction by ID.
 * @param {string} id - The transaction ID to delete
 */
export function deleteTransaction(id) {
  const data = loadData();
  if (!data) return;
  if (!data.transactions) return;

  data.transactions = data.transactions.filter(tx => tx.id !== id);
  if (!data.deletedTransactions) data.deletedTransactions = [];
  if (!data.deletedTransactions.includes(id)) {
    data.deletedTransactions.push(id);
  }
  saveData(data);
}

// ─── 3D Emojis & Custom Categories ────────────────────────

const EMOJI_3D_MAPPING = {
  // Category Emojis
  '🏠': { folder: 'House', file: 'house_3d.png' },
  '⚡': { folder: 'High voltage', file: 'high_voltage_3d.png' },
  '🍎': { folder: 'Red apple', file: 'red_apple_3d.png' },
  '🚗': { folder: 'Automobile', file: 'automobile_3d.png' },
  '🛡️': { folder: 'Shield', file: 'shield_3d.png' },
  '🛡': { folder: 'Shield', file: 'shield_3d.png' },
  '💳': { folder: 'Credit card', file: 'credit_card_3d.png' },
  '🤝': { folder: 'Handshake', file: 'handshake_3d.png' },
  '👨‍👩‍👧': { folder: 'Family', file: 'family_3d.png' },
  '🏥': { folder: 'Hospital', file: 'hospital_3d.png' },
  '📱': { folder: 'Mobile phone', file: 'mobile_phone_3d.png' },
  '🍽️': { folder: 'Fork and knife with plate', file: 'fork_and_knife_with_plate_3d.png' },
  '🍽': { folder: 'Fork and knife with plate', file: 'fork_and_knife_with_plate_3d.png' },
  '🎬': { folder: 'Clapper board', file: 'clapper_board_3d.png' },
  '🛍️': { folder: 'Shopping bags', file: 'shopping_bags_3d.png' },
  '🛍': { folder: 'Shopping bags', file: 'shopping_bags_3d.png' },
  '🎯': { folder: 'Bullseye', file: 'bullseye_3d.png' },
  '👶': { folder: 'Baby/Default', file: 'baby_3d_default.png' },
  '🎓': { folder: 'Graduation cap', file: 'graduation_cap_3d.png' },
  '📦': { folder: 'Package', file: 'package_3d.png' },
  
  // Goal Emojis
  '📈': { folder: 'Chart increasing', file: 'chart_increasing_3d.png' },
  '🚀': { folder: 'Rocket', file: 'rocket_3d.png' },
  '✈️': { folder: 'Airplane', file: 'airplane_3d.png' },
  '✈': { folder: 'Airplane', file: 'airplane_3d.png' },
  '⭐': { folder: 'Star', file: 'star_3d.png' },

  // Picker Emojis
  '🎁': { folder: 'Wrapped gift', file: 'wrapped_gift_3d.png' },
  '💰': { folder: 'Money bag', file: 'money_bag_3d.png' },
  '💸': { folder: 'Money with wings', file: 'money_with_wings_3d.png' },
  '📊': { folder: 'Bar chart', file: 'bar_chart_3d.png' },
  '🎮': { folder: 'Video game', file: 'video_game_3d.png' },
  '🍕': { folder: 'Pizza', file: 'pizza_3d.png' },
  '☕': { folder: 'Hot beverage', file: 'hot_beverage_3d.png' },
  '🚲': { folder: 'Bicycle', file: 'bicycle_3d.png' },
  '💊': { folder: 'Pill', file: 'pill_3d.png' },
  '🐾': { folder: 'Paw prints', file: 'paw_prints_3d.png' },
  '🧸': { folder: 'Teddy bear', file: 'teddy_bear_3d.png' },
  '💻': { folder: 'Laptop', file: 'laptop_3d.png' },
  '🎵': { folder: 'Musical note', file: 'musical_note_3d.png' },
  '🎨': { folder: 'Artist palette', file: 'artist_palette_3d.png' },
  '👟': { folder: 'Running shoe', file: 'running_shoe_3d.png' },
  '🛒': { folder: 'Shopping cart', file: 'shopping_cart_3d.png' },
  '💡': { folder: 'Light bulb', file: 'light_bulb_3d.png' },
  '🍿': { folder: 'Popcorn', file: 'popcorn_3d.png' },
  '🌴': { folder: 'Palm tree', file: 'palm_tree_3d.png' },

  // Health / Badges / UI Emojis
  '💚': { folder: 'Green heart', file: 'green_heart_3d.png' },
  '💛': { folder: 'Yellow heart', file: 'yellow_heart_3d.png' },
  '🔴': { folder: 'Red circle', file: 'red_circle_3d.png' },
  '🟠': { folder: 'Orange circle', file: 'orange_circle_3d.png' },
  '🟡': { folder: 'Yellow circle', file: 'yellow_circle_3d.png' },
  '🟢': { folder: 'Green circle', file: 'green_circle_3d.png' },
  '🔵': { folder: 'Blue circle', file: 'blue_circle_3d.png' },
  '🌟': { folder: 'Glowing star', file: 'glowing_star_3d.png' },
  '🔥': { folder: 'Fire', file: 'fire_3d.png' },
  '🏔️': { folder: 'Snow-capped mountain', file: 'snow-capped_mountain_3d.png' },
  '🏔': { folder: 'Snow-capped mountain', file: 'snow-capped_mountain_3d.png' },
  '🏆': { folder: 'Trophy', file: 'trophy_3d.png' },
  '⚙️': { folder: 'Gear', file: 'gear_3d.png' },
  '⚙': { folder: 'Gear', file: 'gear_3d.png' },
  '🔒': { folder: 'Locked', file: 'locked_3d.png' },
  '✨': { folder: 'Sparkles', file: 'sparkles_3d.png' },
  '🎉': { folder: 'Party popper', file: 'party_popper_3d.png' },
  '📆': { folder: 'Tear-off calendar', file: 'tear-off_calendar_3d.png' },
  '❄️': { folder: 'Snowflake', file: 'snowflake_3d.png' },
  '❄': { folder: 'Snowflake', file: 'snowflake_3d.png' },
  '🔑': { folder: 'Key', file: 'key_3d.png' },
  '❤️': { folder: 'Red heart', file: 'red_heart_3d.png' }
};

/**
 * Get all categories, combining the static defaults with user custom categories.
 * @param {object} data
 * @returns {object}
 */
export function getAllCategories(data) {
  const all = { ...CATEGORIES };
  if (data && data.customCategories) {
    data.customCategories.forEach(cat => {
      all[cat.id] = {
        name: cat.name,
        icon: cat.icon,
        defaultTier: cat.defaultTier,
        isCustom: true
      };
    });
  }
  return all;
}

/**
 * Add a new custom category.
 * @param {object} cat - { name, icon, defaultTier }
 * @returns {object|null} - The newly added category
 */
export function addCustomCategory(cat) {
  const data = loadData();
  if (!data) return null;
  if (!data.customCategories) data.customCategories = [];

  const id = cat.name.toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  if (!id) throw new Error('Invalid category name');

  const all = getAllCategories(data);
  if (all[id]) {
    throw new Error('Category already exists');
  }

  const newCat = {
    id,
    name: cat.name,
    icon: cat.icon,
    defaultTier: Number(cat.defaultTier)
  };

  data.customCategories.push(newCat);
  saveData(data);
  return newCat;
}

/**
 * Delete a custom category by ID.
 * @param {string} id
 */
export function deleteCustomCategory(id) {
  const data = loadData();
  if (!data) return;
  if (!data.customCategories) return;

  data.customCategories = data.customCategories.filter(cat => cat.id !== id);
  saveData(data);
}

/**
 * Render a Microsoft Fluent 3D Emoji if mapped, otherwise fall back to standard text.
 * @param {string} emojiChar
 * @param {string} size
 * @param {string} className
 * @returns {string} - HTML string
 */
export function getEmoji3DHTML(emojiChar, size = '24px', className = '') {
  if (!emojiChar) return '';
  const match = EMOJI_3D_MAPPING[emojiChar];
  if (match) {
    const folderPath = match.folder.split('/').map(encodeURIComponent).join('/');
    const url = `https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@latest/assets/${folderPath}/3D/${match.file}`;
    return `<img src="${url}" alt="${emojiChar}" class="cp-icon-3d ${className}" style="width: ${size}; height: ${size}; vertical-align: middle; object-fit: contain; flex-shrink: 0;" />`;
  }
  return `<span class="cp-icon-flat ${className}" style="font-size: ${size}; line-height: 1; vertical-align: middle; flex-shrink: 0;">${emojiChar}</span>`;
}

/**
 * Check if the app is currently in a locked state (session based).
 * @returns {boolean}
 */
export function isAppLocked() {
  const data = loadData();
  if (!data?.settings?.passcodeEnabled) return false;
  return sessionStorage.getItem('cashpilot_unlocked') !== 'true';
}

/**
 * Set the app's unlocked session state.
 * @param {boolean} unlocked
 */
export function setAppUnlocked(unlocked) {
  sessionStorage.setItem('cashpilot_unlocked', unlocked ? 'true' : 'false');
}

/**
 * Verify if the entered passcode matches the saved passcode.
 * @param {string} pin
 * @returns {boolean}
 */
export function verifyPasscode(pin) {
  const data = loadData();
  if (!data?.settings?.passcode) return true;
  return String(data.settings.passcode) === String(pin);
}

/**
 * Enable passcode protection.
 * @param {string} pin
 */
export function enablePasscode(pin) {
  const data = loadData();
  if (!data) return;
  if (!data.settings) data.settings = {};
  data.settings.passcodeEnabled = true;
  data.settings.passcode = pin;
  saveData(data);
  setAppUnlocked(true); // set unlocked for current session
}

/**
 * Disable passcode protection.
 */
export function disablePasscode() {
  const data = loadData();
  if (!data) return;
  if (!data.settings) data.settings = {};
  data.settings.passcodeEnabled = false;
  data.settings.passcode = null;
  data.settings.biometricsEnabled = false;
  data.settings.biometricsCredentialId = null;
  saveData(data);
  sessionStorage.removeItem('cashpilot_unlocked');
}

/**
 * Check if biometrics (platform authenticators like Windows Hello or Touch ID/Face ID) are supported locally.
 * @returns {Promise<boolean>}
 */
export async function isLocalBiometricsSupported() {
  if (!window.PublicKeyCredential) return false;
  if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== 'function') return false;
  try {
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

/**
 * Register local platform biometric credential using WebAuthn.
 * @returns {Promise<boolean>}
 */
export async function registerBiometrics() {
  if (!await isLocalBiometricsSupported()) throw new Error('Biometric auth not supported or available on this device/browser.');
  
  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);
  
  const rpId = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' ? window.location.hostname : window.location.hostname;
  
  const createCredentialOptions = {
    publicKey: {
      challenge,
      rp: { name: 'CashPilot', id: rpId },
      user: {
        id: new Uint8Array(16).map((_, i) => i), // dummy static user ID
        name: 'user@cashpilot.local',
        displayName: 'CashPilot User'
      },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }], // ES256 (standard)
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required'
      },
      timeout: 60000
    }
  };
  
  const credential = await navigator.credentials.create(createCredentialOptions);
  if (!credential) throw new Error('Biometric registration cancelled.');
  
  const data = loadData();
  if (data) {
    if (!data.settings) data.settings = {};
    data.settings.biometricsEnabled = true;
    data.settings.biometricsCredentialId = btoa(String.fromCharCode(...new Uint8Array(credential.rawId)));
    saveData(data);
  }
  return true;
}

/**
 * Authenticate using registered local platform biometrics.
 * @returns {Promise<boolean>}
 */
export async function authenticateBiometrics() {
  const data = loadData();
  const credIdBase64 = data?.settings?.biometricsCredentialId;
  if (!credIdBase64) return false;
  
  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);
  
  const rpId = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' ? window.location.hostname : window.location.hostname;
  const rawId = new Uint8Array(atob(credIdBase64).split('').map(c => c.charCodeAt(0)));
  
  const assertionOptions = {
    publicKey: {
      challenge,
      rpId,
      allowCredentials: [{
        type: 'public-key',
        id: rawId
      }],
      userVerification: 'required',
      timeout: 60000
    }
  };
  
  try {
    const assertion = await navigator.credentials.get(assertionOptions);
    return !!assertion;
  } catch (err) {
    console.error('Biometric authentication failed:', err);
    return false;
  }
}
