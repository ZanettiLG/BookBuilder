import { describe, it, expect } from 'vitest';
import { PageFitter } from '../../src/layout/page-fitter.js';
import type { Section, PageDimensions, ComponentInstance } from '../../src/types.js';

const DIMENSIONS: PageDimensions = {
  width: 210,
  height: 297,
  marginTop: 20,
  marginBottom: 20,
  marginLeft: 15,
  marginRight: 15,
};
// Usable height = 297 - 20 - 20 = 257

function makeSection(overrides: Partial<Section> = {}): Section {
  return {
    id: 'sec-001',
    type: 'theory',
    template: 'theory',
    estimatedHeightMm: 100,
    splittable: true,
    keepWithNext: false,
    content: '## Teste\n\nConteúdo de teste.',
    ...overrides,
  };
}

function makeComponent(overrides: Partial<ComponentInstance> = {}): ComponentInstance {
  return {
    id: 'comp-001',
    type: 'TheoryText',
    props: { heading: 'Teste' },
    estimatedHeightMm: 100,
    keepWithNext: false,
    ...overrides,
  };
}

// ===========================================================================
// Legacy Section-based fitting
// ===========================================================================

describe('PageFitter.fit (legacy sections)', () => {
  it('deve colocar uma seção em uma página', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const pages = fitter.fit([makeSection({ estimatedHeightMm: 100 })]);
    expect(pages).toHaveLength(1);
    expect(pages[0].sections).toHaveLength(1);
    expect(pages[0].totalEstimatedHeightMm).toBe(100);
  });

  it('deve empilhar seções que cabem na mesma página', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const sections = [
      makeSection({ id: 'sec-001', estimatedHeightMm: 100 }),
      makeSection({ id: 'sec-002', estimatedHeightMm: 100 }),
    ];
    const pages = fitter.fit(sections);
    expect(pages).toHaveLength(1);
    expect(pages[0].sections).toHaveLength(2);
    expect(pages[0].totalEstimatedHeightMm).toBe(200);
  });

  it('deve criar nova página quando seção não cabe', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const sections = [
      makeSection({ id: 'sec-001', estimatedHeightMm: 200 }),
      makeSection({ id: 'sec-002', estimatedHeightMm: 100 }),
    ];
    const pages = fitter.fit(sections);
    // 200 + 100 = 300 > 257, so new page needed
    expect(pages).toHaveLength(2);
    expect(pages[0].sections).toHaveLength(1);
    expect(pages[1].sections).toHaveLength(1);
  });

  it('deve preservar ordem original das seções', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const sections = [
      makeSection({ id: 'sec-001', estimatedHeightMm: 50 }),
      makeSection({ id: 'sec-002', estimatedHeightMm: 50 }),
      makeSection({ id: 'sec-003', estimatedHeightMm: 50 }),
    ];
    const pages = fitter.fit(sections);
    const allIds = pages.flatMap((p) => p.sections.map((s) => s.id));
    expect(allIds).toEqual(['sec-001', 'sec-002', 'sec-003']);
  });

  it('deve numerar páginas sequencialmente', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const sections = [
      makeSection({ estimatedHeightMm: 200 }),
      makeSection({ estimatedHeightMm: 200 }),
      makeSection({ estimatedHeightMm: 200 }),
    ];
    const pages = fitter.fit(sections);
    expect(pages).toHaveLength(3);
    expect(pages.map((p) => p.pageNumber)).toEqual([1, 2, 3]);
  });

  it('deve lidar com seção maior que a página (overflow)', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const pages = fitter.fit([makeSection({ estimatedHeightMm: 300 })]);
    expect(pages).toHaveLength(1);
    expect(pages[0].totalEstimatedHeightMm).toBeLessThanOrEqual(257); // capped
  });
});

// ===========================================================================
// Stats
// ===========================================================================

describe('PageFitter.getStats', () => {
  it('deve calcular estatísticas corretamente', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const sections = [
      makeSection({ id: 'a', estimatedHeightMm: 100 }),
      makeSection({ id: 'b', estimatedHeightMm: 100 }),
    ];
    const pages = fitter.fit(sections);
    const stats = fitter.getStats(pages);
    expect(stats.pageCount).toBe(1);
    expect(stats.sectionCount).toBe(2);
    expect(stats.totalFillMm).toBe(200);
    expect(stats.avgFillPercent).toBeCloseTo((200 / 257) * 100, 0);
  });
});

// ===========================================================================
// New: Component-based fitting
// ===========================================================================

