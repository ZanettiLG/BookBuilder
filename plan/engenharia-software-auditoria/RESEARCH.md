# RESEARCH — Diagnóstico do Harness BookBuilder

> **Metodologia:** Análise comparativa entre as 21 aulas de Engenharia de Software e o estado atual do harness BookBuilder (código, memória, PLAN.md, AGENTS.md)
> **Data:** 2026-06-21
> **Aulas analisadas:** 02, 13, 16, 17, 18, 19, 20, 21

---

## 1. Estado Atual do Harness (Linha de Base)

### 1.1 O que existe

| Dimensão | Estado Atual | Observação |
|----------|-------------|------------|
| **Versionamento** | Git local, sem remote configurado | `git status` mostra branch `main` |
| **TypeScript** | `strict: true`, `noEmit` | ✅ Bem configurado |
| **Testes** | 59 testes em 4 arquivos, cobertura ~35% | Vitest. Só cobre 4/9 módulos |
| **Lint** | ESLint presente (`npx eslint` configurado) | ⚠️ Não verificado no código atual |
| **CI/CD** | ❌ Inexistente | Validação manual: `npx tsc --noEmit && npx vitest run` |
| **Segurança** | `.env` não versionado, `.env.example` criado | ✅ Básico. Sem SAST, sem dependency scan |
| **Arquitetura** | 3 camadas de instruções (instructions → AGENTS.md → memória) | ✅ Bem documentado em `bookbuilder-harness-design.md` |
| **Observabilidade** | ❌ Inexistente | Sem logs estruturados, sem métricas de build |
| **Code Review** | ❌ Inexistente | Checklist não documentado |
| **Fitness Functions** | ❌ Inexistentes | Regras MUST/SHOULD no instructions.md são manuais |

### 1.2 Gaps vs Aulas de Engenharia de Software

| Aula | Conceito | Gap no BookBuilder | Severidade |
|------|----------|-------------------|------------|
| 18 | CI/CD Pipeline | Zero automação de qualidade | 🔴 Crítico |
| 18 | Quality Gates | Sem gates automatizados | 🔴 Crítico |
| 18 | Branch Protection | Sem proteção na main | 🟡 Médio |
| 18 | Matrix Strategy | Não testa múltiplas versões Node | 🟢 Baixo |
| 18 | Ambientes | Não aplicável (sem deploy) | 🟢 Baixo |
| 19 | SAST (CodeQL) | Sem análise de segurança | 🔴 Crítico |
| 19 | Dependency Scanning | Sem Dependabot | 🟡 Médio |
| 19 | Secret Scanning | Sem pre-commit hooks | 🟡 Médio |
| 19 | Container Security | Não aplicável (sem containers) | 🟢 Baixo |
| 17 | Pirâmide de Testes | Só testes unitários | 🟡 Médio |
| 17 | Testes de Integração | Inexistentes (ex: pipeline end-to-end) | 🟡 Médio |
| 17 | Testes E2E | Inexistentes | 🟡 Médio |
| 17 | Testes de Performance | Inexistentes | 🟢 Baixo |
| 16 | TDD (Red-Green-Refactor) | Testes criados depois do código | 🟡 Médio |
| 16 | FIRST Principles | Parcialmente atendidos | 🟢 Baixo |
| 21 | Métricas de Qualidade | Não medidas (complexidade, LCOM, churn) | 🟡 Médio |
| 21 | Code Review Checklist | Inexistente | 🔴 Crítico |
| 21 | Fitness Functions | Inexistentes | 🟡 Médio |
| 21 | Pipeline Agêntico | Parcial (skills + subagents sem HITL formal) | 🟡 Médio |
| 20 | Logs Estruturados | Inexistentes | 🟢 Baixo |
| 20 | Métricas de Build | Não coletadas | 🟢 Baixo |
| 20 | SLI/SLO | Não definidos | 🟢 Baixo |
| 13 | Clean Architecture | Não aplicável (não é app web) | — |
| 02 | Clean Code | Parcialmente aplicado (convenções no instructions.md) | 🟢 Baixo |

