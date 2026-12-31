import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { CircleAlert, CircleHelp, FileText, FileUp, GitBranch, Maximize, Minimize, ShieldCheck, UsersRound, X } from 'lucide-react';
import { layoutTree } from '../genealogy/layout';
import type { Genealogy, Person } from '../genealogy/model';
import { createSearch, indexFamilies, relatives } from '../genealogy/relationships';
import { navigateTree, startNavigation } from '../ui/navigation';
import { copy, countLabel } from '../ui/strings';
import { appMeta, applyViewerMeta, homeMeta } from '../site/meta';
import { loadFictionalDemo, loadImporter } from '../site/viewer-loader';
import { Brand } from './Brand';
import { Landing } from './Landing';
import { PersonSearch } from './PersonSearch';
import { Profile } from './Profile';
import { TreeCanvas } from './TreeCanvas';
import { WorkspaceHelp } from './WorkspaceHelp';
import { WorkspaceTour, tourSteps } from './WorkspaceTour';

type Page = 'home' | 'app';
type DocumentState = { name: string; graph: Genealogy; key: number; demo?: boolean };
const tourPerson = '@I3@';

export function FamilyOS({ initialPage, preview, site }: { initialPage: Page; preview: Person[]; site: string }) {
  const [page, setPage] = useState(initialPage);
  const [file, setFile] = useState<DocumentState>();
  const [navigation, dispatch] = useReducer(navigateTree, startNavigation);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fullscreen, setFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [help, setHelp] = useState(false);
  const [tour, setTour] = useState<number>();
  const picker = useRef<HTMLInputElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const searchField = useRef<HTMLInputElement>(null);
  const helpButton = useRef<HTMLButtonElement>(null);
  const fileVersion = useRef(0);
  const dragDepth = useRef(0);
  const layout = useMemo(() => file && layoutTree(file.graph), [file]);
  const familyIndex = useMemo(() => file && indexFamilies(file.graph), [file]);
  const search = useMemo(() => file && createSearch(file.graph), [file]);
  const destination = navigation.history[navigation.index];
  const personId = 'id' in destination ? destination.id : undefined;
  const selected = personId && file?.graph.people.get(personId);
  const highlight = useMemo(() => personId && familyIndex ? {
    person: personId,
    relatives: new Set(Object.values(relatives(familyIndex, personId)).flatMap(group => group.map(item => item.person))),
  } : undefined, [personId, familyIndex]);
  const diagnostics = file ? [...file.graph.diagnostics, ...(layout?.cyclic ? [copy.cycle] : [])] : [];

  const openPicker = () => {
    picker.current?.click();
    // Fetch the parser while the user chooses a file. Import handles a retry if this preload fails.
    void loadImporter().catch(() => {});
  };
  const select = (id: string) => dispatch({ type: 'go', to: { kind: 'person', id } });
  const closeProfile = () => dispatch({ type: 'close' });
  const focusFamily = () => { if (personId) dispatch({ type: 'go', to: { kind: 'family', id: personId } }); };

  function clear() {
    fileVersion.current++;
    setFile(undefined);
    dispatch({ type: 'reset' });
    setError('');
    setBusy(false);
    setHelp(false);
    setTour(undefined);
  }

  function navigate(next: Page, url: string) {
    if (location.pathname + location.search !== url) history.pushState(null, '', url);
    setPage(next);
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
      if (attempt === fileVersion.current) setError('The fictional demo could not be opened. Try again.');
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
      setError(copy.invalidExtension);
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
      setError(cause instanceof Error && cause.message ? cause.message : copy.readError);
    } finally {
      if (attempt === fileVersion.current) setBusy(false);
    }
  }

  function close() {
    clear();
    if (location.search) history.replaceState(null, '', '/app');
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
    function route() {
      const onApp = /^\/app\/?$/.test(location.pathname);
      clear();
      setPage(onApp ? 'app' : 'home');
      const params = new URLSearchParams(location.search);
      if (onApp && params.has('demo')) {
        const takeTour = params.has('tour');
        if (takeTour) history.replaceState(null, '', '/app?demo');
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
  }, []);

  useEffect(() => {
    applyViewerMeta(page === 'app' ? appMeta : homeMeta, site);
  }, [page, site]);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await workspace.current?.requestFullscreen();
    } catch {
      setError(copy.unavailableFullscreen);
    }
  }

  return <MotionConfig reducedMotion="user">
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
    }} onKeyDown={event => {
      const target = event.target as HTMLElement;
      if (event.key === '/' && file && !['INPUT', 'TEXTAREA'].includes(target.tagName)
        && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault(); searchField.current?.focus();
      }
      if (event.key === 'Escape' && !help) {
        if (tour !== undefined) endTour();
        else if (selected) closeProfile();
      }
    }}>
      <input className="sr-only" tabIndex={-1} aria-label={copy.pick} type="file" accept=".ged,.gedcom" ref={picker}
        onChange={event => {
          const local = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (local) void openFile(local);
        }} />
      {page === 'home'
        ? <Landing preview={preview} dragging={dragging} open={openPicker} onDemo={openDemo} />
        : <div className="workspace" ref={workspace}>
          <a className="skip-link" href="#workspace-main">Skip to workspace</a>
          <header className="workspace-toolbar">
            <Brand small onHome={() => { clear(); navigate('home', '/'); }} />
            <div className="file-summary">
              <div className="filename" title={file?.name}><FileText size={15} /><span>{file?.name ?? copy.workspace}</span></div>
              {file && <p className="file-count mono">
                {countLabel(file.graph.people.size, 'person', 'people')} <b>·</b> {countLabel(file.graph.families.length, 'family', 'families')}
              </p>}
            </div>
            <div className="workspace-search" data-tour="search">{file && search && <PersonSearch key={file.key} search={search} onSelect={select} input={searchField} />}</div>
            <div className="toolbar-actions">
              <button className="button tool-open" onClick={openPicker} aria-label={file ? copy.openAnother : copy.open}
                title={file ? copy.openAnother : copy.open}><FileUp size={16} /><span>{copy.openFile}</span></button>
              <button className="icon-button help-trigger" ref={helpButton} title="Help" aria-label="Help" aria-haspopup="dialog"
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
              highlight={highlight} onSelect={select} onFamily={focusFamily} onFit={() => dispatch({ type: 'go', to: { kind: 'all' } })}
              canBack={navigation.index > 0} canForward={navigation.index < navigation.history.length - 1}
              goBack={() => dispatch({ type: 'back' })} goForward={() => dispatch({ type: 'forward' })} />
            <AnimatePresence key={file.key}>{selected && !navigation.profileClosed && <Profile person={selected}
              data={file.graph} index={familyIndex} close={closeProfile} onSelect={select} />}</AnimatePresence>
          </main> : <main className="workspace-main empty-stage" id="workspace-main" tabIndex={-1}>
            <div className="import-card">
              <img className="import-icon" src={error ? '/mascot-error.svg' : '/mascot-empty.svg'} alt="" width="104" height="86" />
              <h1>{busy ? copy.opening : copy.empty}</h1>
              <p>{copy.emptyDetail}</p>
              {error && <p role="alert" className="import-error"><CircleAlert size={17} />{error}</p>}
              {error && <a className="import-guide" href="/guides/troubleshooting">Troubleshoot this file</a>}
              <div className="import-actions">
                <button className="button primary" onClick={openPicker}><FileUp size={17} />{copy.open}</button>
                <button className="button secondary" onClick={() => openDemo()}>{copy.demo}</button>
              </div>
              <small className="mono">.ged / .gedcom</small>
            </div>
          </main>}

          <footer className="workspace-footer mono">
            <span className="device-status"><ShieldCheck size={15} />{copy.local}</span>
            {file && layout && <span className="branch-status"><GitBranch size={14} />{countLabel(layout.groups.length, 'branch', 'branches')}</span>}
            {file?.demo && <span className="workspace-demo"><UsersRound size={14} />{copy.fictional}</span>}
            {diagnostics.length > 0 && <details className="diagnostics">
              <summary><CircleAlert size={14} />{copy.diagnostics} ({diagnostics.length})</summary>
              <ul>{diagnostics.map(note => <li key={note}>{note}</li>)}</ul>
            </details>}
            {file && error && <span role="alert">{error}</span>}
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
      {dragging && <div className="drop-overlay" aria-hidden="true"><div><FileUp size={38} />{copy.drop}</div></div>}
    </div>
  </MotionConfig>;
}
