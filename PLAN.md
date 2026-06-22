# BookBuilder — Plano de Evolução v2.1 → v3.0

> **Documento vivo de engenharia de software.**  
> Cada seção contém artefatos verificáveis, checkpoints e critérios de aceite.  
> Atualizado: 2026-06-20 | Status: Planejamento | Próximo checkpoint: Fase 0

---

## Índice

- [1. Jornada do Usuário](#1-jornada-do-usuário)
  - [1.1 Personas](#11-personas)
  - [1.2 Fluxo Atual (As-Is) — Mapa de Atrito](#12-fluxo-atual-as-is--mapa-de-atrito)
  - [1.3 Fluxo Desejado (To-Be) — Jobs to be Done](#13-fluxo-desejado-to-be--jobs-to-be-done)
- [2. Requisitos](#2-requisitos)
  - [2.1 Requisitos Funcionais (MoSCoW)](#21-requisitos-funcionais-moscow)
  - [2.2 Requisitos Não-Funcionais](#22-requisitos-não-funcionais)
  - [2.3 Matriz de Rastreabilidade](#23-matriz-de-rastreabilidade)
- [3. Arquitetura](#3-arquitetura)
  - [3.1 Diagrama C4 — Nível Contexto](#31-diagrama-c4--nível-contexto)
  - [3.2 Diagrama C4 — Nível Container (AS-IS)](#32-diagrama-c4--nível-container-as-is)
  - [3.3 Diagrama C4 — Nível Container (TO-BE)](#33-diagrama-c4--nível-container-to-be)
  - [3.4 Diagrama de Sequência — Fluxo Build](#34-diagrama-de-sequência--fluxo-build)
  - [3.5 Estratégia de Migração Incremental](#35-estratégia-de-migração-incremental)
- [4. Plano de Implementação](#4-plano-de-implementação)
  - [4.1 Visão Geral das Fases](#41-visão-geral-das-fases)
  - [4.2 Fase 0: Fundação (bugs + higiene)](#42-fase-0-fundação-bugs--higiene)
  - [4.3 Fase 1: Qualidade (testes + CI/CD)](#43-fase-1-qualidade-testes--cicd)
  - [4.4 Fase 2: Features Core (DOCX + Mermaid + Book)](#44-fase-2-features-core-docx--mermaid--book)
  - [4.5 Fase 3: Excelência (estimativa + Paged.js)](#45-fase-3-excelência-estimativa--pagedjs)
  - [4.6 Fase 4: Ecossistema (templates + DX)](#46-fase-4-ecossistema-templates--dx)
  - [4.7 Grafo de Dependências](#47-grafo-de-dependências)
- [5. Artefatos de Verificação](#5-artefatos-de-verificação)
  - [5.1 Critérios de Aceite por Gap](#51-critérios-de-aceite-por-gap)
  - [5.2 Plano de Testes](#52-plano-de-testes)
  - [5.3 Métricas de Qualidade](#53-métricas-de-qualidade)
  - [5.4 Definition of Done](#54-definition-of-done)
- [6. Checkpoints e Gates](#6-checkpoints-e-gates)
  - [6.1 Phase Gates](#61-phase-gates)
  - [6.2 Sprint Reviews](#62-sprint-reviews)
- [7. Integração com Sistema de Agentes](#7-integração-com-sistema-de-agentes)
  - [7.1 Memória Persistente](#71-memória-persistente)
  - [7.2 Skills a Criar/Atualizar](#72-skills-a-criaratualizar)
  - [7.3 Subagents a Implementar](#73-subagents-a-implementar)
  - [7.4 AGENTS.md — Atualizações Necessárias](#74-agentsmd--atualizações-necessárias)
- [8. Apêndices](#8-apêndices)

---

## 1. Jornada do Usuário

### 1.1 Personas

```mermaid
mindmap
  root((BookBuilder<br/>Personas))
    Autor de Livro Técnico
      Escreve em Markdown no VS Code
      Tem 6-12 capítulos por livro
      Precisa de PDF profissional para venda
      Quer DOCX para editoras tradicionais
      Não quer aprender LaTeX ou InDesign
    Instrutor de Curso
      Produz apostilas para alunos
      Usa checklist de objetivos
      Precisa de diagramas Mermaid
      Quer iteração rápida (minutos)
      Compartilha PDF no LMS
    Editor / Revisor
      Recebe PDF do autor
      Precisa de consistência visual
      Quer TOC e bookmarks no PDF
      Precisa de metadados (autor, data)
```

| Persona | Dor Principal | Expectativa |
|---------|--------------|-------------|
| **Autor Técnico** | "Escrevi 12 capítulos, mas tenho que processar 1 por 1 e ainda não gera DOCX" | `bookbuilder build book meu-livro/` → PDF+DOCX pronto |
| **Instrutor** | "Meus diagramas Mermaid somem no PDF. Os alunos não veem os mapas mentais." | Diagramas renderizados no PDF, layout consistente |
| **Editor** | "O PDF não tem índice. Não consigo navegar entre capítulos." | PDF com outline, metadados, numeração contínua |

### 1.2 Fluxo Atual (As-Is) — Mapa de Atrito

```mermaid
flowchart LR
    A["✍️ Autor escreve<br/>Markdown"] --> B["🖥️ Abre terminal<br/>no VS Code"]
    B --> C["📋 Digita comando<br/>1 arquivo por vez"]
    C --> D{"🤖 LLM<br/>disponível?"}
    D -->|Sim| E["⏳ Aguarda LLM<br/>analisar capítulo"]
    D -->|Não| F["🔧 Fallback<br/>determinístico"]
    E --> G["📄 Gera HTML<br/>intermediário"]
    F --> G
    G --> H["📕 Puppeteer<br/>gera PDF"]
    H --> I["✅ PDF pronto"]

    C -.->|"😤 12x para 12 aulas"| C
    E -.->|"😤 Mermaid não renderiza"| E
    H -.->|"😤 Sem outline/TOC"| H
    I -.->|"😤 Sem DOCX"| I
```

**Pontos de atrito mapeados:**

| # | Ponto de Atrito | Severidade | Frequência |
|---|----------------|------------|------------|
| P1 | Processar 1 arquivo por vez (12x para 12 aulas) | Alta | Toda build |
| P2 | Diagramas Mermaid viram texto cru no PDF | Alta | 1-3 por aula |
| P3 | Sem output DOCX para editoras | Alta | Toda entrega |
| P4 | Sem índice/outline no PDF | Média | Navegação |
| P5 | Sem .env.example — setup confuso | Média | Primeiro uso |
| P6 | Estimativa de altura sem dry-run → overflow | Média | Conteúdo denso |
| P7 | Componentes vinculados (keepWithNext) são separados | Média | Callout+Theory |
| P8 | Sem watch mode — edita → build → vê → edita | Baixa | Desenvolvimento |
| P9 | Sem CI/CD — regressões não detectadas | Média | Toda alteração |

### 1.3 Fluxo Desejado (To-Be) — Jobs to be Done

```mermaid
flowchart TD
    A["✍️ Autor escreve<br/>Markdown por capítulo"] --> B["📁 Organiza em<br/>books/meu-livro/"]
    B --> C["⚡ bookbuilder build book<br/>books/meu-livro/ --watch"]

    C --> D["📊 Barra de progresso<br/>12/12 capítulos"]

    D --> E["🤖 LLM analisa<br/>todos capítulos"]
    D --> F["📐 PageFitter com<br/>keepWithNext funcional"]

    E --> G["🧩 Componentes<br/>Svelte SSR"]
    F --> G

    G --> H["🔍 Dry-run render<br/>valida alturas"]

    H --> I["📄 HTMLMerge com<br/>TOC + numeração contínua"]

    I --> J["🧜 Mermaid render<br/>via mermaid-cli"]

    J --> K["📕 PDF com outline<br/>+ bookmarks + capa"]

    J --> L["📘 DOCX com<br/>estilos + sumário"]

    K --> M["✅ Livro pronto<br/>PDF + DOCX"]
    L --> M

    C -.->|"--watch: hot reload<br/>ao salvar .md"| C
```

**Jobs to be Done (JTBD):**

| JTBD | Funcionalidade | Gap associado |
|------|---------------|---------------|
| "Quando termino de escrever um livro, quero gerar PDF+DOCX com um comando" | `build book <dir>` | Compilação multi-capítulo |
| "Quando tenho diagramas Mermaid, quero que apareçam no PDF" | Renderização Mermaid | Mermaid → PNG/SVG |
| "Quando entrego para editora, quero DOCX com formatação profissional" | `docx` renderer | Output DOCX |
| "Quando edito um capítulo, quero ver o PDF atualizado automaticamente" | `--watch` mode | Hot reload |
| "Quando abro o PDF, quero navegar pelo índice de capítulos" | PDF outline/TOC | Bookmarks |
| "Quando um componente pequeno está vinculado ao próximo, quero que fiquem na mesma página" | `keepWithNext` | Bug PageFitter |
| "Quando faço mudanças no código, quero saber que não quebrei nada" | CI/CD pipeline | GitHub Actions |

---

## 2. Requisitos

### 2.1 Requisitos Funcionais (MoSCoW)

#### 🔴 Must Have (Fase 0-1)

| ID | Requisito | Gap | Esforço | Critério de Aceite |
|----|----------|-----|---------|-------------------|
| **RF-01** | `keepWithNext` funcional no `PageFitter.fitComponents()` | #2 (arquitetura) | 2h | Teste: Callout+Theory na mesma página |
| **RF-02** | `.env.example` com todas variáveis documentadas | #4 (DX) | 30min | `cp .env.example .env` → build funciona |
| **RF-03** | CI/CD: GitHub Actions roda testes em push/PR | #4 (DX) | 2h | PR bloqueado se testes falham |
| **RF-04** | Testes para `LLMSectioner` (mock do model) | #2 (qualidade) | 4h | Cobertura ≥80% do módulo |
| **RF-05** | Testes para `ComponentRegistry` (init + render) | #2 (qualidade) | 3h | Cobertura ≥80% do módulo |
| **RF-06** | Testes para `SvelteRenderer` | #2 (qualidade) | 3h | Cobertura ≥80% do módulo |
| **RF-07** | Testes para `HTMLMerger` (ambos paths) | #2 (qualidade) | 3h | Cobertura ≥80% do módulo |

#### 🟡 Should Have (Fase 2)

| ID | Requisito | Gap | Esforço | Critério de Aceite |
|----|----------|-----|---------|-------------------|
| **RF-08** | Output DOCX com `docx` (npm) | #1 (produto) | 16h | DOCX abre no Word com formatação correta |
| **RF-09** | Renderização Mermaid → SVG no HTML | #1 (produto) | 8h | Diagramas Mermaid visíveis no PDF |
| **RF-10** | Comando `build book <dir>` processa diretório | #1 (produto) | 8h | 12 capítulos → 1 PDF + 1 DOCX |
| **RF-11** | Numeração contínua de páginas entre capítulos | #1 (produto) | 4h | Página 1 da aula 2 = N+1 |
| **RF-12** | PDF outline com bookmarks por H2 | #1 (produto) | 4h | Sidebar do PDF reader mostra capítulos |
| **RF-13** | Componente Svelte `Image` | #1 (produto) | 4h | Imagens com legenda e borda |
| **RF-14** | Fallback determinístico usa Svelte (remove Handlebars) | #2 (arquitetura) | 6h | `--no-llm` gera mesmo HTML que `--llm` |
| **RF-15** | Tratamento de erro robusto (Puppeteer, Svelte, LLM) | #2 (arquitetura) | 4h | Mensagens amigáveis + sugestões |

#### 🟢 Could Have (Fase 3)

| ID | Requisito | Gap | Esforço | Critério de Aceite |
|----|----------|-----|---------|-------------------|
| **RF-16** | Dry-run render para validar alturas estimadas | #3 (LLM) | 12h | Aviso se altura estimada < altura real |
| **RF-17** | Paged.js para running headers/footers CSS | #1 (produto) | 8h | Título do capítulo no topo de cada página |
| **RF-18** | Melhorias na classificação determinística | #3 (LLM) | 4h | Detecta "O que vamos aprender" → objectives |
| **RF-19** | Frontmatter com arrays e objetos aninhados | #3 (LLM) | 3h | `tags: [a,b]`, `authors: [{name, email}]` |
| **RF-20** | System prompt do LLM com exemplos de output | #3 (LLM) | 2h | Melhora qualidade da classificação |

#### 🔵 Won't Have (agora — Fase 4+)

| ID | Requisito | Gap | Esforço |
|----|----------|-----|---------|
| **RF-21** | Templates servidos via HTTP | #1 (produto) | 24h |
| **RF-22** | Watch mode com `chokidar` | #4 (DX) | 6h |
| **RF-23** | Subagent `pipeline-debugger` | #4 (DX) | 4h |
| **RF-24** | Subagent `template-designer` | #4 (DX) | 4h |
| **RF-25** | Componente `Mixed` (grid 2-colunas) | #1 (produto) | 6h |
| **RF-26** | Suite de benchmark de performance | #4 (DX) | 4h |
| **RF-27** | Suporte a EPUB | — | 16h |
| **RF-28** | Interface Web (não só CLI) | — | 40h |

### 2.2 Requisitos Não-Funcionais

| ID | Requisito | Métrica | Verificação |
|----|----------|---------|------------|
| **RNF-01** | Performance: capítulo processado em <5s (LLM) / <2s (no-llm) | Tempo de build | Teste automatizado |
| **RNF-02** | Cobertura de testes ≥80% por módulo | Vitest coverage | CI/CD pipeline |
| **RNF-03** | Zero regressões em testes existentes | 34/34 passando | CI/CD pipeline |
| **RNF-04** | PDF válido e abrível em Chrome/Acrobat/Edge | Validação pós-build | Teste de integração |
| **RNF-05** | DOCX válido e abrível em Word/LibreOffice | Validação pós-build | Teste de integração |
| **RNF-06** | HTML intermediário ≤5MB para livro de 12 capítulos | Tamanho de arquivo | Medição |
| **RNF-07** | Tratamento de erros com mensagens em português | UX | Revisão manual |
| **RNF-08** | Tempo de CI/CD ≤3 minutos | Duração do workflow | GitHub Actions |

### 2.3 Matriz de Rastreabilidade

```
Gap na Análise          → Requisito Funcional    → Fase
─────────────────────────────────────────────────────
keepWithNext ignorado   → RF-01                   → Fase 0
Sem .env.example        → RF-02                   → Fase 0
Sem CI/CD               → RF-03                   → Fase 1
Testes insuficientes    → RF-04,05,06,07          → Fase 1
Sem DOCX                → RF-08                   → Fase 2
Mermaid não renderiza   → RF-09                   → Fase 2
Compilação 1 arquivo    → RF-10,11                → Fase 2
Sem outline PDF         → RF-12                   → Fase 2
Sem componente Image    → RF-13                   → Fase 2
Fallback Handlebars     → RF-14                   → Fase 2
Erro sem tratamento     → RF-15                   → Fase 2
Estimativa sem dry-run  → RF-16                   → Fase 3
Paged.js não usado      → RF-17                   → Fase 3
Classificação limitada  → RF-18                   → Fase 3
Frontmatter simplista   → RF-19                   → Fase 3
Prompt sem exemplos     → RF-20                   → Fase 3
Templates HTTP          → RF-21                   → Fase 4
Watch mode              → RF-22                   → Fase 4
Subagents               → RF-23,24                → Fase 4
Componente Mixed        → RF-25                   → Fase 4
Benchmark               → RF-26                   → Fase 4
```

---

## 3. Arquitetura

### 3.1 Diagrama C4 — Nível Contexto

```mermaid
C4Context
    title BookBuilder — Contexto do Sistema

    Person(autor, "Autor/Instrutor", "Escreve livros em Markdown<br/>e quer PDF+DOCX profissional")
    
    System(bookbuilder, "BookBuilder", "Transforma Markdown em<br/>PDF e DOCX com estética editorial")
    
    System_Ext(llm, "LLM Provider", "OpenCode / OpenAI / Anthropic<br/>Análise de capítulo")
    System_Ext(chrome, "Chromium", "Chrome/Edge do sistema<br/>Renderização PDF")
    System_Ext(mermaid, "Mermaid CLI", "Renderização de diagramas<br/>Markdown → SVG/PNG")
    
    Rel(autor, bookbuilder, "CLI: build, build book", "Terminal/VS Code")
    Rel(bookbuilder, llm, "Analisa capítulo", "AI SDK v6, HTTP")
    Rel(bookbuilder, chrome, "Renderiza PDF", "Puppeteer, CDP")
    Rel(bookbuilder, mermaid, "Renderiza diagramas", "CLI subprocess")
```

### 3.2 Diagrama C4 — Nível Container (AS-IS)

```mermaid
C4Container
    title BookBuilder v2.1 — Containers (AS-IS)

    Container(cli, "CLI", "Commander.js", "Interface de linha de comando<br/>build <arquivo> [--no-llm]")
    Container(pipeline, "Pipeline", "TypeScript", "Orquestrador dual-path<br/>LLM + Deterministic")
    
    Container(md_parser, "MarkdownParser", "markdown-it", "Parse markdown → AST<br/>Frontmatter + HTML")
    Container(llm_sectioner, "LLMSectioner", "AI SDK v6", "Analisa capítulo via LLM<br/>Retorna ComponentInstance[]")
    Container(det_sectioner, "DeterministicSectioner", "Regex", "Fallback determinístico<br/>H2 split + classify")
    Container(comp_registry, "ComponentRegistry", "Svelte/compiler", "Compila .svelte on-the-fly<br/>10 componentes")
    Container(page_fitter, "PageFitter", "Sequential Fill", "Distribui em páginas A4<br/>⚠ keepWithNext não implementado")
    Container(svelte_renderer, "SvelteRenderer", "Svelte/server", "SSR dos componentes<br/>Header/footer por página")
    Container(html_merger, "HTMLMerger", "Cheerio", "Combina HTML + CSS<br/>Dual path: Svelte + Handlebars")
    Container(pdf_renderer, "PDFRenderer", "Puppeteer", "page.pdf() Chromium<br/>⚠ Sem outline/TOC")
    
    Container(legacy_templates, "TemplateRegistry", "Handlebars", "⚠ Legado: --no-llm")
    
    Rel(cli, pipeline, "processFile()")
    Rel(pipeline, md_parser, "parse()")
    Rel(pipeline, llm_sectioner, "analyze()")
    Rel(pipeline, det_sectioner, "analyzeChapter()")
    Rel(pipeline, comp_registry, "init() + getDefinitions()")
    Rel(pipeline, page_fitter, "fitComponents()")
    Rel(pipeline, svelte_renderer, "renderPage()")
    Rel(pipeline, html_merger, "merge()")
    Rel(pipeline, pdf_renderer, "render()")
    Rel(pipeline, legacy_templates, "⚠ fallback")
```

### 3.3 Diagrama C4 — Nível Container (TO-BE v3.0)

```mermaid
C4Container
    title BookBuilder v3.0 — Containers (TO-BE)

    Container(cli, "CLI", "Commander.js", "build <arquivo> + build book <dir><br/>+ --watch + --format pdf|docx|both")
    Container(pipeline, "Pipeline", "TypeScript", "Orquestrador unificado<br/>Svelte-only (Handlebars removido)")
    
    Container(md_parser, "MarkdownParser", "markdown-it", "Frontmatter rico (arrays/objetos)")
    Container(llm_sectioner, "LLMSectioner", "AI SDK v6", "System prompt com exemplos")
    Container(det_sectioner, "DeterministicSectioner", "Regex melhorado", "Classificação expandida")
    
    Container(comp_registry, "ComponentRegistry", "Svelte/compiler", "11 componentes (+Image)")
    Container(page_fitter, "PageFitter", "Sequential Fill", "✅ keepWithNext funcional")
    Container(svelte_renderer, "SvelteRenderer", "Svelte/server", "SSR + dry-run height check")
    Container(html_merger, "HTMLMerger", "Cheerio", "Svelte-only + TOC + numeração contínua")
    
    Container(mermaid_renderer, "MermaidRenderer", "mermaid-cli", "Markdown → SVG → embed")
    Container(pdf_renderer, "PDFRenderer", "Puppeteer + Paged.js", "PDF/A com outline + bookmarks")
    Container(docx_renderer, "DOCXRenderer", "docx (npm)", "Gera .docx com estilos")
    
    ContainerDb(theme, "Theme", "CSS Variables", "variables.css + print.css + page-layout.css")

    Rel(cli, pipeline, "build() / buildBook()")
    Rel(pipeline, md_parser, "parse()")
    Rel(pipeline, llm_sectioner, "analyze()")
    Rel(pipeline, comp_registry, "init()")
    Rel(pipeline, page_fitter, "fitComponents()")
    Rel(pipeline, svelte_renderer, "renderPage()")
    Rel(pipeline, mermaid_renderer, "render()")
    Rel(pipeline, html_merger, "merge()")
    Rel(pipeline, pdf_renderer, "render()")
    Rel(pipeline, docx_renderer, "render()")
```

### 3.4 Diagrama de Sequência — Fluxo `build book`

```mermaid
sequenceDiagram
    actor Autor
    participant CLI
    participant Pipeline
    participant Parser
    participant LLM
    participant Registry
    participant Fitter
    participant Mermaid
    participant SvelteRenderer
    participant Merger
    participant PDFRenderer
    participant DOCXRenderer

    Autor->>CLI: build book books/github-copilot/
    CLI->>Pipeline: buildBook(dir, {watch: false})
    
    loop Para cada capítulo (.md no diretório)
        Pipeline->>Parser: parse(markdown)
        Parser-->>Pipeline: {frontmatter, html}
        
        alt LLM disponível
            Pipeline->>LLM: analyze(markdown, definitions)
            LLM-->>Pipeline: ComponentInstance[]
        else Fallback
            Pipeline->>Pipeline: analyzeChapter(markdown)
        end
        
        Pipeline->>Registry: getConstraints()
        Registry-->>Pipeline: Map<type, constraints>
        
        Pipeline->>Fitter: fitComponents(components, constraints)
        Note over Fitter: ✅ keepWithNext funciona
        Fitter-->>Pipeline: Page[]
        
        loop Para cada componente Mermaid
            Pipeline->>Mermaid: render(diagram)
            Mermaid-->>Pipeline: SVG string
        end
        
        loop Para cada página
            Pipeline->>SvelteRenderer: renderPage(page, title)
            SvelteRenderer-->>Pipeline: pageHTML
            Note over SvelteRenderer: dry-run valida altura real
        end
    end
    
    Pipeline->>Merger: merge(allPages, bookMeta, toc)
    Merger-->>Pipeline: completeHTML (com TOC, numeração contínua)
    
    par PDF
        Pipeline->>PDFRenderer: render(html)
        PDFRenderer-->>Pipeline: output/book.pdf
    and DOCX
        Pipeline->>DOCXRenderer: render(pages, meta)
        DOCXRenderer-->>Pipeline: output/book.docx
    end
    
    Pipeline-->>CLI: BuildResult {pdf, docx, pages, time}
    CLI-->>Autor: ✅ Livro pronto! 156 páginas, 12 capítulos, 8.3s
```

### 3.5 Estratégia de Migração Incremental

```
v2.1 (ATUAL)          Fase 0           Fase 1            Fase 2              Fase 3
    │                    │                │                 │                   │
    ├─ Handlebars ───────┼────────────────┼─────────────────┤ RF-14 remove      │
    │                    │                │                 │                   │
    ├─ keepWithNext ─────┤ RF-01 fix      │                 │                   │
    │  (bug)             │                │                 │                   │
    ├─ Sem testes ───────┼────────────────┤ RF-04..07       │                   │
    │  (6 módulos)       │                │                 │                   │
    ├─ Sem CI ───────────┼────────────────┤ RF-03 CI/CD     │                   │
    │                    │                │                 │                   │
    ├─ Sem DOCX ─────────┼────────────────┼─────────────────┤ RF-08 docx        │
    ├─ Sem Mermaid ──────┼────────────────┼─────────────────┤ RF-09 mermaid     │
    ├─ 1 arquivo ────────┼────────────────┼─────────────────┤ RF-10 build book  │
    ├─ Sem Image comp ───┼────────────────┼─────────────────┤ RF-13 Image       │
    ├─ Sem outline ──────┼────────────────┼─────────────────┤ RF-12 outline     │
    │                    │                │                 │                   │
    ├─ Est. heurística ──┼────────────────┼─────────────────┼───────────────────┤ RF-16 dry-run
    ├─ Sem Paged.js ─────┼────────────────┼─────────────────┼───────────────────┤ RF-17 Paged.js
    │                    │                │                 │                   │
    └─ Legado:           │  ✅ Bugs       │  ✅ Testes      │  ✅ Features      │  ✅ Excelência
       templates/        │  corrigidos    │  + CI/CD        │  core             │  editorial
```

---

## 4. Plano de Implementação

### 4.1 Visão Geral das Fases

```mermaid
gantt
    title BookBuilder — Roadmap v2.1 → v3.0
    dateFormat YYYY-MM-DD
    axisFormat %d/%m
    
    section Fase 0: Fundação
    RF-01 keepWithNext fix      :f0a, 2026-06-20, 2d
    RF-02 .env.example          :f0b, 2026-06-20, 1d
    
    section Fase 1: Qualidade
    RF-04 Testes LLMSectioner    :f1a, after f0a, 3d
    RF-05 Testes Registry        :f1b, after f0a, 2d
    RF-06 Testes SvelteRenderer  :f1c, after f0a, 2d
    RF-07 Testes HTMLMerger      :f1d, after f1a, 2d
    RF-03 CI/CD GitHub Actions   :f1e, after f1a, 1d
    
    section Fase 2: Core
    RF-09 Mermaid render         :f2a, after f1e, 4d
    RF-10 build book             :f2b, after f1e, 4d
    RF-11 numeração contínua     :f2c, after f2b, 2d
    RF-14 remove Handlebars      :f2d, after f2b, 3d
    RF-08 DOCX output            :f2e, after f2d, 6d
    RF-12 PDF outline            :f2f, after f2e, 2d
    RF-13 Image component        :f2g, after f2d, 2d
    RF-15 tratamento erro        :f2h, after f2d, 2d
    
    section Fase 3: Excelência
    RF-16 dry-run height         :f3a, after f2h, 5d
    RF-17 Paged.js               :f3b, after f3a, 4d
    RF-18 classificação melhoria :f3c, after f2h, 2d
    RF-19 frontmatter rico       :f3d, after f2h, 2d
    RF-20 prompt exemplos        :f3e, after f2h, 1d
    
    section Fase 4: Ecossistema
    RF-22 watch mode             :f4a, after f3e, 3d
    RF-23 pipeline-debugger      :f4b, after f3e, 2d
    RF-24 template-designer      :f4c, after f3e, 2d
```

### 4.2 Fase 0: Fundação (bugs + higiene)

**Objetivo:** Corrigir bugs críticos que quebram funcionalidade existente. Higiene de projeto.

**Duração estimada:** 2-3 horas

#### RF-01: `keepWithNext` no PageFitter

**Problema:** O `PageFitter.placeComponent()` ignora o campo `keepWithNext`. Quando um Callout tem `keepWithNext: true`, ele pode ser colocado no final de uma página e o próximo TheoryText na página seguinte.

**Solução:** No método `placeComponent()`, antes de decidir colocar na página atual, verificar se `comp.keepWithNext` é true. Se for, calcular se o componente atual + próximo cabem juntos. Se não couberem, abrir nova página.

**Arquivos a modificar:**
- `src/layout/page-fitter.ts` — método `placeComponent()`
- `tests/layout/page-fitter.test.ts` — novo caso de teste

**Teste de verificação:**
```typescript
it('deve manter keepWithNext na mesma página', () => {
  const comps = [
    makeComponent({ id: 'A', type: 'TheoryText', estimatedHeightMm: 200 }),
    makeComponent({ id: 'B', type: 'Callout', estimatedHeightMm: 30, keepWithNext: true }),
    makeComponent({ id: 'C', type: 'TheoryText', estimatedHeightMm: 100 }),
  ];
  // 200 + 30 + 100 = 330 > 257, então B+C devem ir juntos para pág 2
  const pages = fitter.fitComponents(comps, constraints);
  // A na página 1, B+C na página 2
  expect(pages).toHaveLength(2);
  expect(pages[1].components.map(c => c.id)).toEqual(['B', 'C']);
});
```

#### RF-02: `.env.example`

Criar arquivo documentando todas as variáveis de ambiente aceitas.

### 4.3 Fase 1: Qualidade (testes + CI/CD)

**Objetivo:** Estabelecer cobertura de testes para módulos não testados e pipeline CI/CD.

**Duração estimada:** 12-16 horas

#### RF-03: CI/CD com GitHub Actions

Workflow que roda em push e PR:
- `npm ci` → `npx tsc --noEmit` → `npm run test:run`
- Upload de relatório de cobertura
- Bloqueia merge se testes falham

#### RF-04: Testes LLMSectioner

Mock do `LanguageModel` para testar:
- `analyze()` retorna estrutura válida
- System prompt inclui definições de componentes
- Fallback quando modelo falha
- Validação de schema Zod

#### RF-05: Testes ComponentRegistry

- `init()` descobre componentes do diretório
- `compileSvelte()` compila fonte válido
- `render()` retorna `{body, head}`
- `getDefinitions()` retorna array para LLM
- `getManifest()` retorna constraints

#### RF-06: Testes SvelteRenderer

- `renderComponent()` com TheoryText
- `renderPage()` com fullPage (Cover)
- `renderPage()` com multi-componente
- Divisores entre componentes
- Escape HTML no header/footer

#### RF-07: Testes HTMLMerger

- `merge()` caminho Svelte
- `merge()` caminho legado (Handlebars)
- `loadThemeCSS()` carrega variáveis
- `saveHTML()` escreve arquivo

### 4.4 Fase 2: Features Core (DOCX + Mermaid + Book)

**Objetivo:** Implementar as features que fazem o produto ser usável para livros reais.

**Duração estimada:** 30-40 horas

#### RF-09: Renderização Mermaid

**Abordagem:** Usar `@mermaid-js/mermaid-cli` ou `mermaid` (npm) para converter código Mermaid → SVG durante o pipeline, antes da renderização Svelte.

**Fluxo:**
1. Detectar blocos ` ```mermaid ` no markdown
2. Extrair código Mermaid
3. Renderizar → SVG via `mermaid.render()`
4. Substituir bloco no markdown por `<img src="data:image/svg+xml,...">`
5. O componente Svelte renderiza a tag img

#### RF-10: `build book <dir>`

**Abordagem:** 
1. Novo comando CLI `build book` que aceita diretório
2. Pipeline `buildBook()` que itera sobre `.md` no diretório
3. Ordena alfabeticamente (aula01, aula02, ...)
4. Acumula páginas com numeração contínua (RF-11)
5. Gera PDF único + DOCX único

#### RF-08: DOCX Renderer

**Abordagem:** Usar biblioteca `docx` (npm, 13M+ downloads/semana):
1. Mapear cada componente Svelte → equivalente DOCX:
   - Cover → Section com capa
   - TheoryText → Paragraph com heading style
   - CodeBlock → TextRun mono com shading
   - Callout → caixa com borda colorida
   - TableBlock → Table
2. Page breaks entre páginas
3. Headers/footers com numeração
4. TOC automático

#### RF-14: Remover Handlebars

**Abordagem:** 
1. Fazer `--no-llm` usar o mesmo caminho Svelte que `--llm`
2. O `deterministic-sectioner` já produz o mesmo schema (`ChapterAnalysis`)
3. Remover `TemplateRegistry`, `src/templates/`, Handlebars de dependências
4. `HTMLMerger` sempre usa `SvelteRenderer`

#### RF-12: PDF Outline

**Abordagem:** 
1. Coletar headings (H2) durante o merge
2. Passar para Puppeteer `page.pdf({ outline: { ... } })` ou
3. Gerar estrutura de bookmarks via `pdf-lib` pós-render

#### RF-13: Componente Image

Novo componente Svelte em `src/components/Image/`:
- `manifest.json`: `canSharePage: true, minHeightMm: 30, maxHeightMm: 200`
- Template: imagem centralizada + legenda + borda sutil

#### RF-15: Tratamento de Erro Robusto

Mensagens amigáveis (português) para:
- Puppeteer não encontra Chrome → "Instale Chrome ou Edge"
- Svelte compilação falha → "Erro no componente X: ..."
- LLM falha → "Usando fallback determinístico"
- Arquivo não encontrado → "Arquivo não existe: ..."

### 4.5 Fase 3: Excelência (estimativa + Paged.js)

**Objetivo:** Elevar qualidade editorial a nível profissional.

**Duração estimada:** 14-20 horas

#### RF-16: Dry-Run Height Validation

**Abordagem:**
1. Após Svelte SSR de cada componente, medir altura real do HTML
2. Comparar com `estimatedHeightMm`
3. Se desvio >15%, emitir warning
4. Opcionalmente re-encaixar com altura corrigida (2ª passagem)

#### RF-17: Paged.js Running Headers

Substituir headers/footers manuais do `SvelteRenderer` por CSS Paged Media:
- `@page { @top-left { content: string(chapter-title) } }`
- `@page { @bottom-center { content: counter(page) } }`
- `@page:left` / `@page:right` para páginas espelhadas

### 4.6 Fase 4: Ecossistema (templates + DX)

**Objetivo:** Developer experience e ferramentas para comunidade.

**Duração estimada:** 12-16 horas

#### RF-22: Watch Mode

Usar `chokidar` (já instalado) para monitorar arquivos `.md`:
- `bookbuilder build book books/github-copilot/ --watch`
- Ao salvar `.md`, reprocessa automaticamente
- Barra de progresso no terminal

#### RF-23/24: Subagents

Implementar como agentes reais:
- **pipeline-debugger:** Lê HTML output, compara com markdown fonte, diagnostica problemas
- **template-designer:** Cria/edita componentes Svelte com preview

### 4.7 Grafo de Dependências

```mermaid
flowchart TD
    F0A["RF-01 keepWithNext"] --> F1A["RF-04 Testes LLMSectioner"]
    F0B["RF-02 .env.example"] --> F1E["RF-03 CI/CD"]
    
    F1A --> F2B["RF-10 build book"]
    F1B["RF-05 Testes Registry"] --> F2D["RF-14 remove Handlebars"]
    F1C["RF-06 Testes Renderer"] --> F2D
    F1D["RF-07 Testes Merger"] --> F2D
    F1E --> F2A["RF-09 Mermaid"]
    
    F2B --> F2C["RF-11 numeração contínua"]
    F2D --> F2E["RF-08 DOCX"]
    F2D --> F2G["RF-13 Image"]
    F2D --> F2H["RF-15 erro robusto"]
    F2E --> F2F["RF-12 PDF outline"]
    
    F2H --> F3A["RF-16 dry-run"]
    F2H --> F3C["RF-18 classificação"]
    F2H --> F3D["RF-19 frontmatter"]
    F2H --> F3E["RF-20 prompt exemplos"]
    
    F3A --> F3B["RF-17 Paged.js"]
    
    F3B --> F4A["RF-22 watch mode"]
    F3E --> F4B["RF-23 pipeline-debugger"]
    F3E --> F4C["RF-24 template-designer"]
```

---

## 5. Artefatos de Verificação

### 5.1 Critérios de Aceite por Gap

Cada gap da análise original tem um critério de aceite **binário e verificável**:

| Gap | Critério de Aceite | Como Verificar |
|-----|-------------------|----------------|
| keepWithNext | Callout+Theory na mesma página quando `keepWithNext: true` | `npm test -- page-fitter` |
| Sem DOCX | Arquivo `.docx` abre no Word com formatação correta | Teste manual: abrir no Word |
| Mermaid texto cru | Diagramas Mermaid são imagens SVG visíveis no PDF | Inspeção visual do PDF |
| 1 arquivo por vez | `build book <dir>` processa 12 capítulos → 1 PDF | `ls output/*.pdf` |
| Sem Image comp | `![alt](path)` renderiza com componente Image | Inspeção visual do HTML |
| Classificação limitada | "O que vamos aprender" → ObjectivesChecklist | `deterministic-sectioner.test.ts` |
| Sem testes (6 módulos) | Cobertura ≥80% em cada módulo | `vitest run --coverage` |
| Sem CI/CD | Push/PR dispara testes automaticamente | GitHub Actions log |
| Sem .env.example | `cp .env.example .env` → build funciona | Teste de setup limpo |
| Fallback Handlebars | `--no-llm` gera HTML idêntico ao caminho Svelte | Comparar HTML diff |
| Sem outline PDF | Sidebar do PDF reader mostra H2 como bookmarks | Inspeção no Acrobat |
| Estimativa heurística | Warning se altura real > estimada +15% | Log do pipeline |
| Sem Paged.js | Running headers com nome do capítulo | Inspeção visual do PDF |
| Sem tratamento erro | Mensagens amigáveis em português | Forçar falha e ver output |
| Sem watch mode | Salvar .md → rebuild automático em <3s | Teste manual |
| Subagents | `pipeline-debugger` diagnostica HTML vs markdown | Teste do subagent |

### 5.2 Plano de Testes

#### Testes Existentes (34)

| Arquivo | Testes | Status |
|---------|--------|--------|
| `deterministic-sectioner.test.ts` | 16 | ✅ Passando |
| `page-fitter.test.ts` | 14 | ✅ Passando |
| `loader.test.ts` | 4 | ✅ Passando |

#### Novos Testes por Fase

**Fase 0 (2 testes):**
- `page-fitter.test.ts` — +2: `keepWithNext` agrupa componentes, `keepWithNext` com página cheia

**Fase 1 (~40 testes):**
- `llm-sectioner.test.ts` — 10: analyze com mock, system prompt, fallback, schema validation
- `component-registry.test.ts` — 10: init, compile, render, getDefinitions, getManifest, has
- `svelte-renderer.test.ts` — 10: renderComponent, renderPage fullPage, renderPage multi, dividers, escape
- `html-merger.test.ts` — 10: merge svelte, merge legacy, loadTheme, saveHTML

**Fase 2 (~40 testes):**
- `docx-renderer.test.ts` — 10: geração de DOCX, estilos, page breaks
- `mermaid-renderer.test.ts` — 8: conversão Mermaid→SVG, edge cases
- `image-component.test.ts` — 4: renderização com legenda
- `pipeline.test.ts` — 8: buildBook, numeração contínua, TOC
- `error-handling.test.ts` — 10: Puppeteer ausente, Svelte erro, LLM falha, arquivo inválido

**Total alvo:** ~116 testes (34 existentes + 82 novos)

### 5.3 Métricas de Qualidade

| Métrica | Atual | Alvo Fase 1 | Alvo Fase 3 |
|---------|-------|-------------|-------------|
| Cobertura de testes | ~30% (estimado) | ≥60% | ≥80% |
| Módulos com testes | 3/9 | 7/9 | 9/9 |
| Tempo de build (1 capítulo, no-llm) | 1.6s | ≤2s | ≤2s |
| Tempo de build (1 capítulo, LLM) | — | ≤5s | ≤5s |
| Tempo de build (livro 12 cap) | — | ≤20s | ≤15s |
| Tamanho HTML (12 cap) | — | ≤5MB | ≤5MB |
| Bugs conhecidos | 1 (keepWithNext) | 0 | 0 |
| CI/CD pass rate | — | 100% | 100% |

### 5.4 Definition of Done

Um requisito está **DONE** quando:

- [ ] Código implementado e revisado
- [ ] Testes unitários escritos e passando
- [ ] Cobertura ≥80% no módulo afetado
- [ ] Nenhuma regressão nos 34 testes existentes
- [ ] TypeScript compila sem erros (`tsc --noEmit`)
- [ ] CI/CD pipeline verde
- [ ] Documentação atualizada (AGENTS.md, README.md, RESEARCH.md)
- [ ] Memória de repo atualizada (`/memories/repo/`)

---

## 6. Checkpoints e Gates

### 6.1 Phase Gates

Cada fase tem um **gate** que precisa ser aprovado antes de avançar:

```mermaid
flowchart LR
    F0["Fase 0<br/>Fundação"] --> G0{"Gate 0"}
    G0 -->|✅| F1["Fase 1<br/>Qualidade"]
    F1 --> G1{"Gate 1"}
    G1 -->|✅| F2["Fase 2<br/>Features Core"]
    F2 --> G2{"Gate 2"}
    G2 -->|✅| F3["Fase 3<br/>Excelência"]
    F3 --> G3{"Gate 3"}
    G3 -->|✅| F4["Fase 4<br/>Ecossistema"]
    
    G0 -.->|❌| F0
    G1 -.->|❌| F1
    G2 -.->|❌| F2
    G3 -.->|❌| F3
```

#### Gate 0: Fundação → Qualidade

| Check | Critério |
|-------|---------|
| ☐ | `keepWithNext` implementado e testado |
| ☐ | `.env.example` existe e está completo |
| ☐ | `npm test` passa (36+ testes) |
| ☐ | `npx tsc --noEmit` sem erros |

#### Gate 1: Qualidade → Features Core

| Check | Critério |
|-------|---------|
| ☐ | CI/CD pipeline funcional (GitHub Actions) |
| ☐ | ≥60% cobertura de testes |
| ☐ | 7/9 módulos com cobertura de testes |
| ☐ | PRs bloqueados se testes falham |

#### Gate 2: Features Core → Excelência

| Check | Critério |
|-------|---------|
| ☐ | `build book <dir>` funcional para 12 capítulos |
| ☐ | DOCX gerado e válido |
| ☐ | Mermaid diagramas visíveis no PDF |
| ☐ | Handlebars removido (Svelte-only) |
| ☐ | PDF outline funcional |
| ☐ | Tratamento de erros com mensagens em português |

#### Gate 3: Excelência → Ecossistema

| Check | Critério |
|-------|---------|
| ☐ | Dry-run height validation emite warnings |
| ☐ | Paged.js running headers funcionais |
| ☐ | Classificação determinística melhorada |
| ☐ | Frontmatter suporta arrays/objetos |
| ☐ | ≥80% cobertura de testes |
| ☐ | 9/9 módulos com cobertura de testes |

### 6.2 Sprint Reviews

Cada fase pode ser dividida em sprints de 1-2 semanas:

| Sprint | Fase | Entregáveis |
|--------|------|------------|
| Sprint 0 | Fase 0 | keepWithNext fix, .env.example |
| Sprint 1 | Fase 1 | Testes Registry + Renderer + Merger |
| Sprint 2 | Fase 1 | Testes LLMSectioner + CI/CD |
| Sprint 3 | Fase 2 | Mermaid + build book + numeração contínua |
| Sprint 4 | Fase 2 | Remover Handlebars + Image component + erro handling |
| Sprint 5 | Fase 2 | DOCX + PDF outline |
| Sprint 6 | Fase 3 | Dry-run + Paged.js |
| Sprint 7 | Fase 3 | Classificação + Frontmatter + Prompt |
| Sprint 8 | Fase 4 | Watch mode + subagents |

---

## 7. Integração com Sistema de Agentes

### 7.1 Memória Persistente

Para contexto persistente entre sessões, usar o sistema `/memories/repo/`:

| Arquivo | Conteúdo | Atualização |
|---------|----------|-------------|
| `bookbuilder-plan-context.md` | Contexto do plano, gaps, stack | A cada fase concluída |
| `bookbuilder-harness-lessons.md` | ✅ Já existe — lições aprendidas | Ao encontrar anti-padrões |
| `bookbuilder-phase-status.md` | Status atual: fase, sprint, progresso | A cada sprint review |
| `bookbuilder-architecture-decisions.md` | ADRs (Architecture Decision Records) | Ao tomar decisões de design |

### 7.2 Skills a Criar/Atualizar

| Skill | Ação | Quando |
|-------|------|--------|
| `audit-layout` | ✅ Existente — atualizar para validar keepWithNext | Fase 0 |
| `new-template` | Atualizar para sempre criar `.svelte` + `manifest.json` | Fase 2 |
| `troubleshoot-bookbuilder` | 🆕 Criar — diagnostica erros comuns (.env, Chrome, Svelte) | Fase 2 |
| `run-tests` | 🆕 Criar — executa suite de testes e interpreta resultados | Fase 1 |
| `plan-checkpoint` | 🆕 Criar — verifica status contra o plano, atualiza memória | Imediato |

### 7.3 Subagents a Implementar

Os subagents referenciados no `AGENTS.md`:

**`pipeline-debugger`** (Fase 4):
- Lê HTML output e markdown fonte
- Identifica: overflow, classificação incorreta, quebra de página ruim
- Sugere correções

**`template-designer`** (Fase 4):
- Cria/edita componentes Svelte seguindo o padrão
- Valida `manifest.json` contra constraints
- Preview do componente renderizado

### 7.4 AGENTS.md — Atualizações Necessárias

Após cada fase, atualizar:

| Seção | O que muda |
|-------|-----------|
| Comandos essenciais | Adicionar `build book`, `--watch`, `--format docx` |
| Arquitetura | Remover Handlebars, adicionar DOCXRenderer, MermaidRenderer |
| Módulos principais | Adicionar DOCXRenderer, MermaidRenderer, Image component |
| Page-Fitting | Documentar keepWithNext funcional |
| Output | DOCX + PDF, outline |
| Armadilhas conhecidas | Adicionar tratamento de erro robusto |
| Convenções | Adicionar padrão de testes |

---

## 8. Apêndices

### A. Riscos e Mitigações

| Risco | Prob. | Impacto | Mitigação |
|-------|-------|---------|-----------|
| `docx` (npm) não suporta layouts complexos | Média | Alto | Validar com POC antes de implementar |
| mermaid-cli incompatível com Windows | Baixa | Médio | Fallback: mermaid.js no Puppeteer |
| Paged.js conflito com @page do Puppeteer | Média | Médio | Feature flag para desabilitar |
| LLM provider muda API | Baixa | Alto | AI SDK v6 abstrai providers |
| Aumento de complexidade com DOCX | Média | Médio | Separar em módulo independente |

### B. Glossário

| Termo | Definição |
|-------|----------|
| **Componente** | Unidade visual Svelte (Cover, TheoryText, etc.) |
| **PageFitter** | Algoritmo que distribui componentes em páginas A4 |
| **keepWithNext** | Flag que força componente a ficar na mesma página que o próximo |
| **Dry-run** | Renderização de verificação para medir altura real vs estimada |
| **Paged.js** | Polyfill browser para CSS Paged Media (running headers, floats) |
| **Outline** | Estrutura de bookmarks no PDF (sumário navegável) |
| **DOCX** | Formato Microsoft Word (Office Open XML) |
| **Sequential Fill** | Algoritmo O(n) que processa componentes em ordem, sem reordenar |

### C. Referências

- [RESEARCH.md](./RESEARCH.md) — Documento de pesquisa e arquitetura
- [AGENTS.md](./AGENTS.md) — Instruções para agentes de IA
- [README.md](./README.md) — Documentação do projeto
- [docx.js.org](https://docx.js.org/) — Biblioteca DOCX para Node.js
- [mermaid.js.org](https://mermaid.js.org/) — Renderização de diagramas
- [pagedjs.org](https://pagedjs.org/) — CSS Paged Media polyfill
- [svelte.dev/docs](https://svelte.dev/docs) — Svelte 5 (runes, SSR)