describe('PageFitter.fitComponents', () => {
  const constraints = new Map<string, { fullPage: boolean; canSharePage: boolean }>([
    ['Cover', { fullPage: true, canSharePage: false }],
    ['TheoryText', { fullPage: false, canSharePage: true }],
    ['Callout', { fullPage: false, canSharePage: true }],
    ['CodeBlock', { fullPage: false, canSharePage: true }],
    ['MindMap', { fullPage: true, canSharePage: false }],
    ['DiagramBlock', { fullPage: true, canSharePage: false }],
  ]);

  it('deve criar uma página por componente fullPage', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const comps = [
      makeComponent({ type: 'Cover', estimatedHeightMm: 257 }),
    ];
    const pages = fitter.fitComponents(comps, constraints);
    expect(pages).toHaveLength(1);
    expect(pages[0].components).toHaveLength(1);
  });

  it('deve forçar página nova para Cover (fullPage)', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const comps = [
      makeComponent({ type: 'Cover', estimatedHeightMm: 257 }),
      makeComponent({ type: 'TheoryText', estimatedHeightMm: 50 }),
    ];
    const pages = fitter.fitComponents(comps, constraints);
    // Cover = page 1, TheoryText = page 2
    expect(pages).toHaveLength(2);
    expect(pages[0].components[0].type).toBe('Cover');
    expect(pages[1].components[0].type).toBe('TheoryText');
  });

  it('deve empilhar componentes compartilháveis', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const comps = [
      makeComponent({ type: 'TheoryText', estimatedHeightMm: 100 }),
      makeComponent({ type: 'Callout', estimatedHeightMm: 30 }),
      makeComponent({ type: 'TheoryText', estimatedHeightMm: 100 }),
    ];
    const pages = fitter.fitComponents(comps, constraints);
    // 100+30 = 130 fits, 130+100 = 230 fits
    expect(pages).toHaveLength(1);
    expect(pages[0].components).toHaveLength(3);
  });

  it('deve criar nova página quando soma excede limite', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const comps = [
      makeComponent({ type: 'TheoryText', estimatedHeightMm: 200 }),
      makeComponent({ type: 'TheoryText', estimatedHeightMm: 100 }),
    ];
    const pages = fitter.fitComponents(comps, constraints);
    expect(pages).toHaveLength(2);
  });

  it('deve preservar ordem dos componentes', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const comps = [
      makeComponent({ id: 'A', type: 'TheoryText', estimatedHeightMm: 200 }),
      makeComponent({ id: 'B', type: 'Callout', estimatedHeightMm: 30 }),
      makeComponent({ id: 'C', type: 'CodeBlock', estimatedHeightMm: 200 }),
    ];
    const pages = fitter.fitComponents(comps, constraints);
    const allIds = pages.flatMap((p) => p.components.map((c) => c.id));
    expect(allIds).toEqual(['A', 'B', 'C']);
  });

  it('MindMap deve sempre ocupar página própria', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const comps = [
      makeComponent({ type: 'TheoryText', estimatedHeightMm: 50 }),
      makeComponent({ type: 'MindMap', estimatedHeightMm: 180 }),
      makeComponent({ type: 'TheoryText', estimatedHeightMm: 50 }),
    ];
    const pages = fitter.fitComponents(comps, constraints);
    // TheoryText = page 1 (50), MindMap = page 2 (fullPage), TheoryText = page 3
    expect(pages).toHaveLength(3);
    expect(pages[0].components[0].type).toBe('TheoryText');
    expect(pages[1].components[0].type).toBe('MindMap');
    expect(pages[2].components[0].type).toBe('TheoryText');
  });

  it('deve lidar com componente sem constraints (fallback não-fullPage)', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const comps = [
      makeComponent({ type: 'UnknownComponent', estimatedHeightMm: 50 }),
      makeComponent({ type: 'UnknownComponent', estimatedHeightMm: 50 }),
    ];
    const pages = fitter.fitComponents(comps, constraints);
    // Without constraints, treated as shareable
    expect(pages).toHaveLength(1);
    expect(pages[0].components).toHaveLength(2);
  });

  // =========================================================================
  // keepWithNext (GAP CORRIGIDO — vincula componentes na mesma página)
  // =========================================================================

  it('keepWithNext: deve manter componentes vinculados na mesma página (cabem)', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const comps = [
      makeComponent({ id: 'A', type: 'TheoryText', estimatedHeightMm: 50 }),
      makeComponent({ id: 'B', type: 'Callout', estimatedHeightMm: 30, keepWithNext: true }),
      makeComponent({ id: 'C', type: 'CodeBlock', estimatedHeightMm: 100 }),
    ];
    const pages = fitter.fitComponents(comps, constraints);
    // 50+30+100 = 180 ≤ 257, todos na mesma página
    expect(pages).toHaveLength(1);
    expect(pages[0].components).toHaveLength(3);
    const ids = pages[0].components.map((c) => c.id);
    expect(ids).toEqual(['A', 'B', 'C']);
  });

  it('keepWithNext: deve forçar par para nova página quando não cabe na atual', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const comps = [
      makeComponent({ id: 'A', type: 'TheoryText', estimatedHeightMm: 220 }),
      makeComponent({ id: 'B', type: 'Callout', estimatedHeightMm: 30, keepWithNext: true }),
      makeComponent({ id: 'C', type: 'CodeBlock', estimatedHeightMm: 100 }),
    ];
    const pages = fitter.fitComponents(comps, constraints);
    // A (220) na page 1, B+C (30+100=130) na page 2
    expect(pages).toHaveLength(2);
    expect(pages[0].components).toHaveLength(1);
    expect(pages[0].components[0].id).toBe('A');
    expect(pages[1].components).toHaveLength(2);
    expect(pages[1].components[0].id).toBe('B');
    expect(pages[1].components[1].id).toBe('C');
  });

  it('keepWithNext: deve preservar ordem original', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const comps = [
      makeComponent({ id: 'X', type: 'TheoryText', estimatedHeightMm: 200 }),
      makeComponent({ id: 'Y', type: 'Callout', estimatedHeightMm: 30, keepWithNext: true }),
      makeComponent({ id: 'Z', type: 'CodeBlock', estimatedHeightMm: 200 }),
    ];
    const pages = fitter.fitComponents(comps, constraints);
    const allIds = pages.flatMap((p) => p.components.map((c) => c.id));
    expect(allIds).toEqual(['X', 'Y', 'Z']);
  });

  it('keepWithNext: último componente com keepWithNext não tem efeito', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const comps = [
      makeComponent({ id: 'A', type: 'TheoryText', estimatedHeightMm: 100 }),
      makeComponent({ id: 'B', type: 'Callout', estimatedHeightMm: 30, keepWithNext: true }),
    ];
    const pages = fitter.fitComponents(comps, constraints);
    // keepWithNext no último = sem efeito; A+B cabem na page 1
    expect(pages).toHaveLength(1);
    expect(pages[0].components).toHaveLength(2);
  });

  it('keepWithNext: ignora vínculo se o próximo é fullPage', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const comps = [
      makeComponent({ id: 'A', type: 'TheoryText', estimatedHeightMm: 100, keepWithNext: true }),
      makeComponent({ id: 'B', type: 'Cover', estimatedHeightMm: 257 }),
    ];
    const pages = fitter.fitComponents(comps, constraints);
    // keepWithNext ignorado porque B é fullPage → A na page 1, B na page 2
    expect(pages).toHaveLength(2);
    expect(pages[0].components[0].id).toBe('A');
    expect(pages[1].components[0].id).toBe('B');
  });
});

