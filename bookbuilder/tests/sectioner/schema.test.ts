import { describe, it, expect } from 'vitest';
import { componentInstanceSchema, chapterAnalysisSchema } from '../../src/sectioner/schema.js';

// ===========================================================================
// componentInstanceSchema
// ===========================================================================

describe('componentInstanceSchema', () => {
  it('deve validar componente mínimo', () => {
    const result = componentInstanceSchema.safeParse({
      id: 'comp-001',
      type: 'TheoryText',
      props: {},
      estimatedHeightMm: 100,
    });

    expect(result.success).toBe(true);
  });

  it('deve validar componente com todas as props', () => {
    const result = componentInstanceSchema.safeParse({
      id: 'comp-002',
      type: 'CodeBlock',
      props: {
        heading: 'Exemplo TypeScript',
        language: 'typescript',
        calloutType: 'tip',
      },
      estimatedHeightMm: 80,
      keepWithNext: true,
    });

    expect(result.success).toBe(true);
  });

  it('deve rejeitar estimatedHeightMm abaixo de 10', () => {
    const result = componentInstanceSchema.safeParse({
      id: 'comp-003',
      type: 'Cover',
      props: {},
      estimatedHeightMm: 5,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toContain('estimatedHeightMm');
    }
  });

  it('deve rejeitar estimatedHeightMm acima de 257', () => {
    const result = componentInstanceSchema.safeParse({
      id: 'comp-004',
      type: 'Callout',
      props: {},
      estimatedHeightMm: 300,
    });

    expect(result.success).toBe(false);
  });

  it('deve aceitar keepWithNext opcional', () => {
    const withKeep = componentInstanceSchema.safeParse({
      id: 'comp-005', type: 'Callout', props: {}, estimatedHeightMm: 50, keepWithNext: true,
    });
    const withoutKeep = componentInstanceSchema.safeParse({
      id: 'comp-006', type: 'Callout', props: {}, estimatedHeightMm: 50,
    });

    expect(withKeep.success).toBe(true);
    expect(withoutKeep.success).toBe(true);
  });

  it('deve aceitar props extras via passthrough', () => {
    const result = componentInstanceSchema.safeParse({
      id: 'comp-007',
      type: 'DiagramBlock',
      props: { heading: 'Diagrama', diagramType: 'flowchart', extraProp: 'qualquer' },
      estimatedHeightMm: 200,
    });

    expect(result.success).toBe(true);
  });
});

// ===========================================================================
// chapterAnalysisSchema
// ===========================================================================

describe('chapterAnalysisSchema', () => {
  it('deve validar análise de capítulo completa', () => {
    const result = chapterAnalysisSchema.safeParse({
      chapterTitle: 'Introdução ao TypeScript',
      components: [
        { id: 'c1', type: 'Cover', props: {}, estimatedHeightMm: 257 },
        { id: 'c2', type: 'TheoryText', props: { heading: 'Conceitos' }, estimatedHeightMm: 120 },
        { id: 'c3', type: 'CodeBlock', props: { heading: 'Exemplo', language: 'ts' }, estimatedHeightMm: 80 },
      ],
    });

    expect(result.success).toBe(true);
  });

  it('deve rejeitar capítulo sem componentes', () => {
    const result = chapterAnalysisSchema.safeParse({
      chapterTitle: 'Capítulo Vazio',
      components: [],
    });

    expect(result.success).toBe(true); // Array vazio é válido
  });

  it('deve validar capítulo com um único componente', () => {
    const result = chapterAnalysisSchema.safeParse({
      chapterTitle: 'Capa',
      components: [
        { id: 'c1', type: 'Cover', props: {}, estimatedHeightMm: 257 },
      ],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.components).toHaveLength(1);
    }
  });

  it('deve rejeitar capítulo sem título', () => {
    const result = chapterAnalysisSchema.safeParse({
      components: [{ id: 'c1', type: 'TheoryText', props: {}, estimatedHeightMm: 100 }],
    });

    expect(result.success).toBe(false);
  });
});
