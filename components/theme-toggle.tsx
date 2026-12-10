'use client';

import { Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { themeStorageKey } from '@/lib/theme';

function subscribe(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

function isDark() {
  return document.documentElement.dataset.theme === 'dark';
}

export function ThemeToggle({ showLabel = false }: { showLabel?: boolean }) {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  function toggleTheme() {
    const theme = isDark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(themeStorageKey, theme);
    } catch {
      // The selected theme still applies for the current document.
    }
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label="Modo escuro"
      aria-pressed={dark}
      title={dark ? 'Ativar modo claro' : 'Ativar modo escuro'}
      onClick={toggleTheme}
    >
      <Moon size={19} className="theme-moon" aria-hidden />
      <Sun size={19} className="theme-sun" aria-hidden />
      {showLabel && <span>Modo escuro</span>}
    </button>
  );
}
