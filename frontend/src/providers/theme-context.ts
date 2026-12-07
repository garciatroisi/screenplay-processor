import { createContext } from 'react';

import type { ThemeContextValue } from '@/model/theme-context-value.type';

export const ThemeContext = createContext<ThemeContextValue | null>(null);
