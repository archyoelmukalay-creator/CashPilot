/* ============================================================
   CashPilot — Chart.js Wrapper Components
   Donut, bar, and line charts with dark-theme defaults
   ============================================================ */

import Chart from 'chart.js/auto';

// ─── Instance registry (keyed by canvas id) ────────────────
const chartInstances = new Map();

/**
 * Destroy any existing Chart on a canvas before creating a new one.
 * @param {HTMLCanvasElement} canvasEl
 */
function destroyExisting(canvasEl) {
  const id = canvasEl.id || canvasEl;
  if (chartInstances.has(id)) {
    chartInstances.get(id).destroy();
    chartInstances.delete(id);
  }
}

/**
 * Register a newly-created chart instance for future cleanup.
 * @param {HTMLCanvasElement} canvasEl
 * @param {Chart}             instance
 */
function register(canvasEl, instance) {
  const id = canvasEl.id || canvasEl;
  chartInstances.set(id, instance);
}

// ─── Shared palette ────────────────────────────────────────
const TEXT_COLOR  = '#64748b';          /* Slate-500 */
const GRID_COLOR  = 'rgba(0,0,0,0.04)';  /* Very subtle grid */
const FONT_FAMILY = 'Inter, system-ui, sans-serif';

/** Base options merged into every chart. */
const BASE_OPTIONS = {
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: 800, easing: 'easeOutQuart' },
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: '#ffffff',
      titleColor: '#1e293b',
      bodyColor: '#475569',
      borderColor: '#e2e8f0',
      borderWidth: 1,
      cornerRadius: 8,
      padding: 10,
      titleFont: { family: FONT_FAMILY, weight: 600 },
      bodyFont: { family: FONT_FAMILY }
    }
  }
};

// ════════════════════════════════════════════════════════════
//  Donut Chart
// ════════════════════════════════════════════════════════════

/**
 * Create a donut chart with a centre-text total.
 * @param {HTMLCanvasElement} canvasEl
 * @param {{ labels: string[], values: number[], colors: string[] }} data
 * @returns {Chart}
 */
export function createDonutChart(canvasEl, data) {
  destroyExisting(canvasEl);

  const total = data.values.reduce((s, v) => s + v, 0);

  // Centre-text plugin (scoped to this chart)
  const centreTextPlugin = {
    id: 'cpCentreText',
    afterDraw(chart) {
      const { ctx, chartArea: { left, right, top, bottom } } = chart;
      const cx = (left + right) / 2;
      const cy = (top + bottom) / 2;

      ctx.save();
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';

      // Primary number
      ctx.font      = `600 22px ${FONT_FAMILY}`;
      ctx.fillStyle = '#1e293b';
      ctx.fillText(total.toLocaleString('en-US', { maximumFractionDigits: 0 }), cx, cy - 8);

      // Sub-label
      ctx.font      = `400 12px ${FONT_FAMILY}`;
      ctx.fillStyle = TEXT_COLOR;
      ctx.fillText('Total', cx, cy + 14);

      ctx.restore();
    }
  };

  const instance = new Chart(canvasEl, {
    type: 'doughnut',
    data: {
      labels: data.labels,
      datasets: [{
        data: data.values,
        backgroundColor: data.colors,
        borderWidth: 0,
        hoverBorderWidth: 2,
        hoverBorderColor: '#fff',
        hoverOffset: 6
      }]
    },
    options: {
      ...BASE_OPTIONS,
      cutout: '70%',
      plugins: {
        ...BASE_OPTIONS.plugins
      }
    },
    plugins: [centreTextPlugin]
  });

  register(canvasEl, instance);
  return instance;
}

// ════════════════════════════════════════════════════════════
//  Bar Chart
// ════════════════════════════════════════════════════════════

/**
 * Create a grouped / stacked bar chart.
 * @param {HTMLCanvasElement} canvasEl
 * @param {{ labels: string[], datasets: { label: string, values: number[], color: string }[] }} data
 * @returns {Chart}
 */
