/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Mermaid Renderer — Converte blocos ```mermaid em SVG para inclusão no PDF.
 *
 * Usa a biblioteca `mermaid` (npm) + `jsdom` para fornecer o ambiente DOM
 * necessário ao mermaid no Node.js, sem Puppeteer ou subprocessos.
 */

import { JSDOM } from 'jsdom';

let jsdomInstance: JSDOM | null = null;
let mermaidLib: any = null;

function getJSDOM(): JSDOM {
  if (!jsdomInstance) {
    jsdomInstance = new JSDOM(
      '<!DOCTYPE html><html><body><div id="mermaid-container"></div></body></html>',
      { url: 'http://localhost', pretendToBeVisual: true },
    );
  }
  // Polyfill CSSStyleSheet para mermaid (requerido pelo mermaid v11+)
  if (!(globalThis as any).CSSStyleSheet) {
    (globalThis as any).CSSStyleSheet = class {
      replaceSync() {}
    };
  }
  return jsdomInstance;
}

async function getMermaid() {
  if (!mermaidLib) {
    const mod = await import('mermaid');
    mermaidLib = (mod as any).default || mod;
  }
  return mermaidLib;
}

export class MermaidRenderer {
  private initialized = false;

  private async ensureInitialized(): Promise<void> {
    if (this.initialized) return;

    const mermaid = await getMermaid();
    mermaid.initialize({
      startOnLoad: false,
      theme: 'default',
      securityLevel: 'loose',
      fontFamily: 'Georgia, serif',
    });

    this.initialized = true;
  }

  private async renderSingle(id: string, code: string): Promise<string> { const dom = getJSDOM(); const mermaid = await getMermaid(); const saveDoc = (globalThis as any).document; const saveWin = (globalThis as any).window; try { (globalThis as any).document = dom.window.document; (globalThis as any).window = dom.window; const { svg } = await mermaid.render(id, code); return svg; } finally { (globalThis as any).document = saveDoc; (globalThis as any).window = saveWin; } }

  async renderHTML(html: string): Promise<string> {
    await this.ensureInitialized();

    const mermaidBlockRegex = /<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/gi;
    const replacements: Array<{ original: string; svg: string }> = [];

    let match: RegExpExecArray | null;
    while ((match = mermaidBlockRegex.exec(html)) !== null) {
      const originalBlock = match[0];
      const mermaidCode = this.decodeHTMLEntities(match[1].trim());
      if (!mermaidCode) continue;

      try {
        const svg = await this.renderSingle(
          `mermaid-${replacements.length}-${Date.now()}`,
          mermaidCode,
        );
        replacements.push({ original: originalBlock, svg });
      } catch (err) {
        console.warn(`⚠ Mermaid render falhou: ${(err as Error).message}`);
        replacements.push({
          original: originalBlock,
          svg: this.createErrorPlaceholder(mermaidCode, (err as Error).message, replacements.length),
        });
      }
    }

    let result = html;
    for (const { original, svg } of replacements) {
      result = result.replace(original, `<div class="mermaid-diagram">\n${svg}\n</div>`);
    }

    return result;
  }

  private decodeHTMLEntities(text: string): string {
    return text
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
  }

  private createErrorPlaceholder(code: string, error: string, _index: number): string {
    const escapedCode = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="120" viewBox="0 0 600 120">
  <rect width="600" height="120" fill="#fef2f2" rx="8" />
  <text x="20" y="35" font-family="monospace" font-size="12" fill="#dc2626">⚠ Erro ao renderizar diagrama Mermaid:</text>
  <text x="20" y="55" font-family="monospace" font-size="11" fill="#991b1b">${error.substring(0, 80)}</text>
  <text x="20" y="85" font-family="monospace" font-size="10" fill="#6b7280">Código: ${escapedCode.substring(0, 80)}</text>
  <text x="20" y="105" font-family="monospace" font-size="9" fill="#9ca3af">Diagrama original mantido no código-fonte markdown.</text>
</svg>`;
  }
}

export async function renderMermaidBlocks(html: string): Promise<string> {
  const renderer = new MermaidRenderer();
  return renderer.renderHTML(html);
}
