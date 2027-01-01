import { format, messages } from './messages.ts';
import type { Locale } from './locale.ts';
import type { ImportIssue } from '../genealogy/model.ts';

export function issueText(issue: ImportIssue, locale: Locale) {
  const template = messages(locale)[issue.key];
  return 'values' in issue ? format(template, issue.values) : template;
}

export function localizedYears(summary: string, locale: Locale) {
  const copy = messages(locale);
  const year = (value: string) => value.startsWith('c. ') ? format(copy.approxPrefix, { year: value.slice(3) }) : value;
  if (summary.startsWith('b. ')) return format(copy.bornPrefix, { year: year(summary.slice(3)) });
  if (summary.startsWith('d. ')) return format(copy.diedPrefix, { year: year(summary.slice(3)) });
  return summary.split(' – ').map(year).join(' – ');
}
