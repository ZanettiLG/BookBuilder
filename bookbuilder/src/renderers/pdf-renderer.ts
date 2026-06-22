import { existsSync } from 'fs';
import { join } from 'path';

/**
 * PDF Renderer using Paged.js + Puppeteer.
 *
 * Takes a complete HTML document and renders it to PDF using
 * Paged.js for CSS Paged Media polyfill and Puppeteer for
 * headless Chrome rendering.
 *
 * For now, uses Puppeteer's built-in page.pdf() as a fallback
 * that still supports @page rules natively in Chromium.
 */
export class PDFRenderer {
  /**
   * Find a Chromium-based browser on the system.
   * Checks common install locations for Chrome, Edge, and Chromium.
   */
  private findSystemBrowser(): string | null {
    const candidates = [
      // Windows - Chrome
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
      // Windows - Edge
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
      // macOS
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      // Linux
      '/usr/bin/google-chrome',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/snap/bin/chromium',
    ];

    for (const candidate of candidates) {
      if (existsSync(candidate)) {
        console.warn(` 🔍 Browser encontrado: ${candidate}`);
        return candidate;
      }
    }

    return null;
  }

  /**
   * Render HTML string to PDF file.
   *
   * Uses Puppeteer's page.pdf() which respects CSS @page rules
   * (size, margins, running headers via content()). For full
   * Paged.js polyfill (running elements, floats, footnotes),
   * we would use pagedjs-cli or import pagedjs directly.
   */
  async render(html: string, outputPath: string): Promise<void> {
    // Dynamic import to avoid requiring puppeteer at module load
    const puppeteer = await import('puppeteer');

    // Find system browser (Chrome or Edge)
    const executablePath = this.findSystemBrowser();

    const browser = await puppeteer.default.launch({
      headless: true,
      executablePath: executablePath || undefined,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    try {
      const page = await browser.newPage();

      // Load HTML content
      await page.setContent(html, {
        waitUntil: 'load',
        timeout: 30000,
      });

      // Generate PDF with outline/bookmarks from heading structure (RF-12)
      // Chromium natively supports @page rules for size and margins.
      // tagged: true enables PDF/UA structure with automatic bookmarks from H1-H6.
      await page.pdf({
        path: outputPath,
        format: 'A4',
        printBackground: true,
        displayHeaderFooter: false,
        preferCSSPageSize: true,
        tagged: true,
        outline: true,
        margin: {
          top: '0mm',
          bottom: '0mm',
          left: '0mm',
          right: '0mm',
        },
        timeout: 60000,
      });

      console.warn(` PDF gerado: ${outputPath}`);
    } finally {
      await browser.close();
    }
  }

  /**
   * Render a page plan directly (calls merge internally).
   */
      /* eslint-disable @typescript-eslint/no-explicit-any */
  private async renderMermaidInBrowser(page: any): Promise<void> {
    const hasMermaid = await page.evaluate(() => {
      const blocks = document.querySelectorAll('pre code.language-mermaid');
      return blocks.length > 0;
    });

    if (!hasMermaid) return;

    console.warn('  ?? Renderizando diagramas Mermaid...');

    // Injeta mermaid.js via CDN
    await page.addScriptTag({
      url: 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js',
    });

    // Inicializa e renderiza
    await page.evaluate(() => {
      (window as any).mermaid.initialize({
        startOnLoad: false,
        theme: 'default',
        securityLevel: 'loose',
      });
      (window as any).mermaid.run();
    });

    // Aguarda renderiza��o completar
    await page.waitForFunction(() => {
      const pending = document.querySelectorAll('pre code.language-mermaid');
      return pending.length === 0;
    }, { timeout: 15000 }).catch(() => {
      console.warn('  ? Timeout aguardando mermaid render');
    });

    console.warn('  ? Diagramas Mermaid renderizados');
  }

  async renderPages(
    allPagesHTML: string,
    outputDir: string,
    filename: string,
  ): Promise<string> {
    const pdfPath = join(outputDir, `${filename}.pdf`);
    await this.render(allPagesHTML, pdfPath);
    return pdfPath;
  }
}
