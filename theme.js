(() => {
  const key = 'gradetrack.theme';
  const root = document.documentElement;

  function savedTheme() {
    try {
      const value = localStorage.getItem(key);
      return value === 'dark' || value === 'light' ? value : null;
    } catch {
      return null;
    }
  }

  root.dataset.theme = savedTheme() ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('#theme');

    function applyTheme(theme) {
      root.dataset.theme = theme;
      toggle.setAttribute('aria-pressed', String(theme === 'dark'));
    }

    applyTheme(root.dataset.theme);
    toggle.addEventListener('click', () => {
      const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(theme);
      try {
        localStorage.setItem(key, theme);
      } catch {
        // The selected theme still applies to this page.
      }
    });

    window.addEventListener('pageshow', () => {
      // Browser history can restore a page cached before the preference changed.
      const theme = savedTheme();
      if (theme) applyTheme(theme);
    });
  }, { once: true });
})();
