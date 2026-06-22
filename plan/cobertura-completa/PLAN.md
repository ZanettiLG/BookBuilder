# Plano de Cobertura Completa — BookBuilder

> **Objetivo:** Elevar cobertura de ~55% para ≥80% (branches + lines)
> **Meta:** 218+ testes, 19/19 arquivos com teste
> **Data:** 2026-06-21

---

## Status Atual

### Cobertura por Arquivo

| Arquivo | Linhas | Testes | Status |
|---------|--------|--------|--------|
| `src/cli.ts` | 92 | ❌ | 0% |
| `src/logger.ts` | 56 | ❌ | 0% |
| `src/pipeline.ts` | 303 | ❌ | 0% |
| `src/template-server.ts` | 165 | ❌ | 0% |
| `src/types.ts` | 134 | ❌ | 0% |
| `src/watch-service.ts` | 81 | ❌ | 0% |
| `src/components/registry.ts` | 131 | ✅ | 12 |
| `src/components/types.ts` | 35 | ❌ | 0% |
| `src/config/loader.ts` | 136 | ✅ | 4 |
| `src/layout/page-fitter.ts` | 234 | ✅ | 27 |
| `src/merger/html-merger.ts` | 160 | ✅ | 18 |
| `src/parser/markdown-parser.ts` | 99 | ✅ | 17 |
| `src/renderers/docx-renderer.ts` | 353 | ❌ | 0% |
| `src/renderers/mermaid-renderer.ts` | 93 | ✅ | 10 |
| `src/renderers/pdf-renderer.ts` | 135 | ❌ | 0% |
| `src/renderers/svelte-renderer.ts` | 86 | ✅ | 12 |
| `src/sectioner/deterministic-sectioner.ts` | 175 | ✅ | 16 |
| `src/sectioner/llm-sectioner.ts` | 106 | ✅ | 11 |
| `src/sectioner/schema.ts` | 40 | ❌ | 0% |
| `src/templates/registry.ts` | 80 | ❌ | 0% |

**Total:** 19 arquivos, 10 com teste ✅, 9 sem ❌ | 121 testes existentes

---

## Metas por Nível

### Nível 1 — Fácil (módulos pequenos, sem dependências complexas)
> ~60 testes, esforço: 1 sessão

| # | Arquivo | Linhas | Testes planejados | Teste existente | Novo |
|---|---------|--------|-------------------|-----------------|------|
| 1 | `src/logger.ts` | 56 | 6 | 0 | 6 |
| 2 | `src/types.ts` | 134 | 4 | 0 | 4 |
| 3 | `src/components/types.ts` | 35 | 2 | 0 | 2 |
| 4 | `src/sectioner/schema.ts` | 40 | 6 | 0 | 6 |
| 5 | `src/templates/registry.ts` | 80 | 8 | 0 | 8 |

**Subtotal N1:** 26 novos testes

### Nível 2 — Médio (dependências mockáveis)
> ~40 testes, esforço: 1-2 sessões

| # | Arquivo | Linhas | Testes planejados | Teste existente | Novo |
|---|---------|--------|-------------------|-----------------|------|
| 6 | `src/cli.ts` | 92 | 8 | 0 | 8 |
| 7 | `src/renderers/pdf-renderer.ts` | 135 | 8 | 0 | 8 |
| 8 | `src/template-server.ts` | 165 | 8 | 0 | 8 |
| 9 | `src/watch-service.ts` | 81 | 6 | 0 | 6 |

**Subtotal N2:** 30 novos testes

### Nível 3 — Complexo (integração + pipeline)
> ~40 testes, esforço: 1-2 sessões

| # | Arquivo | Linhas | Testes planejados | Teste existente | Novo |
|---|---------|--------|-------------------|-----------------|------|
| 10 | `src/renderers/docx-renderer.ts` | 353 | 14 | 0 | 14 |
| 11 | `src/pipeline.ts` | 303 | 12 | 0 | 12 |
| 12 | `tests/integration/pipeline.test.ts` | — | 3 | 3 (excluídos) | 0 |

**Subtotal N3:** 26 novos testes

### Total Geral

| | Atual | Meta |
|---|-------|------|
| **Arquivos com teste** | 10/19 (53%) | 19/19 (100%) |
| **Total de testes** | 121 | 210+ |
| **Cobertura estimada** | ~55% | ≥80% |

---

## Prioridade de Implementação

### Sprint A — Fácil (implementar agora)

1. **`tests/logger.test.ts`** — testar `logger`, `logBuildMetrics`, `BuildMetrics`
2. **`tests/sectioner/schema.test.ts`** — Zod validation: `componentInstanceSchema`, `chapterAnalysisSchema`, valores válidos/inválidos/limite
3. **`tests/templates/registry.test.ts`** — `TemplateRegistry` com mocks de `readFile`
4. **`tests/types.test.ts`** — type checks, `SectionType`, `BuildResult`, `PageDimensions`
5. **`tests/components/types.test.ts`** — `ComponentManifest`, `CompiledSvelteComponent`, `SvelteRenderProps`

### Sprint B — Médio (implementar em seguida)

6. **`tests/renderers/pdf-renderer.test.ts`** — mock Puppeteer, testar `render()`, `renderPages()`, `findSystemBrowser()`, `renderMermaidInBrowser()`, `tagged`/`outline` options
7. **`tests/cli.test.ts`** — testar comandos `build`, `watch`, `serve` com Commander
8. **`tests/template-server.test.ts`** — mock `http.createServer`, testar rotas `/`, `/api/components`, `/api/component/X`, `/api/health`
9. **`tests/watch-service.test.ts`** — mock chokidar, testar `start()` e rebuild em `change`/`add`

### Sprint C — Complexo (final)

10. **`tests/renderers/docx-renderer.test.ts`** — converter HTML → DOCX, verificar buffer, testar h1-h6/p/ul/ol/table/pre/code
11. **`tests/pipeline.test.ts`** — testar `analyzeChapterContent`, `processWithLLM`, `processDeterministic`, `processFile`, `processBook` com mocks
12. **Habilitar `tests/integration/pipeline.test.ts`** — configurar CI para rodar com Puppeteer

---

## Padrão de Testes

Cada teste segue os princípios FIRST da Aula 16 (Fast, Independent, Repeatable, Self-Validating, Timely):

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('ModuleName', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('deve fazer X quando Y', () => {
    const result = module.function(params);
    expect(result).toMatchObject({ campo: 'valor' });
  });

  it('deve tratar erro quando Z', () => {
    await expect(module.function(badParams)).rejects.toThrow('mensagem');
  });
});
```

### Regras
- `tests/` espelha `src/` — `src/config/loader.ts` → `tests/config/loader.test.ts`
- Mockar dependências externas (Puppeteer, chokidar, fs, http)
- Usar `create_file` para arquivos novos, `replace_string_in_file` para edições
- Rodar `npx tsc --noEmit && npx eslint . --max-warnings 0 && npx vitest run` ao final
