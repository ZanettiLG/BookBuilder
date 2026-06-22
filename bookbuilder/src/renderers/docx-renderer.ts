/**
 * DOCX Renderer — Converte HTML completo para DOCX usando a biblioteca `docx`.
 *
 * Usa cheerio para parse do HTML mergeado e converte elementos HTML
 * (h1-h6, p, ul, ol, table, pre/code) para seus equivalentes no formato
 * Office Open XML (.docx).
 *
 * ADR-004: DOCX via biblioteca `docx` (npm) — controle total sobre estilos,
 * sections, headers/footers, TypeScript nativo.
 */

import * as cheerio from 'cheerio';
import type { Element } from 'domhandler';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  AlignmentType,
  BorderStyle,
  WidthType,
  TableLayoutType,
  ShadingType,
} from 'docx';
import { writeFile } from 'fs/promises';

// ===========================================================================
// Constantes de estilo editorial
// ===========================================================================

const BODY_FONT = 'Georgia';
const CODE_FONT = 'Consolas';
const BODY_SIZE = 22; // half-points (~11pt)
const CODE_SIZE = 18;  // half-points (~9pt)

/** Mapeia níveis H1-H6 para HeadingLevel do docx */
function headingLevel(tag: string): (typeof HeadingLevel)[keyof typeof HeadingLevel] {
  const map: Record<string, (typeof HeadingLevel)[keyof typeof HeadingLevel]> = {
    h1: HeadingLevel.HEADING_1,
    h2: HeadingLevel.HEADING_2,
    h3: HeadingLevel.HEADING_3,
    h4: HeadingLevel.HEADING_4,
    h5: HeadingLevel.HEADING_5,
    h6: HeadingLevel.HEADING_6,
  };
  return map[tag] ?? HeadingLevel.HEADING_2;
}

// ===========================================================================
// DOCX Renderer
// ===========================================================================

export class DOCXRenderer {

  /**
   * Converte HTML completo para buffer DOCX.
   */
  async render(html: string): Promise<Buffer> {
    const $ = cheerio.load(html);
    const children = this.buildChildren($, $('body'));

    const doc = new Document({
      styles: {
        default: {
          document: {
            run: {
              font: BODY_FONT,
              size: BODY_SIZE,
            },
          },
        },
      },
      sections: [
        {
          properties: {
            page: {
              size: { width: 11906, height: 16838 }, // A4 em twips
              margin: { top: 1134, bottom: 1134, left: 850, right: 850 }, // ~20mm top/bottom, ~15mm sides
            },
          },
          children,
        },
      ],
    });

    return await Packer.toBuffer(doc);
  }

  /**
   * Renderiza HTML e salva em arquivo .docx.
   */
  async renderToFile(html: string, outputPath: string): Promise<string> {
    const buffer = await this.render(html);
    await writeFile(outputPath, buffer);
    return outputPath;
  }

  // =========================================================================
  // Build children from DOM (recursivo)
  // =========================================================================

  // eslint-disable-next-line max-lines-per-function
  private buildChildren($: cheerio.CheerioAPI, parent: cheerio.Cheerio<Element>): (Paragraph | Table)[] {
    const children: (Paragraph | Table)[] = [];

    // eslint-disable-next-line complexity
    parent.children().each((_, el) => {
      const tag = el.type === 'tag' ? (el as { name: string }).name.toLowerCase() : '';
      const $el = $(el);

      switch (tag) {
        case 'h1':
        case 'h2':
        case 'h3':
        case 'h4':
        case 'h5':
        case 'h6':
          children.push(this.buildHeading($el, tag));
          break;

        case 'p':
          children.push(this.buildParagraph($, $el));
          break;

        case 'ul':
        case 'ol':
          this.buildList($, $el, children);
          break;

        case 'table':
          children.push(this.buildTable($, $el));
          break;

        case 'pre':
          children.push(this.buildCodeBlock($, $el));
          break;

        case 'div':
          // Recurse into divs (avoid creating empty paragraphs)
          children.push(...this.buildChildren($, $el));
          break;

        case 'br':
          // Line break as empty paragraph
          children.push(
            new Paragraph({
              spacing: { before: 0, after: 0 },
              children: [new TextRun({ text: '' })],
            }),
          );
          break;

        default: {
          // Treat unknown as inline text
          const text = $el.text().trim();
          if (text) {
            children.push(
              new Paragraph({
                spacing: { before: 40, after: 40 },
                children: [new TextRun({ text, font: BODY_FONT, size: BODY_SIZE })],
              }),
            );
          }
          break;
        }
      }
    });

    return children;
  }

