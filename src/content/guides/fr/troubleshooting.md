---
title: "Résoudre les problèmes d’importation GEDCOM"
description: "Repère les fichiers ZIP, les arbres vides, les encodages incompatibles et les liens manquants."
category: Troubleshooting
order: 6
keywords: ["invalide","vide","utf-8","ansel","zip","lenteur","doublons"]
related: ["open-gedcom","what-is-gedcom"]
---
Lis le message affiché dans l’espace généalogique. Tu peux essayer un nouvel export sur ton appareil sans envoyer le fichier à un service de réparation.

## Le fichier est refusé ou vide

1. Vérifie son extension, `.ged` ou `.gedcom`. Renommer un PDF, une page web ou un projet ne convertit pas son contenu.
2. Si le téléchargement est un ZIP classique, extrais le GEDCOM seul. FamilyOS ne traite pas les archives GEDZIP. [Spécification GEDCOM 7](https://gedcom.io/specifications/FamilySearchGEDCOMv7.html)
3. Si aucune personne n’apparaît, vérifie la sélection de l’arbre ou de la branche. Un nouvel export peut remplacer un fichier téléchargé partiellement.

## Les noms s’affichent mal

Choisis UTF-8 si le logiciel le propose. FamilyOS lit UTF-8 et UTF-16 avec marque d’ordre des octets. Pour un encodage ancien comme ANSEL, un nouvel export peut être nécessaire. Garde l’original le temps de vérifier les accents et l’écriture des noms. [Spécifications officielles](https://gedcom.io/specs/)

## Des personnes ou des liens manquent

Affiche l’arbre entier et cherche par prénom ou nom. Une personne peut se trouver sur une branche séparée. Lis les **Notes d’importation**. Des identifiants en double ou des références absentes peuvent empêcher le tracé de certains liens. Compare avec l’arbre source.

## Un grand arbre met du temps à s’ouvrir

Laisse au navigateur le temps de lire et de disposer l’arbre. S’il manque de mémoire, ferme des onglets ou exporte une branche plus petite. Essaie [l’exemple fictif](/samples/harborwick.ged) pour isoler le problème. Pour signaler un bogue, utilise des données fictives ou anonymisées.
