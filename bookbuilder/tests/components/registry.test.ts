import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock svelte/compiler para evitar compilação real
// O código mock ESM é escrito em temp file e importado dinamicamente
vi.mock('svelte/compiler', () => ({
  compile: vi.fn((_source: string, _opts: unknown) => ({
    js: { code: 'export default function(p) { return `<div>${p.heading || ""}</div>`; }' },
    css: null,
  })),
}));

vi.mock('svelte/server', () => ({
  render: vi.fn((_comp: unknown, opts: { props: Record<string, unknown> }) => ({
    body: `<mock-render>${(opts.props as Record<string, string>).heading || ''}</mock-render>`,
    head: '',
  })),
}));

// Mock apenas readdir e readFile do fs/promises
// Usamos vi.importActual para preservar mkdir, writeFile, unlink (necessários para compileSvelte)
const mockReaddir = vi.fn();
const mockReadFile = vi.fn();

vi.mock('fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof import('fs/promises')>();
  return {
    ...actual,
    readdir: (...args: unknown[]) => mockReaddir(...args),
    readFile: (...args: unknown[]) => mockReadFile(...args),
  };
});

import { ComponentRegistry } from '../../src/components/registry.js';
import type { ComponentDefinition } from '../../src/types.js';

describe('ComponentRegistry', () => {
  let registry: ComponentRegistry;

  beforeEach(() => {
    vi.clearAllMocks();
    registry = new ComponentRegistry();
  });

  // -------------------------------------------------------------------------
  // init()
  // -------------------------------------------------------------------------

  it('deve inicializar e carregar componentes', async () => {
    mockReaddir.mockResolvedValue([
      { name: 'TheoryText', isDirectory: () => true },
      { name: 'CodeBlock', isDirectory: () => true },
      { name: 'theme', isDirectory: () => true },
    ]);

    mockReadFile
      .mockResolvedValueOnce(JSON.stringify({
        name: 'TheoryText', description: 'Texto teorico', version: '1.0.0',
        constraints: { fullPage: false, canSharePage: true, minHeightMm: 30, maxHeightMm: 200 },
        defaults: { contentHtml: '' },
      }))
      .mockResolvedValueOnce('<div>{heading}</div>')
      .mockResolvedValueOnce(JSON.stringify({
        name: 'CodeBlock', description: 'Bloco de codigo', version: '1.0.0',
        constraints: { fullPage: false, canSharePage: true, minHeightMm: 50, maxHeightMm: 200 },
        defaults: { language: 'code' },
      }))
      .mockResolvedValueOnce('<pre>{code}</pre>');

    await registry.init();

    expect(registry.has('TheoryText')).toBe(true);
    expect(registry.has('CodeBlock')).toBe(true);
    expect(registry.getNames()).toHaveLength(2);
  });

  it('nao deve reinicializar se ja inicializado', async () => {
    mockReaddir.mockResolvedValue([
      { name: 'TheoryText', isDirectory: () => true },
    ]);
    mockReadFile
      .mockResolvedValueOnce(JSON.stringify({
        name: 'TheoryText', description: 'T', version: '1',
        constraints: { fullPage: false, canSharePage: true },
      }))
      .mockResolvedValueOnce('<div>test</div>');

    await registry.init();
    await registry.init();
    expect(mockReaddir).toHaveBeenCalledTimes(1);
  });

  it('deve ignorar diretorio theme', async () => {
    mockReaddir.mockResolvedValue([
      { name: 'theme', isDirectory: () => true },
    ]);

    await registry.init();
    expect(registry.getNames()).toHaveLength(0);
  });

  it('deve capturar erro ao carregar componente invalido e continuar', async () => {
    mockReaddir.mockResolvedValue([
      { name: 'TheoryText', isDirectory: () => true },
      { name: 'Broken', isDirectory: () => true },
    ]);
    mockReadFile
      .mockResolvedValueOnce(JSON.stringify({
        name: 'TheoryText', description: 'T', version: '1',
        constraints: { fullPage: false, canSharePage: true },
      }))
      .mockResolvedValueOnce('<div>ok</div>')
      .mockRejectedValueOnce(new Error('ENOENT'));

    await registry.init();
    expect(registry.has('TheoryText')).toBe(true);
    expect(registry.has('Broken')).toBe(false);
  });

  // -------------------------------------------------------------------------
  // getDefinitions()
  // -------------------------------------------------------------------------

  it('deve retornar definicoes para o LLM', async () => {
    mockReaddir.mockResolvedValue([
      { name: 'TheoryText', isDirectory: () => true },
    ]);
    mockReadFile
      .mockResolvedValueOnce(JSON.stringify({
        name: 'TheoryText', description: 'Texto teorico', version: '1',
        constraints: { fullPage: false, canSharePage: true, minHeightMm: 30, maxHeightMm: 200 },
      }))
      .mockResolvedValueOnce('<div>{heading}</div>');

    await registry.init();
    const defs = registry.getDefinitions();
    expect(defs).toHaveLength(1);
    expect(defs[0].name).toBe('TheoryText');
  });

  // -------------------------------------------------------------------------
  // getManifest()
  // -------------------------------------------------------------------------

  it('deve retornar manifesto de componente existente', async () => {
    mockReaddir.mockResolvedValue([
      { name: 'CodeBlock', isDirectory: () => true },
    ]);
    mockReadFile
      .mockResolvedValueOnce(JSON.stringify({
        name: 'CodeBlock', description: 'Codigo', version: '2.0.0',
        constraints: { fullPage: false, canSharePage: true },
      }))
      .mockResolvedValueOnce('<pre>code</pre>');

    await registry.init();
    const m = registry.getManifest('CodeBlock');
    expect(m).toBeDefined();
    expect(m!.version).toBe('2.0.0');
  });

  it('deve retornar undefined para componente inexistente', async () => {
    mockReaddir.mockResolvedValue([]);
    await registry.init();
    expect(registry.getManifest('X')).toBeUndefined();
  });

  // -------------------------------------------------------------------------
  // render()
  // -------------------------------------------------------------------------

  it('deve renderizar componente via svelte/server', async () => {
    mockReaddir.mockResolvedValue([
      { name: 'TheoryText', isDirectory: () => true },
    ]);
    mockReadFile
      .mockResolvedValueOnce(JSON.stringify({
        name: 'TheoryText', description: 'T', version: '1',
        constraints: { fullPage: false, canSharePage: true },
      }))
      .mockResolvedValueOnce('<div>{heading}</div>');

    await registry.init();
    const result = await registry.render('TheoryText', { heading: 'Intro', contentHtml: '<p>texto</p>' });
    expect(result.body).toBeDefined();
    expect(result.head).toBeDefined();
  });

  it('deve lancar erro ao renderizar componente nao registrado', async () => {
    mockReaddir.mockResolvedValue([]);
    await registry.init();
    await expect(registry.render('X', {})).rejects.toThrow('no registry');
  });

  // -------------------------------------------------------------------------
  // has() e getNames()
  // -------------------------------------------------------------------------

  it('has deve retornar false antes de init', () => {
    expect(registry.has('Q')).toBe(false);
  });

  it('getNames deve retornar lista vazia antes de init', () => {
    expect(registry.getNames()).toEqual([]);
  });
});
