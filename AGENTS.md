# AGENTS.md — BookBuilder

> Instruções para agentes de IA que trabalham neste codebase.
> Mantenha este arquivo conciso e acionável — link para documentação, não duplique.

**📋 Plano de evolução:** [PLAN.md](./PLAN.md) — roadmap completo v2.1 → v3.0 com fases, requisitos, diagramas e checkpoints.
**📊 Status das fases:** `/memories/repo/bookbuilder-phase-status.md`
**🏗️ Decisões de arquitetura:** `/memories/repo/bookbuilder-architecture-decisions.md`
**🎨 Design do harness:** `/memories/repo/bookbuilder-harness-design.md` — 5 princípios, 6 anti-padrões, checkpoints, ciclo de desenvolvimento
**🔒 Quality Gates:** `.github/workflows/ci.yml` — lint, typecheck, testes, dependency-cruiser, CodeQL
**🤖 Pipeline Agêntico:** `.github/PIPELINE-AGENTICO.md` — fluxo HITL formal: Planner → Revisor → CI/CD → Merge

## Comandos Essenciais

```bash
# Desenvolvimento (executa via tsx diretamente)
npx tsx src/cli.ts build "<arquivo.md>" -o output -n <nome>

# Modo determinístico (sem LLM, fallback legacy)
npx tsx src/cli.ts build "<arquivo.md>" -o output -n <nome> --no-llm

# Qualidade — pipeline completo (executar antes de commit/PR)
npx eslint . --max-warnings 0 && npx tsc --noEmit && npx vitest run

# Type-check (sem emitir JS)
npx tsc --noEmit

# Testes (vitest)
npx vitest run

# Lint com zero warnings (quality gate)
npx eslint . --max-warnings 0
```

## Arquitetura (v2 — Component-Based)

O BookBuilder transforma Markdown em PDF usando **componentes Svelte renderizados via SSR** + **LLM para análise de conteúdo**. Pipeline dual-path:

```
Markdown
   │
   ├─→ [LLM Path]   LLMSectioner (AI SDK v6)  →  ComponentAnalysis  →  PageFitter
   ├─→ [Fallback]   Deterministic Sectioner   →  Section[]          →  PageFitter
   │
   ▼
SvelteRenderer (SSR)  →  HTML por componente  →  HTMLMerger  →  PDFRenderer
```

### Módulos Principais

| Módulo | Arquivo | Função |
|--------|---------|--------|
| **Pipeline** | `src/pipeline.ts` | Orquestrador dual-path (LLM + fallback determinístico) |
| **MarkdownParser** | `src/parser/markdown-parser.ts` | markdown-it + frontmatter YAML + split por H2 |
| **ComponentRegistry** | `src/components/registry.ts` | Compila `.svelte` on-the-fly (`svelte/compiler` → `generate: 'server'`), armazena cache |
| **SvelteRenderer** | `src/renderers/svelte-renderer.ts` | Renderiza componentes via `svelte/server`; full-page vs stacked |
| **PageFitter** | `src/layout/page-fitter.ts` | Sequential Fill — distribui componentes em páginas A4 (257mm útil) |
| **HTMLMerger** | `src/merger/html-merger.ts` | Combina HTML renderizado + theme CSS + page furniture |
| **PDFRenderer** | `src/renderers/pdf-renderer.ts` | Puppeteer com Chrome/Edge do sistema, `preferCSSPageSize: true` |
| **LLMSectioner** | `src/sectioner/llm-sectioner.ts` | AI SDK v6 — análise de capítulo → `ComponentInstance[]` |
| **DeterministicSectioner** | `src/sectioner/deterministic-sectioner.ts` | Regex fallback (H2 split + classify) |
| **ConfigLoader** | `src/config/loader.ts` | Lê `.env`, cria provider/modelo (OpenCode, OpenAI, Anthropic) |

Para decisões de design e taxonomia, consulte [RESEARCH.md](./RESEARCH.md).
Para documentação do projeto e roadmap, consulte [README.md](./README.md).

## Convenções do Projeto

- **Idioma**: Código e comentários em português (domínio editorial). Identificadores técnicos em inglês (`ComponentRegistry`, `estimatedHeightMm`).
- **Módulos ESM**: `"type": "module"` no package.json. Use `import`/`export`, extensão `.js` nos imports relativos.
- **TypeScript estrito**: `strict: true`, `noEmit` no dev. Tipos centralizados em `src/types.ts`.
- **Node ≥20**: Sem polyfills necessários. Use APIs nativas (`fs/promises`, `path`).
- **Sem build no dev**: Use `tsx` para execução direta. `tsup` apenas para distribuição.

## Componentes Svelte

Cada tipo de conteúdo é um componente Svelte independente em `src/components/<Nome>/`:

```
src/components/<Nome>/
  ├── <Nome>.svelte      — Componente Svelte 5 (SSR-ready)
  └── manifest.json      — Metadados: constraints, props schema, defaults
```

### 10 Componentes Base

