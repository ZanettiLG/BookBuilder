import { describe, it, expect } from 'vitest';
import {
  splitIntoHeadingSections,
  analyzeChapter,
} from '../../src/sectioner/deterministic-sectioner.js';

// ---------------------------------------------------------------------------
// splitIntoHeadingSections
// ---------------------------------------------------------------------------

describe('splitIntoHeadingSections', () => {
  it('deve ignorar conteúdo antes do primeiro H2', () => {
    const md = '# Título\n\nTexto.\n\n## Primeira Seção\n\nConteúdo.\n';
    const sections = splitIntoHeadingSections(md);
    expect(sections).toHaveLength(1);
    expect(sections[0].heading).toBe('Primeira Seção');
  });

  it('deve separar múltiplos H2 em seções distintas', () => {
    const md = '## A\nA.\n\n## B\nB.\n';
    const sections = splitIntoHeadingSections(md);
    expect(sections).toHaveLength(2);
    expect(sections[0].heading).toBe('A');
    expect(sections[1].heading).toBe('B');
  });

  it('deve preservar H3+ dentro da seção pai', () => {
    const md = '## A\nA.\n\n### A1\nDetalhe.\n\n## B\nB.\n';
    const sections = splitIntoHeadingSections(md);
    expect(sections).toHaveLength(2);
    expect(sections[0].content).toContain('### A1');
  });

  it('deve retornar vazio se não houver H2', () => {
    expect(splitIntoHeadingSections('# Só H1')).toHaveLength(0);
    expect(splitIntoHeadingSections('')).toHaveLength(0);
  });

  it('deve preservar blocos de código no conteúdo', () => {
    const md = '## Código\n```ts\nconst x = 1;\n```\n';
    const sections = splitIntoHeadingSections(md);
    expect(sections[0].content).toContain('```ts');
    expect(sections[0].content).toContain('const x = 1;');
  });
});

// ---------------------------------------------------------------------------
// analyzeChapter
// ---------------------------------------------------------------------------

describe('analyzeChapter', () => {
  const T = 'Capítulo Teste';

  it('primeira seção sempre é Cover', () => {
    const r = analyzeChapter('## Capa\nIntro.\n', T);
    expect(r.components[0].type).toBe('Cover');
    expect(r.components[0].estimatedHeightMm).toBe(257);
  });

  it('objetivos de aprendizagem → ObjectivesChecklist', () => {
    const md = '## Intro\n.\n\n## Objetivos de Aprendizagem\n- [ ] Item 1\n- [ ] Item 2\n';
    const r = analyzeChapter(md, T);
    const c = r.components.find((x) => x.type === 'ObjectivesChecklist');
    expect(c).toBeDefined();
  });

  it('texto teórico → TheoryText', () => {
    const md = '## Capa\n.\n\n## Conceitos\nTexto longo com vários parágrafos e explicações detalhadas.\n';
    const r = analyzeChapter(md, T);
    // Cover + TheoryText (second section defaults to theory)
    expect(r.components.length).toBeGreaterThanOrEqual(2);
    expect(r.components[1].type).toBe('TheoryText');
  });

  it('código → CodeBlock', () => {
    const md = [
      '## Intro', '.', '',
      '## Código', '```typescript',
      'const a = 1;', 'const b = 2;',
      'function foo() {', '  return a + b;', '}',
      'const c = foo();', 'export { foo };',
      '```', '',
    ].join('\n');
    const r = analyzeChapter(md, T);
    const c = r.components.find((x) => x.type === 'CodeBlock');
    expect(c).toBeDefined();
    expect((c!.props as any).language).toBe('typescript');
  });

  it('tabela → TableBlock', () => {
    const md = '## Intro\n.\n\n## Comparativo\n| A | B |\n| --- | --- |\n| 1 | 2 |\n';
    const r = analyzeChapter(md, T);
    const c = r.components.find((x) => x.type === 'TableBlock');
    expect(c).toBeDefined();
  });

  it('mermaid → MindMap', () => {
    const md = '## Intro\n.\n\n## Mapa\n```mermaid\nmindmap\n  root((X))\n    A\n    B\n```\n';
    const r = analyzeChapter(md, T);
    const c = r.components.find((x) => x.type === 'MindMap' || x.type === 'DiagramBlock');
    expect(c).toBeDefined();
    expect((c!.props as any).diagramType).toBe('mindmap');
  });

  it('callout → Callout', () => {
    const md = '## Intro\n.\n\n## Dica Importante\n> **Dica:** Valide inputs.\n';
    const r = analyzeChapter(md, T);
    const c = r.components.find((x) => x.type === 'Callout');
    expect(c).toBeDefined();
    expect((c!.props as any).calloutType).toBe('tip');
  });

  it('quick check → Exercise', () => {
    const md = '## Intro\n.\n\n## Quick Check\nResponda as perguntas.\n';
    const r = analyzeChapter(md, T);
    const c = r.components.find((x) => x.type === 'Exercise');
    expect(c).toBeDefined();
  });

  it('resumo → Summary', () => {
    const md = '## Intro\n.\n\n## Resumo\nEm resumo, vimos que...\n';
    const r = analyzeChapter(md, T);
    const c = r.components.find((x) => x.type === 'Summary');
    expect(c).toBeDefined();
  });

  it('preserva ordem original', () => {
    const md = '## A\nA.\n\n## B\nB.\n\n## C\nC.\n';
    const r = analyzeChapter(md, T);
    expect(r.components.map((c) => c.id)).toEqual(['comp-001', 'comp-002', 'comp-003']);
  });

  it('alturas estimadas são válidas', () => {
    const md = '## Capa\nIntro.\n\n## Seção\nTexto normal.\n'.repeat(10);
    const r = analyzeChapter(md, T);
    for (const c of r.components) {
      expect(c.estimatedHeightMm).toBeGreaterThan(0);
      expect(c.estimatedHeightMm).toBeLessThanOrEqual(257);
    }
  });
});
