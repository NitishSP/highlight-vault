/* ============================================================
   HighlightVault — Background Service Worker
   Handles extension install event and any future background tasks.
   ============================================================ */

// Initialize storage with empty highlights array on first install
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.storage.local.set({ highlights: [] });
  }
});
