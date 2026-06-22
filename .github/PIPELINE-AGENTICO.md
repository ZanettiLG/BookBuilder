# Pipeline Agêntico — BookBuilder

> **Base:** Aula 21 (Qualidade, Code Review & Pipeline Agêntico)
> **Versão:** 1.0 — 2026-06-21
> **Status:** Documentado | Em implementação

## Fluxo Formal

```
  Issue (tarefa)
    │
    ▼
  🤖 Agente Planejador
    │  Analisa a tarefa, propõe plano de implementação
    │  (arquivos a criar/modificar, ordem, design)
    │
    ▼
  🛑 HITL #1 — Humano revisa o plano
    │  Aprova? → prossegue
    │  Ajusta? → volta ao Planner
    │
    ▼
  🤖 Agente Implementador
    │  Escreve código seguindo o plano aprovado
    │  (segue convenções: copilot-instructions.md + AGENTS.md)
    │
    ▼
  🤖 Agente Revisor
    │  Analisa o código gerado (6 categorias do checklist)
    │  Classifica findings: 🔴 bloqueante | 🟡 sugestão
    │
    ▼
  🛑 HITL #2 — Humano revisa os findings
    │  Aprova? → CI/CD
    │  Corrige? → volta ao Implementer
    │
    ▼
  ⚙️ CI/CD Pipeline
    │  lint → typecheck → unit tests → dependency-cruiser → CodeQL
    │  Falhou? → volta ao Implementer
    │  Verde? → ✅ Merge
    │
    ▼
  ✅ Merge na main
```

## Papéis dos Agentes

| Papel | Agente/Skill | Responsabilidade |
|-------|-------------|-----------------|
| **Planejador** | Skill futura / agente default | Analisar issue, propor plano com arquivos, ordem e design |
| **Implementador** | `template-designer` (componentes) / agente default (código) | Escrever código seguindo plano e convenções |
| **Revisor** | `pipeline-debugger` (output analysis) / agente default | Revisar código com checklist de 6 categorias |
| **CI/CD** | `.github/workflows/ci.yml` | Lint, typecheck, testes, security scan, fitness functions |

## HITL Gates (Human-in-the-Loop)

| Gate | Quando | Quem decide | Critério |
|------|--------|------------|----------|
| **HITL #1** | Após plano de implementação | Desenvolvedor | Plano cobre todos os requisitos? Arquitetura correta? |
| **HITL #2** | Após revisão do código | Desenvolvedor | Bloqueantes resolvidos? Código pronto para merge? |
| **Merge** | Após CI/CD verde | Desenvolvedor | Todos os status checks passaram? |

## Regras do Pipeline

1. **NUNCA pular HITL** — o humano é o ponto de decisão em cada transição crítica
2. **Bloqueantes primeiro** — segurança e correção funcional bloqueiam merge incondicionalmente
3. **Pipeline verde é pré-requisito** — sem exceções para status checks
4. **Checkpoint antes de operações destrutivas** — refatorações 3+ arquivos exigem checkpoint Git

## Integração com Ferramentas Existentes

- **`.github/CODE_REVIEW_CHECKLIST.md`** — usado pelo Agente Revisor (6 categorias)
- **`.github/copilot-instructions.md`** — usado pelo Agente Implementador (convenções)
- **`AGENTS.md`** — referência de arquitetura para todos os agentes
- **`.dependency-cruiser.cjs`** — fitness functions no CI/CD
- **`.github/workflows/ci.yml`** — quality gates automatizados
- **`eslint.config.js`** — regras de complexidade e estilo

## Métricas do Pipeline

| Métrica | Alvo | Medição |
|---------|------|---------|
| Tempo de feedback (CI) | < 5 min | GitHub Actions timing |
| Cobertura de testes | ≥ 50% (meta: 80%) | Vitest coverage |
| Violações de arquitetura | 0 | dependency-cruiser |
| Vulnerabilidades (CodeQL) | 0 | GitHub Security tab |
| ESLint warnings | 0 | `--max-warnings 0` |
