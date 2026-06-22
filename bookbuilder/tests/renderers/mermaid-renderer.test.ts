import { describe, it, expect } from 'vitest';
import { MermaidRenderer, renderMermaidBlocks } from '../../src/renderers/mermaid-renderer.js';

describe('MermaidRenderer', () => {
  let renderer: MermaidRenderer;

  beforeEach(() => {
    renderer = new MermaidRenderer();
  });

  it('deve substituir bloco mermaid por SVG', async () => {
    const html = `<html><body>
<pre><code class="language-mermaid">graph TD
  A --> B
  B --> C</code></pre>
</body></html>`;

    const result = await renderer.renderHTML(html);

    // Deve conter um SVG renderizado
    expect(result).toContain('<svg');
    // Deve estar envolvido em div.mermaid-diagram
    expect(result).toContain('<div class="mermaid-diagram">');
    // O bloco original <pre><code> não deve estar presente
    expect(result).not.toContain('<pre><code class="language-mermaid">');
  });

  it('deve renderizar mindmap sem erros', async () => {
    const html = `<pre><code class="language-mermaid">mindmap
  root((Teste))
    A
      B
      C
    D</code></pre>`;

    const result = await renderer.renderHTML(html);

    expect(result).toContain('<svg');
    expect(result).not.toContain('<pre><code class="language-mermaid">');
  });

  it('deve renderizar flowchart sem erros', async () => {
    const html = `<pre><code class="language-mermaid">flowchart LR
  A[Início] --> B{Fim?}
  B -->|Sim| C[OK]</code></pre>`;

    const result = await renderer.renderHTML(html);

    expect(result).toContain('<svg');
  });

  it('deve manter HTML intacto quando não há blocos mermaid', async () => {
    const html = `<html><body>
<h1>Título</h1>
<p>Parágrafo normal.</p>
<pre><code class="language-typescript">const x = 1;</code></pre>
</body></html>`;

    const result = await renderer.renderHTML(html);

    // Deve ser idêntico (sem alterações)
    expect(result).toContain('<h1>Título</h1>');
    expect(result).toContain('<pre><code class="language-typescript">');
    expect(result).not.toContain('<svg');
  });

  it('deve decodificar entidades HTML no código mermaid', async () => {
    const html = `<pre><code class="language-mermaid">graph TD
  A[&quot;Ol&amp; World&quot;] --&gt; B</code></pre>`;

    const result = await renderer.renderHTML(html);

    // Deve renderizar sem erro (não deve conter o bloco original)
    expect(result).not.toContain('<pre><code class="language-mermaid">');
    expect(result).toContain('<svg');
  });

  it('deve gerar placeholder quando mermaid falha', async () => {
    // Código mermaid inválido
    const html = `<pre><code class="language-mermaid">invalid syntax !@#$</code></pre>`;

    const result = await renderer.renderHTML(html);

    // Deve conter o placeholder de erro
    expect(result).toContain('Erro ao renderizar diagrama Mermaid');
    expect(result).toContain('<svg');
  });

  it('deve processar múltiplos blocos mermaid', async () => {
    const html = `<body>
<pre><code class="language-mermaid">graph TD
  A --> B</code></pre>
<p>Texto entre diagramas</p>
<pre><code class="language-mermaid">flowchart LR
  X --> Y</code></pre>
</body>`;

    const result = await renderer.renderHTML(html);

    // Dois diagramas renderizados
    const svgCount = (result.match(/<svg/g) || []).length;
    expect(svgCount).toBe(2);
    // Texto entre diagramas preservado
    expect(result).toContain('Texto entre diagramas');
  });

  it('deve lidar com HTML vazio', async () => {
    const result = await renderer.renderHTML('');

    expect(result).toBe('');
  });

  it('deve lidar com bloco mermaid vazio', async () => {
    const html = `<pre><code class="language-mermaid"></code></pre>`;

    const result = await renderer.renderHTML(html);

    // Bloco vazio deve ser mantido como estava (não quebra)
    expect(result).toBeDefined();
  });

  it('função conveniência renderMermaidBlocks deve funcionar', async () => {
    const html = `<pre><code class="language-mermaid">graph TD
  A --> B</code></pre>`;

    const result = await renderMermaidBlocks(html);

    expect(result).toContain('<svg');
    expect(result).not.toContain('<pre><code class="language-mermaid">');
  });
});
