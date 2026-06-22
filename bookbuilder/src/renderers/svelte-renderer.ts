/**
 * Svelte Renderer — Renderiza componentes Svelte via svelte/server.
 *
 * Depende do ComponentRegistry já inicializado com componentes compilados.
 * Cada componente recebe props e retorna { body, head } com HTML pronto.
 */

import { ComponentRegistry } from '../components/registry.js';
import type { ComponentInstance } from '../types.js';
import type { SvelteRenderResult, SvelteRenderProps } from '../components/types.js';

export class SvelteRenderer {
  private registry: ComponentRegistry;

  constructor(registry: ComponentRegistry) {
    this.registry = registry;
  }

  /**
   * Renderiza um único componente para HTML.
   */
  async renderComponent(instance: ComponentInstance): Promise<SvelteRenderResult> {
    const props: SvelteRenderProps = {
      ...instance.props,
      // Garantir que contentHtml existe (será preenchido antes da renderização)
      contentHtml: instance.contentHtml ?? '',
    };

    return this.registry.render(instance.type, props);
  }

  /**
   * Renderiza todos os componentes de uma página e retorna HTML combinado.
   * Inclui page header/footer globais e stacking vertical dos componentes.
   */
  async renderPage(
    page: { pageNumber: number; components: ComponentInstance[] },
    chapterTitle: string,
  ): Promise<string> {
    if (page.components.length === 0) return '';

    const firstComp = page.components[0];
    const isFullPage = this.isFullPageComponent(firstComp.type);

    if (isFullPage) {
      // Full-page component: render standalone (Cover, MindMap, DiagramBlock)
      const result = await this.renderComponent(firstComp);
      return `<div class="page" style="string-set: book-title '${this.escapeHtml(chapterTitle)}';">\n${result.body}\n</div>`;
    }

    // Multi-component page: header + stacked components + footer
    const componentHTMLs: string[] = [];

    for (let i = 0; i < page.components.length; i++) {
      const comp = page.components[i];
      const result = await this.renderComponent(comp);
      componentHTMLs.push(result.body);

      // Add divider between components (except after the last)
      if (i < page.components.length - 1) {
        componentHTMLs.push('<div class="component-divider"></div>');
      }
    }

    const typeLabel = page.components.map((c) => c.type).join(' + ');

    return `<div class="page" style="string-set: book-title '${this.escapeHtml(chapterTitle)}';">
  <header class="page-header">
    <span class="brand-mark" data-chapter="${this.escapeHtml(chapterTitle)}">${this.escapeHtml(chapterTitle)}</span>
    <span class="page-number-pill">${page.pageNumber}</span>
  </header>
  <div class="component-page-body">
    ${componentHTMLs.join('\n    ')}
  </div>
  <footer class="page-footer">
    <span class="footer-section">${this.escapeHtml(typeLabel)}</span>
    <span class="footer-toc">${this.escapeHtml(chapterTitle)}</span>
    <span class="footer-page">p. ${page.pageNumber}</span>
  </footer>
</div>`;
  }

  /**
   * Verifica se um componente ocupa página inteira.
   */
  private isFullPageComponent(type: string): boolean {
    const fullPageTypes = ['Cover', 'MindMap', 'DiagramBlock'];
    return fullPageTypes.includes(type);
  }

  /**
   * Escapa HTML entities básicas.
   */
  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
