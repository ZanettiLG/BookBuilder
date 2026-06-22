# OBJECTIVE — Auditoria do Harness BookBuilder

> **Origem:** Análise das 21 aulas de Engenharia de Software (2026-06-21)
> **Propósito:** Elevar a maturidade do harness BookBuilder de "artesanal" para "industrial"
> **Stakeholders:** Agentes de IA que trabalham no codebase + Luis (autor)

---

## Objetivo Principal

Transformar o harness do BookBuilder em uma **esteira de entrega contínua com qualidade verificável**, aplicando todos os conceitos das 21 aulas de engenharia de software ao nosso próprio processo de desenvolvimento.

## Objetivos Específicos

### 1. Pipeline CI/CD Automatizado (Aulas 18, 19)
- Substituir validação manual (`npx tsc --noEmit`, `npx vitest run`) por pipeline GitHub Actions
- Implementar quality gates: lint, typecheck, testes, cobertura, segurança
- Adicionar matrix strategy (Node 18, 20, 22)
- Configurar branch protection na `main`

### 2. Estratégia de Testes Robusta (Aulas 16, 17)
- Elevar cobertura de ~35% → ≥80% (meta Fase 3 do PLAN.md)
- Aplicar pirâmide de testes: muitos unitários, alguns integração, poucos E2E
- Testar módulos não cobertos: `LLMSectioner`, `SvelteRenderer`, `ComponentRegistry`, `HTMLMerger`, `PDFRenderer`
- Adicionar testes de contrato entre `PageFitter` ↔ `SvelteRenderer`

### 3. Segurança Shift-Left (Aula 19)
- SAST com CodeQL no pipeline
- Dependency scanning com Dependabot
- Secret scanning (detect leaks antes do commit)
- `.env.example` como única fonte de documentação de variáveis

### 4. Qualidade Contínua (Aula 21)
- Code review checklist de 6 categorias para PRs do BookBuilder
- Fitness functions arquiteturais: `dependency-cruiser` validando regras de dependência
- Análise de hotspots (complexidade + churn) nos módulos existentes
- Métricas: complexidade ciclomática ≤ 10, duplicação < 3%

### 5. Observabilidade do Pipeline (Aula 20)
- Logs estruturados (pino) no CLI e módulos core
- Métricas de build: duração, taxa de sucesso/falha
- Health checks para serviços dependentes (OpenCode provider, Puppeteer/Chrome)

### 6. Pipeline Agêntico Otimizado (Aula 21)
- Refinar o fluxo de agentes existente com o padrão HITL (Human-in-the-Loop)
- Especializar subagents: `pipeline-debugger` como "agente revisor", `template-designer` como "agente implementador"
- Adicionar approval gates humanos antes de operações destrutivas

---

## Critérios de Sucesso

| # | Critério | Como Medir | Aula Referência |
|---|----------|-----------|-----------------|
| C1 | Pipeline CI/CD roda em cada push/PR na main | GitHub Actions summary verde | Aula 18 |
| C2 | Cobertura de testes ≥ 80% (branches) | Jest/Vitest coverage report | Aula 17 |
| C3 | Zero vulnerabilidades conhecidas (CodeQL) | Security tab do GitHub | Aula 19 |
| C4 | Quality Gate passa (lint + typecheck + test + coverage + SAST) | Status checks no PR | Aula 21 |
| C5 | Fitness functions automatizadas (dependency-cruiser) | Passo no pipeline | Aula 21 |
| C6 | Tempo de feedback < 5 min (lint + typecheck + unit tests) | GitHub Actions timing | Aula 18 |

---

## Escopo e Não-Escopo

**Dentro do escopo:**
- Pipeline CI/CD, quality gates, testes, segurança, fitness functions, observabilidade
- Melhorias no harness (`.github/copilot-instructions.md`, `AGENTS.md`, skills, subagents)
- Automação de verificações que hoje são manuais

**Fora do escopo:**
- Features de produto (DOCX, Mermaid render, Image component) — já no PLAN.md Fase 2
- Mudanças na arquitetura de componentes Svelte
- Migração de runtime ou stack

---

## Relação com PLAN.md

Este plano de auditoria **alimenta diretamente a Fase 1 (Qualidade) do PLAN.md** e acelera a Fase 3 (Excelência). As descobertas da pesquisa (RESEARCH.md) geram recomendações concretas que se integram ao roadmap existente.