export function createBarChart(canvasEl, data) {
  destroyExisting(canvasEl);

  const ctx = canvasEl.getContext('2d');

  const datasets = data.datasets.map(ds => {
    let backgroundColors = ds.color;
    
    if (Array.isArray(ds.color)) {
      backgroundColors = ds.color.map(color => {
        const gradient = ctx.createLinearGradient(0, 0, 0, canvasEl.clientHeight || 200);
        gradient.addColorStop(0, color);
        gradient.addColorStop(1, hexToRGBA(color, 0.25));
        return gradient;
      });
    } else if (typeof ds.color === 'string') {
      const gradient = ctx.createLinearGradient(0, 0, 0, canvasEl.clientHeight || 200);
      gradient.addColorStop(0, ds.color);
      gradient.addColorStop(1, hexToRGBA(ds.color, 0.25));
      backgroundColors = gradient;
    }

    return {
      label: ds.label,
      data: ds.values,
      backgroundColor: backgroundColors,
      borderRadius: 6,
      borderSkipped: false,
      maxBarThickness: 40,
      borderWidth: 0
    };
  });

  const instance = new Chart(canvasEl, {
    type: 'bar',
    data: { labels: data.labels, datasets },
    options: {
      ...BASE_OPTIONS,
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: TEXT_COLOR, font: { family: FONT_FAMILY, size: 11 } },
          border: { display: false }
        },
        y: {
          grid: { color: GRID_COLOR },
          ticks: {
            color: TEXT_COLOR,
            font: { family: FONT_FAMILY, size: 11 },
            callback: value => value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value
          },
          border: { display: false },
          beginAtZero: true
        }
      }
    }
  });

  register(canvasEl, instance);
  return instance;
}

// ════════════════════════════════════════════════════════════
//  Line Chart
// ════════════════════════════════════════════════════════════

/**
 * Create a smooth line chart with gradient fill.
 * @param {HTMLCanvasElement} canvasEl
 * @param {{ labels: string[], datasets: { label: string, values: number[], color: string }[] }} data
 * @returns {Chart}
 */
export function createLineChart(canvasEl, data) {
  destroyExisting(canvasEl);

  const ctx = canvasEl.getContext('2d');

  const datasets = data.datasets.map(ds => {
    // Build gradient fill (color → transparent)
    const gradient = ctx.createLinearGradient(0, 0, 0, canvasEl.parentElement?.clientHeight || 300);
    gradient.addColorStop(0, hexToRGBA(ds.color, 0.25));
    gradient.addColorStop(1, hexToRGBA(ds.color, 0));

    return {
      label: ds.label,
      data: ds.values,
      borderColor: ds.color,
      backgroundColor: gradient,
      borderWidth: 2.5,
      tension: 0.4,
      fill: true,
      pointRadius: 0,
      pointHoverRadius: 6,
      pointHoverBackgroundColor: '#ffffff',
      pointHoverBorderColor: ds.color,
      pointHoverBorderWidth: 3
    };
  });

  const instance = new Chart(canvasEl, {
    type: 'line',
    data: { labels: data.labels, datasets },
    options: {
      ...BASE_OPTIONS,
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: TEXT_COLOR, font: { family: FONT_FAMILY, size: 11 } },
          border: { display: false }
        },
        y: {
          grid: { color: GRID_COLOR },
          ticks: {
            color: TEXT_COLOR,
            font: { family: FONT_FAMILY, size: 11 },
            callback: value => value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value
          },
          border: { display: false },
          beginAtZero: true
        }
      }
    }
  });

  register(canvasEl, instance);
  return instance;
}

// ─── Helper ────────────────────────────────────────────────

/**
 * Convert a hex colour to rgba string.
 * @param {string} hex
 * @param {number} alpha
 * @returns {string}
 */
function hexToRGBA(hex, alpha = 1) {
  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