  // =========================================================================
  // Headings
  // =========================================================================

  private buildHeading($el: cheerio.Cheerio<Element>, tag: string): Paragraph {
    const text = $el.text().trim();
    return new Paragraph({
      heading: headingLevel(tag),
      spacing: { before: 240, after: 120 },
      children: [
        new TextRun({
          text,
          font: BODY_FONT,
          bold: tag === 'h1' || tag === 'h2',
          size: tag === 'h1' ? 36 : tag === 'h2' ? 28 : 24,
          color: tag === 'h1' || tag === 'h2' ? '1a1a2e' : '2d3436',
        }),
      ],
    });
  }

  // =========================================================================
  // Paragraphs
  // =========================================================================

  private buildParagraph($: cheerio.CheerioAPI, $el: cheerio.Cheerio<Element>): Paragraph {
    const runs = this.buildInlineRuns($, $el);
    return new Paragraph({
      spacing: { before: 40, after: 40 },
      alignment: AlignmentType.JUSTIFIED,
      children: runs,
    });
  }

  /**
   * Constrói TextRuns a partir de conteúdo inline (strong, em, code, a, text).
   */
   
  private buildInlineRuns($: cheerio.CheerioAPI, $el: cheerio.Cheerio<Element>): TextRun[] {
    const runs: TextRun[] = [];

    // eslint-disable-next-line complexity
    $el.contents().each((_, node) => {
      if (node.type === 'text') {
        const text = (node as unknown as { data: string }).data;
        if (text.trim() || text === ' ') {
          runs.push(new TextRun({ text, font: BODY_FONT, size: BODY_SIZE }));
        }
      } else if (node.type === 'tag') {
        const el = node as unknown as { name: string; children: Node[] };
        const tag = el.name.toLowerCase();
        const innerText = $(el as unknown as Element).text() || '';
            

        switch (tag) {
          case 'strong':
          case 'b':
            runs.push(new TextRun({ text: innerText, bold: true, font: BODY_FONT, size: BODY_SIZE }));
            break;
          case 'em':
          case 'i':
            runs.push(new TextRun({ text: innerText, italics: true, font: BODY_FONT, size: BODY_SIZE }));
            break;
          case 'code':
            runs.push(new TextRun({ text: innerText, font: CODE_FONT, size: CODE_SIZE }));
            break;
          case 'a':
            runs.push(new TextRun({ text: innerText, font: BODY_FONT, size: BODY_SIZE, color: '2980b9' }));
            break;
          default:
            if (innerText.trim()) {
              runs.push(new TextRun({ text: innerText, font: BODY_FONT, size: BODY_SIZE }));
            }
        }
      }
    });

    // Fallback: se não encontrou runs, usa o texto direto
    if (runs.length === 0) {
      const text = $el.text().trim();
      if (text) {
        runs.push(new TextRun({ text, font: BODY_FONT, size: BODY_SIZE }));
      }
    }

    return runs;
  }

  // =========================================================================
  // Lists
  // =========================================================================

