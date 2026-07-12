/* ============================================================
   CashPilot — Confetti Celebration Effect
   Pure CSS/JS particle burst — no external library
   ============================================================ */

/** Palette: tier colours + gold + silver */
const COLORS = [
  '#e8596e', // Tier 1 coral
  '#e8913a', // Tier 2 amber
  '#2ec4a0', // Tier 3 teal
  '#5b8def', // Tier 4 blue
  '#7c5ce7', // Accent purple
  '#ffd700', // Gold
  '#f0f0f0'  // Silver
];

const SHAPES = ['circle', 'square'];

/**
 * Launch a full-screen confetti burst from center-top.
 * @param {number} [duration=3000] - How long (ms) the effect lasts before cleanup
 */
export function launchConfetti(duration = 3000) {
  const count = randomInt(50, 80);
  const container = createContainer();
  document.body.appendChild(container);

  for (let i = 0; i < count; i++) {
    const particle = createParticle({
      originX: window.innerWidth / 2,
      originY: 0,
      spreadX: window.innerWidth * 0.6,
      spreadY: window.innerHeight * 0.85,
      duration
    });
    container.appendChild(particle);
  }

  // Cleanup
  setTimeout(() => container.remove(), duration + 200);
}

/**
 * Launch a smaller celebration burst near a specific element.
 * @param {HTMLElement} element - The DOM element to burst from
 */
export function launchMiniCelebration(element) {
  if (!element) return;

  const rect     = element.getBoundingClientRect();
  const originX  = rect.left + rect.width / 2;
  const originY  = rect.top + rect.height / 2;
  const duration = 2000;
  const count    = randomInt(18, 30);

  const container = createContainer();
  document.body.appendChild(container);

  for (let i = 0; i < count; i++) {
    const particle = createParticle({
      originX,
      originY,
      spreadX: 120,
      spreadY: 100,
      duration,
      sizeMin: 4,
      sizeMax: 8
    });
    container.appendChild(particle);
  }

  setTimeout(() => container.remove(), duration + 200);
}

// ─── Internal helpers ──────────────────────────────────────

/**
 * Create the absolutely-positioned overlay container for particles.
 */
function createContainer() {
  const el = document.createElement('div');
  el.className = 'cp-confetti-container';
  Object.assign(el.style, {
    position: 'fixed',
    inset: '0',
    pointerEvents: 'none',
    zIndex: '99999',
    overflow: 'hidden'
  });
  return el;
}

/**
 * Create a single confetti particle with CSS animation.
 */
function createParticle({ originX, originY, spreadX, spreadY, duration, sizeMin = 6, sizeMax = 12 }) {
  const el    = document.createElement('div');
  const size  = randomInt(sizeMin, sizeMax);
  const color = COLORS[randomInt(0, COLORS.length - 1)];
  const shape = SHAPES[randomInt(0, SHAPES.length - 1)];

  // Random trajectory
  const angle    = randomFloat(-Math.PI / 2 - 1, -Math.PI / 2 + 1); // mostly upward-ish burst
  const velocity = randomFloat(0.4, 1);
  const dx       = Math.cos(angle) * spreadX * velocity;
  const dy       = Math.abs(Math.sin(angle)) * spreadY * velocity + spreadY * 0.3; // gravity pull
  const wobbleAmp = randomFloat(20, 60);
  const rotEnd   = randomInt(180, 720) * (Math.random() > 0.5 ? 1 : -1);
  const delay    = randomInt(0, 200);

  Object.assign(el.style, {
    position: 'absolute',
    left: `${originX}px`,
    top: `${originY}px`,
    width: `${size}px`,
    height: `${size}px`,
    backgroundColor: color,
    borderRadius: shape === 'circle' ? '50%' : '2px',
    opacity: '1',
    pointerEvents: 'none',
    willChange: 'transform, opacity'
  });

  // Use Web Animations API for performant, 60 fps animation
  const keyframes = buildKeyframes(dx, dy, wobbleAmp, rotEnd);
  el.animate(keyframes, {
    duration: duration - delay,
    delay,
    easing: 'cubic-bezier(.15,.6,.35,1)',
    fill: 'forwards'
  });

  return el;
}

/**
 * Build keyframes array for a particle trajectory.
 */
function buildKeyframes(dx, dy, wobbleAmp, rotEnd) {
  const steps = 10;
  const keyframes = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // Gravity-like vertical curve (quadratic ease)
    const y = dy * t * t;
    // Linear horizontal + sinusoidal wobble
    const x = dx * t + Math.sin(t * Math.PI * 2) * wobbleAmp * (1 - t);
    const rot = rotEnd * t;
    const opacity = t < 0.7 ? 1 : 1 - ((t - 0.7) / 0.3); // fade in last 30%

    keyframes.push({
      transform: `translate(${x}px, ${y}px) rotate(${rot}deg)`,
      opacity: Math.max(0, opacity)
    });
  }

  return keyframes;
}

// ─── Math helpers ──────────────────────────────────────────

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min, max) {
  return Math.random() * (max - min) + min;
}
