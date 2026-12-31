import { useEffect, useRef } from 'react';
import { ArrowUpRight, BookOpen, Compass, X } from 'lucide-react';

type Props = { demo: boolean; personalFile: boolean; close: () => void; start: () => void };

export function WorkspaceHelp({ demo, personalFile, close, start }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  return <dialog ref={dialog} className="help-dialog" aria-labelledby="workspace-help-title"
    onCancel={event => { event.preventDefault(); close(); }}>
    <div className="help-top">
      <h2 id="workspace-help-title">Workspace help</h2>
      <button className="icon-button" type="button" onClick={close} aria-label="Close help"><X size={17} /></button>
    </div>
    <img src="/mascot-guide.svg" alt="" width="92" height="76" />
    <p>Take a short tour with the fictional Harborwick tree, or look up how to open and troubleshoot a file.</p>
    <div className="help-actions">
      {personalFile
        ? <a className="button primary" href="/app?demo&tour" target="_blank" rel="noopener noreferrer">
          <Compass size={17} /> Open demo tour in a new tab <ArrowUpRight size={14} />
        </a>
        : <button className="button primary" onClick={start}>
          <Compass size={17} />{demo ? 'Replay demo tour' : 'Start demo tour'}
        </button>}
      <a className="button secondary" href="/guides" target="_blank" rel="noopener noreferrer">
        <BookOpen size={17} /> Browse guides <ArrowUpRight size={14} />
      </a>
    </div>
  </dialog>;
}
