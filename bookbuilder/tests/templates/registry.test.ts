import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockReadFile = vi.fn();
vi.mock('fs/promises', () => ({
  readFile: (...args: unknown[]) => mockReadFile(...args),
  readdir: vi.fn(),
}));

import { TemplateRegistry, type PageContext, type TemplateName } from '../../src/templates/registry.js';

describe('TemplateRegistry', () => {
  let registry: TemplateRegistry;

  beforeEach(() => {
    vi.clearAllMocks();
    registry = new TemplateRegistry();
  });

  it('deve exportar tipos TemplateName e PageContext', () => {
    const tn: TemplateName = 'cover';
    const pc: PageContext = {
      chapterTitle: 'Teste', pageNumber: 1, sectionTitle: 'Intro',
      content: '<p>HTML</p>', type: 'theory', theme: 'default',
    };
    expect(tn).toBe('cover');
    expect(pc.chapterTitle).toBe('Teste');
  });

  it('deve carregar e compilar template', async () => {
    mockReadFile.mockResolvedValueOnce('<h1>{{chapterTitle}}</h1>');
    const template = await registry.getTemplate('theory');
    const result = template({
      chapterTitle: 'Capítulo Teste', pageNumber: 1,
      sectionTitle: 'Seção', content: '<p>Conteúdo</p>',
      type: 'theory', theme: 'default',
    });
    expect(result).toContain('Capítulo Teste');
    expect(result).toContain('<h1>');
  });

  it('deve cachear templates', async () => {
    mockReadFile.mockResolvedValue('<h2>{{heading}}</h2>');
    const t1 = await registry.getTemplate('theory');
    const t2 = await registry.getTemplate('theory');
    expect(t1).toBe(t2);
    expect(mockReadFile).toHaveBeenCalledTimes(1);
  });

  it('deve carregar CSS do template', async () => {
    mockReadFile.mockResolvedValueOnce('.theory { color: red; }');
    const css = await registry.getCSS('theory');
    expect(css).toContain('color: red');
  });

  it('deve lançar erro quando CSS não existe (sem catch)', async () => {
    mockReadFile.mockRejectedValueOnce(new Error('ENOENT'));
    await expect(registry.getCSS('theory')).rejects.toThrow('ENOENT');
  });

  it('deve carregar CSS do tema (2 arquivos)', async () => {
    mockReadFile
      .mockResolvedValueOnce(':root { --primary: blue; }')
      .mockResolvedValueOnce('.page { overflow: hidden; }');
    const css = await registry.getThemeCSS();
    expect(css).toContain('--primary');
    expect(css).toContain('overflow');
  });

  it('deve retornar string vazia quando tema não existe', async () => {
    mockReadFile
      .mockRejectedValueOnce(new Error('ENOENT'))
      .mockRejectedValueOnce(new Error('ENOENT'));
    const css = await registry.getThemeCSS();
    expect(css).toBe('\n');
  });
});
