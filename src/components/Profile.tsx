import { ArrowUpRight, X } from 'lucide-react';
import { motion } from 'motion/react';
import { avatarIndex, displayName, initials, lifeYears, type Genealogy, type Person, type VitalEvent } from '../genealogy/model';
import { relatives, type FamilyIndex } from '../genealogy/relationships';
import { copy } from '../ui/strings';

type Props = { person: Person; data: Genealogy; index: FamilyIndex; close: () => void; onSelect: (id: string) => void };

export function Profile({ person, data, index, close, onSelect }: Props) {
  const family = relatives(index, person.id);
  const noteList = [...person.notes, ...person.birth.flatMap(event => event.notes), ...person.death.flatMap(event => event.notes)];
  const citations = [...person.sources, ...person.birth.flatMap(event => event.sources), ...person.death.flatMap(event => event.sources)];
  const hasEvents = person.birth.length > 0 || person.death.length > 0;
  const sections = ['parents', 'partners', 'children', 'siblings'] as const;

  function eventRows(label: string, events: VitalEvent[]) {
    return events.map((event, index) => <div className="vital" key={index}><dt>{label}</dt>
      <dd>{event.date || event.place ? <>{event.date && <span>{event.date}</span>}{event.place && <span>{event.place}</span>}</> : 'Recorded'}</dd>
    </div>);
  }

  return <motion.aside className="profile" aria-label={copy.profile}
    initial={{ x: 18, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 18, opacity: 0 }}
    transition={{ type: 'spring', duration: .29, bounce: .06 }}>
    <div className="profile-bar"><span className="mono">{copy.profile}</span><button className="icon-button" aria-label={copy.closeProfile}
      title={copy.closeProfile} onClick={close}><X size={17} /></button></div>
    <div className="profile-scroll" key={person.id}>
      <div className="profile-identity">
        <span className={'avatar avatar-' + avatarIndex(person.id)}>{initials(person)}</span>
        <h2>{displayName(person)}</h2>
        <p className="mono">{[lifeYears(person), person.recordId].filter(Boolean).join('  ·  ')}</p>
      </div>
      {hasEvents && <dl className="vitals">{eventRows(copy.birth, person.birth)}{eventRows(copy.death, person.death)}</dl>}
      {person.names.length > 1 && <section><h3>{copy.names}</h3><ul>{person.names.slice(1).map((name, i) => <li key={i}>{name.full}</li>)}</ul></section>}
      {sections.map(section => family[section].length > 0 && <section key={section}>
        <h3>{copy[section]} <small>{family[section].length}</small></h3>
        <ul className="relative-list">{family[section].map(({ person: id, link }, index) => {
          const relative = data.people.get(id);
          if (!relative) return null;
          return <li key={id + index}><button onClick={() => onSelect(id)}>
            <span className={'avatar avatar-' + avatarIndex(relative.id)}>{initials(relative)}</span>
            <span><strong>{displayName(relative)}</strong>
              {(link?.pedigree || link?.status) && <small>{[link.pedigree, link.status].filter(Boolean).join(' · ')}</small>}
            </span><ArrowUpRight size={14} />
          </button></li>;
        })}</ul>
      </section>)}
      {noteList.length > 0 && <section><h3>{copy.notes}</h3><ul className="record-text">
        {noteList.map((note, i) => <li key={i}>{note.text}{note.reference && <small className="mono">{note.reference}</small>}</li>)}
      </ul></section>}
      {citations.length > 0 && <section><h3>{copy.sources}</h3><ul className="record-text">
        {citations.map((source, i) => <li key={i}>
          {source.title}{source.page && <span>{source.page}</span>}{source.text && <span>{source.text}</span>}
          {source.reference && <small className="mono">{source.reference}</small>}
        </li>)}
      </ul></section>}
      {!hasEvents && person.names.length <= 1 && !noteList.length && !citations.length
        && sections.every(section => !family[section].length) && <p className="profile-empty">{copy.noDetails}</p>}
    </div>
  </motion.aside>;
}
