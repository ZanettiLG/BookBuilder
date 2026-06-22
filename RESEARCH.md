# BookBuilder — Documento de Pesquisa e Arquitetura

> **Objetivo:** Criar um sistema que transforme livros em Markdown para DOCX ou PDF com estética limpa e padronizada, usando templates HTML+CSS customizáveis e LLM para seccionamento inteligente e seleção de templates.

**Data:** 2026-06-20  
**Status:** Pesquisa concluída — Arquitetura proposta para validação

---

## Índice

1. [Levantamento do Estado da Arte](#1-levantamento-do-estado-da-arte)
2. [Análise das Ferramentas Existentes](#2-análise-das-ferramentas-existentes)
3. [Taxonomia de Templates de Página](#3-taxonomia-de-templates-de-página)
4. [O Problema de Layout / Page-Fitting](#4-o-problema-de-layout--page-fitting)
5. [Papel do LLM na Pipeline](#5-papel-do-llm-na-pipeline)
6. [Arquitetura Proposta](#6-arquitetura-proposta)
7. [Comparação de Abordagens de Renderização](#7-comparação-de-abordagens-de-renderização)
8. [Riscos e Desafios Identificados](#8-riscos-e-desafios-identificados)
9. [Recomendação Final](#9-recomendação-final)
10. [Referências](#10-referências)

---

## 1. Levantamento do Estado da Arte

### 1.1 Ecossistema Markdown → PDF/DOCX

O ecossistema de conversão de Markdown para formatos de publicação está maduro, com diversas ferramentas consolidadas:

| Ferramenta | Input | Output | Customização | Licença |
|---|---|---|---|---|
| **Pandoc** | Markdown, +30 formatos | PDF, DOCX, EPUB, HTML, +20 | Templates + Lua Filters | GPL |
| **Quarto** | Markdown, Jupyter | HTML, PDF, DOCX, EPUB | YAML config + CSS/SCSS | MIT |
| **Jupyter Book** | Markdown, Jupyter | HTML, PDF | YAML + CSS | BSD-3 |
| **R Markdown / bookdown** | R Markdown | PDF, HTML, EPUB | LaTeX templates | GPL-3 |
| **MkDocs Material** | Markdown | HTML (site) | YAML + CSS/JS | MIT |
| **Typst** | Typst markup | PDF, HTML, PNG | Templates + scripting | Apache 2.0 |
| **md-to-pdf** | Markdown | PDF | CSS + frontmatter | MIT |
| **Pandoc + WeasyPrint** | Markdown → HTML → PDF | PDF | CSS @page rules | GPL + BSD |

### 1.2 Engines de Renderização HTML+CSS → PDF

A abordagem de usar HTML+CSS como formato intermediário para PDF é o padrão da indústria editorial moderna:

| Engine | Linguagem | Método | Destaques |
|---|---|---|---|
| **WeasyPrint** | Python | Renderização própria | Suporte a @page, @footnotes, PDF/A, PDF/UA, book templates |
| **Paged.js** | JavaScript | Polyfill browser + Puppeteer CLI | Chunker + Polisher, overflow handling, CSS Paged Media |
| **Prince XML** | C++ (comercial) | Renderização própria | Referência em CSS print, marginais, floats de página |
| **Vivliostyle** | JavaScript | Browser-based | Viewer + CLI, suporte a CSS page floats |
| **Typst** | Rust | Compilador próprio | Tipografia profissional, scripting, mais rápido que LaTeX |
| **wkhtmltopdf** | C++ | Qt WebKit | Legacy, manutenção lenta |

### 1.3 Geração Programática de DOCX

| Biblioteca | Linguagem | Capacidades |
|---|---|---|
| **python-docx** | Python | Criar/editar .docx, styles, sections, headers, tables, images |
| **docx.js** | JavaScript | Criar .docx no browser/Node |
| **Pandoc (docx writer)** | Haskell | Markdown → DOCX com reference docx para estilos |

---

## 2. Análise das Ferramentas Existentes

### 2.1 Por que nenhuma atende completamente ao requisito?

| Ferramenta | Atende? | Limitação |
|---|---|---|
| **Pandoc puro** | Parcialmente | Gera PDF via LaTeX (não HTML/CSS customizável). DOCX com templates limitados. |
| **Pandoc + WeasyPrint** | Quase | Pipeline maduro, mas sem seccionamento inteligente por LLM, sem page-fitting adaptativo. |
| **Quarto** | Quase | Muito focado em documentos científicos/técnicos. Templates menos flexíveis que HTML/CSS puro. |
| **Paged.js** | Parcialmente | Excelente para PDF, mas não gera DOCX. Requer Puppeteer. |
| **Nenhuma** | ❌ | Nenhuma ferramenta existente combina: **(1) Templates HTML+CSS customizáveis por URL**, **(2) LLM para seccionamento semântico + seleção de template**, **(3) Page-fitting que evita overflow**, **(4) Output PDF e DOCX unificado**. |

### 2.2 Oportunidade de Inovação

O gap está na **camada de inteligência editorial**: usar LLM para decidir como seccionar o conteúdo e qual template aplicar, com um algoritmo de encaixe (page-fitting) que garante que o conteúdo não ultrapasse os limites físicos da página.

Analogia: As ferramentas atuais são como **processadores de texto** (você define manualmente onde quebrar). Nosso sistema seria como um **designer editorial automatizado** que toma decisões de layout.

---

## 3. Taxonomia de Templates de Página

Com base na análise dos markdowns do projeto (12 aulas do curso de GitHub Copilot), identificamos uma taxonomia de tipos de conteúdo que precisam de templates específicos:

### 3.1 Tipos de Conteúdo Identificados

| Tipo de Conteúdo | Elemento Markdown | Frequência nos Exemplos |
|---|---|---|
| **Capa/Abertura** | Frontmatter + H1 | 1 por aula |
| **Objetivos de Aprendizagem** | Checklist (`- [ ]`) | 1 por aula |
| **Mapa Mental** | Mermaid diagram | 1 por aula |
| **Seção Teórica** | H2 + parágrafos | 3-6 por aula |
| **Código** | Code blocks (```) | 2-5 por aula |
| **Tabela Comparativa** | Tables | 1-3 por aula |
| **Diagrama** | Mermaid (flowchart, sequence) | 1-3 por aula |
| **Quick Check / Exercício** | Blockquote + lista | 2-4 por aula |
| **Callout / Dica** | Blockquote com bold inicial | 3-6 por aula |
| **Referência Cruzada** | Links internos | 5-10 por aula |
| **Resumo/Conclusão** | Último H2 + parágrafos | 1 por aula |

### 3.2 Templates Propostos (HTML+CSS)

Cada template é uma página HTML completa com CSS que define:

- Tamanho da página: A4 (210×297mm) ou Letter (215.9×279.4mm)
- Margens: variáveis por tipo de template
- Grid interno: áreas para título, corpo, imagens, notas laterais
- Tipografia: família, tamanhos, pesos, entrelinha
- Cores: paleta customizável via variáveis CSS
- Comportamento de overflow: `overflow: hidden` com mecanismo de corte

| Template ID | Nome | Área de Conteúdo (A4) | Uso |
|---|---|---|---|
| `cover` | Capa | 100% da página | Abertura de livro/capítulo |
| `objectives` | Objetivos | 80% centralizado + 10% top/bottom | Checklist de aprendizagem |
| `mindmap` | Mapa Mental | 90% área central | Diagramas Mermaid grandes |
| `theory` | Teoria | 75% corpo + 25% notas marginais | Texto teórico com notas |
| `theory-full` | Teoria (página cheia) | 85% corpo centralizado | Texto sem notas |
| `code` | Código | 70% código + 30% explicação | Blocos de código com descrição |
| `code-full` | Código (página cheia) | 90% código | Código que ocupa página inteira |
| `table` | Tabela | 85% tabela + 15% legenda | Tabelas comparativas |
| `diagram` | Diagrama | 80% diagrama + 20% descrição | Flowcharts, sequências |
| `exercise` | Exercício | 60% enunciado + 40% espaço resposta | Quick Checks práticos |
| `callout` | Destaque | 50% centralizado | Dicas, avisos, observações |
| `summary` | Resumo | 85% corpo | Fechamento de capítulo |
| `image` | Imagem | 80% imagem + 20% legenda | Imagens grandes |
| `mixed` | Misto | Grid 2-colunas | Texto + gráfico lado a lado |

### 3.3 Sistema de Customização

Os templates são arquivos HTML+CSS servidos via HTTP:

```
https://templates.bookbuilder.local/
  ├── cover/
  │   ├── template.html
  │   └── style.css
  ├── theory/
  │   ├── template.html
  │   └── style.css
  ├── code/
  │   ├── template.html
  │   └── style.css
  └── theme/
      ├── variables.css    (cores, fontes, espaçamentos)
      └── print.css        (@page rules, running headers)
```

Cada `template.html` define slots (usando `<slot>` ou data attributes) que são preenchidos com o conteúdo extraído:

```html
<!-- theory/template.html -->
<div class="page theory-layout" data-template="theory">
  <header class="page-header">
    <span class="chapter-title" data-slot="chapter-title"></span>
    <span class="page-number" data-slot="page-number"></span>
  </header>
  <main class="content-area" data-slot="content">
    <!-- Conteúdo da seção vai aqui -->
  </main>
  <aside class="margin-notes" data-slot="margin-notes">
    <!-- Notas marginais vão aqui -->
  </aside>
  <footer class="page-footer">
    <span data-slot="footer-text"></span>
  </footer>
</div>
```

---

## 4. O Problema de Layout / Page-Fitting

### 4.1 Definição Formal

O problema que queremos resolver é uma variante do **Bin Packing Problem** (problema de empacotamento) adaptado a documentos:

> **Dado:** Um conjunto de seções de conteúdo $S = \{s_1, s_2, ..., s_n\}$, cada uma com altura estimada $h(s_i)$ em mm, e uma sequência de páginas $P = \{p_1, p_2, ...\}$ cada uma com altura útil $H$ (altura da página - margens).
>
> **Restrição adicional:** Certos tipos de seção não podem ser divididos entre páginas (ex: diagramas, tabelas, código).
>
> **Objetivo:** Atribuir seções a páginas de forma a **maximizar o preenchimento** de cada página (minimizar espaço vazio) respeitando que $\sum h(s_i) \leq H$ para cada página $p_j$, e que seções indivisíveis não sejam quebradas.

### 4.2 Abordagens Algorítmicas

#### A) First-Fit Decreasing (FFD) — Recomendado

```
1. Estimar altura de cada seção (via LLM + heurística de contagem de caracteres)
2. Ordenar seções por altura decrescente
3. Para cada seção:
   a. Tentar encaixar na primeira página que tiver espaço suficiente
   b. Se não couber em nenhuma página existente, criar nova página
4. Se uma seção é maior que uma página (ex: código longo), marcá-la como "continuada"
   e permitir quebra entre páginas com indicador visual
```

**Vantagens:**
- Rápido: $O(n \log n)$
- Razão de aproximação: $\frac{11}{9} \text{OPT} + \frac{6}{9}$ (≈ 1.22 do ótimo)
- Fácil de implementar
- Comportamento previsível

#### B) Best-Fit Decreasing (BFD)

Similar ao FFD, mas coloca cada seção na página que ficará mais cheia (menos espaço restante). Performance similar, mas pode reduzir fragmentação.

#### C) Abordagem Baseada em LLM

Alternativamente, podemos delegar a decisão de layout ao LLM:

```
Prompt: "Aqui estão 8 seções com alturas estimadas: [A: 80mm, B: 120mm, C: 60mm, ...].
Cada página comporta 240mm. Organize as seções em páginas."
```

**Vantagem:** O LLM pode considerar fatores semânticos (não quebrar entre seção e seu exercício, manter diagramas próximos do texto que os referencia).

**Desvantagem:** Custo, latência, não-determinismo.

**Recomendação:** Usar **FFD como fallback determinístico** e **LLM como otimizador semântico opcional**.

### 4.3 Estimativa de Altura

A estimativa de altura de cada seção é crítica para o page-fitting. Abordagens:

| Método | Precisão | Custo |
|---|---|---|
| Contagem de caracteres ÷ caracteres por página | Baixa (60-70%) | Zero |
| Heurística por tipo de conteúdo | Média (75-85%) | Baixo |
| LLM estima altura | Média-Alta (80-90%) | Médio |
| **Render dry-run em Paged.js e medir** | **Alta (95-99%)** | Alto |
| Render parcial e ajustar iterativamente | Muito Alta (99%+) | Muito Alto |

**Recomendação:** Abordagem híbrida:
1. **1ª passagem:** Estimativa rápida (heurística + LLM) para planejar layout
2. **2ª passagem:** Render parcial e ajustar seções que transbordaram
3. **Compensação:** Margem de segurança de 5-10% abaixo da altura máxima

### 4.4 Tratamento de Overflow

Quando uma seção inevitavelmente excede uma página:

1. **Seção marcada como `splittable`** (texto teórico): quebrar com indicador "continua na próxima página"
2. **Seção `unsplittable`** (diagrama, tabela): criar página de overflow com rotação (landscape) ou escala
3. **Código longo:** Quebrar com numeração de linha contínua e indicador visual

---

## 5. Papel do LLM na Pipeline

### 5.1 Tarefas do LLM

O LLM atua em 2 pontos da pipeline (v2 — Component-Based):

```
Markdown
   │
   ▼
┌──────────────────────────────────────────────────┐
│  LLM PASSO 1: Análise de Capítulo                │
│  - Separar markdown em trechos semânticos por H2 │
│  - Classificar cada trecho → tipo de componente  │
│  - Estimar altura de cada componente na página   │
│  - Selecionar componente ideal (Cover, TheoryText,│
│    CodeBlock, Callout, Exercise, etc.)            │
│  - Marcar keepWithNext para vínculo semântico    │
│  - Output: ChapterAnalysis { components[] }       │
└──────────────┬───────────────────────────────────┘
               ▼
┌──────────────────────────────────────────────────┐
│  LAYOUT ENGINE: PageFitter.fitComponents()       │
│  - Distribuir componentes nas páginas (A4 257mm) │
│  - Componentes fullPage sempre abrem página nova │
│  - Componentes canSharePage são empilhados       │
│  - Ordem original do documento é PRESERVADA      │
└──────────────┬───────────────────────────────────┘
               ▼
┌──────────────────────────────────────────────────┐
│  RENDERER: Svelte SSR + Puppeteer → PDF          │
│  - SvelteRenderer renderiza cada componente      │
│  - HTMLMerger combina páginas com theme CSS       │
│  - PDFRenderer gera PDF via Puppeteer             │
└──────────────────────────────────────────────────┘
```

**Fallback Determinístico:** Quando `--no-llm` é usado ou o LLM falha, o
`DeterministicSectioner` classifica seções via regex (H2 split + heurísticas)
e produz o mesmo schema `ChapterAnalysis`.

### 5.2 Prompt Engineering para Seccionamento

O LLM recebe o markdown do capítulo + a lista de componentes disponíveis
(fornecida pelo `ComponentRegistry.getDefinitions()`) e deve retornar um
JSON validado pelo schema Zod em `src/sectioner/schema.ts`.

**System Prompt (extraído de `src/sectioner/llm-sectioner.ts`):**

```
Você é um editor técnico. Analise o capítulo e atribua cada trecho
ao componente mais adequado. Componentes disponíveis:
- Cover: capa do capítulo (página inteira, 257mm)
- TheoryText: texto teórico, parágrafos, listas
- CodeBlock: bloco de código com syntax highlight
- ObjectivesChecklist: checklist de objetivos
- MindMap: mapa mental / diagrama Mermaid (página inteira)
- Callout: dica, aviso, nota (4 variantes)
- Exercise: Quick Check / exercício
- TableBlock: tabela formatada
- DiagramBlock: diagrama técnico (página inteira)
- Summary: resumo / conclusão

Regras:
1. A primeira seção SEMPRE é Cover
2. Preserve a ordem original do documento
3. Estime altura em mm (A4 útil: 257mm). Seja conservador.
4. Use keepWithNext para itens pequenos vinculados ao próximo
5. Retorne JSON válido com o schema ChapterAnalysis
```

**Output Schema (`ChapterAnalysis` — Zod validado):**

```json
{
  "chapterTitle": "Aula 01 — Ecossistema GitHub Copilot",
  "components": [
    {
      "id": "comp-001",
      "type": "Cover",
      "props": { "heading": "Ecossistema GitHub Copilot", "contentType": "Aula 01" },
      "estimatedHeightMm": 257
    },
    {
      "id": "comp-002",
      "type": "ObjectivesChecklist",
      "props": { "heading": "Objetivos de Aprendizagem" },
      "estimatedHeightMm": 150,
      "keepWithNext": false
    },
    {
      "id": "comp-003",
      "type": "TheoryText",
      "props": { "heading": "O Paradigma Agentico" },
      "estimatedHeightMm": 95
    }
  ]
}
```

O schema completo está em `src/sectioner/schema.ts` com tipos Zod + TypeScript.

### 5.3 Considerações de Custo

Para um livro de 12 capítulos (aulas), cada um com ~150-300 linhas de markdown:

- **Tokens de input:** ~3K-8K por capítulo
- **Tokens de output:** ~1K-3K por capítulo (JSON estruturado)
- **Custo estimado (GPT-4o):** ~$0.05-0.15 por capítulo
- **Custo total do livro:** ~$0.60-1.80
- **Alternativa local (Ollama/Mistral):** Custo zero, mas qualidade inferior

---

## 6. Arquitetura Proposta

### 6.1 Diagrama de Alto Nível (v2 — Component-Based)

```mermaid
flowchart TD
    MD["📄 Markdown Files\n(12 aulas)"] --> PARSER["🔍 MarkdownParser\nmarkdown-it + frontmatter"]
    
    PARSER --> CHAPTER["📦 Chapter chunks\n(split por H2)"]
    CHAPTER --> LLM["🤖 LLMSectioner\nAI SDK v6 → ChapterAnalysis"]
    CHAPTER --> DET["📋 DeterministicSectioner\n(regex fallback)"]
    
    LLM --> ANALYSIS["📦 ComponentInstance[]"]
    DET --> ANALYSIS
    
    ANALYSIS --> FITTER["📐 PageFitter.fitComponents()\nDistribui em páginas A4 (257mm)"]
    FITTER --> PAGES["📄 Page[] com componentes"]
    
    REGISTRY["📦 ComponentRegistry\n10 Svelte components"] --> RENDERER["🖨️ SvelteRenderer\nSSR via svelte/server"]
    
    PAGES --> MERGER["🧩 HTMLMerger\nCombina componentes + theme CSS"]
    RENDERER --> MERGER
    
    MERGER --> HTML["📃 HTML completo"]
    HTML --> PDF["📕 PDFRenderer\nPuppeteer page.pdf()"]
    
    PDF --> OUTPUT["✨ PDF Final"]
    
    style LLM fill:#f9f,stroke:#333
    style FITTER fill:#ff9,stroke:#333
    style RENDERER fill:#9f9,stroke:#333
```

**Dual-Path:** O pipeline suporta dois caminhos de análise:
- **LLM Path (default):** `LLMSectioner` → `ComponentInstance[]` → `PageFitter.fitComponents()` → `SvelteRenderer`
- **Deterministic Path (`--no-llm`):** `DeterministicSectioner` → `ComponentInstance[]` → `PageFitter.fitComponents()` → `SvelteRenderer`
- Ambos convergem para o mesmo schema (`ChapterAnalysis`) e usam os mesmos componentes Svelte.
- O `HTMLMerger` também suporta fallback Handlebars legado para `Section[]`.

### 6.2 Componentes Detalhados

#### Módulo 1: Markdown Parser (`src/parser/markdown-parser.ts`)
- **Responsabilidade:** Parse markdown para AST
- **Tecnologia:** `markdown-it` (CommonMark spec, extensível via plugins, tipos TS disponíveis)
- **Output:** AST com metadados de frontmatter preservados + split por H2

#### Módulo 2: LLM Sectioner (`src/sectioner/llm-sectioner.ts`)
- **Responsabilidade:** Analisar capítulo, classificar trechos em componentes Svelte
- **Tecnologia:** Vercel AI SDK v6 (`ai` + `@ai-sdk/openai` ou provider OpenCode)
- **Input:** Markdown do capítulo + `ComponentDefinition[]` do registry
- **Output:** `ChapterAnalysis` com `ComponentInstance[]` (validado por Zod)
- **Fallback:** `DeterministicSectioner` (`src/sectioner/deterministic-sectioner.ts`) — regex H2 split + heurísticas de classificação

#### Módulo 3: Component Registry (`src/components/registry.ts`)
- **Responsabilidade:** Compilar e gerenciar 10 componentes Svelte para SSR
- **Funcionamento:**
  - `init()` escaneia `src/components/`, compila cada `.svelte` on-the-fly com `svelte/compiler` (`generate: 'server'`)
  - Armazena em cache — sem necessidade de bundler externo
  - `render()` invoca `svelte/server` para renderizar componentes com props
  - `getDefinitions()` retorna metadados dos componentes para o LLM
- **Componentes:** Cover, TheoryText, CodeBlock, ObjectivesChecklist, MindMap, Callout, Exercise, TableBlock, DiagramBlock, Summary
- Cada componente tem `manifest.json` com constraints (`fullPage`, `canSharePage`, `minHeightMm`, `maxHeightMm`)

#### Módulo 4: Layout Engine (`src/layout/page-fitter.ts`)
- **Responsabilidade:** Distribuir componentes nas páginas (page-fitting)
- **Algoritmo:** Sequential Fill com restrições — `fitComponents()` para a nova arquitetura, `fit()` legado para `Section[]`
- **Input:** `ComponentInstance[]` + constraints (`fullPage`, `canSharePage`)
- **Output:** `Page[]` com componentes atribuídos, preservando ordem original
- **Regras:** fullPage sempre abre página nova; canSharePage são empilhados até 257mm

#### Módulo 5: HTML Merger (`src/merger/html-merger.ts`)
- **Responsabilidade:** Combinar componentes renderizados + theme CSS → HTML completo
- **Dual-path:** Auto-detecta se as páginas têm `components` (Svelte SSR) ou `sections` (Handlebars legacy)
- **SvelteRenderer** (`src/renderers/svelte-renderer.ts`): Renderiza componentes via `svelte/server`, adiciona page header/footer globais
- **Legacy:** Handlebars com `TemplateRegistry` para backward compat (`--no-llm` antigo)

#### Módulo 6: PDF Renderer (`src/renderers/pdf-renderer.ts`)
- **Responsabilidade:** Converter HTML completo → PDF
- **Tecnologia:** Puppeteer com `page.pdf()` + `preferCSSPageSize: true`
- **Browser:** Auto-detecta Chrome/Edge do sistema ou usa `PUPPETEER_EXECUTABLE_PATH`

### 6.3 Estrutura de Diretórios (atual — v2 Component-Based)

```
bookbuilder/
├── RESEARCH.md                    # Este documento
├── README.md
├── AGENTS.md                      # Instruções para agentes de IA
├── package.json                   # Dependências Node.js
├── tsconfig.json                  # Configuração TypeScript (strict, ESM)
├── vitest.config.ts               # Configuração de testes
├── .env                           # BOOKBUILDER_PROVIDER, modelo, etc.
├── src/
│   ├── cli.ts                     # CLI (Commander.js)
│   ├── pipeline.ts                # Orquestrador dual-path
│   ├── types.ts                   # Tipos core (Section, Page, ComponentInstance, etc.)
│   ├── config/
│   │   └── loader.ts              # Configuração (.env + defaults)
│   ├── parser/
│   │   └── markdown-parser.ts     # Parse markdown → AST + split H2
│   ├── sectioner/
│   │   ├── llm-sectioner.ts       # LLM: markdown → ChapterAnalysis (AI SDK v6)
│   │   ├── deterministic-sectioner.ts  # Fallback regex → ChapterAnalysis
│   │   └── schema.ts              # Zod schemas (ChapterAnalysis, ComponentInstance)
│   ├── components/                # 🆕 10 componentes Svelte (v2)
│   │   ├── registry.ts            # Compila .svelte on-the-fly, cache
│   │   ├── types.ts               # SvelteRenderProps, CompiledSvelteComponent
│   │   ├── Cover/
│   │   │   ├── Cover.svelte
│   │   │   └── manifest.json
│   │   ├── TheoryText/
│   │   ├── CodeBlock/
│   │   ├── ObjectivesChecklist/
│   │   ├── MindMap/
│   │   ├── Callout/
│   │   ├── Exercise/
│   │   ├── TableBlock/
│   │   ├── DiagramBlock/
│   │   ├── Summary/
│   │   └── theme/                 # CSS variables, print, page-layout
│   ├── layout/
│   │   └── page-fitter.ts         # Sequential Fill (fit + fitComponents)
│   ├── merger/
│   │   └── html-merger.ts         # Svelte SSR merge + Handlebars legacy
│   ├── renderers/
│   │   ├── svelte-renderer.ts     # Renderiza componentes via svelte/server
│   │   └── pdf-renderer.ts        # Puppeteer page.pdf()
│   └── templates/                 # ⚠️ Legacy Handlebars (backward compat)
│       ├── registry.ts
│       └── default/
│           ├── cover/
│           ├── theory/
│           ├── code/
│           └── theme/
├── tests/
│   ├── config/
│   │   └── loader.test.ts
│   ├── layout/
│   │   └── page-fitter.test.ts
│   └── sectioner/
│       └── deterministic-sectioner.test.ts
├── books/                         # Livros markdown fonte
│   └── github-copilot/            # 12 aulas do curso
│       ├── aula01/ ... aula12/
│       └── README.md
└── output/                        # HTML + PDF gerados
```

---

## 7. Comparação de Abordagens de Renderização

### 7.1 PDF: Caminhos Possíveis

| Caminho | Vantagens | Desvantagens |
|---|---|---|
| **Paged.js + Puppeteer** | Node nativo, CSS Paged Media completo, Chunker+Polisher, @page rules | Dependência Chromium (~300MB), mais pesado |
| **Puppeteer direto (`page.pdf()`)** | Mais simples, menos dependências | Sem suporte a @page, running headers, floats |
| **Markdown → Pandoc → PDF (LaTeX)** | Mais maduro, tipografia superior | Templates LaTeX, não HTML/CSS |
| **Markdown → Typst CLI** | Moderno, rápido, scripting | Linguagem própria, ecossistema menor |
| **md-to-pdf (Puppeteer)** | Simples, markdown direto | Sem page-fitting, sem templates customizáveis |

**Recomendação:** **Paged.js + Puppeteer** como engine primária. Motivos:
- Node.js nativo (mesma stack TypeScript)
- Suporte completo a CSS Paged Media: @page, running headers/footers, page counters
- Chunker: divide automaticamente conteúdo em páginas
- Polisher: aplica @page rules, counters, generated content
- Polyfill: pode ser usado via API programática (não apenas CLI)
- Já usado em produção editorial (ex: Moby Dick demo)
- Instalação simples: `npm install pagedjs puppeteer`

### 7.2 DOCX: Caminhos Possíveis

| Caminho | Vantagens | Desvantagens |
|---|---|---|
| **`docx` (npm) programático** | TypeScript nativo, controle total, sections, headers, TOC, styles | Trabalhoso mapear Markdown→docx, sem suporte HTML |
| **Pandoc Markdown → DOCX** | Mais simples, reference docx para estilos | Sem controle fino de layout por página |
| **HTML → pandoc → DOCX** | Aproveita HTML intermediário | Perda de fidelidade no layout |
| **html-to-docx** | Converte HTML para DOCX | Biblioteca menos madura, poucos downloads |

**Recomendação:** **`docx` (npm)** programático para ter controle sobre page breaks, seções, headers/footers, TOC. A biblioteca tem TypeScript nativo, 13M+ downloads/semana, documentação completa em docx.js.org.

---

## 8. Riscos e Desafios Identificados

| Risco | Impacto | Mitigação |
|---|---|---|
| **Estimativa de altura imprecisa** | Seções transbordam ou páginas ficam vazias | Margem de segurança + render de verificação + ajuste iterativo |
| **LLM não-determinístico** | Resultados diferentes a cada execução | Temperatura baixa (0.1-0.3) + cache de resultados + seed fixa |
| **Custo de LLM em livros grandes** | Custo financeiro elevado | Suporte a modelos locais (Ollama) + caching de seções já processadas |
| **Dependência do Chromium (Puppeteer)** | ~300MB de download, Build mais pesado | `puppeteer-core` + Chromium existente no sistema; Docker image com Chromium pré-instalado |
| **Templates complexos difíceis de criar** | Barreira para customização | Templates built-in de qualidade + documentação + live preview com hot-reload |
| **Fidelidade PDF vs DOCX diferente** | Outputs inconsistentes entre formatos | Abordagem "render once, convert twice" pode ter limitações. Avaliar se é aceitável. |
| **Performance em livros longos** | Renderização lenta | Processamento paralelo de capítulos (Worker Threads) + cache de assets |
| **Paged.js + Puppeteer em CI/CD** | Headless Chrome em ambientes serverless | Docker image dedicada; GitHub Actions com `apt-get install chromium` |

---

## 9. Recomendação Final

### 9.1 Stack Tecnológica Recomendada

| Componente | Tecnologia | Justificativa |
|---|---|---|
| Linguagem | **TypeScript 5.x + Node.js 20 LTS** | Type safety, ecossistema npm maduro, async/await nativo |
| Runtime | **Node.js 20 LTS** | Worker Threads para paralelismo, fetch nativo, ESM suportado |
| Build/Bundle | **tsx** (dev) / **tsup** (build) | tsx para execução direta em dev; tsup para bundle rápido |
| Markdown Parser | **markdown-it** | CommonMark, extensível, tipos TS |
| LLM Provider | **Vercel AI SDK v6** (`ai` + provider) | Unified API para OpenAI/Anthropic/OpenCode + Ollama |
| Component Engine | **Svelte 5** (`svelte/compiler` + `svelte/server`) | Compilação on-the-fly, SSR nativo, sem bundler |
| Template Engine (legacy) | **Handlebars** | Backward compat para `--no-llm` com templates `.hbs` |
| PDF Engine | **Puppeteer** (`page.pdf()`) | `preferCSSPageSize: true`, @page rules, Chrome/Edge do sistema |
| Layout Algorithm | **Sequential Fill** | O(n), preserva ordem, fullPage + canSharePage constraints |
| CLI Framework | **Commander.js** | Maduro, TypeScript types, subcommands |
| Validacão | **zod** | Schema validation para JSON do LLM, config, e inputs |
| Logging | **pino** | Fast JSON logger, modo pretty para dev |
| Testing | **vitest** | Rápido, ESM nativo, compatível com TypeScript |
| File watcher | **chokidar** | Hot-reload de templates durante desenvolvimento |
| HTML Processing | **cheerio** | Manipulação de HTML (preencher slots, extrair sections) |

### 9.2 Fluxo de Uso (CLI)

```bash
# 1. Instalar globalmente
npm install -g bookbuilder

# 2. Processar um livro completo
bookbuilder build books/github-copilot/ \
  --templates https://templates.mydomain.com/ \
  --output-pdf output/github-copilot.pdf \
  --output-docx output/github-copilot.docx

# 3. Preview de uma aula específica (abre navegador com HTML paginado)
bookbuilder preview books/github-copilot/aula01/ \
  --templates ./templates-user/

# 4. Listar templates disponíveis
bookbuilder templates list

# 5. Validar templates
bookbuilder templates validate ./templates-user/

# 6. Processar com modelo local (sem custo)
bookbuilder build books/github-copilot/ \
  --llm ollama:mistral \
  --output-pdf output/book.pdf

# 7. Modo watch (re-processa ao salvar markdown)
bookbuilder watch books/github-copilot/ \
  --templates ./templates-user/ \
  --output-pdf output/book.pdf

# 8. Apenas seccionar (sem renderizar) — útil para debug
bookbuilder section books/github-copilot/aula01/ \
  --output-json sections.json
```

### 9.3 Configuração (bookbuilder.config.ts)

```typescript
import { defineConfig } from 'bookbuilder';

export default defineConfig({
  // Templates
  templates: {
    sources: [
      'https://templates.mydomain.com/',  // Remote
      './templates-user/',                  // Local
    ],
    theme: 'modern',  // 'modern' | 'classic' | 'minimal'
  },
  
  // LLM Configuration
  llm: {
    provider: 'openai',  // 'openai' | 'anthropic' | 'google' | 'ollama'
    model: 'gpt-4o',
    temperature: 0.2,
    // Fallback para modelo local se API falhar
    fallback: {
      provider: 'ollama',
      model: 'mistral',
    },
  },
  
  // Page Layout
  page: {
    size: 'A4',  // 'A4' | 'Letter' | 'A5' | { width: 210, height: 297 }
    marginTop: 20,     // mm
    marginBottom: 20,  // mm
    marginLeft: 15,    // mm
    marginRight: 15,   // mm
  },
  
  // PDF Options
  pdf: {
    engine: 'pagedjs',  // 'pagedjs' | 'puppeteer'
    outline: true,      // Generate PDF bookmarks
    outlineTags: 'h1,h2',
  },
  
  // DOCX Options
  docx: {
    referenceDocx: './templates/reference.docx',  // Base styles
  },
  
  // Output
  output: {
    dir: './output/',
    filename: 'book',  // → book.pdf, book.docx
  },
});
```

### 9.4 Status Atual e Próximos Passos

**✅ Concluído (v2 — Component-Based):**
1. Projeto TypeScript inicializado — `package.json`, `tsconfig.json`, estrutura de diretórios
2. 10 componentes Svelte criados — Cover, TheoryText, CodeBlock, ObjectivesChecklist, MindMap, Callout, Exercise, TableBlock, DiagramBlock, Summary
3. `ComponentRegistry` — compilação on-the-fly de `.svelte` via `svelte/compiler`
4. `SvelteRenderer` — SSR via `svelte/server`
5. Pipeline dual-path — LLM (AI SDK v6) + Determinístico (regex)
6. `PageFitter.fitComponents()` com constraints (`fullPage`, `canSharePage`)
7. `HTMLMerger` com suporte a ambos os caminhos (Svelte + Handlebars legacy)
8. `PDFRenderer` via Puppeteer com `preferCSSPageSize: true`
9. Testes unitários — config, page-fitter (34 testes), deterministic-sectioner (34 testes)
10. 4 templates Handlebars legacy — cover, theory, code, theme

**🔜 Pendente (priorizado):**
1. **Testes do HTMLMerger** — cobrir caminho Svelte SSR + Handlebars legacy (ver `tests/merger/`)
2. **Docstrings e documentação inline** — JSDoc nos módulos principais
3. **Melhorar estimativa de altura** — reduzir margem de erro com heurísticas por tipo de conteúdo
4. **Suporte a imagens** — componente ImageBlock para `![alt](url)`
5. **Hot-reload de componentes** — watcher com chokidar para desenvolvimento de templates
6. **Export DOCX** — renderizador `docx` (npm) programático
7. **Testes E2E** — pipeline completo com uma aula real

---

## 10. Referências

### Ferramentas
- Pandoc: https://pandoc.org/
- Paged.js: https://github.com/pagedjs/pagedjs
- Paged.js CLI: https://github.com/pagedjs/pagedjs-cli
- Puppeteer: https://pptr.dev/
- Quarto: https://quarto.org/docs/books/
- Typst: https://typst.app/docs/
- docx (npm): https://docx.js.org/ / https://www.npmjs.com/package/docx
- markdown-it: https://github.com/markdown-it/markdown-it
- Handlebars: https://handlebarsjs.com/
- Commander.js: https://github.com/tj/commander.js
- Vercel AI SDK: https://sdk.vercel.ai/
- Jupyter Book: https://github.com/jupyter-book/jupyter-book

### Exemplos Relevantes
- Paged.js Moby Dick example: https://s3.amazonaws.com/pagedmedia/pagedjs/examples/index.html
- Paged.js documentation: https://pagedjs.org/documentation/
- docx.js demos: https://github.com/dolanmiu/docx/tree/master/demo

### Algoritmos
- Bin Packing Problem: https://en.wikipedia.org/wiki/Bin_packing_problem
- First-Fit Decreasing: Johnson, D.S. (1973). "Near-optimal bin packing algorithms". MIT.
- CSS Paged Media Module: https://www.w3.org/TR/css-page-3/
- CSS Generated Content for Paged Media: https://www.w3.org/TR/css-gcpm-3/

### LLM + Documentos
- LangChain Document Transformers: https://python.langchain.com/docs/how_to/#document-transformers
- LlamaIndex node parsing: https://docs.llamaindex.ai/en/stable/module_guides/loading/node_parsers/

---

> **Status:** Aguardando revisão e validação da arquitetura antes de iniciar implementação.
