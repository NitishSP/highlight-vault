/* ============================================================
   HighlightVault — Popup Script
   Manages the popup UI. All storage/API logic is preserved;
   only the visual layer (DOM IDs, icons, class names) has been
   updated to match the redesigned interface.
   ============================================================ */
(function () {
  "use strict";

  // ── SVG Icon Set ──────────────────────────────────────────
  const ICONS = {
    bookmark: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
    trash:    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>`,
    sparkle:  `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.88 5.76a1 1 0 0 0 .95.69H21l-4.94 3.58a1 1 0 0 0-.36 1.12L17.56 20 12 16.2 6.44 20l1.86-5.85a1 1 0 0 0-.36-1.12L3 9.45h6.17a1 1 0 0 0 .95-.69z"/></svg>`,
    copy:     `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    close:    `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    settings: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    link:     `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
    check:    `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    empty:    `<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
  };

  // ── DOM References ────────────────────────────────────────
  const countBadge         = document.getElementById("countBadge");
  const settingsBtn        = document.getElementById("settingsBtn");
  const summarizeBtn       = document.getElementById("summarizeBtn");
  const summarizeBtnIcon   = summarizeBtn.querySelector(".btn-icon");
  const summarizeBtnLabel  = summarizeBtn.querySelector(".btn-label");
  const apiKeySection      = document.getElementById("apiKeySection");
  const apiKeyInput        = document.getElementById("apiKeyInput");
  const saveKeyBtn         = document.getElementById("saveKeyBtn");
  const summaryBox         = document.getElementById("summaryBox");
  const summaryContent     = document.getElementById("summaryContent");
  const closeSummary       = document.getElementById("closeSummary");
  const highlightsList     = document.getElementById("highlightsList");
  const emptyState         = document.getElementById("emptyState");

  // ── Inject static icons ───────────────────────────────────
  document.getElementById("brandIcon").innerHTML  = ICONS.bookmark;
  settingsBtn.innerHTML                           = ICONS.settings;
  summarizeBtnIcon.innerHTML                      = ICONS.sparkle;
  closeSummary.innerHTML                          = ICONS.close;
  document.getElementById("emptyIcon").innerHTML  = ICONS.empty;

  // ── State ─────────────────────────────────────────────────
  let highlights = [];

  // ── Init: Load highlights fresh on every popup open ───────
  loadHighlights();

  // ── Storage helpers (promise-based) ───────────────────────
  function storageGet(keys) {
    return new Promise((resolve) => {
      chrome.storage.local.get(keys, resolve);
    });
  }

  function storageSet(data) {
    return new Promise((resolve) => {
      chrome.storage.local.set(data, resolve);
    });
  }

  // ── Load and render highlights ────────────────────────────
  async function loadHighlights() {
    const result = await storageGet({ highlights: [] });
    highlights = result.highlights || [];
    render();
  }

  // ── Render highlight cards ────────────────────────────────
  function render() {
    highlightsList.innerHTML = "";
    countBadge.textContent = highlights.length;

    if (highlights.length === 0) {
      emptyState.classList.remove("hidden");
      summarizeBtn.disabled = true;
      return;
    }

    emptyState.classList.add("hidden");
    summarizeBtn.disabled = false;

    highlights.forEach((h, i) => {
      const card = createCard(h, i);
      highlightsList.appendChild(card);
    });
  }

  // ── Build a single highlight card ────────────────────────
  function createCard(h, index) {
    const card = document.createElement("div");
    card.className = "highlight-card";
    card.style.animationDelay = (index * 40) + "ms";
    card.dataset.id = h.id;

    // Extract a clean domain from the URL
    let domain = "";
    try {
      domain = new URL(h.url).hostname.replace(/^www\./, "");
    } catch {
      domain = h.url;
    }

    const relTime = relativeTime(h.timestamp);

    card.innerHTML = `
      <div class="card-accent-bar" style="background:${h.color}"></div>
      <div class="card-text">${escapeHtml(h.text)}</div>
      <div class="card-meta">
        <div class="card-source">
          ${ICONS.link}
          <span>${escapeHtml(domain)}</span>
          <span class="meta-dot">·</span>
          <span>${relTime}</span>
        </div>
        <div class="card-actions">
          <button class="card-action-btn copy-btn" title="Copy text" aria-label="Copy">${ICONS.copy}</button>
          <button class="card-action-btn delete-btn" title="Delete" aria-label="Delete">${ICONS.trash}</button>
        </div>
      </div>
    `;

    // Copy button — inline check icon feedback, no toast
    const copyBtn = card.querySelector(".copy-btn");
    copyBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      await copyToClipboard(h.text, copyBtn);
    });

    // Delete button
    const deleteBtn = card.querySelector(".delete-btn");
    deleteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      deleteHighlight(h.id, card);
    });

    return card;
  }

  // ── Delete a highlight with exit animation ────────────────
  async function deleteHighlight(id, cardEl) {
    cardEl.classList.add("removing");
    await new Promise((r) => setTimeout(r, 220));
    highlights = highlights.filter((h) => h.id !== id);
    await storageSet({ highlights });
    render();
  }

  // ── Clear All (settings button) ───────────────────────────
  settingsBtn.addEventListener("click", async () => {
    if (highlights.length === 0) return;

    const confirmed = confirm(
      "Are you sure you want to delete ALL highlights? This cannot be undone."
    );
    if (!confirmed) return;

    highlights = [];
    await storageSet({ highlights: [] });
    summaryBox.classList.add("hidden");
    render();
  });

  // ── Close summary panel ───────────────────────────────────
  closeSummary.addEventListener("click", () => {
    summaryBox.classList.add("hidden");
  });

  // ── Copy to clipboard — swap icon inline, no toast ────────
  async function copyToClipboard(text, btn) {
    try {
      await navigator.clipboard.writeText(text);
      // Temporarily show check icon in success color
      btn.innerHTML = ICONS.check;
      btn.style.color = "var(--success)";
      btn.style.background = "var(--success-light)";
      setTimeout(() => {
        btn.innerHTML = ICONS.copy;
        btn.style.color = "";
        btn.style.background = "";
      }, 1500);
    } catch {
      // Fail silently
    }
  }

  // ── AI Summarize ──────────────────────────────────────────
  summarizeBtn.addEventListener("click", async () => {
    if (highlights.length === 0) return;

    // Check for stored API key
    const result = await storageGet({ openai_api_key: "" });
    const apiKey = result.openai_api_key;

    if (!apiKey) {
      apiKeySection.classList.remove("hidden");
      apiKeyInput.focus();
      return;
    }

    await performSummary(apiKey);
  });

  // Save API key then immediately summarize
  saveKeyBtn.addEventListener("click", async () => {
    const key = apiKeyInput.value.trim();
    if (!key) {
      apiKeyInput.focus();
      return;
    }

    await storageSet({ openai_api_key: key });
    apiKeySection.classList.add("hidden");

    // Now perform the summary
    if (highlights.length > 0) {
      await performSummary(key);
    }
  });

  // Allow Enter key in the API key field
  apiKeyInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      saveKeyBtn.click();
    }
  });

  // ── Call OpenAI API for summary ───────────────────────────
  async function performSummary(apiKey) {
    // Enter loading state
    summarizeBtnLabel.textContent = "Summarizing…";
    summarizeBtn.classList.add("loading");
    summarizeBtn.disabled = true;
    summaryBox.classList.add("hidden");
    summaryContent.classList.remove("error");

    const promptText =
      `Summarize the following highlights in 3-4 concise bullet points:\n\n` +
      highlights.map((h) => h.text).join("\n---\n");

    try {
      const response = await fetch(
        "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: "gpt-3.5-turbo",
            messages: [{ role: "user", content: promptText }],
            max_tokens: 300,
            temperature: 0.5,
          }),
        }
      );

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        const errMsg =
          errData?.error?.message || `API error (${response.status})`;
        throw new Error(errMsg);
      }

      const data = await response.json();
      const summary =
        data.choices?.[0]?.message?.content?.trim() || "No summary returned.";

      summaryContent.textContent = summary;
      summaryContent.classList.remove("error");
      summaryBox.classList.remove("hidden");
    } catch (err) {
      summaryContent.textContent = `Error: ${err.message}`;
      summaryContent.classList.add("error");
      summaryBox.classList.remove("hidden");
    } finally {
      // Reset button to default state
      summarizeBtnLabel.textContent = "Summarize All Highlights";
      summarizeBtnIcon.innerHTML = ICONS.sparkle;
      summarizeBtn.classList.remove("loading");
      summarizeBtn.disabled = false;
    }
  }

  // ── Relative Time Helper ──────────────────────────────────
  function relativeTime(isoString) {
    const now  = new Date();
    const then = new Date(isoString);
    const diffMs  = now - then;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHr  = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHr / 24);

    if (diffSec < 60)  return "just now";
    if (diffMin < 60)  return `${diffMin} min${diffMin !== 1 ? "s" : ""} ago`;
    if (diffHr  < 24)  return `${diffHr} hour${diffHr !== 1 ? "s" : ""} ago`;
    if (diffDay === 1) return "yesterday";
    if (diffDay < 7)   return `${diffDay} days ago`;

    // Fallback: formatted date
    const months = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];
    return `${months[then.getMonth()]} ${then.getDate()}`;
  }

  // ── HTML Escape (prevent XSS) ─────────────────────────────
  function escapeHtml(str) {
    const div = document.createElement("div");
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }
})();


  // ── State ─────────────────────────────────────────────────
  let highlights = [];

  // ── Init: Load highlights on popup open ───────────────────
  loadHighlights();

  // ── Storage helper (promise-based) ────────────────────────
  function storageGet(keys) {
    return new Promise((resolve) => {
      chrome.storage.local.get(keys, resolve);
    });
  }

  function storageSet(data) {
    return new Promise((resolve) => {
      chrome.storage.local.set(data, resolve);
    });
  }

  // ── Load and render highlights ────────────────────────────
  async function loadHighlights() {
    const result = await storageGet({ highlights: [] });
    highlights = result.highlights || [];
    render();
  }

  // ── Render the highlight cards list ───────────────────────
  function render() {
    highlightList.innerHTML = "";
    countBadge.textContent = highlights.length;

    if (highlights.length === 0) {
      emptyState.style.display = "flex";
      highlightList.style.display = "none";
      summarizeBtn.disabled = true;
      return;
    }

    emptyState.style.display = "none";
    highlightList.style.display = "flex";
    summarizeBtn.disabled = false;

    highlights.forEach((h, i) => {
      const card = createCard(h, i);
      highlightList.appendChild(card);
    });
  }

  // ── Create a single highlight card element ────────────────
  function createCard(h, index) {
    const card = document.createElement("div");
    card.className = "hv-card";
    card.style.setProperty("--card-color", h.color);
    card.style.animationDelay = index * 60 + "ms";
    card.dataset.id = h.id;

    // Extract domain from URL
    let domain = "";
    try {
      domain = new URL(h.url).hostname.replace(/^www\./, "");
    } catch {
      domain = h.url;
    }

    const relTime = relativeTime(h.timestamp);

    card.innerHTML = `
      <div class="hv-card-text">${escapeHtml(h.text)}</div>
      <div class="hv-card-meta">
        <span class="hv-card-source">
          <span>${escapeHtml(domain)}</span>
          <span class="hv-card-dot">•</span>
          <span>${relTime}</span>
        </span>
        <button class="hv-card-delete" aria-label="Delete highlight" title="Delete">🗑️</button>
      </div>
    `;

    // Click card → copy text to clipboard
    card.addEventListener("click", (e) => {
      if (e.target.closest(".hv-card-delete")) return;
      copyToClipboard(h.text);
    });

    // Delete button
    const deleteBtn = card.querySelector(".hv-card-delete");
    deleteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      deleteHighlight(h.id, card);
    });

    return card;
  }

  // ── Delete a highlight ────────────────────────────────────
  async function deleteHighlight(id, cardEl) {
    // Animate out
    cardEl.classList.add("hv-removing");

    await new Promise((r) => setTimeout(r, 250));

    highlights = highlights.filter((h) => h.id !== id);
    await storageSet({ highlights });
    render();
  }

  // ── Clear All (via settings button) ───────────────────────
  settingsBtn.addEventListener("click", async () => {
    if (highlights.length === 0) {
      showToast("No highlights to clear");
      return;
    }

    const confirmed = confirm(
      "Are you sure you want to delete ALL highlights? This cannot be undone."
    );
    if (!confirmed) return;

    highlights = [];
    await storageSet({ highlights: [] });
    // Also clear any summary
    summaryResult.style.display = "none";
    summaryResult.textContent = "";
    render();
    showToast("All highlights cleared");
  });

  // ── Copy to clipboard + toast ─────────────────────────────
  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      showToast("Copied!");
    } catch {
      showToast("Failed to copy");
    }
  }

  // ── Toast notification ────────────────────────────────────
  let toastTimer = null;
  function showToast(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add("hv-toast-visible");
    toastTimer = setTimeout(() => {
      toast.classList.remove("hv-toast-visible");
    }, 1800);
  }

  // ── AI Summarize ──────────────────────────────────────────
  summarizeBtn.addEventListener("click", async () => {
    if (highlights.length === 0) return;

    // Check for API key
    const result = await storageGet({ openai_api_key: "" });
    const apiKey = result.openai_api_key;

    if (!apiKey) {
      apiKeyBox.style.display = "block";
      apiKeyInput.focus();
      return;
    }

    await performSummary(apiKey);
  });

  // Save API key handler
  apiKeySave.addEventListener("click", async () => {
    const key = apiKeyInput.value.trim();
    if (!key) {
      apiKeyInput.focus();
      return;
    }

    await storageSet({ openai_api_key: key });
    apiKeyBox.style.display = "none";
    showToast("API key saved");

    // Now perform the summary
    if (highlights.length > 0) {
      await performSummary(key);
    }
  });

  // Allow Enter key to save API key
  apiKeyInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      apiKeySave.click();
    }
  });

  // ── Call OpenAI API for summary ───────────────────────────
  async function performSummary(apiKey) {
    // Show loading state
    summarizeLabel.textContent = "Summarizing…";
    spinner.style.display = "inline-block";
    summarizeBtn.disabled = true;
    summaryResult.style.display = "none";
    summaryResult.classList.remove("hv-error");

    const promptText = `Summarize the following highlights in 3-4 concise bullet points:\n\n${highlights
      .map((h) => h.text)
      .join("\n---\n")}`;

    try {
      const response = await fetch(
        "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: "gpt-3.5-turbo",
            messages: [{ role: "user", content: promptText }],
            max_tokens: 300,
            temperature: 0.5,
          }),
        }
      );

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        const errMsg =
          errData?.error?.message || `API error (${response.status})`;
        throw new Error(errMsg);
      }

      const data = await response.json();
      const summary =
        data.choices?.[0]?.message?.content?.trim() || "No summary returned.";

      summaryResult.textContent = summary;
      summaryResult.classList.remove("hv-error");
      summaryResult.style.display = "block";
    } catch (err) {
      summaryResult.textContent = `Error: ${err.message}`;
      summaryResult.classList.add("hv-error");
      summaryResult.style.display = "block";
    } finally {
      // Reset button
      summarizeLabel.textContent = "✨ Summarize All";
      spinner.style.display = "none";
      summarizeBtn.disabled = false;
    }
  }

  // ── Relative Time Helper ──────────────────────────────────
  function relativeTime(isoString) {
    const now = new Date();
    const then = new Date(isoString);
    const diffMs = now - then;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHr = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHr / 24);

    if (diffSec < 60) return "just now";
    if (diffMin < 60) return `${diffMin} min${diffMin !== 1 ? "s" : ""} ago`;
    if (diffHr < 24) return `${diffHr} hour${diffHr !== 1 ? "s" : ""} ago`;
    if (diffDay === 1) return "yesterday";
    if (diffDay < 7) return `${diffDay} days ago`;

    // Fallback: formatted date
    const months = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];
    return `${months[then.getMonth()]} ${then.getDate()}`;
  }

  // ── HTML Escape (prevent XSS) ────────────────────────────
  function escapeHtml(str) {
    const div = document.createElement("div");
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }
})();
