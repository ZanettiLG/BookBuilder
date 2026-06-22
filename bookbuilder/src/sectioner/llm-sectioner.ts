/**
 * LLM Sectioner — Usa AI SDK v6 para analisar capítulos e atribuir componentes.
 *
 * Fluxo:
 * 1. Constrói system prompt com descrições de todos os componentes
 * 2. Chama generateText({ model, output: Output.array({ element: componentInstanceSchema }) })
 * 3. Retorna ChapterAnalysis tipado e validado
 *
 * GAP 2 resolvido: usa generateText + Output.array(), não generateObject().
 *
 * O model é injetado como LanguageModelV1 instance — compatível com qualquer
 * provider (OpenCode, OpenAI, Anthropic, etc).
 */

import { generateText, Output, type LanguageModel } from 'ai';
import { componentInstanceSchema, type ChapterAnalysis } from './schema.js';
import type { ComponentDefinition } from '../types.js';

export interface LLMSectionerConfig {
  /** AI SDK LanguageModel instance (provider-agnostic) */
  model: LanguageModel;
  /** Temperature for LLM calls (0.1-0.3 recommended for consistency) */
  temperature?: number;
  /** Maximum tokens for the response */
  maxOutputTokens?: number;
}

export class LLMSectioner {
  private config: LLMSectionerConfig;
  private systemPromptCache: string | null = null;

  constructor(config: LLMSectionerConfig) {
    this.config = {
      temperature: 0.2,
      maxOutputTokens: 16000,
      ...config,
    };
  }

  /**
   * Analisa um capítulo markdown e retorna a estrutura de componentes.
   */
  async analyze(
    markdown: string,
    chapterTitle: string,
    definitions: ComponentDefinition[],
  ): Promise<ChapterAnalysis> {
    const systemPrompt = this.buildSystemPrompt(definitions);

    const { output } = await generateText({
      model: this.config.model,
      system: systemPrompt,
      prompt: this.buildUserPrompt(markdown, chapterTitle),
      temperature: this.config.temperature,
      maxOutputTokens: this.config.maxOutputTokens,
      output: Output.array({
        element: componentInstanceSchema,
        name: 'ChapterComponents',
        description: 'Array of component assignments for the chapter, in exact document order',
      }),
    });

    return {
      chapterTitle,
      components: output,
    };
  }

  /**
   * Constrói o system prompt descrevendo todos os componentes disponíveis
   * e as regras de layout para o LLM.
   */
  private buildSystemPrompt(definitions: ComponentDefinition[]): string {
    if (this.systemPromptCache) return this.systemPromptCache;

    const componentDescriptions = definitions.map((d) => {
      return `### ${d.name}
- **Descrição:** ${d.description}
- **Ocupa página inteira:** ${d.constraints.fullPage ? 'SIM — sempre começa uma nova página' : 'NÃO — pode compartilhar página'}
- **Altura mínima:** ${d.constraints.minHeightMm ?? 'N/A'}mm
- **Altura máxima:** ${d.constraints.maxHeightMm ?? 'N/A'}mm`;
    }).join('\n\n');

    this.systemPromptCache = `Você é um editor técnico e designer de livros especializado em sistemas de componentes para PDF.

Seu trabalho é analisar capítulos em Markdown e atribuir cada trecho a um componente visual adequado.

## Componentes Disponíveis

${componentDescriptions}

## Regras de Layout

- Página: A4 (210×297mm). Altura útil: 257mm (297mm - 20mm margem top - 20mm margem bottom).
- Componentes "página inteira" (Cover, MindMap, DiagramBlock) SEMPRE iniciam uma nova página.
- Componentes "compartilháveis" podem ser empilhados verticalmente na mesma página, desde que a soma de alturas ≤ 257mm.
- Seja conservador nas estimativas de altura — é melhor superestimar (causar página extra) do que subestimar (causar overflow).
- A ORDEM ORIGINAL DO DOCUMENTO NUNCA DEVE SER ALTERADA. Os componentes devem aparecer exatamente na mesma sequência do markdown.
- Use keepWithNext: true para componentes pequenos (Callout, Exercise) que são contextualmente ligados ao próximo.

## Estimativa de Altura (heurística)

- Texto teórico: ~14 caracteres por mm de altura (coluna de ~140mm largura)
- Código: ~8 caracteres por mm de altura (fonte mono menor)
- Tabelas: ~40mm por 5 linhas
- Use seu julgamento baseado na densidade do conteúdo.

Retorne um array de componentes na MESMA ordem do documento original.`;
    return this.systemPromptCache;
  }

  /**
   * Constrói o user prompt com o conteúdo do capítulo.
   */
  private buildUserPrompt(markdown: string, chapterTitle: string): string {
    return `Analise o seguinte capítulo Markdown e retorne um array de componentes.

**Título do Capítulo:** ${chapterTitle}

**Conteúdo Markdown:**
\`\`\`markdown
${markdown}
\`\`\`

Analise cada seção (delimitada por ##) e atribua o componente mais adequado.
Retorne os componentes em ordem, com estimativas de altura conservadoras.`;
  }
}
