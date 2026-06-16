// Background service worker for extension lifecycle events
chrome.runtime.onInstalled.addListener(() => {
  console.log('CodeStats Analytical Engine Initialized.');
});