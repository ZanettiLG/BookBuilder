# PLAN — Esteira de Qualidade para o BookBuilder

> **Execução:** 3 sprints de complexidade crescente
> **Critério de conclusão:** Quality Gate verde no pipeline + cobertura ≥ 80%
> **Base:** RESEARCH.md + OBJECTIVE.md + PLAN.md (Fase 1)

---

## Sprint 0: Fundação do Pipeline (P0 — Imediato)

> **Duração:** 1-2 sessões | **Objetivo:** CI/CD funcionando como quality gate mínimo

### T0.1 — Criar `.github/workflows/ci.yml`

Pipeline com 4 jobs paralelos + 1 encadeado:

```yaml
name: CI/CD Pipeline

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

env:
  NODE_VERSION: '20'

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '${{ env.NODE_VERSION }}', cache: 'npm' }
      - run: npm ci
      - run: npx eslint . --max-warnings 0

  typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '${{ env.NODE_VERSION }}', cache: 'npm' }
      - run: npm ci
      - run: npx tsc --noEmit

  unit-test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node-version: [18, 20, 22]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '${{ matrix.node-version }}', cache: 'npm' }
      - run: npm ci
      - run: npx vitest run --coverage

  integration-test:
    runs-on: ubuntu-latest
    needs: [lint, typecheck, unit-test]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '${{ env.NODE_VERSION }}', cache: 'npm' }
      - run: npm ci
      - run: npm run test:integration

  notify:
    runs-on: ubuntu-latest
    needs: [integration-test]
    if: always()
    steps:
      - run: echo "Pipeline concluído — status: ${{ job.status }}"
```

**Checkpoints:**
- [ ] Workflow YAML criado e testado
- [ ] `lint` passa sem warnings (corrigir código existente se necessário)
- [ ] `typecheck` passa sem erros
- [ ] `unit-test` passa nas 3 versões de Node
- [ ] Pipeline visível na aba Actions do GitHub

### T0.2 — Adicionar CodeQL (SAST)

```yaml
# Em .github/workflows/codeql.yml (separado, roda em schedule também)
name: CodeQL Analysis
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  schedule:
    - cron: '0 8 * * 1'  # toda segunda 8h

jobs:
  analyze:
    runs-on: ubuntu-latest
    permissions:
      security-events: write
    steps:
      - uses: actions/checkout@v4
      - uses: github/codeql-action/init@v3
        with: { languages: 'javascript-typescript' }
      - uses: github/codeql-action/analyze@v3
```

**Checkpoints:**
- [ ] CodeQL configurado e executando
- [ ] Zero alerts críticos (corrigir se existirem)

### T0.3 — Ativar Dependabot

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: 'npm'
    directory: '/bookbuilder'
    schedule:
      interval: 'weekly'
      day: 'monday'
    open-pull-requests-limit: 5
    versioning-strategy: 'auto'
```

**Checkpoints:**
- [ ] Dependabot ativo e abrindo PRs
- [ ] PRs do Dependabot passam no CI

### T0.4 — Configurar Branch Protection

No GitHub Settings > Branches:
- Branch: `main`
- ✅ Require status checks: `lint`, `typecheck`, `unit-test (18)`, `unit-test (20)`, `unit-test (22)`
- ✅ Require pull request reviews (1 approval)
- ✅ Do not allow bypassing

**Checkpoints:**
- [ ] Push direto na `main` bloqueado
- [ ] PR sem status checks não faz merge

---

## Sprint 1: Testes e Qualidade (P1 — Esta Semana)

> **Duração:** 2-3 sessões | **Objetivo:** Cobertura ≥ 50% + code review checklist

### T1.1 — Testes Unitários para Módulos Não Cobertos

| Módulo | O que testar | Estimativa de testes |
|--------|-------------|---------------------|
| `llm-sectioner.ts` | Prompt generation, response parsing, error handling | 8-12 |
| `svelte-renderer.ts` | Render full-page, render stacked, props propagation | 6-10 |
| `component-registry.ts` | Init, compile, cache, manifest loading | 8-12 |
| `html-merger.ts` | Merge pages, inject CSS, furniture generation | 6-10 |
| `markdown-parser.ts` | Parse frontmatter, split sections, extract content | 6-8 |

**Padrão a seguir (Aula 16):**
- `__tests__/` espelha `src/`
- `describe`/`it` com nomes expressivos
- `beforeEach` para setup limpo
- Testar comportamento público, não implementação
- FIRST: Fast, Independent, Repeatable, Self-Validating, Timely

**Checkpoints:**
- [ ] `llm-sectioner` testado (≥ 8 testes)
- [ ] `svelte-renderer` testado (≥ 6 testes)
- [ ] `component-registry` testado (≥ 8 testes)
- [ ] `html-merger` testado (≥ 6 testes)
- [ ] `markdown-parser` testado (≥ 6 testes)
- [ ] Cobertura total ≥ 50%

### T1.2 — Criar `.github/CODE_REVIEW_CHECKLIST.md`

Baseado nas 6 categorias da Aula 21 + adaptação para contexto de agentes:

```markdown
# Code Review Checklist — BookBuilder

