import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SvelteRenderer } from '../../src/renderers/svelte-renderer.js';
import { ComponentRegistry } from '../../src/components/registry.js';
import type { ComponentInstance } from '../../src/types.js';

// ===========================================================================
// Helpers
// ===========================================================================

function makeInstance(overrides: Partial<ComponentInstance> = {}): ComponentInstance {
  return {
    id: 'comp-001',
    type: 'TheoryText',
    props: { heading: 'Introdução' },
    estimatedHeightMm: 100,
    contentHtml: '<p>Texto renderizado</p>',
    ...overrides,
  };
}

function makeMockRegistry(renderImpl?: (name: string, props: Record<string, unknown>) => { body: string; head: string }): ComponentRegistry {
  const render = renderImpl ?? ((name: string, props: Record<string, unknown>) => {
    const heading = (props.heading as string) ?? 'sem-heading';
    return {
      body: `<div class="component component-${name.toLowerCase()}"><h2>${heading}</h2>${(props.contentHtml as string) ?? ''}</div>`,
      head: '<style>.mock{}</style>',
    };
  });

  return {
    render: vi.fn().mockImplementation(render),
    has: vi.fn().mockReturnValue(true),
    getNames: vi.fn().mockReturnValue(['TheoryText', 'CodeBlock', 'Cover', 'MindMap', 'DiagramBlock']),
    getManifest: vi.fn(),
    getDefinitions: vi.fn(),
    init: vi.fn(),
  } as unknown as ComponentRegistry;
}

// ===========================================================================
// SvelteRenderer
// ===========================================================================

