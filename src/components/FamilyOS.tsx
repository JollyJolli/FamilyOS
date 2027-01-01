import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { CircleAlert, CircleHelp, FileText, FileUp, GitBranch, List, Maximize, Minimize, Settings, ShieldCheck, UsersRound, X } from 'lucide-react';
import { layoutTree } from '../genealogy/layout';
import { displayName, type Genealogy, type ImportIssue, type Person } from '../genealogy/model';
import { createSearch, indexFamilies, relatives } from '../genealogy/relationships';
import { navigateTree, startNavigation } from '../ui/navigation';
import { messages, countLabel, format, type MessageKey } from '../i18n/messages';
import { languageNames, languageTags, localPath, parsePath, preferredLocale, type Locale } from '../i18n/locale';
import { issueText } from '../i18n/records';
import { ViewerPreferences } from '../i18n/viewer';
import { applyAppearance, defaults, readPreferences, writePreferences, type Preferences } from '../ui/settings';
import { applyViewerMeta, viewerMeta } from '../site/meta';
import { loadFictionalDemo, loadImporter } from '../site/viewer-loader';
import { Brand } from './Brand';
import { Landing } from './Landing';
import { PersonSearch } from './PersonSearch';
import { Profile } from './Profile';
import { TreeCanvas } from './TreeCanvas';
import { WorkspaceHelp } from './WorkspaceHelp';
import { WorkspaceTour, tourSteps } from './WorkspaceTour';
import { WorkspaceSettings } from './Settings';
import { PeopleDirectory } from './PeopleDirectory';

type Page = 'home' | 'app';
type DocumentState = { name: string; graph: Genealogy; key: number; demo?: boolean };
const tourPerson = '@I3@';

