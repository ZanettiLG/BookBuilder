/**
 * Zod schemas for LLM structured output.
 * 
 * Define o contrato entre o LLM e o resto da pipeline.
 * Usa Zod com .describe() para orientar o LLM sobre cada campo.
 */

import { z } from 'zod';

/** Schema para as props de um componente (genérico, validado pelo componente em runtime) */
const componentPropsSchema = z.object({
  heading: z.string().optional().describe('Section heading (H2 title)'),
  contentHtml: z.string().optional().describe('Rendered HTML content for this section'),
  contentType: z.string().optional().describe('Content type label for cover pages'),
  language: z.string().optional().describe('Programming language for code blocks'),
  calloutType: z.enum(['info', 'tip', 'warning', 'note']).optional().describe('Callout severity type'),
  diagramType: z.string().optional().describe('Mermaid diagram type (mindmap, flowchart, sequence, etc.)'),
}).passthrough().describe('Component-specific props. Include heading and any type-specific fields.');

/** Schema para uma instância de componente atribuída pelo LLM */
export const componentInstanceSchema = z.object({
  id: z.string().describe('Unique identifier, e.g. "comp-001"'),
  type: z.string().describe(
    'Component name: Cover | TheoryText | CodeBlock | ObjectivesChecklist | MindMap | Callout | Exercise | TableBlock | DiagramBlock | Summary'
  ),
  props: componentPropsSchema,
  estimatedHeightMm: z.number().min(10).max(257).describe(
    'Estimated height in mm on A4 page (usable area is 257mm). Be conservative — it is better to overestimate than to cause overflow.'
  ),
  keepWithNext: z.boolean().optional().describe(
    'If true, this component MUST stay on the same page as the next one. Use for small components that are contextually tied to what follows.'
  ),
});

/** Schema para a análise completa de um capítulo */
export const chapterAnalysisSchema = z.object({
  chapterTitle: z.string().describe('Chapter title extracted from the first H1'),
  components: z.array(componentInstanceSchema).describe(
    'Array of component assignments in EXACT document order. NEVER reorder — preserve the original markdown sequence.'
  ),
});

/** TypeScript type inferred from the Zod schema */
export type ChapterAnalysis = z.infer<typeof chapterAnalysisSchema>;
export type ComponentInstance = z.infer<typeof componentInstanceSchema>;
