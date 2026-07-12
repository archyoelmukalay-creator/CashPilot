import{s as n,a as l}from"./index-VFrQMHTb.js";function g(p,i){if(document.getElementById("cp-paywall-screen"))return;const e=document.createElement("div");e.id="cp-paywall-screen",e.className="cp-lock-screen cp-paywall-screen cp-animate-fade-in";const d=`https://cashpilot.lemonsqueezy.com/checkout/buy/76643668-2f91-4ed9-a845-c2cf97b6f52c?checkout[custom][user_id]=${p}`;e.innerHTML=`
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
        <a href="${d}" target="_blank" id="cp-paywall-checkout-btn" class="cp-btn cp-btn-primary cp-btn-lg" style="width: 100%; text-decoration: none; justify-content: center;">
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
  `,document.body.appendChild(e);const o=t=>{document.getElementById("cp-paywall-screen")&&t.key==="Escape"&&t.preventDefault()};window.addEventListener("keydown",o);const a=e.querySelector("#cp-paywall-verify-btn");a&&a.addEventListener("click",async()=>{a.disabled=!0,a.textContent="Verifying...",n("Checking payment status...","info");try{const{data:t,error:c}=await l.from("user_subscriptions").select("status").maybeSingle();if(c)throw c;t&&t.status==="active"?(n("Payment verified! Welcome to Pro.","success"),r()):(n("No active subscription found yet. If you just paid, please wait a moment and try again.","warning"),a.disabled=!1,a.textContent="Verify Payment Status")}catch(t){console.error("Verify error:",t),n(t.message||"Status check failed","error"),a.disabled=!1,a.textContent="Verify Payment Status"}});const s=e.querySelector("#cp-paywall-logout-btn");s&&s.addEventListener("click",async()=>{try{await l.auth.signOut(),r()}catch{n("Logout failed","error")}});function r(){window.removeEventListener("keydown",o),e.classList.add("cp-lock-screen--unlocking"),setTimeout(()=>{e.remove(),i&&i()},450)}}export{g as initPaywall};
