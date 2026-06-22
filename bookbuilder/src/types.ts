/**
 * Core type definitions for BookBuilder.
 */

/** Supported section content types */
export type SectionType =
  | 'cover'
  | 'objectives'
  | 'mindmap'
  | 'theory'
  | 'theory-full'
  | 'code'
  | 'code-full'
  | 'table'
  | 'diagram'
  | 'exercise'
  | 'callout'
  | 'summary'
  | 'image'
  | 'mixed';

/** A section of content with its type, template, and metadata */
export interface Section {
  id: string;
  type: SectionType;
  template: string;
  estimatedHeightMm: number;
  splittable: boolean;
  keepWithNext: boolean;
  content: string; // Markdown content
  html?: string;   // Rendered HTML (filled by merger)
}

/** A page in the output document */
export interface Page {
  pageNumber: number;
  /** @deprecated Use `components` for the new component-based architecture */
  sections: Section[];
  /** Component instances assigned to this page (new architecture) */
  components: ComponentInstance[];
  totalEstimatedHeightMm: number;
}

/** A component definition — metadata about an available component */
export interface ComponentDefinition {
  name: string;
  description: string;
  /** Zod schema as JSON Schema for LLM consumption */
  propsSchema: Record<string, unknown>;
  /** Layout constraints */
  constraints: {
    fullPage: boolean;       // Ocupa a página inteira sozinho
    canSharePage: boolean;   // Pode compartilhar página com outros
    minHeightMm?: number;
    maxHeightMm?: number;
  };
}

/** A component instance — a component assigned to specific content by the LLM */
export interface ComponentInstance {
  id: string;
  type: string;             // matches ComponentDefinition.name
  props: Record<string, unknown>;
  estimatedHeightMm: number;
  keepWithNext?: boolean;
  contentMarkdown?: string; // raw markdown chunk (filled by pipeline, not LLM)
  contentHtml?: string;     // rendered HTML (filled later)
}

/** LLM analysis output for a full chapter */
export interface ChapterAnalysis {
  chapterTitle: string;
  components: ComponentInstance[];
}

/** Page dimensions in mm */
export interface PageDimensions {
  width: number;
  height: number;
  marginTop: number;
  marginBottom: number;
  marginLeft: number;
  marginRight: number;
}

/** Usable area within a page */
export interface UsableArea {
  width: number;
  height: number;
}

/** Metadata extracted from markdown frontmatter */
export interface BookMetadata {
  title?: string;
  author?: string;
  date?: string;
  tags?: string[];
  [key: string]: unknown;
}

/** Input source for templates */
export interface TemplateSource {
  type: 'local' | 'remote';
  path: string; // Local path or URL
}

/** LLM configuration */
export interface LLMConfig {
  provider: 'openai' | 'anthropic' | 'google' | 'ollama' | 'opencode';
  model: string;
  temperature: number;
  fallback?: {
    provider: 'ollama';
    model: string;
  };
}

/** Full bookbuilder configuration */
export interface BookBuilderConfig {
  templates: {
    sources: TemplateSource[];
    theme: string;
  };
  llm: LLMConfig;
  page: PageDimensions;
  pdf: {
    engine: 'pagedjs' | 'puppeteer';
    outline: boolean;
    outlineTags: string;
  };
  docx: {
    referenceDocx?: string;
  };
  output: {
    dir: string;
    filename: string;
  };
}

/** Result of the build pipeline */
export interface BuildResult {
  pdfPath?: string;
  docxPath?: string;
  pageCount: number;
  sectionCount: number;
  renderingTimeMs: number;
}