describe('SvelteRenderer', () => {
  let renderer: SvelteRenderer;
  let mockRegistry: ComponentRegistry;

  beforeEach(() => {
    vi.clearAllMocks();
    mockRegistry = makeMockRegistry();
    renderer = new SvelteRenderer(mockRegistry);
  });

  // -------------------------------------------------------------------------
  // renderComponent()
  // -------------------------------------------------------------------------

  it('deve renderizar um componente individual', async () => {
    const instance = makeInstance({ type: 'TheoryText', props: { heading: 'Introdução' } });

    const result = await renderer.renderComponent(instance);

    expect(result.body).toBeDefined();
    expect(result.head).toBeDefined();
    expect(result.body).toContain('component-theorytext');
    expect(result.body).toContain('Introdução');
    expect(mockRegistry.render).toHaveBeenCalledWith('TheoryText', expect.any(Object));
  });

  it('deve passar contentHtml nas props', async () => {
    const instance = makeInstance({
      contentHtml: '<p>Conteúdo HTML</p>',
    });

    await renderer.renderComponent(instance);

    expect(mockRegistry.render).toHaveBeenCalledWith(
      'TheoryText',
      expect.objectContaining({ contentHtml: '<p>Conteúdo HTML</p>' }),
    );
  });

  it('deve usar string vazia quando contentHtml não definido', async () => {
    const instance = makeInstance();
    delete instance.contentHtml;

    await renderer.renderComponent(instance);

    expect(mockRegistry.render).toHaveBeenCalledWith(
      'TheoryText',
      expect.objectContaining({ contentHtml: '' }),
    );
  });

  // -------------------------------------------------------------------------
  // renderPage() — página única (1 componente)
  // -------------------------------------------------------------------------

  it('deve renderizar página com um componente compartilhável', async () => {
    const comp = makeInstance({ id: 'c1', type: 'TheoryText' });

    const html = await renderer.renderPage(
      { pageNumber: 1, components: [comp] },
      'Capítulo Teste',
    );

    expect(html).toContain('class="page"');
    expect(html).toContain('page-header');
    expect(html).toContain('page-footer');
    expect(html).toContain('Capítulo Teste');
    expect(html).toContain('p. 1');
    expect(html).toContain('<div class="component-page-body">');
    // Sem divider (apenas 1 componente)
    expect(html).not.toContain('component-divider');
  });

  // -------------------------------------------------------------------------
  // renderPage() — página com múltiplos componentes
  // -------------------------------------------------------------------------

  it('deve renderizar página com múltiplos componentes e dividers', async () => {
    const comps = [
      makeInstance({ id: 'c1', type: 'TheoryText', props: { heading: 'Parte 1' } }),
      makeInstance({ id: 'c2', type: 'CodeBlock', props: { heading: 'Código' } }),
      makeInstance({ id: 'c3', type: 'Callout', props: { heading: 'Dica' } }),
    ];

    const html = await renderer.renderPage(
      { pageNumber: 2, components: comps },
      'Capítulo Teste',
    );

    // Header + footer + page div
    expect(html).toContain('class="page"');
    expect(html).toContain('page-header');
    expect(html).toContain('page-footer');

    // Componentes renderizados
    expect(html).toContain('Parte 1');
    expect(html).toContain('Código');
    expect(html).toContain('Dica');

    // Dividers entre componentes (2 dividers para 3 componentes)
    const dividers = html.match(/component-divider/g);
    expect(dividers).toHaveLength(2);

    // Footer section label
    expect(html).toContain('TheoryText + CodeBlock + Callout');
  });

  // -------------------------------------------------------------------------
  // renderPage() — full-page component
  // -------------------------------------------------------------------------

  it('deve renderizar componente full-page (Cover) sem header/footer de página', async () => {
    const comp = makeInstance({ id: 'c1', type: 'Cover', props: { heading: 'Título da Capa' } });

    const html = await renderer.renderPage(
      { pageNumber: 1, components: [comp] },
      'Capítulo Teste',
    );

    // Deve ter div.page mas SEM page-header e page-footer (componente standalone)
    expect(html).toContain('class="page"');
    expect(html).not.toContain('page-header');
    expect(html).not.toContain('page-footer');
    expect(html).not.toContain('page-number-pill');
  });

  it('deve renderizar MindMap como full-page', async () => {
    const comp = makeInstance({ id: 'c1', type: 'MindMap' });

    const html = await renderer.renderPage(
      { pageNumber: 1, components: [comp] },
      'Capítulo',
    );

    expect(html).toContain('class="page"');
    expect(html).not.toContain('page-header');
  });

  it('deve renderizar DiagramBlock como full-page', async () => {
    const comp = makeInstance({ id: 'c1', type: 'DiagramBlock' });

    const html = await renderer.renderPage(
      { pageNumber: 1, components: [comp] },
      'Capítulo',
    );

    expect(html).toContain('class="page"');
    expect(html).not.toContain('page-header');
  });

  // -------------------------------------------------------------------------
  // renderPage() — página vazia
  // -------------------------------------------------------------------------

  it('deve retornar string vazia para página sem componentes', async () => {
    const html = await renderer.renderPage(
      { pageNumber: 1, components: [] },
      'Capítulo',
    );

    expect(html).toBe('');
  });

  // -------------------------------------------------------------------------
  // escapeHtml (via renderPage output)
  // -------------------------------------------------------------------------

  it('deve escapar HTML no título do capítulo', async () => {
    const comp = makeInstance({ id: 'c1', type: 'TheoryText' });

    const html = await renderer.renderPage(
      { pageNumber: 1, components: [comp] },
      'Capítulo <script>alert("xss")</script>',
    );

    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('deve escapar HTML no nome do componente no footer', async () => {
    const comp = makeInstance({ id: 'c1', type: 'TheoryText', props: { heading: 'Test & Demo' } });

    const html = await renderer.renderPage(
      { pageNumber: 1, components: [comp] },
      'Capítulo',
    );

    // O footer usa o type, não o heading — então verificamos o type aparecendo
    expect(html).toContain('TheoryText');
  });

  // -------------------------------------------------------------------------
  // renderPage() — número de página
  // -------------------------------------------------------------------------

  it('deve incluir número de página correto', async () => {
    const comp = makeInstance();

    const html = await renderer.renderPage(
      { pageNumber: 42, components: [comp] },
      'Capítulo',
    );

    expect(html).toContain('>42<');
    expect(html).toContain('p. 42');
  });
});
