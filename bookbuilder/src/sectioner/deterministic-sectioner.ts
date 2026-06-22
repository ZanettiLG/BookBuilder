/**
 * Deterministic Sectioner — Regex-based fallback when LLM is unavailable.
 *
 * Porta as funções splitIntoHeadingSections() e classifySection() do
 * pipeline atual para produzir o mesmo schema ChapterAnalysis.
 *
 * Usado quando:
 * - Nenhum LLM configurado
 * - Chamada LLM falha
 * - Flag --no-llm
 */

import type { ChapterAnalysis, ComponentInstance } from './schema.js';
import type { SectionType } from '../types.js';

// ---------------------------------------------------------------------------
// Re-export splitIntoHeadingSections (movida do markdown-parser.ts)
// ---------------------------------------------------------------------------

export function splitIntoHeadingSections(markdown: string): Array<{ heading: string; content: string; level: number }> {
  const lines = markdown.split('\n');
  const sections: Array<{ heading: string; content: string; level: number }> = [];
  let currentHeading = '';
  let currentContent: string[] = [];
  let currentLevel = 0;
  let started = false;

  for (const line of lines) {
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

  if (started && currentContent.length > 0) {
    sections.push({
      heading: currentHeading,
      content: currentContent.join('\n').trim(),
      level: currentLevel,
    });
  }

  return sections;
}

// ---------------------------------------------------------------------------
// Classify section type from heading + content (regex-based)
// ---------------------------------------------------------------------------
// eslint-disable-next-line complexity -- TODO: refatorar na Sprint 2 (extrair regex patterns)
function classifySection(heading: string, content: string, isFirst: boolean): SectionType {
  // First section with certain heading patterns → cover
  if (isFirst) return 'cover';

  // Objectives — checklist patterns
  if (/objetivos?\s+(de\s+)?aprendizagem/i.test(heading)) return 'objectives';
  if (content.includes('- [ ]') || content.includes('- [x]') || content.includes('* [ ]') || content.includes('* [x]')) return 'objectives';

  // Mindmap — Mermaid mindmap blocks
  if (content.includes('```mermaid') && content.includes('mindmap')) return 'mindmap';

  // Mermaid diagrams (flowchart, sequence, class, etc.) — only if predominantly a diagram
  if (content.includes('```mermaid')) {
    // Remove mermaid code blocks to check remaining content
    const withoutMermaid = content.replace(/```mermaid[\s\S]*?```/g, '').trim();
    // If very little text remains, it's a standalone diagram; otherwise it's theory with embedded diagram
    if (withoutMermaid.length < 100) return 'diagram';
  }

  // Code blocks
  if (content.includes('```') && !content.includes('mermaid')) {
    const codeBlockCount = (content.match(/```/g) || []).length;
    if (codeBlockCount >= 2) {
      // Check if it's mostly code vs mostly text
      const codeLines = content.split('\n').filter(l => l.startsWith('```') || l.match(/^\s{0,4}(const|let|var|function|import|export|class|interface|type|#include|def |package |npm|yarn|pnpm|git |docker|curl)/));
      if (codeLines.length > 5) return 'code';
    }
  }

  // Tables
  if (content.includes('|---') || content.includes('| ---') || content.includes('+--')) return 'table';

  // Quick Check / Exercise
  if (/quick\s*check|exerc[ií]cio|checkpoint|pratique|hands.on/i.test(heading)) return 'exercise';

  // Callout / Tip / Warning
  if (/dica|aviso|aten[cç][aã]o|importante|nota|observa[cç][aã]o/i.test(heading)) return 'callout';
  if (content.trimStart().startsWith('> **') && content.length < 500) return 'callout';

  // Summary / Conclusion
  if (/resumo|conclus[aã]o|recapitula[cç][aã]o|encerramento|fechamento|pontos.chave/i.test(heading)) return 'summary';
  if (/em resumo|para concluir|recapitulando/i.test(content.slice(0, 200))) return 'summary';

  // Images
  if (content.includes('![') && content.includes('](')) return 'image';

  // Default: theory
  return 'theory';
}

// ---------------------------------------------------------------------------
// Map SectionType → Component name
// ---------------------------------------------------------------------------

function sectionTypeToComponent(type: SectionType): string {
  const mapping: Record<string, string> = {
    cover: 'Cover',
    objectives: 'ObjectivesChecklist',
    mindmap: 'MindMap',
    theory: 'TheoryText',
    'theory-full': 'TheoryText',
    code: 'CodeBlock',
    'code-full': 'CodeBlock',
    table: 'TableBlock',
    diagram: 'DiagramBlock',
    exercise: 'Exercise',
    callout: 'Callout',
    summary: 'Summary',
    image: 'Image',
    mixed: 'Mixed',
  };
  return mapping[type] ?? 'TheoryText';
}

// ---------------------------------------------------------------------------
// Estimate height heuristically (same as current Pipeline.estimateHeight)
// ---------------------------------------------------------------------------

function estimateHeight(content: string, type: SectionType): number {
  const charCount = content.length;

  switch (type) {
    case 'cover': return 257; // Full page
    case 'objectives': return Math.min(200, Math.max(60, charCount / 12));
    case 'mindmap': return 257; // Full page
    case 'diagram': return Math.min(257, Math.max(150, charCount / 15));
    case 'code': return Math.min(257, Math.max(80, charCount / 8));
    case 'table': return Math.min(200, Math.max(40, charCount / 10));
    case 'exercise': return Math.min(120, Math.max(25, charCount / 14));
    case 'callout': return Math.min(80, Math.max(15, charCount / 18));
    case 'summary': return Math.min(200, Math.max(50, charCount / 13));
    default: return Math.min(257, Math.max(40, charCount / 14)); // theory
  }
}

// ---------------------------------------------------------------------------
// Main entry point — produces ChapterAnalysis from raw markdown
// ---------------------------------------------------------------------------

export function analyzeChapter(markdown: string, chapterTitle: string): ChapterAnalysis {
  const rawSections = splitIntoHeadingSections(markdown);

  // eslint-disable-next-line complexity -- TODO: refatorar na Sprint 2 (extrair classificadores)
  const components: ComponentInstance[] = rawSections.map((s, i) => {
    const type = classifySection(s.heading, s.content, i === 0);
    const componentType = sectionTypeToComponent(type);
    const height = type === 'cover'
      ? 257
      : estimateHeight(s.content, type);

    // Determine props based on component type
    const props: Record<string, unknown> = { heading: s.heading };

    if (type === 'code') {
      const langMatch = s.content.match(/```(\w+)/);
      props.language = langMatch?.[1] ?? 'code';
    }

    if (type === 'callout') {
      if (/aviso|aten[cç][aã]o|warning/i.test(s.heading)) props.calloutType = 'warning';
      else if (/dica|tip/i.test(s.heading)) props.calloutType = 'tip';
      else if (/nota|note/i.test(s.heading)) props.calloutType = 'note';
      else props.calloutType = 'info';
    }

    if (type === 'mindmap' || type === 'diagram') {
      const mermaidMatch = s.content.match(/```mermaid\s*\n\s*(\w+)/);
      props.diagramType = mermaidMatch?.[1] ?? type;
    }

    // Para cover, extrair o H1 como heading
    if (type === 'cover') {
      const h1Match = s.content.match(/^#\s+(.+)/m);
      props.heading = h1Match?.[1] ?? chapterTitle;
      props.contentType = 'cover';
    }

    return {
      id: `comp-${String(i + 1).padStart(3, '0')}`,
      type: componentType,
      props,
      estimatedHeightMm: height,
      keepWithNext: false,
    };
  });

  return {
    chapterTitle,
    components,
  };
}
