import { languageNames, languageTags, locales, type Locale } from '../i18n/locale';
import { useViewer } from '../i18n/viewer';
import { type Preferences } from '../ui/settings';
import { AccessibleDialog } from './AccessibleDialog';

type Props = {
  shortcutsOnly?: boolean;
  close: () => void; change: (prefs: Preferences) => void; language: (locale: Locale) => void;
  reset: () => void;
};

export function WorkspaceSettings({ shortcutsOnly, close, change, language, reset }: Props) {
  const { copy, locale, prefs } = useViewer();
  const toggles = [
    ['reduceMotion', copy.reduceMotion], ['contrast', copy.highContrast], ['colorblind', copy.colorblind],
    ['shortcuts', copy.toggleShortcuts], ['minimap', copy.showMinimap],
  ] as const;
  const shortcuts = [['/', copy.search], ['Escape', copy.escapeAction], ['+ / −', copy.zoomIn + ' / ' + copy.zoomOut],
    ['0', copy.fit], ['← ↑ ↓ →', copy.pan], ['?', copy.shortcuts]] as const;
  return <AccessibleDialog title={shortcutsOnly ? copy.shortcuts : copy.settings} closeLabel={copy.closeSettings} onClose={close}>
    {!shortcutsOnly && <div className="settings-options">
      <label><span>{copy.language}</span><select value={locale} onChange={event => language(event.target.value as Locale)}>
        {locales.map(option => <option key={option} value={option} lang={languageTags[option]}>{languageNames[option]}</option>)}
      </select></label>
      <label><span>{copy.textSize}</span><select value={prefs.textSize}
        onChange={event => change({ ...prefs, textSize: event.target.value as Preferences['textSize'] })}>
        <option value="normal">{copy.normal}</option><option value="large">{copy.large}</option><option value="larger">{copy.larger}</option>
      </select></label>
      {toggles.map(([key, label]) => <label className="toggle-row" key={key}>
        <input type="checkbox" checked={prefs[key]} onChange={event => change({ ...prefs, [key]: event.target.checked })} />
        <span>{label}</span>
      </label>)}
    </div>}
    <section className="shortcut-reference" aria-label={copy.shortcuts}>
      {!shortcutsOnly && <h3>{copy.shortcuts}</h3>}
      <dl>{shortcuts.map(([key, action]) => <div key={key}><dt><kbd>{key}</kbd></dt><dd>{action}</dd></div>)}</dl>
    </section>
    {!shortcutsOnly && <button className="button secondary" type="button" onClick={reset}>{copy.reset}</button>}
  </AccessibleDialog>;
}
