import { describe, it, expect, beforeEach } from 'vitest';
import { DOCXRenderer } from '../../src/renderers/docx-renderer.js';
import { join } from 'path';
import { existsSync, mkdirSync, rmSync } from 'fs';

describe('DOCXRenderer', () => {
  let renderer: DOCXRenderer;

  beforeEach(() => {
    renderer = new DOCXRenderer();
  });

  // -------------------------------------------------------------------------
  // render() — HTML simples
  // -------------------------------------------------------------------------

  it('deve converter HTML simples para buffer DOCX', async () => {
    const html = '<html><body><h1>Título</h1><p>Parágrafo de teste.</p></body></html>';

    const buffer = await renderer.render(html);
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(1000);
    // DOCX files start with PK (ZIP magic number)
    expect(buffer[0]).toBe(0x50);
    expect(buffer[1]).toBe(0x4B);
  });

  // -------------------------------------------------------------------------
  // render() — com múltiplos headings
  // -------------------------------------------------------------------------

  it('deve converter H1-H6 para heading levels do DOCX', async () => {
    const html = '<html><body>' +
      '<h1>Heading 1</h1>' +
      '<h2>Heading 2</h2>' +
      '<h3>Heading 3</h3>' +
      '</body></html>';

    const buffer = await renderer.render(html);
    expect(buffer.length).toBeGreaterThan(1000);
  });

  // -------------------------------------------------------------------------
  // render() — com listas
  // -------------------------------------------------------------------------

  it('deve converter listas HTML', async () => {
    const html = '<html><body>' +
      '<ul><li>Item A</li><li>Item B</li></ul>' +
      '<ol><li>Item 1</li><li>Item 2</li></ol>' +
      '</body></html>';

    const buffer = await renderer.render(html);
    expect(buffer.length).toBeGreaterThan(1000);
  });

  // -------------------------------------------------------------------------
  // render() — com tabela
  // -------------------------------------------------------------------------

  it('deve converter tabelas HTML', async () => {
    const html = '<html><body>' +
      '<table><thead><tr><th>Nome</th><th>Valor</th></tr></thead>' +
      '<tbody><tr><td>A</td><td>1</td></tr></tbody></table>' +
      '</body></html>';

    const buffer = await renderer.render(html);
    expect(buffer.length).toBeGreaterThan(1000);
  });

  // -------------------------------------------------------------------------
  // render() — com bloco de código
  // -------------------------------------------------------------------------

  it('deve converter blocos de código', async () => {
    const html = '<html><body>' +
      '<pre><code class="language-typescript">const x = 1;\nconsole.log(x);</code></pre>' +
      '</body></html>';

    const buffer = await renderer.render(html);
    expect(buffer.length).toBeGreaterThan(1000);
  });

  // -------------------------------------------------------------------------
  // render() — com formatação inline
  // -------------------------------------------------------------------------

  it('deve converter strong, em, code inline', async () => {
    const html = '<html><body>' +
      '<p>Texto com <strong>negrito</strong>, <em>itálico</em> e <code>código</code>.</p>' +
      '</body></html>';

    const buffer = await renderer.render(html);
    expect(buffer.length).toBeGreaterThan(1000);
  });

  // -------------------------------------------------------------------------
  // render() — HTML vazio
  // -------------------------------------------------------------------------

  it('deve lidar com HTML vazio', async () => {
    const buffer = await renderer.render('<html><body></body></html>');
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(500);
  });

  // -------------------------------------------------------------------------
  // renderToFile() — salva arquivo .docx
  // -------------------------------------------------------------------------

  it('deve salvar arquivo .docx no disco', async () => {
    const TMP_DIR = join(process.cwd(), 'tests', '.docx-tmp');
    if (!existsSync(TMP_DIR)) mkdirSync(TMP_DIR, { recursive: true });
    const outputPath = join(TMP_DIR, 'test-output.docx');

    const html = '<html><body><h1>Teste</h1><p>Conteúdo.</p></body></html>';
    const result = await renderer.renderToFile(html, outputPath);

    expect(result).toBe(outputPath);
    expect(existsSync(outputPath)).toBe(true);
    const stats = (await import('fs')).statSync(outputPath);
    expect(stats.size).toBeGreaterThan(1000);

    // Cleanup
    try { rmSync(TMP_DIR, { recursive: true, force: true }); } catch { /* ignore */ }
  });

  // -------------------------------------------------------------------------
  // Função de conveniência renderToDOCX
  // -------------------------------------------------------------------------

  it('função de conveniência renderToDOCX deve funcionar', async () => {
    const { renderToDOCX } = await import('../../src/renderers/docx-renderer.js');
    const buffer = await renderToDOCX('<html><body><p>Teste</p></body></html>');
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(500);
  });
});
