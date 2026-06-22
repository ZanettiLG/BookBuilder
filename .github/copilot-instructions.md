# Copilot Instructions — BookBuilder

> Harness do projeto. Carregado automaticamente em toda sessão.
> Organizado em 6 categorias complementares. Mantenha ≤ 80 linhas.
> Regras detalhadas e fundamentos em `AGENTS.md`.

## Stack

- **Runtime:** Node.js ≥20. TypeScript 5.x estrito (`strict: true`, `noEmit`).
- **Módulos:** ESM (`"type": "module"`). `import`/`export`, extensão `.js` nos imports relativos.
- **Frameworks:** Svelte 5 (SSR via `svelte/compiler` + `svelte/server`). AI SDK v6 para LLM.
- **Testes:** Vitest. Executar com `npx vitest run`.
- **Execução em dev:** `tsx` (sem build). `tsup` apenas para distribuição.

## Estilo

- **Idioma:** Código e comentários em português. Identificadores técnicos em inglês.
- **Nomenclatura:** PascalCase para classes/tipos/componentes, camelCase para funções/variáveis.
- **Organização:** Um módulo por responsabilidade. Tipos centralizados em `src/types.ts`.

## Convenções

- **MUST:** Validar após cada mudança — `npx tsc --noEmit` e `npx vitest run` imediatamente.
- **MUST:** Criar checkpoint antes de refatorações (3+ arquivos) ou mudanças em config.
- **SHOULD:** `create_file` para arquivos novos; `replace_string_in_file` só para edições pontuais (<50% do arquivo).
- **SHOULD:** Atualizar `/memories/repo/bookbuilder-phase-status.md` ao final de cada sessão.
- Toda regra nova passa pelo ciclo de verificação: escrever → salvar → testar com o agente → ajustar se ignorada.

## Restrições

- **MUST:** Ordem original do documento NUNCA pode ser alterada pelo PageFitter ou LLM.
- **MUST:** Conteúdo NUNCA deve ultrapassar 257mm (altura útil A4). Sem overflow.
- **MUST:** NUNCA usar `replace_string_in_file` em arquivo não lido por completo.
- **PROIBIDO:** Gerar secrets, tokens ou chaves de API em código.

## Comunicação

- Respostas em português. Conciso, acionável, sem prosa desnecessária.
- Ao reportar progresso: usar checklist ou tabela, não parágrafos longos.
- Antes de tarefas complexas, verificar: instructions carregadas? Arquivos relevantes no contexto? Histórico da sessão limpo ou saturado?

## Segurança

- Workspace isolado: apenas o projeto BookBuilder aberto no VS Code.
- `.env` nunca versionado. `.env.example` como referência sem secrets.
- Checkpoints + Git commits: proteção em duas camadas. Checkpoints protegem intra-sessão; Git protege permanentemente.
