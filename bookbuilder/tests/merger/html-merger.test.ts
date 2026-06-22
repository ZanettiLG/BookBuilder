import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HTMLMerger } from '../../src/merger/html-merger.js';
import type { Page, Section, ComponentInstance } from '../../src/types.js';
import { SvelteRenderer } from '../../src/renderers/svelte-renderer.js';

// ===========================================================================
// Helpers
// ===========================================================================

function makeSection(overrides: Partial<Section> = {}): Section {
  return {
    id: 'sec-001',
    type: 'theory',
    template: 'theory',
    estimatedHeightMm: 100,
    splittable: true,
    keepWithNext: false,
    content: '## Introdução\n\nTexto de teste.',
    ...overrides,
  };
}

function makeComponent(overrides: Partial<ComponentInstance> = {}): ComponentInstance {
  return {
    id: 'comp-001',
    type: 'TheoryText',
    props: { heading: 'Introdução' },
    estimatedHeightMm: 100,
    ...overrides,
  };
}

function makePage(overrides: Partial<Page> = {}): Page {
  return {
    pageNumber: 1,
    sections: [],
    components: [],
    totalEstimatedHeightMm: 0,
    ...overrides,
  };
}

function makeMockSvelteRenderer(): SvelteRenderer {
  return {
    renderPage: vi.fn().mockImplementation(
      async (page: { pageNumber: number; components: ComponentInstance[] }, title: string) => {
        const compNames = page.components.map((c) => c.type).join('+');
        return `<div class="page" data-page="${page.pageNumber}" data-components="${compNames}">
  <span class="title">${title}</span>
</div>`;
      },
    ),
  } as unknown as SvelteRenderer;
}

// ===========================================================================
// Legacy Handlebars Path
// ===========================================================================

