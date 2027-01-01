---
title: "Häufige Probleme beim GEDCOM-Import beheben"
description: "Erkenne ZIP-Dateien, leere Stammbäume, unbekannte Kodierungen und fehlende Verbindungen."
category: Troubleshooting
order: 6
keywords: ["ungültig","leer","UTF-8","ANSEL","ZIP","GEDZIP","langsam","doppelt"]
related: ["open-gedcom","what-is-gedcom"]
---
Lies zuerst die Meldung in der Stammbaum-Ansicht. Du kannst einen anderen lokalen Export probieren, ohne deine Datei an einen Reparaturdienst zu schicken.

## Die Datei wird abgelehnt oder ist leer

1. Prüfe die Endung `.ged` oder `.gedcom`. Das Umbenennen eines PDFs, einer Webseite oder einer Projektdatei wandelt sie nicht um.
2. Entpacke bei einer gewöhnlichen ZIP-Datei das einzelne GEDCOM. FamilyOS öffnet keine GEDZIP-Pakete. [GEDCOM-7-Spezifikation](https://gedcom.io/specifications/FamilySearchGEDCOMv7.html)
3. Falls keine Personen enthalten sind, prüfe die Auswahl des Baums oder Zweigs. Bei einem unvollständigen Download hilft ein neuer Export.

## Namen sehen falsch aus

Exportiere möglichst in UTF-8. FamilyOS liest UTF-8 und UTF-16 mit Byte Order Mark. Ältere Kodierungen wie ANSEL benötigen gegebenenfalls einen neuen Export. Behalte das Original, bis du Namen und Sonderzeichen geprüft hast. [Offizielle Spezifikationen](https://gedcom.io/specs/)

## Personen oder Beziehungen fehlen

Passe den ganzen Baum ein und suche per Name. Die Person kann in einem getrennten Zweig liegen. Lies die **Importhinweise**, wenn sie erscheinen. Fehlende Verweise oder doppelte Kennungen können Verbindungen verhindern. Vergleiche die Datei mit dem Ausgangsbaum.

## Ein großer Stammbaum braucht länger

Warte, bis der Browser die Datei verarbeitet und angeordnet hat. Bei Speichermangel schließe andere Tabs oder exportiere einen kleineren Zweig. Mit der [fiktiven Beispieldatei](/samples/harborwick.ged) kannst du Fehler eingrenzen. Verwende für Fehlermeldungen fiktive oder anonymisierte Daten.