---

## 2. Análise Profunda por Domínio

### 2.1 CI/CD Pipeline (Aula 18)

**Situação atual:** O desenvolvedor (ou agente) executa `npx tsc --noEmit` e `npx vitest run` manualmente após cada mudança. Não há pipeline automatizado.

**O que a Aula 18 ensina:**
- Pipeline stages: `commit → lint → typecheck → unit tests → integration tests → build`
- Jobs paralelos com `needs` para encadeamento
- Quality gates como barreiras: ESLint `--max-warnings 0`, `tsc --noEmit`, coverage threshold
- Matrix strategy para testar múltiplos runtimes
- Branch protection rules exigindo status checks
- Notificações de sucesso/falha

**Recomendação:** Criar `.github/workflows/ci.yml` com:
```yaml
jobs:
  lint → typecheck → unit-test (matrix: [18, 20, 22]) + integration-test
  todos → build (needs)
```
Isso resolve RF-03 da Fase 1 do PLAN.md.

---

### 2.2 Estratégia de Testes (Aulas 16, 17)

**Situação atual:** 59 testes, 4/9 módulos cobertos. Apenas testes unitários.

| Módulo | Testes | Cobertura estimada |
|--------|--------|-------------------|
| `deterministic-sectioner` | ✅ 21 testes | Alta |
| `page-fitter` | ✅ 27 testes | Alta |
| `config/loader` | ✅ Sim | Média |
| `html-merger` | ✅ Sim | Baixa |
| `llm-sectioner` | ❌ | 0% |
| `svelte-renderer` | ❌ | 0% |
| `component-registry` | ❌ | 0% |
| `pdf-renderer` | ❌ | 0% |
| `pipeline` | ❌ | 0% |
| `cli` | ❌ | 0% |
| `markdown-parser` | ❌ | 0% |

**O que a Aula 17 ensina (Pirâmide de Testes):**
- Proporção ideal: ~100 unitários : ~10 integração : ~1 E2E
- Anti-pattern: "Cupcake" — muitos E2E + unitários, mas sem integração
- Testes de integração com Docker (banco real, serviços reais)
- Mocks para dependências externas, reais para dependências internas

**O que a Aula 16 ensina (TDD):**
- Ciclo Red → Green → Refactor
- FIRST: Fast, Independent, Repeatable, Self-Validating, Timely
- Test doubles: mock (verifica interações), stub (retorna fixo), spy (observa)

**Recomendações:**
1. **Unitários:** Completar cobertura dos módulos não testados (RF-04 a RF-07)
2. **Integração:** Criar teste end-to-end do pipeline: `Markdown → parse → section → render → merge → PDF` com arquivo `.md` de exemplo
3. **Contrato:** Testar contrato entre `PageFitter` e `SvelteRenderer` (output do fitter é input válido para renderer)
4. **Fitness:** Adicionar property-based testing para invariantes do `PageFitter` (ex: soma de alturas por página ≤ 257mm)

---

### 2.3 Segurança Shift-Left (Aula 19)

**Situação atual:** `.env.example` documenta variáveis. Nenhuma análise de segurança automatizada.

**O que a Aula 19 ensina:**
- Custo de correção cresce exponencialmente: Design (1x) → Dev (5x) → Testes (10x) → Staging (30x) → Produção (100x)
- SAST (CodeQL) no pipeline
- Dependency scanning (Dependabot)
- Secret management (GitHub Secrets, pre-commit hooks com Gitleaks)
- Container security (Trivy, multi-stage builds, non-root) — se aplicável

**Recomendações:**
1. Adicionar CodeQL ao workflow CI
2. Ativar Dependabot para `package.json`
3. Adicionar pre-commit hook que verifica secrets antes do commit
4. Revisar código existente contra OWASP Top 10:
   - A03 Injection: O LLMSectioner recebe input do usuário (markdown) e gera prompts — validar sanitização
   - A04 Insecure Design: O uso de `new Function()` no `ComponentRegistry.compileSvelte()` é um risco (CSP, injeção) — documentar e mitigar
   - A05 Security Misconfiguration: Puppeteer executa Chrome do sistema — verificar sandbox

