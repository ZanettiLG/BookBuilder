import Handlebars from 'handlebars';
import { readFile } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEMPLATES_DIR = join(__dirname, 'default');

/** Available template names */
export type TemplateName = 'cover' | 'theory' | 'code';

/** Handlebars context for rendering a page */
export interface PageContext {
  chapterTitle: string;
  pageNumber: number;
  sectionTitle: string;
  content: string;  // HTML rendered from markdown
  type: string;
  theme: string;
}

/**
 * Registry for loading and caching HTML+CSS templates.
 * Templates are Handlebars files with companion CSS.
 */
export class TemplateRegistry {
  private cache: Map<string, HandlebarsTemplateDelegate<PageContext>> = new Map();
  private cssCache: Map<string, string> = new Map();

  /**
   * Load a template by name. Returns compiled Handlebars template.
   * Falls back to 'theory' template for unknown template names.
   */
  async getTemplate(name: TemplateName | string): Promise<HandlebarsTemplateDelegate<PageContext>> {
    const templateName = this.resolveTemplateName(name);

    if (this.cache.has(templateName)) {
      return this.cache.get(templateName)!;
    }

    const htmlPath = join(TEMPLATES_DIR, templateName, 'template.hbs');
    const source = await readFile(htmlPath, 'utf-8');
    const compiled = Handlebars.compile<PageContext>(source);
    this.cache.set(templateName, compiled);
    return compiled;
  }

  /**
   * Get the CSS for a specific template.
   * Falls back to 'theory' CSS for unknown template names.
   */
  async getCSS(name: string): Promise<string> {
    const templateName = this.resolveTemplateName(name);

    if (this.cssCache.has(templateName)) {
      return this.cssCache.get(templateName)!;
    }

    const cssPath = join(TEMPLATES_DIR, templateName, 'style.css');
    const css = await readFile(cssPath, 'utf-8');
    this.cssCache.set(templateName, css);
    return css;
  }

  /**
   * Resolve template name with fallback to 'theory'.
   * Only 'cover', 'theory', and 'code' have dedicated templates currently.
   */
  private resolveTemplateName(name: string): string {
    const knownTemplates = ['cover', 'theory', 'code'];
    if (knownTemplates.includes(name)) return name;

    // Map similar types to their parent template
    if (name.includes('code')) return 'code';
    if (name.includes('cover')) return 'cover';

    return 'theory'; // Default fallback
  }

  /**
   * Get the global theme CSS (variables, print rules).
   */
  async getThemeCSS(): Promise<string> {
    const [variablesPath, printPath] = [
      join(TEMPLATES_DIR, 'theme', 'variables.css'),
      join(TEMPLATES_DIR, 'theme', 'print.css'),
    ];

    const [variables, print] = await Promise.all([
      readFile(variablesPath, 'utf-8').catch(() => ''),
      readFile(printPath, 'utf-8').catch(() => ''),
    ]);

    return `${variables}\n${print}`;
  }
}
