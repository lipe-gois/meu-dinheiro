export const themeStorageKey = 'meu-dinheiro:theme';

export const themeStartupScript = `(() => {
  const key = ${JSON.stringify(themeStorageKey)};
  const applyTheme = (value) => {
    document.documentElement.dataset.theme = value === 'dark' ? 'dark' : 'light';
  };
  try {
    applyTheme(localStorage.getItem(key));
  } catch {
    // The stylesheet defaults to the light theme when storage is unavailable.
  }
  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) applyTheme(event.newValue);
  });
})();`;
