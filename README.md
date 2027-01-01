# FamilyOS

**[Open FamilyOS](https://familyos.formen.cc/)** · [Try the fictional demo](https://familyos.formen.cc/app?demo) · [GEDCOM guides](https://familyos.formen.cc/guides)

*Every family has lore. Explore yours.*

FamilyOS is a free, open-source GEDCOM viewer you can use without registering. Open a family tree export in your browser, find a person, and follow their relatives across an interactive canvas. Your file stays on your device.

![FamilyOS homepage with the mascot and an interactive preview of the fictional Harborwick family](docs/screenshots/landing.png)

![FamilyOS workspace centered on fictional person Mara Vale, with family links, a minimap, and a profile panel](docs/screenshots/workspace.png)

Both screenshots show the fictional Harborwick demo.

## What you can do

- Open or drop a `.ged` or `.gedcom` file, then zoom out to see the whole tree, including disconnected branches and isolated people.
- Search by name, surname, or alternate name. Open a profile to see recorded dates, places, notes, and source citations.
- Navigate through parents, partners, children, and siblings. Focus on immediate family, use the minimap, or revisit previous views.
- Explore the fictional demo with 64 people and five branches. Use **Help** to start the optional tour.

## Your file stays local

FamilyOS reads your GEDCOM in browser memory. There’s no upload or account. Closing or replacing a tree clears the workspace’s copy, and your original file stays intact. Notes and citations are displayed as text, and the viewer leaves linked media unopened. In Vercel production builds, Vercel Web Analytics measures public page visits without cookies. Page URLs exclude query strings and fragments. Workspace visits (including in-page navigation), filenames, GEDCOM contents, searches, and profiles are excluded. Enable Web Analytics in the Vercel project before deploying. [Read the privacy page](https://familyos.formen.cc/privacy).

## Run locally

Use Node.js 22.23.4 or later and pnpm 11.25.0.

```sh
git clone https://github.com/JollyJolli/FamilyOS.git
cd FamilyOS
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:4321](http://localhost:4321/) unless Astro prints a different port.

| Command | Purpose |
| --- | --- |
| `pnpm check` | Run Astro and strict TypeScript checks |
| `pnpm test` | Run genealogy unit tests |
| `pnpm build` | Generate the static site in `dist/` |
| `pnpm preview` | Serve the production build locally |
| `pnpm exec playwright install chromium` | Install the browser for end-to-end tests |
| `pnpm test:e2e` | Test the production build, including the 1,000-person fixtures |

Build before running the browser suite. Free port 4321 or set `FAMILYOS_TEST_PORT` to another port. Set `FAMILYOS_CHROME_CHANNEL=chrome` to use an installed Google Chrome. Browser screenshots are saved to `test-results/`.

## Contribute

Open an [issue](https://github.com/JollyJolli/FamilyOS/issues) to report a bug or discuss an idea. For a pull request, describe the change and list the checks you ran. Read [AGENTS.md](./AGENTS.md) for the project’s privacy, layout, and verification guidelines. Use fictional people in fixtures, screenshots, and bug reproductions. Keep personal GEDCOM files out of issues and pull requests.

Astro serves the public site and a React workspace. Parsing, relationship queries, and layout live in `src/genealogy`. Canvas rendering and D3 Zoom live in `src/graph`. The tracked `src/demo/harborwick.ged` powers the fictional demo and the downloadable sample.

## GEDCOM compatibility

FamilyOS supports the viewer subset of GEDCOM 5.5.1 and 7.0. It reads UTF-8 and BOM-marked UTF-16 and preserves date qualifiers such as `BET 1901 AND 1904`. The workspace surfaces missing or ambiguous references. For legacy encodings such as ANSEL, re-export as UTF-8. For ordinary ZIP downloads, extract the standalone GEDCOM first. GEDZIP bundles and attached media are outside the viewer’s scope.

Import and layout currently run on the main thread. Complex pedigrees can produce crossing links. Browser tests exercise both connected and disconnected 1,000-person trees, and the viewer has no person-count cap.

## License

[MIT](./LICENSE)