// ===========================================================================
// keepWithNext (legacy Section-based)
// ===========================================================================

describe('PageFitter.fit — keepWithNext (legacy)', () => {
  it('deve manter seções keepWithNext na mesma página quando cabem', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const sections = [
      makeSection({ id: 'a', estimatedHeightMm: 100 }),
      makeSection({ id: 'b', estimatedHeightMm: 30, keepWithNext: true }),
      makeSection({ id: 'c', estimatedHeightMm: 100 }),
    ];
    const pages = fitter.fit(sections);
    expect(pages).toHaveLength(1);
    expect(pages[0].sections).toHaveLength(3);
  });

  it('deve forçar par keepWithNext para nova página quando não cabe', () => {
    const fitter = new PageFitter(DIMENSIONS);
    const sections = [
      makeSection({ id: 'a', estimatedHeightMm: 220 }),
      makeSection({ id: 'b', estimatedHeightMm: 30, keepWithNext: true }),
      makeSection({ id: 'c', estimatedHeightMm: 100 }),
    ];
    const pages = fitter.fit(sections);
    expect(pages).toHaveLength(2);
    expect(pages[0].sections[0].id).toBe('a');
    expect(pages[1].sections[0].id).toBe('b');
    expect(pages[1].sections[1].id).toBe('c');
  });
});