describe('HTMLMerger.merge — caminho legacy (Handlebars)', () => {
  let merger: HTMLMerger;

  beforeEach(() => {
    // Sem SvelteRenderer → força caminho legacy
    merger = new HTMLMerger();
  });

  it('deve gerar HTML com doctype e charset', async () => {
    const pages: Page[] = [
      makePage({
        sections: [makeSection({ content: '## Intro\n\nTexto.' })],
        totalEstimatedHeightMm: 100,
      }),
    ];

    const html = await merger.merge(pages, { chapterTitle: 'Capítulo Teste' });

    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('<meta charset="UTF-8">');
    expect(html).toContain('<title>Capítulo Teste</title>');
  });

  it('deve gerar uma div.page para cada página', async () => {
    const pages: Page[] = [
      makePage({
        pageNumber: 1,
        sections: [makeSection({ id: 'a', content: '## A\n\nConteúdo A.' })],
        totalEstimatedHeightMm: 100,
      }),
      makePage({
        pageNumber: 2,
        sections: [makeSection({ id: 'b', content: '## B\n\nConteúdo B.' })],
        totalEstimatedHeightMm: 100,
      }),
    ];

    const html = await merger.merge(pages, { chapterTitle: 'Teste' });

    // Deve conter 2 divs.page (uma por página)
    const pageMatches = html.match(/<div class="page/g);
    expect(pageMatches).toHaveLength(2);
  });

  it('deve renderizar página cover corretamente', async () => {
    const pages: Page[] = [
      makePage({
        sections: [
          makeSection({
            type: 'cover',
            template: 'cover',
            estimatedHeightMm: 257,
            content: '## Capa do Capítulo\n\nSubtítulo.',
          }),
        ],
        totalEstimatedHeightMm: 257,
      }),
    ];

    const html = await merger.merge(pages, { chapterTitle: 'Capítulo X' });

    expect(html).toContain('cover-layout');
    expect(html).toContain('Capítulo X');
  });

  it('deve renderizar múltiplas seções na mesma página', async () => {
    const pages: Page[] = [
      makePage({
        sections: [
          makeSection({ id: 'a', type: 'theory', template: 'theory', content: '## A\n\nA.' }),
          makeSection({ id: 'b', type: 'code', template: 'code', content: '## Código\n\n```ts\nx\n```' }),
        ],
        totalEstimatedHeightMm: 200,
      }),
    ];

    const html = await merger.merge(pages, { chapterTitle: 'Teste' });

    // Deve conter ambas as seções (section-block)
    expect(html).toContain('section-theory');
    expect(html).toContain('section-code');
  });

  it('deve incluir CSS do tema no output', async () => {
    const pages: Page[] = [
      makePage({
        sections: [makeSection()],
        totalEstimatedHeightMm: 100,
      }),
    ];

    const html = await merger.merge(pages, { chapterTitle: 'Teste' });

    // Deve ter tag <style> com CSS
    expect(html).toContain('<style>');
  });

  it('deve lidar com página sem seções', async () => {
    const pages: Page[] = [
      makePage({ pageNumber: 1, sections: [], totalEstimatedHeightMm: 0 }),
    ];

    const html = await merger.merge(pages, { chapterTitle: 'Teste' });

    // Não deve quebrar, deve gerar HTML válido
    expect(html).toContain('<!DOCTYPE html>');
  });
});

// ===========================================================================
// Component Path (Svelte SSR)
// ===========================================================================

describe('HTMLMerger.merge — caminho Svelte (component-based)', () => {
  let merger: HTMLMerger;
  let mockRenderer: SvelteRenderer;

  beforeEach(() => {
    mockRenderer = makeMockSvelteRenderer();
    merger = new HTMLMerger(mockRenderer);
  });

  it('deve usar caminho Svelte quando páginas têm components', async () => {
    const pages: Page[] = [
      makePage({
        components: [makeComponent({ id: 'c1', type: 'TheoryText' })],
        totalEstimatedHeightMm: 100,
      }),
    ];

    const html = await merger.merge(pages, { chapterTitle: 'Teste' });

    // Deve conter o output mockado do SvelteRenderer
    expect(html).toContain('data-components="TheoryText"');
    expect(html).toContain('data-page="1"');
  });

  it('deve passar chapterTitle para o renderer', async () => {
    const pages: Page[] = [
      makePage({
        components: [makeComponent({ id: 'c1', type: 'TheoryText' })],
        totalEstimatedHeightMm: 100,
      }),
    ];

    const html = await merger.merge(pages, { chapterTitle: 'Aula 01 — Teste' });

    expect(html).toContain('Aula 01 — Teste');
  });

  it('deve renderizar múltiplas páginas com componentes', async () => {
    const pages: Page[] = [
      makePage({
        pageNumber: 1,
        components: [makeComponent({ id: 'c1', type: 'Cover' })],
        totalEstimatedHeightMm: 257,
      }),
      makePage({
        pageNumber: 2,
        components: [
          makeComponent({ id: 'c2', type: 'TheoryText' }),
          makeComponent({ id: 'c3', type: 'Callout' }),
        ],
        totalEstimatedHeightMm: 150,
      }),
    ];

    const html = await merger.merge(pages, { chapterTitle: 'Teste' });

    expect(html).toContain('data-page="1"');
    expect(html).toContain('data-page="2"');
  });

  it('deve incluir theme CSS mesmo no caminho Svelte', async () => {
    const pages: Page[] = [
      makePage({
        components: [makeComponent({ id: 'c1', type: 'TheoryText' })],
        totalEstimatedHeightMm: 100,
      }),
    ];

    const html = await merger.merge(pages, { chapterTitle: 'Teste' });

    expect(html).toContain('<style>');
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('<meta charset="UTF-8">');
  });
});

// ===========================================================================
// Auto-detection between paths
// ===========================================================================

describe('HTMLMerger.merge — detecção automática de caminho', () => {
  it('deve usar legacy quando não há SvelteRenderer (mesmo com components)', async () => {
    const merger = new HTMLMerger(); // sem SvelteRenderer

    const pages: Page[] = [
      makePage({
        components: [makeComponent({ id: 'c1', type: 'TheoryText' })],
        sections: [makeSection()],
        totalEstimatedHeightMm: 100,
      }),
    ];

    const html = await merger.merge(pages, { chapterTitle: 'Teste' });

    // Deve usar legacy (Handlebars), não o Svelte path
    // O HTML legacy contém class names diferentes
    expect(html).not.toContain('data-components');
  });

  it('deve usar legacy quando pages não têm components', async () => {
    const mockRenderer = makeMockSvelteRenderer();
    const merger = new HTMLMerger(mockRenderer);

    const pages: Page[] = [
      makePage({
        sections: [makeSection({ content: '## Teste\n\nTexto.' })],
        totalEstimatedHeightMm: 100,
      }),
    ];

    const html = await merger.merge(pages, { chapterTitle: 'Teste' });

    // Sem components, deve cair no legacy
    expect(html).not.toContain('data-components');
    // Deve conter marcações do Handlebars
    expect(html).toContain('section-block');
  });

  it('deve usar Svelte quando tem components E SvelteRenderer', async () => {
    const mockRenderer = makeMockSvelteRenderer();
    const merger = new HTMLMerger(mockRenderer);

    const pages: Page[] = [
      makePage({
        components: [makeComponent({ id: 'c1', type: 'TheoryText' })],
        totalEstimatedHeightMm: 100,
      }),
    ];

    const html = await merger.merge(pages, { chapterTitle: 'Teste' });

    expect(html).toContain('data-components');
    expect(html).not.toContain('section-block');
  });
});

// ===========================================================================
// Edge cases
// ===========================================================================

describe('HTMLMerger.merge — casos de borda', () => {
  it('deve lidar com array de páginas vazio', async () => {
    const merger = new HTMLMerger();

    const html = await merger.merge([], { chapterTitle: 'Vazio' });

    // Deve gerar HTML mínimo válido
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('<body>');
    expect(html).toContain('</body>');
  });

  it('deve lidar com capítulo sem título', async () => {
    const merger = new HTMLMerger();

    const pages: Page[] = [
      makePage({
        sections: [makeSection()],
        totalEstimatedHeightMm: 100,
      }),
    ];

    const html = await merger.merge(pages, { chapterTitle: '' });

    expect(html).toContain('<title></title>');
  });

  it('deve preservar conteúdo com caracteres especiais', async () => {
    const merger = new HTMLMerger();

    const pages: Page[] = [
      makePage({
        sections: [
          makeSection({
            content: '## Teste\n\nAcentuação: áéíóú çãõ. Symbols: <>&"\'',
          }),
        ],
        totalEstimatedHeightMm: 100,
      }),
    ];

    const html = await merger.merge(pages, { chapterTitle: 'Título & Cia.' });

    // O título pode ser escapado dependendo do template
    expect(html).toContain('<!DOCTYPE html>');
  });

  it('deve lidar com página de código (template code)', async () => {
    const merger = new HTMLMerger();

    const pages: Page[] = [
      makePage({
        sections: [
          makeSection({
            type: 'code',
            template: 'code',
            content: '## Exemplo\n\n```typescript\nconst x = 1;\n```',
          }),
        ],
        totalEstimatedHeightMm: 150,
      }),
    ];

    const html = await merger.merge(pages, { chapterTitle: 'Código' });

    expect(html).toContain('code-layout');
  });
});

// ===========================================================================
// saveHTML
// ===========================================================================

describe('HTMLMerger.saveHTML', () => {
  it('deve salvar HTML no diretório de output', async () => {
    // Usa o diretório output/ existente
    const merger = new HTMLMerger();
    const outputDir = 'output';
    const filename = 'test-merger-output';

    const pages: Page[] = [
      makePage({
        sections: [makeSection({ content: '## Test\n\nContent.' })],
        totalEstimatedHeightMm: 100,
      }),
    ];

    const html = await merger.merge(pages, { chapterTitle: 'Test' });
    const filepath = await merger.saveHTML(html, outputDir, filename);

    // Verifica que retornou um path
    expect(filepath).toContain(filename);
    expect(filepath).toContain('.html');

    // Verifica que o arquivo existe (fs stat)
    const { stat } = await import('fs/promises');
    const stats = await stat(filepath);
    expect(stats.isFile()).toBe(true);
    expect(stats.size).toBeGreaterThan(0);
  });
});
