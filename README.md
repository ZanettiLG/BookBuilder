# BookBuilder

> Transforme livros em Markdown para PDF com estética editorial profissional.
> **Component-based architecture + LLM-driven content analysis + Svelte SSR.**

**Status:** v2 — Component system + LLM integration ready  
**Stack:** TypeScript 5.x + Node.js ≥20 + Svelte 5 + AI SDK v6  
**Licença:** MIT

---

## 🎯 Objetivo

BookBuilder transforma Markdown em PDFs paginados com design editorial — sem LaTeX, sem InDesign. Você escreve em Markdown, o sistema analisa o conteúdo (com LLM ou heurística determinística), atribui componentes visuais adequados, organiza em páginas A4 e renderiza via Chromium.

---

## 🧱 Arquitetura (v2)

```
Markdown
   │
   ├─→ [LLM Path]   LLMSectioner (AI SDK v6)  →  ComponentAnalysis
   │                     │
   │                     ├─ Structured output via Output.array()
   │                     ├─ Provider: OpenCode / OpenAI / Anthropic
   │                     └─ Modelo: DeepSeek V4 Flash (default)
   │
   ├─→ [Fallback]   Deterministic Sectioner (regex)
   │
   ▼
ComponentPageFitter  ──→  Page[] (sequencial, ordem preservada, ≤257mm/página)
   │
   ▼
SvelteRenderer (SSR)  ──→  HTML por componente
   │
   ▼
HTMLMerger  ──→  HTML completo (theme CSS + componentes)
   │
   ▼
PDFRenderer (Puppeteer)  ──→  PDF final
```

### Componentes Svelte (10)

Cada tipo de conteúdo é um componente Svelte independente com `manifest.json` descrevendo constraints e schema de props:

| Componente | Comportamento | Uso |
|---|---|---|
| `Cover` | Página inteira | Capa editorial com gradiente e metadados |
| `TheoryText` | Compartilhável | Texto teórico, parágrafos, listas |
| `CodeBlock` | Compartilhável | Código estilo editor macOS (toolbar + dark theme) |
| `ObjectivesChecklist` | Compartilhável | Checklist de objetivos de aprendizagem |
| `MindMap` | Página inteira | Mapa mental / diagrama Mermaid |
| `Callout` | Compartilhável | Dica, aviso, nota (4 variantes de cor) |
| `Exercise` | Compartilhável | Quick Check / exercício |
| `TableBlock` | Compartilhável | Tabela formatada com zebra |
| `DiagramBlock` | Página inteira | Diagrama técnico (flowchart, sequence) |
| `Summary` | Compartilhável | Resumo / conclusão de capítulo |

### Dual-path Pipeline

- **Com `--llm` (default):** LLM analisa o capítulo, atribui componentes, Svelte SSR renderiza
- **Com `--no-llm`:** Regex determinístico + Handlebars legado (backward compat)

---

## 🚀 Quick Start

### Pré-requisitos

