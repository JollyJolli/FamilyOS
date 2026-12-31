# FamilyOS

*Every family has lore. Explore yours.*

FamilyOS is a browser-based GEDCOM viewer. Anyone can open a family history file without creating an account. Viewing keeps the file and all family data on the user's device.

## First release

Deliver one complete workflow. Open a GEDCOM, see every branch, find a person, inspect their family and return to the overview.

- At `/`, show the FamilyOS name and slogan, an open-file action and a working demo with fictional people. Keep the introduction short.
- At `/app`, accept a local `.ged` or `.gedcom` file by picker or drag and drop. Support direct visits. Explain invalid or empty files and make retry easy.
- Fit every imported person in the initial view, including disconnected branches and isolated people. Show person and family counts. Provide pan, zoom and fit-to-screen controls.
- Search by name or surname across the entire file. Selecting a result focuses it and opens a profile with available names, dates, places and links to immediate relatives. Let users close the file and open another.
- Optimize for responsive exploration and visual detail with 1,000 people. This is a benchmark target. Never truncate a larger file to meet it.
- Combine a professional workspace with OS-inspired panels and playful details. Keep the tree central, names readable and navigation obvious. Use humor sparingly and keep sensitive family events respectful.

## Scope boundaries

- Build a read-only browser app. Keep the original file intact. No accounts, backend, database or remote processing are needed.
- Later viewer features include guides, additional tree views, Connection Finder, Family Wrapped, Origins, Time Machine, Detective Mode, Family Lore, achievements, themes, localization and exports. Keep them in the roadmap until requested.
- Defer private links, collaborative editing, public family pages, a developer API and an offline PWA. Do not add infrastructure, dependencies or placeholder controls for future features.
- Phase 1 uses Astro, React, TypeScript, Tailwind CSS, pnpm, the TreeViz GEDCOM parser and a Canvas 2D workspace with D3 Zoom. Hosting remains undecided.

## Privacy and data integrity

- Parse and explore files locally. Keep family data and filenames out of network requests, analytics, URLs, crash reports and logs.
- Keep records in memory for the current session. Clear the previous tree, search index, selection and profile when closing or replacing a file.
- Use synthetic families for demos, fixtures, screenshots and benchmarks. Never commit a personal GEDCOM or an export derived from one.
- Treat imported text as untrusted data. Render it as text. Never execute markup or automatically load external media referenced in the file.
- Preserve record identifiers, source references, uncertain dates and relationship qualifiers where available. Keep reported facts distinct from calculated results and research hypotheses.
- Never merge people or add relationships based on a shared name, location or visual proximity. Report missing references and ambiguous identifiers rather than silently dropping people or guessing links.

## Design and engineering

- Keep GEDCOM parsing, the family model, relationship queries, layout and rendering independently testable. Screen coordinates and selection state belong outside the imported records.
- Treat family data as a graph. Account for multiple partners, adoption, shared ancestors, disconnected groups and malformed cycles. A repeated visual occurrence of a person must not inflate the unique person count.
- At overview scale, simplify labels while keeping each person represented. Restore details on zoom. Search must reach people in every group. Provide a clear way back to the full view.
- Support keyboard and touch navigation, visible focus, reduced motion and a searchable text alternative to the visual graph. Use more than color to distinguish uncertain connections.
- Work within the requested phase. Inspect the repository and existing conventions before changing files. Avoid unrelated rewrites and speculative dependencies.

## Verification

Use Node.js 22.23.4 or later and pnpm 11.25.0. Install dependencies with `pnpm install --frozen-lockfile` and run locally with `pnpm dev`.

- Run `pnpm check` for Astro and strict TypeScript diagnostics.
- Run `pnpm test` for the genealogy unit suite.
- Run `pnpm build` to generate the static site and `pnpm preview` to inspect it locally.
- Run `pnpm exec playwright install chromium` once, then `pnpm test:e2e` after building. Use `FAMILYOS_CHROME_CHANNEL=chrome` for installed Chrome. The browser suite includes the synthetic 1,000-person benchmark and desktop and mobile screenshots.

For changes to import, navigation or rendering, check the relevant cases below.

1. Open a synthetic file with two separate families and one isolated person. Verify that the imported, searchable and overview counts agree. Locate the isolated person, focus a family and return to the full view.
2. Include same-name people with distinct IDs, a shared ancestor, an uncertain date and a broken reference. Verify identity, uncertainty and diagnostics. Cyclic input must terminate safely.
3. Open a file with markup in a note and an external media reference. Check that the text is inert and the import, search and exploration send no family data off-device.
4. Benchmark a synthetic 1,000-person tree with multiple disconnected branches. Check overview coverage and close-up readability. Measure time to first usable overview and responsiveness during pan, zoom and search. Report the browser, device and measured results. Distinguish targets from measurements.
5. Check both entry points, the demo, invalid input and retry. Replace one tree with another and confirm that the previous records are no longer visible or searchable.

In the handoff, summarize changes, checks actually run, known limitations and decisions still open. Never claim an unrun check passed.
