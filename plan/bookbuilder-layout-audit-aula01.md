# Auditoria de Layout — Aula 01 GitHub Copilot

Data: 2026-06-22
Arquivo auditado: [output/aula01.html](../bookbuilder/output/aula01.html)
Fonte principal: [books/github-copilot/aula01/aula-01-ecossistema-github-copilot-paradigma-agentico.md](../books/github-copilot/aula01/aula-01-ecossistema-github-copilot-paradigma-agentico.md)

## Resumo executivo

O livro está visualmente quebrado em pontos estruturais, não só em detalhes de estilo. Os problemas mais graves são:

1. A capa está recebendo conteúdo do capítulo inteiro, incluindo frontmatter YAML e seções subsequentes.
2. Há duplicação de headings em várias páginas, especialmente em "Objetivos de Aprendizagem".
3. Componentes de diagrama e mindmap estão exibindo HTML/markdown escapado em vez de um diagrama renderizado.
4. A estrutura de página fica inconsistente entre a capa, páginas normais e páginas full-page.

## Problemas observados

### 1) Frontmatter e conteúdo do capítulo vazando para a capa
- Na primeira página, o conteúdo da capa inclui o frontmatter YAML como texto visível.
- O título principal aparece vazio na árvore do DOM da capa.
- A seção de capa parece estar recebendo o markdown completo como fallback, em vez de um recorte específico da abertura do capítulo.

### 2) Headings duplicados
- A página de "Objetivos de Aprendizagem" mostra o heading duas vezes.
- O HTML renderizado contém mais headings do que a fonte original, o que indica que parte do título está sendo desenhada tanto pelo componente quanto pelo conteúdo bruto.
- O sintoma sugere que o conteúdo markdown ainda está indo para dentro do componente sem filtragem do heading original.

### 3) Diagramas e mindmap com conteúdo escapado
- As páginas full-page de diagrama e mindmap não exibem um SVG limpo.
- Em vez disso, aparecem blocos com HTML escapado e trechos do markdown como texto literal dentro de `<pre>`.
- Isso indica falha na etapa que deveria converter blocos Mermaid em SVG ou falha na entrega do `contentHtml` já processado.

### 4) Estrutura visual inconsistente entre tipos de página
- Algumas páginas aparecem com header/footer normais; outras entram como páginas especiais sem a mesma moldura visual.
- Não ficou claro, na renderização atual, quais páginas são intencionalmente full-page e quais perderam a estrutura normal por erro de classificação.

## Evidências rápidas

- HTML renderizado da página 1 mostra o frontmatter como texto visível e a capa contendo mais do que deveria.
- HTML renderizado da página 2 repete o heading de "Objetivos de Aprendizagem".
- HTML renderizado das páginas de mindmap/diagrama mostra código/HTML escapado no lugar de visualização gráfica.
- O número de headings no HTML é muito maior que o da fonte, o que reforça duplicação ou vazamento de conteúdo.

## Hipóteses técnicas para investigação

- O fallback de extração de markdown está devolvendo o capítulo inteiro quando não encontra match exato.
- A capa está usando `contentHtml` sem limitar a um trecho curto de abertura.
- A conversão Mermaid está falhando no fluxo final de renderização, mesmo com o HTML intermediário gerado.
- Há duplicação entre o heading do componente Svelte e o heading presente no markdown original renderizado dentro dele.

## Próximo passo sugerido

Antes de corrigir, revisar o fluxo de extração de conteúdo por componente e comparar, página a página, o HTML intermediário com o markdown original para separar:

- vazamento de conteúdo,
- duplicação de títulos,
- falha de Mermaid,
- e classificação errada de componentes.
