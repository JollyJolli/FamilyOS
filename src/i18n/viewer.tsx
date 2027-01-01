import { createContext, useContext } from 'react';
import { messages } from './messages.ts';
import type { Locale } from './locale.ts';
import { defaults, type Preferences } from '../ui/settings.ts';

export const ViewerPreferences = createContext<{ locale: Locale; prefs: Preferences }>({ locale: 'en', prefs: defaults });

export function useViewer() {
  const { locale, prefs } = useContext(ViewerPreferences);
  return { locale, prefs, copy: messages(locale) };
}