## 1. Correção Funcional
- [ ] O código resolve o problema descrito na issue/task?
- [ ] Trata o fluxo feliz e fluxos de exceção?
- [ ] Edge cases: valores nulos, listas vazias, limites?

## 2. Testes
- [ ] Testes unitários cobrem a lógica principal?
- [ ] Testes de integração cobrem interação entre módulos?
- [ ] Os testes falham com mensagens úteis?

## 3. Nomes e Legibilidade
- [ ] Nomes revelam intenção? (em português para domínio, inglês para técnico)
- [ ] Funções pequenas (≤ 40 linhas) com SLAP?
- [ ] Comentários necessários ou código autoexplicativo?

## 4. Duplicação
- [ ] Lógica repetida extraída?
- [ ] Abstração adequada (sem over-engineering)?
- [ ] DRY aplicado a conhecimento, não apenas código idêntico?

## 5. Arquitetura
- [ ] Respeita a estrutura de módulos (parser/ → layout/ → renderers/)?
- [ ] Tipos centralizados em `src/types.ts`?
- [ ] Um módulo por responsabilidade?
- [ ] NUNCA altera ordem original do documento?

## 6. Segurança
- [ ] Inputs do usuário (markdown) são sanitizados?
- [ ] Nenhuma secret/token em código?
- [ ] `new Function()` usado com segurança no ComponentRegistry?
- [ ] Puppeteer executado com sandbox?
```

**Checkpoints:**
- [ ] Arquivo criado
- [ ] Referenciado no `AGENTS.md` ou `copilot-instructions.md`

### T1.3 — Adicionar Regras de Complexidade ao ESLint

```jsonc
// .eslintrc.json — adicionar
{
  "rules": {
    "complexity": ["warn", 10],
    "max-lines-per-function": ["warn", 50],
    "max-params": ["warn", 4],
    "max-depth": ["warn", 4],
    "sonarjs/cognitive-complexity": ["warn", 15]
  }
}
```

**Checkpoints:**
- [ ] ESLint config atualizado
- [ ] Warnings resolvidos (ou documentados como dívida deliberada)
- [ ] CI pipeline não falha com warnings

---

## Sprint 2: Fitness Functions e Observabilidade (P2 — Próxima)

> **Duração:** 2-3 sessões | **Objetivo:** Arquitetura protegida + métricas de build

### T2.1 — Fitness Functions com dependency-cruiser

```javascript
// .dependency-cruiser.js
module.exports = {
  forbidden: [
    {
      name: 'parser-no-renderers',
      comment: 'Parser não pode depender de renderers',
      severity: 'error',
      from: { path: 'src/parser' },
      to: { path: 'src/renderers' }
    },
    {
      name: 'layout-no-components',
      comment: 'Layout não pode depender de componentes',
      severity: 'error',
      from: { path: 'src/layout' },
      to: { path: 'src/components' }
    },
    {
      name: 'types-no-concrete',
      comment: 'types.ts não pode importar módulos concretos',
      severity: 'error',
      from: { path: 'src/types.ts' },
      to: { path: 'src/' }
    },
    {
      name: 'no-circular',
      comment: 'Dependências circulares proibidas',
      severity: 'error',
      from: {},
      to: { circular: true }
    }
  ]
};
```

Adicionar ao pipeline CI:
```yaml
- name: Check Architecture
  run: npx depcruise --validate .dependency-cruiser.js src/
```

**Checkpoints:**
- [ ] dependency-cruiser instalado e configurado
- [ ] Regras validadas contra código atual (corrigir violações)
- [ ] Passo adicionado ao CI pipeline

### T2.2 — Logs Estruturados (pino)

Substituir `console.log` no CLI e módulos core:

```typescript
// src/logger.ts
import pino from 'pino';

