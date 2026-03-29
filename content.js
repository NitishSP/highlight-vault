/* ============================================================
   HighlightVault — Content Script
   Detects text selection on any webpage, shows a floating
   "Save Highlight" bubble, and saves highlights to
   chrome.storage.local.
   ============================================================ */
(function () {
  // Guard against duplicate injection
  if (window.__highlightVaultInjected) return;
  window.__highlightVaultInjected = true;

  // ── Constants ─────────────────────────────────────────────
  const HIGHLIGHT_COLORS = [
    "#FFD700",
    "#90EE90",
    "#87CEEB",
    "#FFB6C1",
    "#DDA0DD",
  ];

  // ── Shadow DOM host for bubble isolation ──────────────────
  let hostEl = null;
  let shadowRoot = null;
  let bubbleEl = null;

  function ensureHost() {
    if (hostEl && document.body.contains(hostEl)) return;
    hostEl = document.createElement("div");
    hostEl.id = "highlightvault-bubble-host";
    document.body.appendChild(hostEl);
    shadowRoot = hostEl.attachShadow({ mode: "closed" });
  }

  // ── Bubble styles (injected into shadow root) ─────────────
  const BUBBLE_CSS = `
    .hv-bubble {
      position: fixed;
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 7px 14px;
      background: #1e1e24;
      color: #f0f0f5;
      border: 1px solid #35354a;
      border-radius: 999px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 13px;
      line-height: 1;
      cursor: pointer;
      user-select: none;
      pointer-events: auto;
      box-shadow: 0 4px 20px rgba(0,0,0,0.45);
      opacity: 0;
      transform: translateY(6px);
      animation: hv-fadeIn 0.18s ease forwards;
      white-space: nowrap;
      z-index: 999999;
    }
    @keyframes hv-fadeIn {
      to { opacity: 1; transform: translateY(0); }
    }
    .hv-bubble:hover {
      background: #28283a;
    }
    .hv-bubble .hv-save-label {
      pointer-events: auto;
    }
    .hv-bubble .hv-close {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: transparent;
      border: none;
      color: #7a7a8a;
      font-size: 14px;
      cursor: pointer;
      padding: 0;
      line-height: 1;
      pointer-events: auto;
      transition: color 0.15s, background 0.15s;
    }
    .hv-bubble .hv-close:hover {
      color: #f0f0f5;
      background: rgba(255,255,255,0.08);
    }
    .hv-saved {
      color: #90EE90;
    }
  `;

  // ── Create / show bubble near selection ───────────────────
  function showBubble(x, y, selectedText) {
    ensureHost();
    removeBubble();

    // Inject styles once
    const style = document.createElement("style");
    style.textContent = BUBBLE_CSS;
    shadowRoot.appendChild(style);

    bubbleEl = document.createElement("div");
    bubbleEl.className = "hv-bubble";
    bubbleEl.innerHTML = `
      <span class="hv-save-label">💾 Save Highlight</span>
      <button class="hv-close" aria-label="Close">✕</button>
    `;

    shadowRoot.appendChild(bubbleEl);

    // Position: place below and to the right of the selection end
    const bubbleRect = bubbleEl.getBoundingClientRect();
    let left = x;
    let top = y + 10;

    // Keep within viewport
    if (left + 180 > window.innerWidth) left = window.innerWidth - 190;
    if (left < 5) left = 5;
    if (top + 40 > window.innerHeight) top = y - 40;

    bubbleEl.style.left = left + "px";
    bubbleEl.style.top = top + "px";

    // ── Save click handler ──────────────────────────────────
    const saveLabel = bubbleEl.querySelector(".hv-save-label");
    saveLabel.addEventListener("click", (e) => {
      e.stopPropagation();
      saveHighlight(selectedText);
    });

    // ── Close button handler ────────────────────────────────
    const closeBtn = bubbleEl.querySelector(".hv-close");
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      removeBubble();
    });
  }

  function removeBubble() {
    if (shadowRoot) {
      shadowRoot.innerHTML = "";
    }
    bubbleEl = null;
  }

  // ── Save a highlight to chrome.storage.local ──────────────
  function saveHighlight(text) {
    const highlight = {
      id: Date.now().toString(),
      text: text,
      url: window.location.href,
      title: document.title,
      timestamp: new Date().toISOString(),
      color: HIGHLIGHT_COLORS[Math.floor(Math.random() * HIGHLIGHT_COLORS.length)],
    };

    chrome.storage.local.get({ highlights: [] }, (result) => {
      const highlights = result.highlights;
      highlights.unshift(highlight);
      chrome.storage.local.set({ highlights }, () => {
        showSavedConfirmation();
      });
    });
  }

  // ── Brief "Saved!" confirmation in the bubble ─────────────
  function showSavedConfirmation() {
    if (!bubbleEl) return;
    const label = bubbleEl.querySelector(".hv-save-label");
    if (label) {
      label.textContent = "✅ Saved!";
      label.classList.add("hv-saved");
    }
    const closeBtn = bubbleEl.querySelector(".hv-close");
    if (closeBtn) closeBtn.style.display = "none";

    setTimeout(() => {
      removeBubble();
    }, 1200);
  }

  // ── Listen for text selection ─────────────────────────────
  document.addEventListener("mouseup", (e) => {
    // Small delay to let the selection finalize
    setTimeout(() => {
      const selection = window.getSelection();
      const selectedText = selection ? selection.toString().trim() : "";

      if (!selectedText) return;

      // Don't show bubble if the click was inside our own bubble
      if (hostEl && hostEl.contains(e.target)) return;

      // Get position from the selection range
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();

      showBubble(rect.right, rect.bottom, selectedText);
    }, 10);
  });

  // ── Dismiss bubble on outside click ───────────────────────
  document.addEventListener("mousedown", (e) => {
    if (!bubbleEl) return;
    // Check if the click is inside the shadow host
    if (hostEl && hostEl.contains(e.target)) return;
    // If clicking outside, check if there's a new selection starting
    // removeBubble will be called; a new one may appear on mouseup
    removeBubble();
  });
})();
