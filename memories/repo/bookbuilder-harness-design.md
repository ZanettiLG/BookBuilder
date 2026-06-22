# BookBuilder — Design de Instruções para o Harness

> Fundamentos e boas práticas para escrever e manter regras de agência eficazes.
> Extraído da análise de 10 sessões (156 turns) e aplicado ao harness do BookBuilder.

## O que Torna uma Regra Eficaz — 5 Princípios

Regras seguem o ciclo de verificação: **escrever → salvar → testar com o agente → ajustar se ignorada**.
Se uma regra não é seguida, investigue: está ambígua? conflita com outra? o contexto saturou?

### 1. Específica

Critérios objetivos, não subjetivos. O agente precisa transformar a regra em ação — se não há critério mensurável, a regra é ignorada.

| Ruim | Bom |
|------|-----|
| "Escreva código limpo" | "Funções com até 20 linhas, sem código comentado, máximo 3 níveis de aninhamento" |
| "Use boas práticas" | "Validação de entrada com Zod em toda rota POST" |
| "Seja consistente" | "Use camelCase para variáveis, PascalCase para classes" |

### 2. Clara

Sem ambiguidade. Uma regra = uma interpretação possível. Se dois desenvolvedores leem a mesma regra e entendem coisas diferentes, a regra falhou.

| Ruim | Bom |
|------|-----|
| "Prefira const" | "Use `const` sempre. Use `let` apenas quando a variável é reatribuída. Nunca use `var`." |
| "Testes são importantes" | "Toda função exportada em `src/` deve ter pelo menos 1 teste unitário cobrindo o happy path." |

### 3. Não-contraditória

Não conflita com outras regras do mesmo arquivo. Toda regra nova deve ser verificada contra todas as existentes.

Exemplo de conflito: "Use tabs para indentação" + "Indentação deve ser 2 espaços". O agente recebe as duas e escolhe arbitrariamente.

**Prevenção**: Agrupe regras por categoria (Stack, Estilo, Convenções, Restrições, Comunicação, Segurança). Conflitos ficam visíveis quando regras da mesma categoria se contradizem.

### 4. Exemplificada

Inclui exemplo concreto de aplicação correta. O exemplo elimina ambiguidade residual.

| Sem exemplo | Com exemplo |
|-------------|-------------|
| "Use early return" | "Use early return: `if (!data) return null;` em vez de aninhar o corpo inteiro em `if (data) { ... }`" |
| "Imports organizados" | "Ordem: (1) node built-ins, (2) pacotes npm, (3) imports locais. Exemplo: `import fs from 'fs'; import zod from 'zod'; import { parse } from './parser.js';`" |

### 5. Priorizada

Usa níveis explícitos para que o agente saiba o que é negociável e o que não é.

| Nível | Significado | Quando usar |
|-------|-------------|-------------|
| **MUST** | Obrigatório, nunca violar | Regras de segurança, restrições críticas de domínio |
| **SHOULD** | Recomendado, violar só com justificativa | Boas práticas, convenções |
| **MAY** | Opcional, sugestão | Preferências, atalhos |

---

## Anti-padrões — O que NÃO Fazer

Conhecer os erros mais comuns é tão importante quanto saber acertar.

### 1. Genérico demais

Instruções vagas que o agente não consegue transformar em ação.

| Exemplo real | Por que falha |
|--------------|---------------|
| "Escreva código limpo" | O que é "limpo"? Para o agente, qualquer código sintaticamente válido pode ser. |
| "Siga as melhores práticas" | Quais? De qual contexto? O agente não tem esse conhecimento implícito. |

**Correção:** Definir critérios objetivos e mensuráveis. Toda regra deve responder "como sei se foi seguida?".

### 2. Contraditório

Duas regras que se anulam produzem comportamento imprevisível.

**Correção:** Auditar periodicamente. Toda regra nova verificada contra as existentes. Usar categorização (Stack, Estilo, etc.) para agrupar regras afins e facilitar detecção de conflitos.

### 3. Extenso demais

Mais de 200 linhas de instruções saturam a janela de contexto do modelo (~128K-200K tokens). O agente "esquece" regras no meio do arquivo. Cada instrução, arquivo lido e turno de conversa consome tokens — quando satura, o modelo perde as regras do meio.

**Correção:** Separar em múltiplos arquivos por escopo:
- `.github/copilot-instructions.md` — regras acionáveis (~50 linhas), carregado sempre
- `AGENTS.md` — referência de arquitetura (~150 linhas), lido sob demanda
- `/memories/repo/` — fundamentos e histórico, persiste entre sessões

