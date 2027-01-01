---
title: "Cómo solucionar problemas al importar un GEDCOM"
description: "Identifica archivos comprimidos, árboles vacíos, codificaciones incompatibles y vínculos ausentes."
category: Troubleshooting
order: 6
keywords: ["inválido","vacío","utf-8","ansel","zip","retraso","duplicado"]
related: ["open-gedcom","what-is-gedcom"]
---
Lee el aviso del explorador. Puedes probar otra exportación local sin enviar el archivo a un servicio de reparación.

## El archivo se rechaza o está vacío

1. Confirma que termina en `.ged` o `.gedcom`. Cambiar la extensión de un PDF, una página web o un proyecto no los convierte en GEDCOM.
2. Si viene en un ZIP común, extrae el archivo independiente. FamilyOS no abre paquetes GEDZIP. [Especificación de GEDCOM 7](https://gedcom.io/specifications/FamilySearchGEDCOMv7.html)
3. Si no hay personas, comprueba que exportaste un árbol o una rama con registros. Prueba a exportar de nuevo si la descarga quedó incompleta.

## Los nombres no se leen bien

Si puedes, vuelve a exportar en UTF-8. FamilyOS acepta UTF-8 y UTF-16 con marca de orden de bytes. Las codificaciones antiguas, como ANSEL, pueden requerir otra exportación. Conserva el original mientras compruebas los acentos y nombres. [Especificaciones oficiales](https://gedcom.io/specs/)

## Faltan personas o vínculos

Ajusta todo el árbol y busca por nombre o apellido. Una persona puede estar en una rama desconectada. Revisa **Notas de importación** si aparece: las referencias ausentes y los identificadores duplicados pueden impedir que se dibujen vínculos. Compara con el árbol original.

## Un árbol grande tarda en abrir

Espera a que el navegador procese y dibuje el árbol. Si falta memoria, cierra otras pestañas o prueba con una rama menor. Usa el [ejemplo ficticio](/samples/harborwick.ged) para verificar si el problema se repite. Para informar de un error, usa datos ficticios que permitan reproducirlo.
