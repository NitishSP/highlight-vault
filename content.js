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

  // ── Bubble SVG icons (inline, no external deps) ───────────
  const BUBBLE_ICONS = {
    highlight: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
    close:     `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    check:     `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  };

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
    * { box-sizing: border-box; margin: 0; padding: 0; }

    .hv-bubble {
      position: fixed;
      z-index: 2147483647;
      background: #111827;
      border-radius: 10px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.25), 0 0 0 1px rgba(255,255,255,0.08);
      padding: 0;
      display: flex;
      align-items: stretch;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      animation: hvFadeIn 0.15s cubic-bezier(0.4, 0, 0.2, 1);
      pointer-events: all;
      white-space: nowrap;
    }
    @keyframes hvFadeIn {
      from { opacity: 0; transform: translateY(4px) scale(0.97); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }

    .hv-save-btn {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 9px 14px;
      background: transparent;
      border: none;
      color: #f9fafb;
      font-family: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.15s;
    }
    .hv-save-btn:hover { background: rgba(255,255,255,0.08); }
    .hv-save-btn svg { color: #60a5fa; flex-shrink: 0; }

    .hv-divider {
      width: 1px;
      background: rgba(255,255,255,0.1);
      flex-shrink: 0;
    }

    .hv-close-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 34px;
      border: none;
      background: transparent;
      color: #9ca3af;
      cursor: pointer;
      transition: background 0.15s, color 0.15s;
      flex-shrink: 0;
    }
    .hv-close-btn:hover { background: rgba(255,255,255,0.08); color: #f9fafb; }

    .hv-saved {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 9px 16px;
      color: #34d399;
      font-size: 13px;
      font-weight: 600;
      font-family: inherit;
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
      <button class="hv-save-btn">
        ${BUBBLE_ICONS.highlight}
        Save highlight
      </button>
      <div class="hv-divider"></div>
      <button class="hv-close-btn" aria-label="Close">${BUBBLE_ICONS.close}</button>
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
    const saveBtn = bubbleEl.querySelector(".hv-save-btn");
    saveBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      saveHighlight(selectedText);
    });

    // ── Close button handler ────────────────────────────────
    const closeBtn = bubbleEl.querySelector(".hv-close-btn");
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
    // Replace bubble content with a compact saved state
    bubbleEl.innerHTML = `
      <div class="hv-saved">
        ${BUBBLE_ICONS.check}
        Saved
      </div>
    `;
    // Fade out then remove
    setTimeout(() => {
      bubbleEl.style.opacity = "0";
      bubbleEl.style.transition = "opacity 0.2s";
      setTimeout(removeBubble, 200);
    }, 1000);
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
