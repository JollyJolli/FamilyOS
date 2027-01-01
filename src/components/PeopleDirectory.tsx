import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useViewer } from '../i18n/viewer';
import { countLabel } from '../i18n/messages';
import { displayName, lifeYears, type Person } from '../genealogy/model';
import { localizedYears } from '../i18n/records';
import { AccessibleDialog } from './AccessibleDialog';

export function PeopleDirectory({ close, search, select }: {
  close: () => void; search: (query: string) => Person[]; select: (id: string) => void;
}) {
  const { copy, locale } = useViewer();
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(40);
  const results = useMemo(() => search(query), [query, search]);
  return <AccessibleDialog title={copy.textTree} closeLabel={copy.closeTextTree} onClose={close} wide>
    <p>{copy.textTreeHelp}</p>
    <label className="directory-search">{copy.search}
      <input type="search" value={query} placeholder={copy.searchPlaceholder} onChange={event => {
        setQuery(event.target.value);
        setLimit(40);
      }} />
    </label>
    <p role="status">{results.length ? countLabel(locale, results.length, copy.match, copy.matches) : copy.noResults}</p>
    <ul className="relative-list">
      {results.slice(0, limit).map(person => <li key={person.id}>
        <button type="button" onClick={() => select(person.id)}>
          <span><strong>{displayName(person, copy.unnamed)}</strong>
            <small>{[localizedYears(lifeYears(person), locale), person.recordId].filter(Boolean).join(' · ')}</small>
          </span><ArrowUpRight size={16} />
        </button>
      </li>)}
    </ul>
    {limit < results.length && <button className="button secondary" onClick={() => setLimit(limit + 40)}>{copy.morePeople}</button>}
  </AccessibleDialog>;
}
