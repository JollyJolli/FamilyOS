import { useId, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { displayName, lifeYears, type Person } from '../genealogy/model';
import { useViewer } from '../i18n/viewer';
import { countLabel } from '../i18n/messages';
import { localizedYears } from '../i18n/records';

type Props = { search: (query: string) => Person[]; onSelect: (id: string) => void; input: RefObject<HTMLInputElement | null> };

export function PersonSearch({ search, onSelect, input }: Props) {
  const { copy, locale, prefs } = useViewer();
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [limit, setLimit] = useState(40);
  const matches = useMemo(() => search(query), [query, search]);
  const visible = matches.slice(0, limit);
  const show = open && visible.length > 0;

  function choose(person: Person) {
    setOpen(false);
    onSelect(person.id);
  }
  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape' && open) {
      event.stopPropagation();
      setOpen(false);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      const next = open ? Math.max(0, Math.min(visible.length - 1, active + (event.key === 'ArrowDown' ? 1 : -1))) : 0;
      setActive(next);
      list.current?.querySelector('[data-index="' + next + '"]')?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (show && visible[active]) choose(visible[active]);
      else setOpen(true);
    }
  }

  return <div className="search-wrap" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <div className="search-field">
      <Search size={16} />
      <input ref={input} type="text" role="combobox" aria-label={copy.search} aria-autocomplete="list"
        aria-expanded={show} aria-controls={show ? id : undefined} aria-activedescendant={show ? id + '-' + active : undefined}
        placeholder={copy.searchPlaceholder} value={query} onChange={event => {
          setQuery(event.target.value); setActive(0); setLimit(40); setOpen(true);
        }} onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onKeyDown={keyDown} />
      {query ? <button className="icon-button" aria-label={copy.clearSearch} onClick={() => {
        setQuery(''); setActive(0); input.current?.focus(); setOpen(true);
      }}><X size={15} /></button> : prefs.shortcuts && <kbd aria-hidden="true">/</kbd>}
    </div>
    {open && <div className="search-popover">
      <div className="search-meta mono" role="status">{matches.length ? countLabel(locale, matches.length, copy.match, copy.matches) : copy.noResults}</div>
      {show && <div className="search-results" ref={list} id={id} role="listbox" aria-label={copy.searchMatches}>
        {visible.map((person, index) => <div key={person.id} id={id + '-' + index} role="option" tabIndex={-1} aria-selected={active === index}
          data-index={index} className="search-result" onPointerMove={() => setActive(index)}
          onPointerDown={event => event.preventDefault()} onClick={() => choose(person)}>
          <span>{displayName(person, copy.unnamed)} <small>{localizedYears(lifeYears(person), locale) || person.recordId}</small></span><ArrowUpRight size={14} />
        </div>)}
      </div>}
      {visible.length < matches.length && <button className="search-more" onClick={() => setLimit(limit + 40)}>{copy.morePeople}</button>}
      {matches.length > 0 && <div className="search-meta search-hint mono">{copy.searchHint}</div>}
    </div>}
  </div>;
}
