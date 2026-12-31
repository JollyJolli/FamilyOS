import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { CircleAlert, FileText, FileUp, GitBranch, Maximize, Minimize, Network, ShieldCheck, UsersRound, X } from 'lucide-react';
import demoText from '../demo/harborwick.ged?raw';
import { decodeGedcom, importGedcom } from '../genealogy/import';
import { layoutTree } from '../genealogy/layout';
import type { Genealogy } from '../genealogy/model';
import { createSearch, indexFamilies } from '../genealogy/relationships';
import { copy, countLabel } from '../ui/strings';
import { Brand } from './Brand';
import { Landing } from './Landing';
import { PersonSearch } from './PersonSearch';
import { Profile } from './Profile';
import { TreeCanvas } from './TreeCanvas';

type Page = 'home' | 'app';
type DocumentState = { name: string; graph: Genealogy; key: number; demo?: boolean };
const demo = importGedcom(demoText);

export function FamilyOS({ initialPage }: { initialPage: Page }) {
  const [page, setPage] = useState(initialPage);
  const [file, setFile] = useState<DocumentState>();
  const [selection, setSelection] = useState<{ id: string; serial: number }>();
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fullscreen, setFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const searchField = useRef<HTMLInputElement>(null);
  const fileVersion = useRef(0);
  const serial = useRef(0);
  const dragDepth = useRef(0);
  const layout = useMemo(() => file && layoutTree(file.graph), [file]);
  const familyIndex = useMemo(() => file && indexFamilies(file.graph), [file]);
  const search = useMemo(() => file && createSearch(file.graph), [file]);
  const selected = selection && file?.graph.people.get(selection.id);
  const diagnostics = file ? [...file.graph.diagnostics, ...(layout?.cyclic ? [copy.cycle] : [])] : [];

  const openPicker = () => picker.current?.click();
  const select = (id: string) => setSelection({ id, serial: ++serial.current });

  function clear() {
    fileVersion.current++;
    setFile(undefined);
    setSelection(undefined);
    setError('');
    setBusy(false);
  }

  function navigate(next: Page, url: string) {
    if (location.pathname + location.search !== url) history.pushState(null, '', url);
    setPage(next);
  }

  function openDemo(id?: string) {
    clear();
    navigate('app', '/app?demo');
    setFile({ name: copy.demoFile, graph: demo, key: fileVersion.current, demo: true });
    if (id && demo.people.has(id)) select(id);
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
      const buffer = await local.arrayBuffer();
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

  useEffect(() => {
    function route() {
      const onApp = /^\/app\/?$/.test(location.pathname);
      clear();
      setPage(onApp ? 'app' : 'home');
      if (onApp && new URLSearchParams(location.search).has('demo')) {
        setFile({ name: copy.demoFile, graph: demo, key: fileVersion.current, demo: true });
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
    document.title = page === 'app' ? 'Workspace · FamilyOS' : 'FamilyOS — Every family has lore';
  }, [page]);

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
      if (event.key === 'Escape' && selected) setSelection(undefined);
    }}>
      <input className="sr-only" tabIndex={-1} aria-label={copy.pick} type="file" accept=".ged,.gedcom" ref={picker}
        onChange={event => {
          const local = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (local) void openFile(local);
        }} />
      {page === 'home'
        ? <Landing demo={demo} dragging={dragging} open={openPicker} onDemo={openDemo} />
        : <div className="workspace" ref={workspace}>
          <header className="workspace-toolbar">
            <Brand small onHome={() => { clear(); navigate('home', '/'); }} />
            <div className="file-summary">
              <div className="filename" title={file?.name}><FileText size={15} /><span>{file?.name ?? copy.workspace}</span></div>
              {file && <p className="file-count mono">
                {countLabel(file.graph.people.size, 'person', 'people')} <b>·</b> {countLabel(file.graph.families.length, 'family', 'families')}
              </p>}
            </div>
            <div className="workspace-search">{file && search && <PersonSearch key={file.key} search={search} onSelect={select} input={searchField} />}</div>
            <div className="toolbar-actions">
              <button className="button tool-open" onClick={openPicker} aria-label={file ? copy.openAnother : copy.open}
                title={file ? copy.openAnother : copy.open}><FileUp size={16} /><span>{copy.openFile}</span></button>
              {canFullscreen && <button className="icon-button" title={fullscreen ? copy.exitFullscreen : copy.fullscreen}
                aria-label={fullscreen ? copy.exitFullscreen : copy.fullscreen} onClick={() => void toggleFullscreen()}>
                {fullscreen ? <Minimize size={17} /> : <Maximize size={17} />}
              </button>}
              {file && <button className="icon-button" title={copy.close} aria-label={copy.close} onClick={close}><X size={18} /></button>}
            </div>
          </header>

          {file && layout && familyIndex ? <main className="workspace-main">
            <TreeCanvas key={file.key} layout={layout} selection={selection} onSelect={select} />
            <AnimatePresence key={file.key}>{selected && <Profile person={selected} data={file.graph} index={familyIndex}
              close={() => setSelection(undefined)} onSelect={select} />}</AnimatePresence>
          </main> : <main className="workspace-main empty-stage">
            <div className="import-card">
              <span className="import-icon"><Network size={29} strokeWidth={1.55} /></span>
              <h1>{busy ? copy.opening : copy.empty}</h1>
              <p>{copy.emptyDetail}</p>
              {error && <p role="alert" className="import-error"><CircleAlert size={17} />{error}</p>}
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
        </div>}
      {dragging && <div className="drop-overlay" aria-hidden="true"><div><FileUp size={38} />{copy.drop}</div></div>}
    </div>
  </MotionConfig>;
}