  private buildList($: cheerio.CheerioAPI, $list: cheerio.Cheerio<Element>, children: (Paragraph | Table)[]): void {
    $list.children('li').each((i, li) => {
      const text = $(li).text().trim();
      const isOrdered = $list.get(0)?.name === 'ol';
      const prefix = isOrdered ? `${i + 1}. ` : '• ';

      children.push(
        new Paragraph({
          spacing: { before: 20, after: 20 },
          indent: { left: 480 },
          children: [
            new TextRun({
              text: prefix + text,
              font: BODY_FONT,
              size: BODY_SIZE,
            }),
          ],
        }),
      );
    });
  }

  // =========================================================================
  // Tables
  // =========================================================================

  private buildTable($: cheerio.CheerioAPI, $table: cheerio.Cheerio<Element>): Table {
    const rows: TableRow[] = [];

    $table.children('thead, tbody, tr').each((_, rowEl) => {
      const tag = (rowEl as { name?: string }).name?.toLowerCase() ?? '';

      if (tag === 'thead' || tag === 'tbody') {
        $(rowEl).children('tr').each((__, tr) => {
          rows.push(this.buildTableRow($, $(tr), tag === 'thead'));
        });
      } else if (tag === 'tr') {
        rows.push(this.buildTableRow($, $(rowEl), false));
      }
    });

    // Fallback: busca direta por <tr>
    if (rows.length === 0) {
      $table.find('tr').each((_, tr) => {
        const isHeader = $(tr).parent().is('thead');
        rows.push(this.buildTableRow($, $(tr), isHeader));
      });
    }

    return new Table({
      rows,
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
    });
  }

  private buildTableRow($: cheerio.CheerioAPI, $tr: cheerio.Cheerio<Element>, isHeader: boolean): TableRow {
    const cells: TableCell[] = [];

    $tr.children('th, td').each((_, cell) => {
      const text = $(cell).text().trim();
      const isTH = (cell as { name?: string }).name?.toLowerCase() === 'th';

      cells.push(
        new TableCell({
          children: [
            new Paragraph({
              alignment: AlignmentType.LEFT,
              children: [
                new TextRun({
                  text,
                  font: BODY_FONT,
                  size: BODY_SIZE,
                  bold: isHeader || isTH,
                }),
              ],
            }),
          ],
          shading: isHeader || isTH
            ? { type: ShadingType.SOLID, color: 'e8e8e8', fill: 'e8e8e8' }
            : undefined,
          borders: {
            top: { style: BorderStyle.SINGLE, size: 1, color: 'cccccc' },
            bottom: { style: BorderStyle.SINGLE, size: 1, color: 'cccccc' },
            left: { style: BorderStyle.SINGLE, size: 1, color: 'cccccc' },
            right: { style: BorderStyle.SINGLE, size: 1, color: 'cccccc' },
          },
        }),
      );
    });

    return new TableRow({ children: cells, tableHeader: isHeader });
  }

  // =========================================================================
  // Code Blocks
  // =========================================================================

  private buildCodeBlock($: cheerio.CheerioAPI, $pre: cheerio.Cheerio<Element>): Paragraph {
    // Extrai o texto do code block, preservando whitespace
    const $code = $pre.find('code');
    const language = $code.attr('class')?.replace('language-', '') ?? '';
    const codeText = $code.text();

    const lines = codeText.split('\n');

    return new Paragraph({
      spacing: { before: 120, after: 120 },
      indent: { left: 240 },
      shading: { type: ShadingType.SOLID, color: 'f5f5f5', fill: 'f5f5f5' },
      children: [
        ...(language
          ? [new TextRun({ text: `${language}\n`, font: CODE_FONT, size: 16, bold: true, color: '7f8c8d' })]
          : []),
        ...lines.map(
          (line, i) =>
            new TextRun({
              text: line + (i < lines.length - 1 ? '\n' : ''),
              font: CODE_FONT,
              size: CODE_SIZE,
              color: '2d3436',
            }),
        ),
      ],
    });
  }
}

/**
 * Função de conveniência: renderiza HTML para buffer DOCX.
 */
export async function renderToDOCX(html: string): Promise<Buffer> {
  const renderer = new DOCXRenderer();
  return renderer.render(html);
}