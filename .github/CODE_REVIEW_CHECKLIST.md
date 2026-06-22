# Code Review Checklist — BookBuilder

> Baseado nas 6 categorias da Aula 21 de Engenharia de Software
> Aplicável a PRs de agentes e humanos

## 1. Correção Funcional

- [ ] O código resolve o problema descrito na issue/task?
- [ ] Trata o fluxo feliz e os fluxos de exceção?
- [ ] Edge cases cobertos: valores nulos, listas vazias, limites?
- [ ] A ordem original do documento foi preservada? (regra crítica)

## 2. Testes

- [ ] Testes unitários cobrem a lógica principal?
- [ ] Testes de integração cobrem interação entre módulos?
- [ ] Os testes falham com mensagens de erro descritivas?
- [ ] FIRST principles: Fast, Independent, Repeatable, Self-Validating, Timely?

## 3. Nomes e Legibilidade

- [ ] Nomes revelam intenção? (português para domínio, inglês para técnico)
- [ ] Funções pequenas (≤ 40 linhas) com SLAP (Single Level of Abstraction)?
- [ ] Comentários necessários ou o código se explica sozinho?
- [ ] PascalCase para classes/tipos/componentes, camelCase para funções/variáveis?

## 4. Duplicação

- [ ] Lógica repetida foi extraída?
- [ ] A abstração é adequada (sem over-engineering)?
- [ ] DRY aplicado a conhecimento, não apenas código idêntico?
- [ ] Código copiado de outro lugar foi adaptado?

## 5. Arquitetura

- [ ] Respeita a estrutura de módulos: `parser/` → `layout/` → `renderers/`?
- [ ] Tipos centralizados em `src/types.ts`?
- [ ] Um módulo por responsabilidade?
- [ ] `parser/` não depende de `renderers/`?
- [ ] `layout/` não depende de `components/`?
- [ ] Componentes são auto-contidos (`.svelte` + `manifest.json`)?

## 6. Segurança

- [ ] Inputs do usuário (markdown) são sanitizados antes de processar?
- [ ] Nenhuma secret, token ou chave de API em código?
- [ ] `new Function()` no ComponentRegistry é usado com segurança?
- [ ] Puppeteer executado com sandbox apropriada?
- [ ] `.env` nunca versionado; `.env.example` como referência?

---

## Como Usar Este Checklist

1. **Antes do merge**, o revisor (agente ou humano) percorre as 6 categorias
2. Comentários **bloqueantes** (🔴) impedem o merge: bugs, segurança, violação de arquitetura
3. Comentários **não-bloqueantes** (🟡) são sugestões que podem virar tasks separadas
4. Se o PR é urgente, correção funcional e segurança NUNCA podem ser ignoradas

## Exemplo de Classificação

| Categoria | Bloqueante | Não-Bloqueante |
|-----------|-----------|----------------|
| Correção funcional | "Não trata pedido sem itens" | — |
| Testes | "Falta teste para edge case" | "Sugestão: testar também com array vazio" |
| Nomes | — | "Variável `d` poderia ser `document`" |
| Duplicação | — | "Essa validação aparece em 3 lugares" |
| Arquitetura | "parser/ importando de renderers/" | "Método muito longo, sugerir extrair" |
| Segurança | "Token hardcoded no código" | "Considere adicionar rate limit" |
