import { isLocale, type Locale } from '../i18n/locale.ts';

export type Preferences = {
  language?: Locale;
  textSize: 'normal' | 'large' | 'larger';
  reduceMotion: boolean;
  contrast: boolean;
  colorblind: boolean;
  shortcuts: boolean;
  minimap: boolean;
};
export const defaults: Preferences = {
  textSize: 'normal', reduceMotion: false, contrast: false, colorblind: false, shortcuts: true, minimap: true,
};
const key = 'familyos.preferences';

export function readPreferences(): Preferences {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '{}');
    if (!value || typeof value !== 'object') return defaults;
    const stored = value as Record<string, unknown>;
    return {
      language: isLocale(stored.language) ? stored.language : undefined,
      textSize: stored.textSize === 'large' || stored.textSize === 'larger' ? stored.textSize : 'normal',
      reduceMotion: stored.reduceMotion === true,
      contrast: stored.contrast === true,
      colorblind: stored.colorblind === true,
      shortcuts: stored.shortcuts !== false,
      minimap: stored.minimap !== false,
    };
  } catch { return defaults; }
}

export function writePreferences(value: Preferences) {
  // Only this allowlisted set of settings may be written, never workspace state.
  const { language, textSize, reduceMotion, contrast, colorblind, shortcuts, minimap } = value;
  try { localStorage.setItem(key, JSON.stringify({ language, textSize, reduceMotion, contrast, colorblind, shortcuts, minimap })); } catch { /* preferences remain usable in memory */ }
}

export function applyAppearance(value: Preferences) {
  const { dataset } = document.documentElement;
  dataset.textSize = value.textSize;
  dataset.reducedMotion = String(value.reduceMotion);
  dataset.contrast = String(value.contrast);
  dataset.colorblind = String(value.colorblind);
}
