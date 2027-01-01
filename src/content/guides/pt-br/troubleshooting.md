---
title: "Como resolver problemas ao importar um GEDCOM"
description: "Identifique arquivos compactados, árvores vazias, codificação incompatível e parentescos ausentes."
category: Troubleshooting
order: 6
keywords: ["inválido","vazio","utf-8","ansel","zip","lentidão","duplicado"]
related: ["open-gedcom","what-is-gedcom"]
---
Leia o aviso no explorador. Você pode tentar outra exportação local sem enviar o arquivo a um serviço de reparo.

## O arquivo foi rejeitado ou está vazio

1. Confira se a extensão é `.ged` ou `.gedcom`. Renomear um PDF, página ou arquivo de projeto não converte os dados.
2. Se veio em um ZIP comum, extraia o GEDCOM avulso. O FamilyOS não abre pacotes GEDZIP. [Especificação do GEDCOM 7](https://gedcom.io/specifications/FamilySearchGEDCOMv7.html)
3. Se não houver pessoas, confira o ramo selecionado na hora de exportar. Tente exportar novamente se o download estiver incompleto.

## Os nomes aparecem incorretos

Exporte em UTF-8 se puder. O FamilyOS lê UTF-8 e UTF-16 com marca de ordem de bytes. Codificações antigas como ANSEL podem exigir nova exportação. Guarde o original até conferir os acentos e os nomes. [Especificações oficiais](https://gedcom.io/specs/)

## Faltam pessoas ou vínculos

Enquadre a árvore inteira e busque por nome ou sobrenome. A pessoa pode estar em um ramo desconectado. Consulte as **Notas da importação**. Referências ausentes ou identificadores duplicados podem impedir que vínculos apareçam. Confira a árvore original.

## Uma árvore grande demora

Dê tempo ao navegador para processar e organizar a árvore. Se faltar memória, feche abas pesadas ou exporte um ramo menor. Use o [exemplo fictício](/samples/harborwick.ged) para comparar. Ao relatar um erro, use um exemplo fictício ou anonimizado que ainda reproduza o problema.