export function FamilyOS({ initialPage, preview, site, initialLocale = 'en' }: {
  initialPage: Page; preview: Person[]; site: string; initialLocale?: Locale;
}) {
  const [page, setPage] = useState(initialPage);
  const [locale, setLocale] = useState(initialLocale);
  const [prefs, setPrefs] = useState(defaults);
  const [suggestion, setSuggestion] = useState<Locale>();
  const [panel, setPanel] = useState<'settings' | 'shortcuts' | 'directory'>();
  const [announcement, setAnnouncement] = useState<MessageKey>();
  const copy = messages(locale);
  const [file, setFile] = useState<DocumentState>();
  const [navigation, dispatch] = useReducer(navigateTree, startNavigation);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | ImportIssue>();
  const [fullscreen, setFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [help, setHelp] = useState(false);
  const [tour, setTour] = useState<number>();
  const picker = useRef<HTMLInputElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const searchField = useRef<HTMLInputElement>(null);
  const helpButton = useRef<HTMLButtonElement>(null);
  const profileReturn = useRef<HTMLElement | null>(null);
  const fileVersion = useRef(0);
  const dragDepth = useRef(0);
  const layout = useMemo(() => file && layoutTree(file.graph), [file]);
  const familyIndex = useMemo(() => file && indexFamilies(file.graph), [file]);
  const search = useMemo(() => file && createSearch(file.graph, languageTags[locale], copy.unnamed), [file, locale, copy.unnamed]);
  const destination = navigation.history[navigation.index];
  const personId = 'id' in destination ? destination.id : undefined;
  const selected = personId && file?.graph.people.get(personId);
  const highlight = useMemo(() => personId && familyIndex ? {
    person: personId,
    relatives: new Set(Object.values(relatives(familyIndex, personId)).flatMap(group => group.map(item => item.person))),
  } : undefined, [personId, familyIndex]);
  const diagnostics = file ? [...file.graph.diagnostics.map(note => issueText(note, locale)), ...(layout?.cyclic ? [copy.cycle] : [])] : [];
  const errorText = typeof error === 'string' ? copy[error] : error ? issueText(error, locale) : '';
  const peopleCount = file ? countLabel(locale, file.graph.people.size, copy.person, copy.people) : '';
  const familiesCount = file ? countLabel(locale, file.graph.families.length, copy.family, copy.families) : '';

  const openPicker = () => {
    picker.current?.click();
    // Fetch the parser while the user chooses a file. Import handles a retry if this preload fails.
    void loadImporter().catch(() => {});
  };
  const select = (id: string) => {
    const trigger = document.activeElement;
    if (trigger instanceof HTMLElement && !trigger.closest('.profile, dialog')) profileReturn.current = trigger;
    setAnnouncement(undefined);
    dispatch({ type: 'go', to: { kind: 'person', id } });
  };
  const closeProfile = () => {
    dispatch({ type: 'close' });
    if (document.activeElement?.closest('.profile')) {
      const target = profileReturn.current;
      requestAnimationFrame(() => (target?.isConnected ? target : workspace.current?.querySelector<HTMLElement>('.directory-trigger'))?.focus());
    }
  };
  const focusFamily = () => { if (personId) dispatch({ type: 'go', to: { kind: 'family', id: personId } }); };

  function clear() {
    fileVersion.current++;
    setFile(undefined);
    dispatch({ type: 'reset' });
    setError(undefined);
    setBusy(false);
    setHelp(false);
    setTour(undefined);
    setPanel(undefined);
    setAnnouncement(undefined);
    profileReturn.current = null;
  }

  function navigate(next: Page, url: string) {
    const path = localPath(locale, url);
    if (location.pathname + location.search !== path) history.pushState(null, '', path);
    setPage(next);
  }

  function changePrefs(value: Preferences) {
    setPrefs(value);
    writePreferences(value);
    applyAppearance(value);
  }

  function changeLocale(value: Locale) {
    const activePath = parsePath(location.pathname).path;
    history.replaceState(history.state, '', localPath(value, activePath) + location.search + location.hash);
    setLocale(value);
    setSuggestion(undefined);
    changePrefs({ ...prefs, language: value });
  }

  async function loadDemo(attempt: number, id?: string, takeTour = false) {
    setBusy(true);
    try {
      const { demoTree } = await loadFictionalDemo();
      if (attempt !== fileVersion.current) return;
      const demo = await demoTree();
      if (attempt !== fileVersion.current) return;
      setFile({ name: copy.demoFile, graph: demo, key: attempt, demo: true });
      if (id && demo.people.has(id)) select(id);
      if (takeTour) setTour(0);
    } catch {
      if (attempt === fileVersion.current) setError('demoError');
    } finally {
      if (attempt === fileVersion.current) setBusy(false);
    }
  }

  function openDemo(id?: string, takeTour = false) {
    clear();
    navigate('app', '/app?demo');
    void loadDemo(fileVersion.current, id, takeTour);
  }

  async function openFile(local: File) {
    clear();
    navigate('app', '/app');
    const attempt = fileVersion.current;
    if (!/\.(ged|gedcom)$/i.test(local.name)) {
      setError('invalidExtension');
      return;
    }
    setBusy(true);
    try {
      const [buffer, { decodeGedcom, importGedcom }] = await Promise.all([local.arrayBuffer(), loadImporter()]);
      if (attempt !== fileVersion.current) return;
      const graph = importGedcom(decodeGedcom(buffer));
      setFile({ name: local.name, graph, key: attempt });
    } catch (cause) {
      if (attempt !== fileVersion.current) return;
      setError(cause instanceof Error && 'issue' in cause ? cause.issue as ImportIssue : 'readError');
    } finally {
      if (attempt === fileVersion.current) setBusy(false);
    }
  }

  function close() {
    clear();
    setAnnouncement('fileClosed');
    if (location.search) history.replaceState(null, '', localPath(locale, '/app'));
  }

  function dismissHelp() {
    setHelp(false);
    requestAnimationFrame(() => helpButton.current?.focus());
  }

  function endTour() {
    setTour(undefined);
    requestAnimationFrame(() => helpButton.current?.focus());
  }

  function moveTour(step: number) {
    if (!file?.demo || !tourSteps[step]) return;
    const target = tourSteps[step].target;
    if ((target === 'profile' || target === 'family') && (!personId || navigation.profileClosed)) select(personId ?? tourPerson);
    if (target === 'history' && destination.kind !== 'family') {
      dispatch({ type: 'go', to: { kind: 'family', id: personId ?? tourPerson } });
    }
    setTour(step);
  }

  useEffect(() => {
    const stored = readPreferences();
    if (picker.current) picker.current.dataset.ready = 'true';
    setPrefs(stored);
    applyAppearance(stored);
    if (initialLocale === 'en') {
      const language = stored.language ?? preferredLocale(navigator.languages);
      if (language !== 'en') setSuggestion(language);
    }
    function route() {
      const { path, locale } = parsePath(location.pathname);
      const onApp = /^\/app\/?$/.test(path);
      setLocale(locale);
      clear();
      setPage(onApp ? 'app' : 'home');
      const params = new URLSearchParams(location.search);
      if (onApp && params.has('demo')) {
        const takeTour = params.has('tour');
        if (takeTour) history.replaceState(null, '', localPath(locale, '/app?demo'));
        void loadDemo(fileVersion.current, undefined, takeTour);
      }
    }
    route();
    window.addEventListener('popstate', route);
    const onFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    setCanFullscreen(Boolean(document.fullscreenEnabled));
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => {
      window.removeEventListener('popstate', route);
      document.removeEventListener('fullscreenchange', onFullscreen);
    };
  }, [initialLocale]);

  useEffect(() => {
    applyViewerMeta(viewerMeta(page, locale), site);
  }, [page, locale, site]);

  useEffect(() => {
    function shortcuts(event: KeyboardEvent) {
      const target = event.target;
      if (event.defaultPrevented || help || panel || event.isComposing) return;
      if (event.key === 'Escape') {
        if (tour !== undefined) endTour();
        else if (selected && !navigation.profileClosed) closeProfile();
        return;
      }
      if (!prefs.shortcuts || event.ctrlKey || event.metaKey || event.altKey
        || (target instanceof HTMLElement && (target.isContentEditable
          || target.closest('input, textarea, select, [role="textbox"]')))) return;
      if (event.key === '?') { event.preventDefault(); setPanel('shortcuts'); return; }
      if (!file) return;
      if (event.key === '/') { event.preventDefault(); searchField.current?.focus(); return; }
      const command = ({ '+': 'in', '=': 'in', '-': 'out', '0': 'fit' } as Record<string, string>)[event.key];
      if (command) {
        event.preventDefault();
        workspace.current?.querySelector<HTMLButtonElement>('[data-camera="' + command + '"]')?.click();
      }
    }
    document.addEventListener('keydown', shortcuts);
    return () => document.removeEventListener('keydown', shortcuts);
  });

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await workspace.current?.requestFullscreen();
    } catch {
      setError('unavailableFullscreen');
    }
  }

  const settingsButton = <button className="icon-button settings-trigger" type="button" aria-haspopup="dialog"
    title={copy.settings} aria-label={copy.settings} onClick={() => setPanel('settings')}><Settings size={17} /></button>;
  const speak = announcement ? copy[announcement] : selected && !navigation.profileClosed
    ? format(copy.profileOpened, { name: displayName(selected, copy.unnamed) })
    : file ? format(copy.loadingComplete, { people: peopleCount, families: familiesCount }) : busy ? copy.opening : '';

  return <ViewerPreferences.Provider value={{ locale, prefs }}><MotionConfig reducedMotion={prefs.reduceMotion ? 'always' : 'user'}>
    <div className="app-root" onDragEnter={event => {
      if (!event.dataTransfer.types.includes('Files')) return;
      event.preventDefault(); dragDepth.current++; setDragging(true);
    }} onDragLeave={event => {
      if (!event.dataTransfer.types.includes('Files')) return;
      event.preventDefault(); dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (!dragDepth.current) setDragging(false);
    }} onDragOver={event => {
      if (!event.dataTransfer.types.includes('Files')) return;
      event.preventDefault(); event.dataTransfer.dropEffect = 'copy';
    }} onDrop={event => {
      if (!event.dataTransfer.types.includes('Files')) return;
      event.preventDefault(); dragDepth.current = 0; setDragging(false);
      const local = event.dataTransfer.files[0];
      if (local) void openFile(local);
    }}>
      <input className="sr-only" tabIndex={-1} aria-label={copy.pick} type="file" accept=".ged,.gedcom" ref={picker}
        onChange={event => {
          const local = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (local) void openFile(local);
        }} />
      {page === 'home'
        ? <Landing preview={preview} dragging={dragging} open={openPicker} onDemo={openDemo} settings={settingsButton} />
        : <div className="workspace" ref={workspace}>
          <a className="skip-link" href="#workspace-main">{copy.skipWorkspace}</a>
          <header className="workspace-toolbar">
            <Brand small locale={locale} onHome={() => { clear(); navigate('home', '/'); }} />
            <div className="file-summary">
              <div className="filename" title={file?.name}><FileText size={15} /><span>{file?.name ?? copy.workspace}</span></div>
              {file && <p className="file-count mono">
                {peopleCount} <b>·</b> {familiesCount}
              </p>}
            </div>
            <div className="workspace-search" data-tour="search">{file && search && <PersonSearch key={file.key} search={search} onSelect={select} input={searchField} />}</div>
            <div className="toolbar-actions">
              <button className="button tool-open" onClick={openPicker}
                title={file ? copy.openAnother : copy.open}><FileUp size={16} /><span>{copy.openFile}</span></button>
              {file && <button className="icon-button directory-trigger" title={copy.textTree} aria-label={copy.textTree} aria-haspopup="dialog"
                onClick={() => setPanel('directory')}><List size={17} /></button>}
              {settingsButton}
              <button className="icon-button help-trigger" ref={helpButton} title={copy.help} aria-label={copy.help} aria-haspopup="dialog"
                onClick={() => { setTour(undefined); setHelp(true); }}><CircleHelp size={17} /></button>
              {canFullscreen && <button className="icon-button" title={fullscreen ? copy.exitFullscreen : copy.fullscreen}
                aria-label={fullscreen ? copy.exitFullscreen : copy.fullscreen} onClick={() => void toggleFullscreen()}>
                {fullscreen ? <Minimize size={17} /> : <Maximize size={17} />}
              </button>}
              {file && <button className="icon-button" title={copy.close} aria-label={copy.close} onClick={close}><X size={18} /></button>}
            </div>
          </header>

          {file && layout && familyIndex ? <main className="workspace-main" id="workspace-main" tabIndex={-1}>
            <TreeCanvas key={file.key} layout={layout} destination={destination} revision={navigation.revision}
              highlight={highlight} onSelect={select} onFamily={focusFamily} onFit={() => {
                setAnnouncement('overviewReady'); dispatch({ type: 'go', to: { kind: 'all' } });
              }}
              canBack={navigation.index > 0} canForward={navigation.index < navigation.history.length - 1}
              goBack={() => { setAnnouncement(undefined); dispatch({ type: 'back' }); }}
              goForward={() => { setAnnouncement(undefined); dispatch({ type: 'forward' }); }} />
            <AnimatePresence key={file.key}>{selected && !navigation.profileClosed && <Profile person={selected}
              data={file.graph} index={familyIndex} close={closeProfile} onSelect={select} />}</AnimatePresence>
          </main> : <main className="workspace-main empty-stage" id="workspace-main" tabIndex={-1}>
            <div className="import-card">
              <img className="import-icon" src={error ? '/mascot-error.svg' : '/mascot-empty.svg'} alt="" width="104" height="86" />
              <h1>{busy ? copy.opening : copy.empty}</h1>
              <p>{copy.emptyDetail}</p>
              {error && <p role="alert" className="import-error"><CircleAlert size={17} />{errorText}</p>}
              {error && <a className="import-guide" href={localPath(locale, '/guides/troubleshooting')}>{copy.troubleshoot}</a>}
              <div className="import-actions">
                <button className="button primary" onClick={openPicker}><FileUp size={17} />{copy.open}</button>
                <button className="button secondary" onClick={() => openDemo()}>{copy.demo}</button>
              </div>
              <small className="mono">.ged / .gedcom</small>
            </div>
          </main>}

          <footer className="workspace-footer mono">
            <span className="device-status"><ShieldCheck size={15} />{copy.local}</span>
            {file && layout && <span className="branch-status"><GitBranch size={14} />{countLabel(locale, layout.groups.length, copy.branch, copy.branches)}</span>}
            {file?.demo && <span className="workspace-demo"><UsersRound size={14} />{copy.fictional}</span>}
            {diagnostics.length > 0 && <details className="diagnostics">
              <summary><CircleAlert size={14} />{copy.diagnostics} ({diagnostics.length})</summary>
              <ul>{diagnostics.map(note => <li key={note}>{note}</li>)}</ul>
            </details>}
            {file && error && <span role="alert">{errorText}</span>}
            {file && <span className="input-hint">{copy.controls}</span>}
          </footer>
          {help && <WorkspaceHelp demo={Boolean(file?.demo)} personalFile={Boolean(file && !file.demo)}
            close={dismissHelp} start={() => {
              if (file?.demo) {
                setHelp(false);
                dispatch({ type: 'go', to: { kind: 'all' } });
                setTour(0);
              } else openDemo(undefined, true);
            }} />}
          {file?.demo && tour !== undefined && <WorkspaceTour step={tour} move={moveTour} close={endTour} />}
        </div>}
      <span className="sr-only" role="status" aria-atomic="true">{speak}</span>
      {panel === 'directory' && search && <PeopleDirectory search={search} close={() => setPanel(undefined)} select={id => {
        setPanel(undefined);
        select(id);
        profileReturn.current = workspace.current?.querySelector<HTMLElement>('.directory-trigger') ?? null;
        requestAnimationFrame(() => workspace.current?.querySelector<HTMLElement>('[data-profile-heading]')?.focus());
      }} />}
      {(panel === 'settings' || panel === 'shortcuts') && <WorkspaceSettings shortcutsOnly={panel === 'shortcuts'}
        close={() => setPanel(undefined)} change={changePrefs} language={changeLocale}
        reset={() => { changeLocale('en'); changePrefs({ ...defaults, language: 'en' }); setAnnouncement('preferencesReset'); }} />}
      {suggestion && !file && !busy && !error && <aside className="language-suggestion" aria-label={copy.language}>
        <p>{format(copy.languagePrompt, { language: languageNames[suggestion] })}</p>
        <button className="button primary" type="button" lang={languageTags[suggestion]} onClick={() => changeLocale(suggestion)}>
          {languageNames[suggestion]}
        </button>
        <button className="button secondary" type="button" onClick={() => { setSuggestion(undefined); changePrefs({ ...prefs, language: locale }); }}>{copy.dismiss}</button>
      </aside>}
      {dragging && <div className="drop-overlay" aria-hidden="true"><div><FileUp size={38} />{copy.drop}</div></div>}
    </div>
  </MotionConfig></ViewerPreferences.Provider>;
}