| Componente | Página | Uso |
|-----------|--------|-----|
| `Cover` | Inteira | Capa editorial (2 zonas: painel + gradiente) |
| `TheoryText` | Compartilhável | Parágrafos, listas, conteúdo textual |
| `CodeBlock` | Compartilhável | Código estilo macOS (toolbar + dark theme) |
| `ObjectivesChecklist` | Compartilhável | Checklist de objetivos de aprendizagem |
| `MindMap` | Inteira | Diagrama Mermaid / mapa mental |
| `Callout` | Compartilhável | Dica, aviso, nota (4 variantes de cor) |
| `Exercise` | Compartilhável | Quick Check / exercício |
| `TableBlock` | Compartilhável | Tabela formatada com zebra |
| `DiagramBlock` | Inteira | Diagrama técnico (flowchart, sequence) |
| `Summary` | Compartilhável | Resumo / conclusão de capítulo |

### Manifesto (`manifest.json`)

```json
{
  "name": "CodeBlock",
  "description": "Bloco de código estilo macOS...",
  "version": "1.0.0",
  "constraints": {
    "fullPage": false,
    "canSharePage": true,
    "minHeightMm": 50,
    "maxHeightMm": 200
  },
  "defaults": { "language": "code", "contentHtml": "" }
}
```

### Estrutura do HTML Gerado

```html
<div class="page">                              <!-- 1 page div por página lógica -->
  <header class="page-header">
    <span class="brand-mark">Título Capítulo</span>
    <span class="page-number-pill">1</span>
  </header>
  <div class="component-page-body">
    <!-- Componentes empilhados verticalmente -->
    <div class="component-theory">...</div>
    <div class="component-divider"></div>
    <div class="component-code">...</div>
  </div>
  <footer class="page-footer">
    <span class="footer-section">TheoryText + CodeBlock</span>
    <span class="footer-toc">Título Capítulo</span>
    <span class="footer-page">p. 1</span>
  </footer>
</div>
```

### Adicionar Novo Componente

1. Crie a pasta `src/components/<Nome>/` com `<Nome>.svelte` + `manifest.json`
2. O `ComponentRegistry.init()` descobre automaticamente (não precisa registrar manualmente)
3. Adicione o tipo ao `SectionType` em `src/types.ts`
4. Atualize `deterministic-sectioner.ts` se aplicável ao fallback

## Page-Fitting e Restrições de Layout

**REGRA CRÍTICA — ORDEM**: A ordem original do documento NUNCA pode ser alterada. O PageFitter processa componentes sequencialmente.

Cada página A4 tem altura útil de **257mm** (297mm - 20mm top - 20mm bottom). Componentes têm:
- `estimatedHeightMm`: altura estimada
- `constraints.fullPage`: se ocupa página inteira sozinho
- `constraints.canSharePage`: se pode compartilhar página com outros
- `keepWithNext`: se deve permanecer na mesma página que o próximo

**Regra crítica**: Conteúdo NUNCA deve ultrapassar os limites (overflow). Sequential fill garante `∑ estimatedHeightMm ≤ 257mm`.

## Dual-Path Pipeline

- **Com `--llm` (default)**: `LLMSectioner` analisa capítulo via AI SDK → `ComponentInstance[]` → Svelte SSR
- **Com `--no-llm`**: Regex determinístico → `Section[]` → Handlebars legado (backward compat)
- **Fallback automático**: Se LLM falhar, o pipeline usa o caminho determinístico automaticamente

### Configuração LLM (`.env`)

```bash
BOOKBUILDER_PROVIDER=opencode       # opencode | openai | anthropic
BOOKBUILDER_MODEL=deepseek/deepseek-v4-flash
BOOKBUILDER_TEMPERATURE=0.2
OPENCODE_HOST=127.0.0.1
OPENCODE_PORT=4096
```

Provider configurado via `ai-sdk-provider-opencode-sdk` (AI SDK v6). O `config/loader.ts` carrega o `.env` e cria o modelo.

## Output

- **HTML intermediário**: `<outputDir>/<nome>.html` para debug visual
- **PDF final**: Puppeteer `page.pdf()` com `preferCSSPageSize: true`
- O PDF respeita `@page` rules do theme CSS

## Regras de Agência

> Regras vinculantes (MUST/SHOULD/MAY) que o agente deve seguir em toda sessão estão em **`.github/copilot-instructions.md`** — carregado automaticamente.
> Fundamentos de design de instruções (5 princípios, 6 anti-padrões) em **`/memories/repo/bookbuilder-harness-design.md`**.

---

## Armadilhas Conhecidas

1. **Puppeteer não encontra Chrome**: `PDFRenderer.findSystemBrowser()` procura paths comuns. Configure `PUPPETEER_EXECUTABLE_PATH` se falhar.
2. **Overflow em componentes**: Se `estimatedHeightMm` < altura real, conteúdo sangra. Margem de segurança atual ~0%. Usar `audit-layout` skill para verificar.
3. **Frontmatter YAML simplificado**: Parser extrai apenas `chave: valor` simples. Listas/aninhamento não suportados.
4. **Componentes > 257mm**: Recebem warning, sem splitting/scaling atual.
5. **LLM reordena conteúdo**: O LLMSectioner DEVE preservar a ordem original do documento.
6. **Svelte compilation falha**: `ComponentRegistry.compileSvelte()` usa `new Function()` — requer source maps desabilitados ou CSP ajustado.
7. **`.env` não carregado**: O `config/loader.ts` carrega via `fs` síncrono no startup. Se variáveis não aparecerem, verifique encoding UTF-8 do `.env`.
8. **`replace_string_in_file` corrompe arquivos**: Ocorre quando o oldString não casa exatamente. Prefira `create_file` para arquivos novos/substituições grandes.