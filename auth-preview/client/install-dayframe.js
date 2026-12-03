const standalone = matchMedia('(display-mode: standalone)');
const seenKey = 'dayframe.installSuggestionSeen';
let installPrompt;
let installed = false;
const isInstalled = () => installed || navigator.standalone === true || standalone.matches;

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
});
window.addEventListener('appinstalled', () => {
  installed = true;
  installPrompt = undefined;
});

if ('serviceWorker' in navigator && document.querySelector('link[rel=manifest]')) {
  // Only the planner's offline navigation fallback is handled by the worker.
  void navigator.serviceWorker.register('/dayframe-worker.js').catch(() => {});
}

export function setupDayframeInstall() {
  const settings = document.querySelector('#settings-install');
  const suggestion = document.querySelector('#install-suggestion');
  const dialog = document.querySelector('#install-guide');
  if (!settings || !suggestion || !dialog) return null;

  const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let seen = false;
  try { seen = localStorage.getItem(seenKey) === '1'; } catch { /* Use the in-memory state. */ }
  let pending = false;
  let showOnMyDay = true;
  let timer;

  function showSettings() {
    settings.hidden = isInstalled();
    if (isInstalled()) {
      suggestion.hidden = true;
      if (dialog.open) dialog.close();
    }
  }

  function showSuggestion() {
    if (seen || isInstalled() || !pending || !showOnMyDay) return;
    try { seen = localStorage.getItem(seenKey) === '1'; } catch { /* Use the in-memory state. */ }
    if (seen) return;
    seen = true;
    pending = false;
    try { localStorage.setItem(seenKey, '1'); } catch { /* Use the in-memory state. */ }
    suggestion.hidden = false;
  }

  async function install() {
    const prompt = installPrompt;
    if (prompt && !isInstalled()) {
      installPrompt = undefined;
      try {
        await prompt.prompt();
        const choice = await prompt.userChoice;
        if (choice.outcome === 'accepted') {
          installed = true;
          showSettings();
        }
        return;
      } catch { /* Offer manual instructions if the native prompt is unavailable. */ }
    }
    if (isInstalled() || dialog.open) return;
    dialog.querySelector('[data-install-ios]').hidden = !appleMobile;
    dialog.querySelector('[data-install-browser]').hidden = appleMobile;
    dialog.showModal();
  }

  for (const button of document.querySelectorAll('[data-install-dayframe]')) button.addEventListener('click', install);
  document.querySelector('#dismiss-install-suggestion').addEventListener('click', () => { suggestion.hidden = true; });
  window.addEventListener('appinstalled', showSettings);
  standalone.addEventListener('change', showSettings);
  showSettings();

  return {
    afterPlanSaved(delay = 0) {
      if (seen || isInstalled() || timer || pending) return;
      timer = setTimeout(() => {
        timer = undefined;
        pending = true;
        showSuggestion();
      }, delay);
    },
    setMyDay(isMyDay) {
      showOnMyDay = isMyDay;
      if (!isMyDay) suggestion.hidden = true;
      else showSuggestion();
    },
    closeGuide() {
      if (dialog.open) dialog.close();
    }
  };
}