---

### 2.4 Qualidade Contínua (Aula 21)

**Situação atual:** Sem métricas de qualidade. O `AGENTS.md` tem regras de agência (MUST/SHOULD/MAY) mas são manuais.

**O que a Aula 21 ensina:**

**Métricas:**
- Complexidade ciclomática > 10 merece atenção, > 20 precisa refatoração
- Churn + complexidade = hotspots (80% dos bugs em 20% dos arquivos)
- LCOM alto = classe faz coisas demais

**Code Review Checklist (6 categorias):**
1. Correção funcional — faz o que deveria?
2. Testes — está testado?
3. Nomes/legibilidade — é fácil de entender?
4. Duplicação — há repetição?
5. Arquitetura — respeita a estrutura?
6. Segurança — é seguro?

**Fitness Functions:**
- `dependency-cruiser` validando que `domain/` não importa `infrastructure/`
- No contexto BookBuilder: validar que `parser/` não depende de `renderers/`, que `layout/` não depende de `components/`

**Pipeline Agêntico:**
- Card → Planner → HITL → Implementer → Reviewer → CI/CD → Merge
- BookBuilder já tem subagents (`pipeline-debugger`, `template-designer`) mas não seguem este fluxo formal

**Recomendações:**
1. Rodar `npx eslint` com regras de complexidade (`complexity: ["warn", 10]`)
2. Criar `.github/CODE_REVIEW_CHECKLIST.md` com as 6 categorias
3. Adicionar `dependency-cruiser` validando:
   - `parser/` não importa de `renderers/`
   - `layout/` não importa de `components/`
   - `types.ts` não importa de módulos concretos
4. Formalizar o fluxo agêntico: card (issue) → planner (skill) → HITL (aprovação) → implementer (agente) → reviewer (outro agente) → CI/CD → merge

---

### 2.5 Observabilidade (Aula 20)

**Situação atual:** O CLI emite `console.log`. Nada estruturado.

**O que a Aula 20 ensina:**
- 3 pilares: Logs estruturados (JSON, níveis, requestId), Métricas (RED: Rate, Errors, Duration), Tracing
- SLI (indicator) → SLO (objective) → SLA (agreement)
- Error budget: quantos erros podemos ter antes de violar o SLO

**Recomendações:**
1. Substituir `console.log` por `pino` com níveis: `trace`, `debug`, `info`, `warn`, `error`
2. Adicionar métricas de build: `build_duration_seconds`, `build_pages_total`, `build_errors_total`
3. Definir SLI/SLO para o pipeline: "95% dos builds completam em < 60s", "zero erros de typecheck na main"

---

## 3. Hotspots Identificados no Código

Com base na análise dos arquivos existentes e nas armadilhas conhecidas do `AGENTS.md`:

| Arquivo | Problema | Complexidade Estimada | Churn | Ação |
|---------|----------|----------------------|-------|------|
| `pipeline.ts` | Orquestrador dual-path com 2 branches condicionais | Média | Alto | Testes de integração |
| `page-fitter.ts` | Algoritmo sequential fill com keepWithNext | Alta | Alto | ✅ Já testado (27 testes) |
| `llm-sectioner.ts` | Prompt engineering + parse de resposta LLM | Alta | Médio | Testes unitários (RF-04) |
| `svelte-renderer.ts` | Compilação Svelte on-the-fly | Média | Médio | Testes unitários (RF-06) |
| `component-registry.ts` | `new Function()` para compilar Svelte | Média | Baixo | Segurança + testes (RF-05) |
| `html-merger.ts` | Merge de HTML + injeção de theme CSS | Média | Baixo | Testes unitários (RF-07) |
| `cli.ts` | Interface de linha de comando | Baixa | Alto | Testes de integração |

---

## 4. Lições Aprendidas das Aulas (aplicadas ao BookBuilder)

### 4.1 Anti-padrões que já cometemos

