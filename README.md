# FamilyOS

*Every family has lore. Explore yours.*

FamilyOS is an open-source, browser-based GEDCOM viewer. Open a family history file, see every branch, find a person and follow their immediate relatives. The viewer keeps imported records on your device.

## Features

- Choose or drop a local `.ged` or `.gedcom` file at `/` or `/app`. The landing page transfers the selected file directly to the workspace in memory.
- Pan, zoom and fit the entire graph, including disconnected branches and isolated people. The canvas reveals names and then detailed cards as you zoom in.
- Search by name or surname, including alternate names, with accent-insensitive matching. Navigate from results or profiles using a keyboard, pointer or touch.
- Inspect recorded vital dates, places, notes, source citations and links to parents, partners, children and siblings. Dashed lines identify qualified or backwards links.
- Try the fictional Harborwick demo with 64 people, 23 families and five components.

## Development

Use Node.js 22.23.4 or later and pnpm 11.25.0.

| Command | Purpose |
| --- | --- |
| `pnpm install --frozen-lockfile` | Install the locked dependencies |
| `pnpm dev` | Run the Astro development server |
| `pnpm check` | Run strict Astro and TypeScript checks |
| `pnpm test` | Run the Node test suite |
| `pnpm build` | Generate the static site in `dist/` |
| `pnpm preview` | Serve the production build locally |
| `pnpm exec playwright install chromium` | Install the browser for end-to-end tests |
| `pnpm test:e2e` | Test the production build and run the 1,000-person browser benchmark |

Run `pnpm build` before `pnpm test:e2e`. Set `FAMILYOS_CHROME_CHANNEL=chrome` to use an installed Google Chrome. Free port 4321 before running the end-to-end suite so Playwright can start its own preview server. Screenshots are written to `test-results/`.

## Architecture

- `src/pages` contains the two static Astro entry points. A hydrated React island owns the in-memory session and keeps local files available across in-app navigation.
- `src/genealogy` contains the parser adapter, domain model, family and search indexes, and deterministic graph layout. The parser adapter uses the MIT-licensed TreeViz GEDCOM parser, which currently supports both target formats and modern browsers. FamilyOS preserves original date text and keeps ambiguous references unresolved. [TreeViz parser documentation](https://github.com/idavidka/gedcom-parser)
- `src/graph` contains the Canvas 2D renderer and D3 Zoom camera. SVG keeps the small interactive landing preview easy to author. A full workspace SVG would offer DOM-level interaction for each person and link at the cost of maintaining those elements at overview scale. The workspace uses a frame-coalesced canvas with viewport culling and HTML search and profiles as a keyboard-accessible way to reach the same records.
- `src/styles` and `src/ui` contain Tailwind design tokens, avatar colors and shared English UI labels. Fontsource serves Space Grotesk and JetBrains Mono from the site. Motion handles profile transitions and Lucide provides UI icons.
- `src/demo` contains the fictional GEDCOM used by the landing preview and the workspace demo. `tests/fixtures` contains independent synthetic data, including the 1,000-person benchmark generator.

## GEDCOM compatibility

FamilyOS targets the viewer subset of GEDCOM 5.5.1 and 7.0. Automated fixtures exercise UTF-8 and BOM-marked UTF-16, names and surnames, BIRT and DEAT dates and places, multiple partnerships, FAMC/FAMS and family-side membership, PEDI and STAT qualifiers, inline and shared notes, and source citations. Date strings such as `BET 1901 AND 1904` retain their recorded wording in profiles.

Malformed records can produce import notes. Duplicate people remain separate and links pointing to an ambiguous ID remain unresolved. Cyclic pedigrees are laid out best-effort with backwards links dashed. The layout uses reported family membership and never infers a relationship from matching names.

The viewer skips media and unsupported extension tags. ANSEL, legacy non-UTF encodings, GEDZIP, general event browsing, and full GEDCOM validation are outside the current viewer subset. Large files have no person-count cap. Import and layout currently run on the main thread, and complex pedigrees can produce crossing links. Fullscreen availability depends on the browser.

## Privacy

The browser reads the file through the File API and builds the tree in memory. FamilyOS does not upload local files, store their contents or filenames, send analytics, or add imported information to URLs or logs. Closing or replacing a file discards its tree, profile and search index. Refreshing clears the session. Notes and citations render as text, and imported media URLs are ignored.

## Phase 1 benchmark

The production build opened a synthetic file with 1,000 people, 325 families and 25 branches in headless Chrome 159.0.8154.113 on Windows with an Intel Core i5-13450HX and a 1280 × 720 viewport. This is one local run of the Playwright fixture.

| Measurement | Result | Samples |
| --- | --- | --- |
| File selection event to first overview draw | 105.4 ms | 1 |
| Drag event to frame callback completion | 1.5 ms median, 2.0 ms p95 | 24 |
| Wheel event to frame callback completion | 1.9 ms median, 3.0 ms p95 | 14 |
| Search input to results in the DOM | 1.3 ms | 1 |

Drag and wheel measurements are browser-side timing proxies. They exclude display latency. The overview includes all 1,000 people, and the suite also checks that a 1,001-person file is imported without truncation.

## License

FamilyOS is available under the MIT license. See [LICENSE](./LICENSE).