- **Node.js ≥ 20**
- **Google Chrome** ou **Microsoft Edge** instalado (detectado automaticamente)
- Para o caminho LLM: [OpenCode CLI](https://opencode.ai/) instalado e configurado com API keys

### Instalação

```bash
git clone https://github.com/seu-usuario/bookbuilder.git
cd bookbuilder/bookbuilder
npm install
```

### Configuração do ambiente

Crie um arquivo `.env` (ou edite o existente):

```env
# Provider e modelo LLM
BOOKBUILDER_PROVIDER=opencode
BOOKBUILDER_MODEL=deepseek/deepseek-v4-flash
BOOKBUILDER_TEMPERATURE=0.2

# OpenCode server (defaults)
# OPENCODE_HOST=127.0.0.1
# OPENCODE_PORT=4096
# OPENCODE_AUTO_START=true
```

### Uso

```bash
# Com LLM (OpenCode + DeepSeek V4 Flash)
npx tsx src/cli.ts build "caminho/para/livro.md" -o output -n meu-livro

# Fallback determinístico (regex, sem LLM)
npx tsx src/cli.ts build "caminho/para/livro.md" -o output -n meu-livro --no-llm

# Exemplo com material do curso
npx tsx src/cli.ts build "../books/github-copilot/aula01/aula-01-ecossistema-github-copilot-paradigma-agentico.md" -o output -n aula01 --no-llm
```

### Output

```
output/
├── meu-livro.html    ← HTML intermediário (debug visual)
└── meu-livro.pdf     ← PDF final
```

### Comandos

```bash
# Build (principal)
npx tsx src/cli.ts build <input> [-o output] [-n name] [--no-llm]

# TypeScript check
npx tsc --noEmit

# Testes
npm run test:run

# Modo watch
npm run dev
```

---

## 📊 Performance

| Aula | Seções | Páginas | Preenchimento | Tempo |
|---|---|---|---|---|
| Aula 01 (Ecossistema Copilot) | 18 | 13 | 75.6% | 1.6s |
| Aula 04 (Contexto, @mentions) | 28 | 21 | 78.0% | 2.5s |

---

## 🤖 LLM Integration

O LLM atua como **camada de inteligência editorial** analisando o capítulo inteiro em uma única chamada. O system prompt inclui a descrição de todos os 10 componentes, suas constraints, e regras de layout A4 (257mm de altura útil).

### Schema de output (Zod)

```ts
{
  chapterTitle: string,
  components: Array<{
    id: string,              // "comp-001"
    type: string,            // "TheoryText" | "CodeBlock" | ...
    props: { heading?, contentHtml?, calloutType?, language?, diagramType? },
    estimatedHeightMm: number,
    keepWithNext?: boolean
  }>
}
```

### Providers suportados

| Provider | Config |
|---|---|
| **OpenCode** | `BOOKBUILDER_PROVIDER=opencode` + `ai-sdk-provider-opencode-sdk` |
| OpenAI | `BOOKBUILDER_PROVIDER=openai` + `@ai-sdk/openai` |
| Anthropic | `BOOKBUILDER_PROVIDER=anthropic` + `@ai-sdk/anthropic` |
| Google | `BOOKBUILDER_PROVIDER=google` |
| Ollama (local) | `BOOKBUILDER_PROVIDER=ollama` |

---

## 🧪 Testes

```bash
npm run test:run          # vitest run (CI)
npm test                  # vitest watch (dev)
```

**34 testes em 3 suites:**

| Suite | Testes | Cobre |
|---|---|---|
| `deterministic-sectioner.test.ts` | 16 | split H2, classificação de todos os tipos, ordem, alturas |
| `page-fitter.test.ts` | 14 | stacking, overflow, fullPage, ordem, stats |
| `loader.test.ts` | 4 | defaults, overrides, env vars, OpenCode config |

---

## 📁 Estrutura do Projeto

```
bookbuilder/
├── .env                         ← Variáveis de ambiente (opencode, model, etc)
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── src/
│   ├── cli.ts                   ← CLI (Commander.js)
│   ├── pipeline.ts              ← Orquestrador (dual-path)
│   ├── types.ts                 ← Tipos core (ComponentInstance, Page, etc)
│   │
│   ├── components/              ← 🆕 Sistema de componentes Svelte
│   │   ├── types.ts             ← Contrato de componente
│   │   ├── registry.ts          ← Compilação Svelte on-the-fly + cache
│   │   ├── Cover/               ← Cover.svelte + manifest.json
│   │   ├── TheoryText/          ← TheoryText.svelte + manifest.json
│   │   ├── CodeBlock/           ← CodeBlock.svelte + manifest.json
│   │   ├── ObjectivesChecklist/
│   │   ├── MindMap/
│   │   ├── Callout/
│   │   ├── Exercise/
│   │   ├── TableBlock/
│   │   ├── DiagramBlock/
│   │   ├── Summary/
│   │   └── theme/
│   │       ├── variables.css
│   │       ├── print.css
│   │       └── page-layout.css
│   │
│   ├── sectioner/               ← 🆕 Análise de conteúdo
│   │   ├── schema.ts            ← Zod schema para LLM
│   │   ├── llm-sectioner.ts     ← LLM via AI SDK v6
│   │   └── deterministic-sectioner.ts  ← Fallback regex
│   │
│   ├── config/                  ← 🆕 Configuração
│   │   └── loader.ts            ← Carrega .env + defaults
│   │
│   ├── parser/
│   │   └── markdown-parser.ts   ← markdown-it + frontmatter
│   │
│   ├── layout/
│   │   └── page-fitter.ts       ← Component-aware sequential fill
│   │
│   ├── merger/
│   │   └── html-merger.ts       ← Dual-path (Svelte SSR / Handlebars legacy)
│   │
│   ├── renderers/
│   │   ├── pdf-renderer.ts      ← Puppeteer + Chrome
│   │   └── svelte-renderer.ts   ← 🆕 Svelte SSR engine
│   │
│   └── templates/               ← Legado (Handlebars, mantido para --no-llm)
│       ├── registry.ts
│       └── default/
│           ├── cover/
│           ├── theory/
│           ├── code/
│           └── theme/
│
├── tests/                       ← 🆕 Testes vitest
│   ├── sectioner/
│   ├── layout/
│   └── config/
│
└── output/                      ← PDFs e HTMLs gerados
```

---

## 🔧 Customização

### Criar novo componente Svelte

1. Crie a pasta `src/components/SeuComponente/`
2. Adicione `SeuComponente.svelte` (Svelte 5 com `<script lang="ts">`)
3. Adicione `manifest.json` com nome, descrição e constraints
4. Registre no `deterministic-sectioner.ts` (mapeamento `sectionTypeToComponent`)

### Alterar tema visual

Edite os arquivos em `src/components/theme/`:
- `variables.css` — Cores, fontes, espaçamentos
- `print.css` — Regras @page, tipografia
- `page-layout.css` — Stacking multi-componente

---

## 📄 Licença

MIT — Copyright (c) 2026 BookBuilder
