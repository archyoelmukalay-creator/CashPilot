/* ============================================================
   CashPilot — Leaky Bucket Component
   A 3D visual representing the Kakeibo "Bucket with 100 Holes"
   ============================================================ */

import { formatCurrency } from '../utils/format.js';
import { getEmoji3DHTML } from '../utils/storage.js';

/**
 * Render a 3D Leaky Bucket visualization.
 * @param {number} totalIncome - Total available money pouring in
 * @param {number} NeedsAmount - Total spent on Needs (Essentials)
 * @param {number} leaksAmount - Total leaks (Wants, Unexpected over limit, or tagged leaks)
 * @param {string} currency - Currency code
 * @returns {string} HTML string for the bucket component
 */
export function renderLeakyBucket(totalIncome, NeedsAmount, leaksAmount, currency) {
  // Calculate fill percentage (based on Needs vs Income)
  const safeSpend = NeedsAmount;
  let fillPct = totalIncome > 0 ? (safeSpend / totalIncome) * 100 : 0;
  if (fillPct > 100) fillPct = 100;
  
  // Calculate leak intensity (how many holes/water drops to show)
  // Max out at 10 leaks visually.
  const leakIntensity = totalIncome > 0 ? (leaksAmount / totalIncome) * 10 : 0;
  const numLeaks = Math.min(Math.max(Math.floor(leakIntensity), leaksAmount > 0 ? 1 : 0), 10);
  
  let leaksHTML = '';
  for (let i = 0; i < numLeaks; i++) {
    const leftPos = 20 + Math.random() * 60; // 20% to 80% left
    const delay = Math.random() * 2;
    const duration = 1 + Math.random();
    leaksHTML += `<div class="cp-bucket-drop" style="left: ${leftPos}%; animation-delay: ${delay}s; animation-duration: ${duration}s;"></div>`;
  }

  // If there are leaks, the bucket color might flash or look stressed
  const bucketStateClass = leaksAmount > 0 ? 'cp-bucket--leaking' : 'cp-bucket--safe';

  return `
    <div class="cp-bucket-container">
      <!-- CSS Styles injected locally for the bucket -->
      <style>
        .cp-bucket-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: var(--space-6);
          position: relative;
          background: var(--bg-glass);
          border: 1px solid var(--border-subtle);
          border-radius: var(--radius-lg);
          overflow: hidden;
        }
        
        .cp-bucket-rain {
          position: absolute;
          top: -20px;
          left: 50%;
          transform: translateX(-50%);
          width: 60%;
          height: 100px;
          pointer-events: none;
          background: linear-gradient(180deg, rgba(46,196,160,0) 0%, rgba(46,196,160,0.3) 100%);
          animation: rain-pour 2s infinite linear;
          z-index: 1;
        }
        
        @keyframes rain-pour {
          0% { transform: translate(-50%, -20px) scaleY(0.8); opacity: 0; }
          50% { opacity: 1; }
          100% { transform: translate(-50%, 40px) scaleY(1.2); opacity: 0; }
        }

        .cp-bucket {
          position: relative;
          width: 140px;
          height: 160px;
          margin-top: 40px;
          background: linear-gradient(to right, #4a5568, #2d3748, #1a202c);
          border-radius: 10px 10px 30px 30px;
          box-shadow: inset -10px -10px 20px rgba(0,0,0,0.5), 0 10px 20px rgba(0,0,0,0.3);
          z-index: 2;
        }
        
        .cp-bucket::before {
          content: '';
          position: absolute;
          top: -15px;
          left: 0;
          width: 100%;
          height: 30px;
          background: #718096;
          border-radius: 50%;
          box-shadow: inset 0 -5px 10px rgba(0,0,0,0.3);
        }
        
        .cp-bucket-water {
          position: absolute;
          bottom: 10px;
          left: 5px;
          right: 5px;
          background: linear-gradient(to right, #3182ce, #2b6cb0, #2c5282);
          border-radius: 0 0 25px 25px;
          transition: height 1s ease-out;
          box-shadow: inset 0 5px 15px rgba(255,255,255,0.2);
        }
        
        .cp-bucket-water::before {
          content: '';
          position: absolute;
          top: -10px;
          left: 0;
          width: 100%;
          height: 20px;
          background: #4299e1;
          border-radius: 50%;
        }

        .cp-bucket-leaks {
          position: absolute;
          bottom: -50px;
          left: 0;
          width: 100%;
          height: 60px;
          z-index: 0;
          pointer-events: none;
        }
        
        .cp-bucket-drop {
          position: absolute;
          top: 0;
          width: 4px;
          height: 15px;
          background: #e53e3e;
          border-radius: 4px;
          animation: leak-drop linear infinite;
        }
        
        @keyframes leak-drop {
          0% { transform: translateY(0) scaleY(1); opacity: 1; }
          100% { transform: translateY(50px) scaleY(2); opacity: 0; }
        }

        .cp-bucket-stats {
          margin-top: var(--space-8);
          text-align: center;
          z-index: 2;
        }
        
        .cp-bucket-stats h3 {
          margin-bottom: var(--space-2);
          font-family: var(--font-heading);
          color: var(--text-primary);
        }
        
        .cp-leak-amount {
          color: #fc8181;
          font-weight: bold;
          font-size: var(--text-xl);
          text-shadow: 0 0 10px rgba(229,62,62,0.5);
        }
        
        .cp-safe-amount {
          color: #68d391;
          font-weight: bold;
          font-size: var(--text-lg);
        }
      </style>

      <div class="cp-bucket-rain"></div>
      
      <div class="cp-bucket ${bucketStateClass}">
        <div class="cp-bucket-water" style="height: ${fillPct}%;"></div>
        <div class="cp-bucket-leaks">
          ${leaksHTML}
        </div>
      </div>
      
      <div class="cp-bucket-stats">
        <h3>The Leaky Bucket</h3>
        <p class="cp-text-muted">Total Income Rain: <span class="cp-safe-amount">${formatCurrency(totalIncome, currency)}</span></p>
        ${leaksAmount > 0 
          ? `<p class="cp-text-muted">You are losing <span class="cp-leak-amount">${formatCurrency(leaksAmount, currency)}</span> to leaks!</p>` 
          : `<p class="cp-text-muted"><span class="cp-safe-amount">No leaks detected! Solid bucket.</span></p>`
        }
      </div>
    </div>
  `;
}