### 4. Micro-management

Instruções tão detalhadas que sufocam a capacidade do agente de resolver problemas.

| Exemplo real | Problema |
|--------------|----------|
| "Use 2 espaços. Use ponto-e-vírgula. Use aspas simples. Abra chaves na mesma linha. Nunca use arrow functions..." | Isso é trabalho de ferramentas de formatação (Prettier, ESLint), não de instruções para o agente. |

**Correção:** Focar no **o quê** e **por quê**, não no **como**. Regras de formatação pertencem a `.editorconfig`, `.eslintrc`, `prettier.config`. Instruções devem focar em padrões arquiteturais, convenções de nomenclatura e decisões de design.

### 5. Assume conhecimento prévio

Instruções que só fazem sentido para quem já conhece o projeto — e o agente não conhece.

| Exemplo real | Por que falha |
|--------------|---------------|
| "Siga o padrão do sistema legado" | Qual padrão? Onde está documentado? |
| "Use o mesmo estilo do resto do projeto" | O agente não "viu" o resto do projeto automaticamente. |

**Correção:** Toda instrução deve ser auto-contida. Se referencia um padrão, descreva-o ou aponte para um arquivo que o descreva. Se menciona uma decisão arquitetural, explique o racional.

### 6. Desatualizado

Instruções que não refletem o estado atual do projeto. O agente segue regras de uma arquitetura que já foi substituída.

**Correção:** Versionamento é a chave. Toda mudança no harness deve ser um commit. Revisar o arquivo de instruções sempre que houver mudança significativa no stack ou nas convenções do projeto. Após qualquer pivot de arquitetura, atualizar IMEDIATAMENTE o `AGENTS.md` e o `.github/copilot-instructions.md`.

---

## Arquitetura do Harness — 3 Camadas

```
┌─────────────────────────────────────────────┐
│ CAMADA 1 — Persistente (sempre carregado)    │
│ .github/copilot-instructions.md              │
│ Regras MUST/SHOULD + stack + estilo          │
│ ≤ 80 linhas, ~400 tokens                     │
├─────────────────────────────────────────────┤
│ CAMADA 2 — Sob demanda (agente lê quando     │
│            a tarefa exige)                   │
│ AGENTS.md                                    │
│ Arquitetura + componentes + armadilhas       │
│ ≤ 200 linhas, ~1500 tokens                   │
├─────────────────────────────────────────────┤
│ CAMADA 3 — Memória (persiste entre sessões)  │
│ /memories/repo/                              │
│ Status, decisões, lições, design             │
│ Só consultado quando necessário              │
└─────────────────────────────────────────────┘
```

**Regra de ouro da economia de tokens:** Se o agente não precisa da informação para a tarefa atual, ela não deve estar no contexto. Instruções persistentes (`copilot-instructions.md`) só devem conter regras acionáveis que valem para TODA interação. Todo o resto fica na camada 2 ou 3.

---

## Checkpoints — Rede de Segurança

Checkpoints são snapshots do workspace que permitem rollback. Diferente de Git commits (permanentes), checkpoints são locais à sessão — fechar o editor os descarta.

Use a proteção em duas camadas:
- **Git commits**: permanentes, a cada funcionalidade completa. Protege contra perda de trabalho.
- **Checkpoints**: efêmeros, entre commits. Protege contra erros do agente na sessão atual.

Crie checkpoint manual ANTES de:
- Refatorações que afetam 3+ arquivos
- Mudanças em arquivos de configuração
- Experimentos com agent mode
- Momentos de "deu certo, não mexa"

Se o agente corromper um arquivo (`replace_string_in_file` falhou), reverta ao checkpoint e use `create_file` para reescrever atômicamente.

---

## Ciclo de Desenvolvimento — Entender → Agir → Validar

Toda tarefa segue 3 fases:

1. **Entender** — ler arquivos relevantes, analisar estrutura, mapear impacto, decidir qual ferramenta usar
2. **Agir** — selecionar ferramenta apropriada, executar edição ou comando
3. **Validar** — verificar resultado. Se OK, avançar. Se falhou → diagnosticar causa raiz → retornar ao Entender com abordagem alternativa.

Regras derivadas:
- Validar IMEDIATAMENTE após cada mudança (`npx tsc --noEmit`, `npx vitest run`)
- Não acumular mudanças sem validação
- Ao detectar erro, diagnosticar causa raiz antes de corrigir
- Consolidar sessões do mesmo domínio — uma sessão longa preserva contexto
