---
title: "Come risolvere i problemi di importazione GEDCOM"
description: "Riconosci archivi compressi, alberi vuoti, codifiche incompatibili e collegamenti mancanti."
category: Troubleshooting
order: 6
keywords: ["non valido","vuoto","utf-8","ansel","zip","lentezza","duplicati"]
related: ["open-gedcom","what-is-gedcom"]
---
Leggi il messaggio nello spazio genealogico. Puoi riprovare con un’altra esportazione locale senza inviare il file a un servizio di riparazione.

## Il file viene rifiutato o è vuoto

1. Controlla che abbia estensione `.ged` o `.gedcom`. Rinominare un PDF, una pagina o un progetto non li converte.
2. Se il download è uno ZIP comune, estrai il GEDCOM. FamilyOS non apre i pacchetti GEDZIP. [Specifica GEDCOM 7](https://gedcom.io/specifications/FamilySearchGEDCOMv7.html)
3. Se il file non contiene persone, verifica l’albero o il ramo selezionato. Una nuova esportazione può correggere un download incompleto.

## I nomi sono illeggibili

Se possibile, esporta in UTF-8. FamilyOS legge UTF-8 e UTF-16 con indicatore dell’ordine dei byte. Codifiche obsolete come ANSEL possono richiedere un’altra esportazione. Conserva l’originale finché non hai controllato nomi e accenti. [Specifiche GEDCOM](https://gedcom.io/specs/)

## Mancano persone o legami

Inquadra tutto l’albero e cerca per nome o cognome. La persona potrebbe appartenere a un ramo scollegato. Apri le **Note sull’importazione**: riferimenti mancanti o identificativi duplicati possono impedire di tracciare le parentele. Confronta il file con l’originale.

## Un albero grande è lento

Attendi che il browser legga e disponga le schede. Se scarseggia la memoria, chiudi altre schede o esporta un ramo minore. Usa l’[esempio di fantasia](/samples/harborwick.ged) come confronto. Segnala eventuali problemi con dati di fantasia o anonimizzati.
