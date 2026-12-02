// Keep the login page's boot elements mounted while the planner shell loads.
export function createWorkspaceHandoff(boot, entry) {
  const status = boot.querySelector('#workspace-status');
  const retry = boot.querySelector('#workspace-retry');
  const header = document.querySelector('body > .site-header');
  const loginStyles = document.querySelector('link[href^="./landing.css"]');

  function show(message) {
    header.hidden = entry.hidden = true;
    status.textContent = message;
    boot.hidden = false;
  }

  return {
    signingIn() {
      show('Signing in…');
    },
    restoreForm() {
      boot.hidden = true;
      header.hidden = entry.hidden = false;
    },
    async open() {
      show('Opening your workspace…');
      try {
        const response = await fetch('/planner.html', { mode: 'same-origin', redirect: 'error', cache: 'no-store' });
        if (!response.ok) throw new Error('Planner shell unavailable');
        const planner = new DOMParser().parseFromString(await response.text(), 'text/html');
        const shell = ['onboarding-screen', 'account-workspace', 'account-delete-dialog'].map(id => planner.getElementById(id));
        const controls = ['workspace-delete-account', 'workspace-sign-out'].map(id => planner.getElementById(id));
        const stylesheet = planner.querySelector('link[href^="./styles.css"]');
        if (!stylesheet || [...shell, ...controls].some(node => !node)) throw new Error('Planner shell incomplete');
        shell[1].querySelectorAll('script').forEach(script => script.remove());
        await Promise.all([
          loadAsset(stylesheet.getAttribute('href'), 'link'),
          loadAsset('/data-safety.js', 'script'),
          loadAsset('/compass-planner.js', 'script')
        ]);

        boot.append(...controls);
        document.body.append(...shell);
        document.title = planner.title;
        if (planner.documentElement.dataset.appVersion) {
          document.documentElement.dataset.appVersion = planner.documentElement.dataset.appVersion;
        }
        const theme = planner.querySelector('meta[name="theme-color"]');
        if (theme) document.head.append(theme);
        header.remove();
        entry.remove();
        loginStyles.remove();
        history.replaceState(null, '', '/planner.html');
        await import('/generated/workspace.js');
      } catch {
        boot.setAttribute('data-load-failed', '');
        status.textContent = 'Could not open your workspace. Try again.';
        retry.hidden = false;
      }
    }
  };
}

function loadAsset(url, tag) {
  return new Promise((resolve, reject) => {
    const asset = document.createElement(tag);
    asset.addEventListener('load', resolve, { once: true });
    asset.addEventListener('error', () => {
      // The planner stylesheet still applies when its optional web fonts are blocked.
      if (tag === 'link' && asset.sheet) resolve();
      else reject(new Error('Workspace asset unavailable'));
    }, { once: true });
    if (tag === 'link') {
      asset.rel = 'stylesheet';
      asset.href = url;
      document.head.append(asset);
    } else {
      asset.src = url;
      document.body.append(asset);
    }
  });
}