| Anti-padrão | Aula | Ocorrência no BookBuilder | Correção |
|-------------|------|--------------------------|----------|
| **Testes pós-implementação** | Aula 16 | Testes só foram criados sob demanda do usuário (sessão b2fd6d1b) | Adotar TDD: escrever teste antes |
| **Pirâmide invertida** | Aula 17 | Só temos unitários, sem integração ou E2E | Adicionar testes de integração |
| **Sem quality gates** | Aula 18 | Validação manual ad-hoc | Pipeline CI automático |
| **Sem code review** | Aula 21 | PRs não seguem checklist | Criar checklist e exigir no merge |
| **Documentação desatualizada** | Aula 02 | `AGENTS.md` descrevia Handlebars por várias sessões | Regra: atualizar AGENTS.md após cada mudança (já implementado) |

### 4.2 Padrões que já acertamos

| Padrão | Aula | Como aplicamos |
|--------|------|---------------|
| **Separação de responsabilidades** | Aula 02, 04 | Módulos com uma responsabilidade (`parser/`, `layout/`, `renderers/`) |
| **Dual-path (fallback)** | Aula 13 | LLM path + deterministic path = resiliência |
| **Auto-descoberta** | Aula 13 | `ComponentRegistry.init()` descobre componentes automaticamente |
| **Checkpoints** | Aula 18 | Regra de criar checkpoint antes de refatorações (instruções.md) |
| **3 camadas de instruções** | Aula 21 | instructions → AGENTS.md → memória (design documentado) |

---

## 5. Matriz de Priorização

| # | Ação | Impacto | Esforço | Prioridade | Aula | PLAN.md RF |
|---|------|---------|---------|------------|------|------------|
| 1 | Criar CI/CD pipeline (lint + typecheck + test) | 🔴 Alto | 🟢 Baixo | **P0 — Imediato** | 18 | RF-03 |
| 2 | Adicionar CodeQL SAST ao pipeline | 🔴 Alto | 🟢 Baixo | **P0 — Imediato** | 19 | — |
| 3 | Criar code review checklist (.github/) | 🟡 Médio | 🟢 Baixo | **P1 — Esta semana** | 21 | — |
| 4 | Testes unitários para módulos não cobertos | 🔴 Alto | 🟡 Médio | **P1 — Esta semana** | 16, 17 | RF-04 a 07 |
| 5 | Adicionar Dependabot | 🟡 Médio | 🟢 Baixo | **P1 — Esta semana** | 19 | — |
| 6 | Configurar branch protection na main | 🟡 Médio | 🟢 Baixo | **P1 — Esta semana** | 18 | — |
| 7 | Fitness functions com dependency-cruiser | 🟡 Médio | 🟡 Médio | **P2 — Próxima sprint** | 21 | — |
| 8 | Logs estruturados com pino | 🟢 Baixo | 🟡 Médio | **P2 — Próxima sprint** | 20 | — |
| 9 | Testes de integração (pipeline end-to-end) | 🟡 Médio | 🟡 Médio | **P2 — Próxima sprint** | 17 | — |
| 10 | Pipeline agêntico com HITL formal | 🟡 Médio | 🔴 Alto | **P3 — Futuro** | 21 | RF-23, 24 |

---

## 6. Referência Cruzada: Aulas → Módulos BookBuilder

| Aula | Tema | Módulo(s) BookBuilder Impactado(s) |
|------|------|-----------------------------------|
| 02 | Clean Code | Todos (convenções em `copilot-instructions.md`) |
| 13 | Clean Architecture | Estrutura de pastas `src/` |
| 16 | TDD | `tests/` — processo de desenvolvimento |
| 17 | Pirâmide de Testes | `tests/` — estratégia de cobertura |
| 18 | CI/CD Pipeline | `.github/workflows/` — a criar |
| 19 | DevSecOps | `.github/workflows/` + segurança |
| 20 | DevOps & Observabilidade | `src/cli.ts` — logging |
| 21 | Qualidade & Pipeline Agêntico | `.github/` + skills + subagents |
