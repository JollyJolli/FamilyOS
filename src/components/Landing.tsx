import { useState } from 'react';
import { ArrowDownToLine, ArrowRight, ArrowUpRight, FileUp, GitBranch, MousePointer2 } from 'lucide-react';
import { displayName, lifeYears, type Person } from '../genealogy/model';
import { useViewer } from '../i18n/viewer';
import { localPath } from '../i18n/locale';
import { localizedYears } from '../i18n/records';
import { Avatar } from './Avatar';
import { PublicNav } from './PublicNav';
import { PublicFooter } from './PublicFooter';

const previewPeople = [
  { id: '@I1@', x: 33, y: 16, color: 0 }, { id: '@I2@', x: 67, y: 16, color: 1 },
  { id: '@I3@', x: 18, y: 50, color: 0 }, { id: '@I5@', x: 50, y: 50, color: 2 },
  { id: '@I4@', x: 82, y: 50, color: 3 }, { id: '@I6@', x: 18, y: 84, color: 4 },
  { id: '@I7@', x: 50, y: 84, color: 1 },
];
const previewLinks = [
  { d: 'M330 64 H670 M500 64 V132 H180 V200 M500 132 H820 V200', ids: ['@I1@', '@I2@', '@I3@', '@I4@'] },
  { d: 'M180 200 H500 M340 200 V270 H180 V336 M340 270 H500 V336', ids: ['@I3@', '@I5@', '@I6@', '@I7@'] },
];

type Props = { preview: Person[]; dragging: boolean; open: () => void; onDemo: (id?: string) => void; settings: React.ReactNode };

export function Landing({ preview, dragging, open, onDemo, settings }: Props) {
  const { copy, locale } = useViewer();
  const [selected, setSelected] = useState('@I3@');
  const current = preview.find(person => person.id === selected);
  return <div className="landing">
    <a className="skip-link" href="#main-content">{copy.skip}</a>
    <PublicNav locale={locale} settings={settings} />

    <main className="landing-main shell" id="main-content" tabIndex={-1}>
      <div className="hero-copy">
        <div className="hero-mark">
          <p className="eyebrow mono"><span className="signal" />{copy.viewerLabel}</p>
          <div className="hero-wordmark" aria-hidden="true">Family<span>OS</span></div>
          <img className="mascot" src="/mascot.svg" alt="" width="184" height="152" fetchPriority="high" />
        </div>
        <h1>{copy.slogan.slice(0, 2).map(line => <span key={line}>{line} </span>)}<em>{copy.slogan[2]}</em></h1>
        <p className="hero-description">{copy.description}</p>
        <div className="hero-actions flex flex-wrap items-center">
          <button className="button primary" onClick={open}><FileUp size={17} />{copy.open}</button>
          <a className="button secondary" href={localPath(locale, '/app?demo')} onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            onDemo();
          }}>{copy.demo}<ArrowRight size={16} /></a>
        </div>
        <button className={'drop-hint mono' + (dragging ? ' drop-active' : '')} onClick={open}>
          <ArrowDownToLine size={14} /> {copy.drop}
        </button>
      </div>

      <section className="preview-window" aria-label={copy.interactivePreview}>
        <div className="window-bar">
          <div className="window-lights" aria-hidden="true"><i /><i /><i /></div>
          <span className="mono preview-filename"><GitBranch size={14} />{copy.demoFile}</span>
          <span className="mono demo-indicator"><i />{copy.demoBadge.toUpperCase()}</span>
        </div>
        <div className="preview-body">
          <div className="preview-heading"><span>{copy.preview}</span><span className="mono">{copy.treePreview.toUpperCase()}</span></div>
          <div className="preview-map">
            <svg aria-hidden="true" viewBox="0 0 1000 400" preserveAspectRatio="none">
              {previewLinks.map(link => <path key={link.d} d={link.d} pathLength="1"
                className={link.ids.includes(selected) ? 'connected' : ''} />)}
            </svg>
            {previewPeople.map(node => {
              const person = preview.find(person => person.id === node.id);
              if (!person) return null;
              return <button className="preview-card" data-selected={selected === node.id} key={node.id}
                style={{ left: node.x + '%', top: node.y + '%' }} data-color={node.color} aria-pressed={selected === node.id}
                onClick={() => setSelected(node.id)}>
                <Avatar id={person.id} />
                <span className="preview-identity"><strong>{displayName(person, copy.unnamed)}</strong><small className="mono">{localizedYears(lifeYears(person), locale)}</small></span>
              </button>;
            })}
          </div>
        </div>
        <div className="preview-footer">
          <span className="mono"><MousePointer2 size={13} /> <span>{current ? displayName(current) : copy.previewCaption}</span></span>
          <button onClick={() => onDemo(selected)}>{copy.profile}<ArrowUpRight size={14} /></button>
        </div>
      </section>
    </main>

    <PublicFooter locale={locale} />
  </div>;
}