export const logger = pino({
  name: 'bookbuilder',
  level: process.env.LOG_LEVEL || 'info',
  transport: {
    target: 'pino-pretty',
    options: { colorize: true }
  }
});
```

**Padrão de logging:**
- `logger.info({ pages: 12, durationMs: 8500 }, 'build concluído')`
- `logger.warn({ component: 'CodeBlock', reason: 'height > 257mm' }, 'componente excede altura')`
- `logger.error({ error: err.message, module: 'llm-sectioner' }, 'erro no seccionamento')`
- NUNCA logar: tokens, API keys, conteúdo completo de documentos

**Checkpoints:**
- [ ] Módulo `logger.ts` criado
- [ ] `console.log` substituído por `logger.*` nos módulos core
- [ ] Níveis de log configuráveis via `LOG_LEVEL`

### T2.3 — Testes de Integração (Pipeline End-to-End)

Criar um teste que executa o pipeline completo com um arquivo `.md` de exemplo:

```typescript
// tests/integration/pipeline.test.ts
describe('Pipeline End-to-End', () => {
  test('deve processar markdown → HTML completo', async () => {
    // 1. Criar arquivo .md temporário
    // 2. Executar pipeline.build()
    // 3. Verificar HTML gerado contém:
    //    - <div class="page">
    //    - page-header, component-page-body, page-footer
    //    - Componentes renderizados
    //    - Sem overflow (> 257mm por página)
  });

  test('deve processar markdown → PDF', async () => {
    // 1. Criar arquivo .md temporário
    // 2. Executar pipeline completo
    // 3. Verificar PDF gerado existe e tem tamanho > 0
  });
});
```

**Checkpoints:**
- [ ] Teste de integração pipeline criado
- [ ] Teste de integração PDF criado
- [ ] Ambos passam no CI

### T2.4 — Métricas de Build

Adicionar coleta de métricas simples:

```typescript
// src/metrics.ts
export interface BuildMetrics {
  durationMs: number;
  pageCount: number;
  componentCount: number;
  hasErrors: boolean;
  providerUsed: string;
}
```

**Checkpoints:**
- [ ] Métricas coletadas e logadas ao final de cada build
- [ ] Métricas visíveis no output do CLI

---

## Sprint 3: Pipeline Agêntico Formal (P3 — Futuro)

> **Duração:** 2-3 sessões | **Objetivo:** Fluxo agêntico com HITL explícito

### T3.1 — Formalizar HITL (Human-in-the-Loop)

Hoje o fluxo é implícito: agente age → humano revisa → agente corrige.
Formalizar com gates explícitos:

```
Issue (tarefa)
  → 🤖 Planner (skill: analisa, propõe plano)
  → 🛑 HITL: humano aprova/ajusta o plano
  → 🤖 Implementer (agente: escreve código)
  → 🤖 Reviewer (subagent: pipeline-debugger ou outro)
  → 🛑 HITL: humano revisa findings
  → CI/CD (automático)
  → ✅ Merge
```

**Checkpoints:**
- [ ] Fluxo documentado no `AGENTS.md`
- [ ] Subagents (`pipeline-debugger`, `template-designer`) alinhados com papéis do pipeline
- [ ] HITL explícito em cada etapa crítica

### T3.2 — Atualizar Instruções dos Subagents

Alinhar `.github/agents/pipeline-debugger.agent.md` e `template-designer.agent.md` com o fluxo agêntico:

- `pipeline-debugger` = **Agente Revisor**: analisa output vs input, encontra root cause
- `template-designer` = **Agente Implementador**: cria componentes seguindo constraints

**Checkpoints:**
- [ ] Arquivos `.agent.md` atualizados
- [ ] Papéis documentados e consistentes

---

## Definition of Done da Auditoria

| # | Critério | Sprint |
|---|----------|--------|
| D1 | CI/CD pipeline executa em cada push/PR | Sprint 0 |
| D2 | CodeQL + Dependabot ativos | Sprint 0 |
| D3 | Branch protection ativa na `main` | Sprint 0 |
| D4 | Cobertura de testes ≥ 50% | Sprint 1 |
| D5 | Code review checklist documentado | Sprint 1 |
| D6 | ESLint com regras de complexidade, zero warnings | Sprint 1 |
| D7 | Fitness functions (dependency-cruiser) no CI | Sprint 2 |
| D8 | Logs estruturados (pino) substituindo console.log | Sprint 2 |
| D9 | Teste de integração pipeline end-to-end | Sprint 2 |
| D10 | Fluxo agêntico com HITL documentado | Sprint 3 |

---

## Riscos e Mitigações

| Risco | Probabilidade | Impacto | Mitigação |
|-------|-------------|---------|-----------|
| ESLint revela dezenas de warnings no código existente | Alta | Médio | Sprint 0: corrigir apenas os críticos; demais viram dívida documentada |
| Testes de integração exigem Puppeteer (Chrome) no CI | Média | Alto | Usar `ubuntu-latest` com Chrome pré-instalado (padrão no GitHub Actions) |
| `new Function()` no ComponentRegistry é flag de segurança | Alta | Médio | Documentar risco, adicionar comentário explicativo, mitigar com CSP em produção |
| Módulos não testados têm dependências difíceis de mockar | Média | Médio | Refatorar para injetar dependências (DIP da Aula 05) antes de testar |
| Tempo de CI muito longo (> 10 min) | Baixa | Médio | Paralelizar jobs, usar cache npm, limitar matrix a 2 versões Node se necessário |
