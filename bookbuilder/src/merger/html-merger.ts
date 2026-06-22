import { writeFile, readFile } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { Page, Section } from '../types.js';
import { TemplateRegistry } from '../templates/registry.js';
import { SvelteRenderer } from '../renderers/svelte-renderer.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * HTML Merger — Combines templates/components with rendered markdown content.
 *
 * Supports two paths:
 * - NEW: Svelte component-based rendering via SvelteRenderer
 * - LEGACY: Handlebars template-based rendering via TemplateRegistry
 *
 * Auto-detects which path to use based on whether pages have `components`.
 */
export class HTMLMerger {
  private legacyRegistry: TemplateRegistry;
  private svelteRenderer: SvelteRenderer | null = null;

  constructor(svelteRenderer?: SvelteRenderer) {
    this.legacyRegistry = new TemplateRegistry();
    this.svelteRenderer = svelteRenderer ?? null;
  }

  async merge(pages: Page[], context: { chapterTitle: string }): Promise<string> {
    const hasComponents = pages.some((p) => p.components && p.components.length > 0);
    if (hasComponents && this.svelteRenderer) {
      return this.mergeComponents(pages, context);
    }
    return this.mergeLegacy(pages, context);
  }

  // =========================================================================
  // NEW: Component-based (Svelte SSR)
  // =========================================================================

  private async mergeComponents(pages: Page[], context: { chapterTitle: string }): Promise<string> {
    const themeCSS = await this.loadThemeCSS();

    const pageHTMLs: string[] = [];
    for (const page of pages) {
      const comps = page.components ?? [];
      const pageHTML = await this.svelteRenderer!.renderPage(
        { pageNumber: page.pageNumber, components: comps },
        context.chapterTitle,
      );
      pageHTMLs.push(pageHTML);
    }

    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <style>
${themeCSS}
  </style>
  <title>${context.chapterTitle}</title>
</head>
<body>
${pageHTMLs.join('\n')}
</body>
</html>`;
  }

  private async loadThemeCSS(): Promise<string> {
    const themeDir = join(__dirname, '..', 'components', 'theme');
    const files = ['variables.css', 'print.css', 'page-layout.css'];
    const cssParts: string[] = [];
    for (const file of files) {
      try {
        cssParts.push(await readFile(join(themeDir, file), 'utf-8'));
      } catch { /* skip missing */ }
    }
    return cssParts.join('\n\n');
  }

  // =========================================================================
  // LEGACY: Handlebars-based (preserved for --no-llm backward compat)
  // =========================================================================

  private async mergeLegacy(pages: Page[], context: { chapterTitle: string }): Promise<string> {
    const cssSet = new Set<string>();
    cssSet.add(await this.legacyRegistry.getThemeCSS());

    const usedTemplates = new Set<string>();
    for (const page of pages) {
      for (const section of page.sections ?? []) {
        if (!usedTemplates.has(section.template)) {
          usedTemplates.add(section.template);
          cssSet.add(await this.legacyRegistry.getCSS(section.template));
        }
      }
    }

    const pageHTMLs: string[] = [];
    for (const page of pages) {
      pageHTMLs.push(await this.renderLegacyPage(page, context));
    }

    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <style>
${Array.from(cssSet).join('\n\n')}
  </style>
  <title>${context.chapterTitle}</title>
</head>
<body>
${pageHTMLs.join('\n')}
</body>
</html>`;
  }

  private async renderLegacyPage(page: Page, context: { chapterTitle: string }): Promise<string> {
    if (!page.sections || page.sections.length === 0) return '';
    const firstSection = page.sections[0];

    let layoutTemplate: string;
    if (firstSection.template === 'cover') layoutTemplate = 'cover';
    else if (firstSection.template.startsWith('code')) layoutTemplate = 'code';
    else layoutTemplate = 'theory';

    if (layoutTemplate === 'cover') {
      return this.renderLegacySection(firstSection, page.pageNumber, context, layoutTemplate);
    }

    const sectionHTMLs = page.sections.map((s) => this.renderSectionBlock(s));
    const combinedContent = sectionHTMLs.join('\n');
    const template = await this.legacyRegistry.getTemplate(layoutTemplate);

    const bodyHTML = template({
      chapterTitle: context.chapterTitle,
      pageNumber: page.pageNumber,
      sectionTitle: this.extractSectionTitle(firstSection),
      content: combinedContent,
      type: firstSection.type,
      theme: 'modern',
    });

    return `<div class="page ${this.getLayoutClass(layoutTemplate)}">\n${bodyHTML}\n</div>`;
  }

  private async renderLegacySection(
    section: Section, pageNumber: number,
    context: { chapterTitle: string }, layoutTemplate: string,
  ): Promise<string> {
    const template = await this.legacyRegistry.getTemplate(layoutTemplate);
    const bodyHTML = template({
      chapterTitle: context.chapterTitle,
      pageNumber,
      sectionTitle: this.extractSectionTitle(section),
      content: section.html || '',
      type: section.type,
      theme: 'modern',
    });
    return `<div class="page ${this.getLayoutClass(layoutTemplate)}">\n${bodyHTML}\n</div>`;
  }

  private renderSectionBlock(section: Section): string {
    return `<div class="section-block section-${section.type}">\n${section.html || ''}\n</div>`;
  }

  private getLayoutClass(templateName: string): string {
    switch (templateName) {
      case 'cover': return 'cover-layout';
      case 'code': return 'code-layout';
      default: return 'theory-layout';
    }
  }

  private extractSectionTitle(section: Section): string {
    const match = section.content.match(/^##?\s+(.+)/m);
    return match ? match[1].trim() : section.type;
  }

  async saveHTML(html: string, outputDir: string, filename: string): Promise<string> {
    const filepath = join(outputDir, `${filename}.html`);
    await writeFile(filepath, html, 'utf-8');
    return filepath;
  }
}
