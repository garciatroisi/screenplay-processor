import { useContext } from 'react';

import type { ThemeContextValue } from '@/model/theme-context-value.type';
import { ThemeContext } from '@/providers/theme-context';

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
