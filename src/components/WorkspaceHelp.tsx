import { useEffect, useRef } from 'react';
import { ArrowUpRight, BookOpen, Compass, X } from 'lucide-react';
import { useViewer } from '../i18n/viewer';
import { localPath } from '../i18n/locale';

type Props = { demo: boolean; personalFile: boolean; close: () => void; start: () => void };

export function WorkspaceHelp({ demo, personalFile, close, start }: Props) {
  const { copy, locale } = useViewer();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  return <dialog ref={dialog} className="help-dialog" aria-labelledby="workspace-help-title"
    onCancel={event => { event.preventDefault(); close(); }}>
    <div className="help-top">
      <h2 id="workspace-help-title">{copy.helpTitle}</h2>
      <button className="icon-button" type="button" onClick={close} aria-label={copy.closeHelp}><X size={17} /></button>
    </div>
    <img src="/mascot-guide.svg" alt="" width="92" height="76" />
    <p>{copy.helpBody}</p>
    <div className="help-actions">
      {personalFile
        ? <a className="button primary" href={localPath(locale, '/app?demo&tour')} target="_blank" rel="noopener noreferrer">
          <Compass size={17} /> {copy.newTabTour} <ArrowUpRight size={14} />
        </a>
        : <button className="button primary" onClick={start}>
          <Compass size={17} />{demo ? copy.replayTour : copy.startTour}
        </button>}
      <a className="button secondary" href={localPath(locale, '/guides')} target="_blank" rel="noopener noreferrer">
        <BookOpen size={17} /> {copy.browseGuides} <ArrowUpRight size={14} />
      </a>
    </div>
  </dialog>;
}
