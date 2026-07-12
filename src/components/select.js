/* ============================================================
   CashPilot — Custom Dropdown Component
   Upgrades standard selects to support premium 3D Fluent Emojis
   ============================================================ */

import { getEmoji3DHTML } from '../utils/storage.js';

// CURATED LIST of emojis we support converting to 3D in option elements
const EMOJI_3D_KEYS = [
  '🏠', '⚡', '🍎', '🚗', '🛡️', '🛡', '💳', '🤝', '👨‍👩‍👧', '🏥', '📱', '🍽️', '🍽', '🎬', '🛍️', '🛍', '🎯', '👶', '🎓', '📦',
  '📈', '🚀', '✈️', '✈', '⭐', '🎁', '💰', '💸', '📊', '🎮', '🍕', '☕', '🚲', '💊', '🐾', '🧸', '💻', '🎵', '🎨', '👟',
  '🛒', '💡', '🍿', '🌴', '💚', '💛', '🟠', '🟡', '🔵', '🌟', '🔥', '🏔️', '🏔', '🏆', '⚙️', '⚙', '🔒', '✨', '🎉', '📆',
  '❄️', '❄', '🔑', '❤️', '🔴' // Added yellow circle '🟡' and others for Tiers
];

/**
 * Parses option text to extract any leading emoji.
 * @param {string} text - E.g. "🏠 Housing" or "🔴 Essentials"
 * @returns {object} - { emoji: string|null, label: string }
 */
function parseOptionText(text) {
  const trimmed = text.trim();
  // Sort keys by length descending to match longer multi-char emojis first (like 👨‍👩‍👧)
  const sortedKeys = [...EMOJI_3D_KEYS].sort((a, b) => b.length - a.length);

  for (const emoji of sortedKeys) {
    if (trimmed.startsWith(emoji)) {
      return {
        emoji,
        label: trimmed.substring(emoji.length).trim()
      };
    }
  }

  // Fallback: check if it starts with any generic emoji or non-ASCII character
  const fallbackRegex = /^([\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF])\s*(.*)$/;
  const match = trimmed.match(fallbackRegex);
  if (match) {
    return {
      emoji: match[1],
      label: match[2].trim()
    };
  }

  return {
    emoji: null,
    label: trimmed
  };
}

/**
 * Initialize all custom select elements inside a container.
 * @param {HTMLElement} container
 */
export function initCustomSelects(container) {
  if (!container) return;

  const selects = container.querySelectorAll('select.cp-select');

  selects.forEach(select => {
    // Avoid double initialization
    if (select.dataset.customInitialized === 'true') {
      // Sync selection if the original select's value changed programmatically
      updateCustomSelectValue(select);
      return;
    }

    select.style.display = 'none';
    select.dataset.customInitialized = 'true';

    // Create wrapper
    const wrapper = document.createElement('div');
    wrapper.className = 'cp-custom-select-wrapper';
    select.parentNode.insertBefore(wrapper, select);
    wrapper.appendChild(select); // Nest the original select inside wrapper for scoping

    // Create trigger button
    const trigger = document.createElement('div');
    trigger.className = 'cp-custom-select-trigger';
    trigger.setAttribute('tabindex', '0');
    trigger.innerHTML = `
      <span class="cp-custom-select-trigger-content"></span>
      <svg class="cp-custom-select-caret" width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="1.5 2 6 6.5 10.5 2"></polyline>
      </svg>
    `;
    wrapper.appendChild(trigger);

    // Create options container
    const optionsContainer = document.createElement('div');
    optionsContainer.className = 'cp-custom-select-options';
    wrapper.appendChild(optionsContainer);

    // Populate options
    updateOptionsList(select, optionsContainer, trigger);

    // Toggle dropdown
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isActive = wrapper.classList.contains('cp-active');
      
      // Close all other dropdowns first
      document.querySelectorAll('.cp-custom-select-wrapper.cp-active').forEach(w => {
        w.classList.remove('cp-active');
      });

      if (!isActive) {
        wrapper.classList.add('cp-active');
      }
    });

    // Keyboard navigation
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        trigger.click();
      }
    });
  });
}

/**
 * Re-populate options and sync currently selected.
 */
function updateOptionsList(select, optionsContainer, trigger) {
  optionsContainer.innerHTML = '';
  const options = select.querySelectorAll('option');

  options.forEach(opt => {
    const parsed = parseOptionText(opt.textContent);
    const optionEl = document.createElement('div');
    optionEl.className = 'cp-custom-select-option';
    if (opt.selected) optionEl.classList.add('cp-selected');
    optionEl.dataset.value = opt.value;

    const emojiHTML = parsed.emoji ? getEmoji3DHTML(parsed.emoji, '20px') : '';
    optionEl.innerHTML = `
      ${emojiHTML}
      <span class="cp-custom-select-option-label">${parsed.label}</span>
    `;

    optionEl.addEventListener('click', (e) => {
      e.stopPropagation();
      select.value = opt.value;
      
      // Sync visual selection state
      optionsContainer.querySelectorAll('.cp-custom-select-option').forEach(el => {
        el.classList.remove('cp-selected');
      });
      optionEl.classList.add('cp-selected');

      // Update trigger visual
      updateTriggerContent(trigger, parsed.emoji, parsed.label);

      // Close dropdown
      const wrapper = select.closest('.cp-custom-select-wrapper');
      if (wrapper) wrapper.classList.remove('cp-active');

      // Dispatch change event to trigger original listeners
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });

    optionsContainer.appendChild(optionEl);
  });

  // Init trigger content
  const selectedOpt = select.querySelector('option:checked') || options[0];
  if (selectedOpt) {
    const parsed = parseOptionText(selectedOpt.textContent);
    updateTriggerContent(trigger, parsed.emoji, parsed.label);
  }
}

/**
 * Update trigger button content.
 */
function updateTriggerContent(trigger, emoji, label) {
  const contentEl = trigger.querySelector('.cp-custom-select-trigger-content');
  if (contentEl) {
    const emojiHTML = emoji ? getEmoji3DHTML(emoji, '20px') : '';
    contentEl.innerHTML = `
      ${emojiHTML}
      <span class="cp-custom-select-trigger-label">${label}</span>
    `;
  }
}

/**
 * Update visual state of custom select to match programmatic value changes on original select.
 */
function updateCustomSelectValue(select) {
  const wrapper = select.closest('.cp-custom-select-wrapper');
  if (!wrapper) return;

  const trigger = wrapper.querySelector('.cp-custom-select-trigger');
  const optionsContainer = wrapper.querySelector('.cp-custom-select-options');
  if (!trigger || !optionsContainer) return;

  const selectedOpt = select.querySelector('option:checked');
  if (selectedOpt) {
    const parsed = parseOptionText(selectedOpt.textContent);
    updateTriggerContent(trigger, parsed.emoji, parsed.label);

    // Sync selected class in dropdown
    optionsContainer.querySelectorAll('.cp-custom-select-option').forEach(el => {
      if (el.dataset.value === select.value) {
        el.classList.add('cp-selected');
      } else {
        el.classList.remove('cp-selected');
      }
    });
  }
}

// Close all custom select dropdowns on outside clicks
document.addEventListener('click', () => {
  document.querySelectorAll('.cp-custom-select-wrapper.cp-active').forEach(wrapper => {
    wrapper.classList.remove('cp-active');
  });
});
