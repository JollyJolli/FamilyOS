---
title: Fix common GEDCOM import problems
description: Diagnose ZIP files, empty trees, unreadable text, missing relatives and slow imports.
category: Troubleshooting
order: 6
keywords: [invalid, broken, empty, encoded, characters, ANSEL, UTF-8, zip, GEDZIP, disconnected, crash, duplicates]
related: [open-gedcom, what-is-gedcom]
---
Start with the message in the workspace. You can retry with another local export without sending the file to a repair service.

## The file is rejected or empty

1. Check that the downloaded file ends in `.ged` or `.gedcom`. An archive, webpage, PDF or genealogy program’s project file needs its own export step. Renaming the extension does not convert it.
2. If it is an ordinary ZIP with a GEDCOM inside, extract the archive and select the standalone file. FamilyOS does not unpack GEDZIP bundles. [GEDCOM 7 format and GEDZIP specification](https://gedcom.io/specifications/FamilySearchGEDCOMv7.html)
3. If the workspace reports no people, return to the exporter and check that you selected a tree or branch with individuals. A new export can also fix a partially downloaded file.

## Names display incorrectly

Re-export in **UTF-8**, if the source program offers an encoding choice. FamilyOS reads UTF-8 and UTF-16 with a byte order mark. ANSEL and other legacy encodings may need re-exporting through the source program. Keep the unmodified original until you’ve checked initials, accents and names in other scripts. [Official GEDCOM specifications](https://gedcom.io/specs/)

## People or relationships are missing

Choose **Fit entire tree**, then search for a person by name or surname. A person can be present in a disconnected branch or isolated when the file has no recorded link. Open **Import notes** if it appears. Missing references or duplicate record identifiers may prevent FamilyOS from drawing a link. Compare with the source tree before treating the export as complete.

## A large tree takes time

Give the browser time to parse the file and lay out the graph. If the tab runs low on memory, close other busy tabs or export a smaller branch for inspection. Try the [fictional sample](/samples/harborwick.ged) to see whether the issue also occurs with a known file. When reporting a bug, use a fictional or anonymized example that still reproduces it.
