import MarkdownIt from 'markdown-it';

export interface MarkdownAST {
  frontmatter: Record<string, unknown>;
  html: string;
}

/**
 * Parse markdown text into AST and generate HTML.
 * Uses markdown-it with CommonMark + GFM tables + strikethrough.
 */
export class MarkdownParser {
  private md: MarkdownIt;

  constructor() {
    this.md = new MarkdownIt({
      html: true,
      linkify: true,
      typographer: true,
      breaks: false,
    });
  }

  /**
   * Parse a markdown string, extracting frontmatter and generating HTML.
   */
  parse(markdown: string): MarkdownAST {
    const frontmatter = this.extractFrontmatter(markdown);
    const html = this.md.render(markdown);
    return { frontmatter, html };
  }

  /**
   * Extract YAML frontmatter from markdown.
   */
  private extractFrontmatter(markdown: string): Record<string, unknown> {
    const match = markdown.match(/^---\n([\s\S]*?)\n---/);
    if (!match) return {};

    const yaml = match[1];
    const result: Record<string, unknown> = {};

    for (const line of yaml.split('\n')) {
      const colonIndex = line.indexOf(':');
      if (colonIndex === -1) continue;
      const key = line.slice(0, colonIndex).trim();
      const value = line.slice(colonIndex + 1).trim();

      // Parse arrays: [a, b, c]
      if (value.startsWith('[') && value.endsWith(']')) {
        result[key] = value
          .slice(1, -1)
          .split(',')
          .map((s) => s.trim().replace(/^["']|["']$/g, ''));
      } else {
        result[key] = value.replace(/^["']|["']$/g, '');
      }
    }

    return result;
  }
}

/**
 * Split markdown content into logical sections based on H2 headings ONLY.
 * 
 * REGRA CRÍTICA: Apenas H2 (##) cria nova seção. H3+ permanece como
 * subheading dentro do conteúdo da seção pai, preservando a hierarquia
 * original do documento.
 * 
 * Conteúdo antes do primeiro H2 (H1, frontmatter) é ignorado — o H1 
 * já é extraído como chapterTitle pelo parser de frontmatter.
 */
export function splitIntoHeadingSections(markdown: string): Array<{ heading: string; content: string; level: number }> {
  const lines = markdown.split('\n');
  const sections: Array<{ heading: string; content: string; level: number }> = [];
  let currentHeading = '';
  let currentContent: string[] = [];
  let currentLevel = 0;
  let started = false;

  for (const line of lines) {
    // Only H2 (##) creates a new section boundary
    const h2Match = line.match(/^##\s+(.+)/);
    if (h2Match) {
      if (started && currentContent.length > 0) {
        sections.push({
          heading: currentHeading,
          content: currentContent.join('\n').trim(),
          level: currentLevel,
        });
      }
      currentHeading = h2Match[1];
      currentLevel = 2;
      currentContent = [];
      started = true;
    } else if (started) {
      currentContent.push(line);
    }
  }

  // Push last section
  if (started && currentContent.length > 0) {
    sections.push({
      heading: currentHeading,
      content: currentContent.join('\n').trim(),
      level: currentLevel,
    });
  }

  return sections;
}
