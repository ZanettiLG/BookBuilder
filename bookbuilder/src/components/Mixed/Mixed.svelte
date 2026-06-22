<script lang="ts">
  /**
   * Componente Mixed — Renderiza múltiplos tipos de conteúdo em bloco único.
   * Útil quando o LLM ou o seccionador determinístico identifica uma seção
   * que combina texto explicativo + código + callout (ex: explicação seguida
   * de exemplo).
   *
   * Props:
   * - heading: título da seção
   * - contentHtml: HTML do conteúdo principal (teoria)
   * - codeContent: bloco de código (opcional)
   * - codeLanguage: linguagem do código (opcional)
   * - calloutContent: callout/destaque (opcional)
   * - calloutType: tipo do callout (info, tip, warning, note)
   */

  interface Props {
    chapterTitle?: string;
    pageNumber?: number;
    heading?: string;
    contentHtml?: string;
    codeContent?: string;
    codeLanguage?: string;
    calloutContent?: string;
    calloutType?: string;
  }

  let {
    chapterTitle = '',
    pageNumber = 0,
    heading = '',
    contentHtml = '',
    codeContent = '',
    codeLanguage = '',
    calloutContent = '',
    calloutType = 'info',
  }: Props = $props();

  const calloutIcons: Record<string, string> = {
    info: 'i',
    tip: 't',
    warning: '!',
    note: 'n',
  };

  const calloutLabel: Record<string, string> = {
    info: 'INFO',
    tip: 'DICA',
    warning: 'AVISO',
    note: 'NOTA',
  };
</script>

<div class="component-mixed">
  {#if heading}
    <h2 class="mixed-heading">{heading}</h2>
  {/if}

  <!-- Main theory content -->
  {#if contentHtml}
    <div class="mixed-theory">
      {@html contentHtml}
    </div>
  {/if}

  <!-- Code block (if present) -->
  {#if codeContent}
    <div class="mixed-code">
      <div class="mixed-code-toolbar">
        <span class="mixed-code-dot"></span>
        <span class="mixed-code-dot"></span>
        <span class="mixed-code-dot"></span>
        {#if codeLanguage}
          <span class="mixed-code-lang">{codeLanguage}</span>
        {/if}
      </div>
      <pre class="mixed-code-pre"><code>{codeContent}</code></pre>
    </div>
  {/if}

  <!-- Callout (if present) -->
  {#if calloutContent}
    <div class="mixed-callout mixed-callout-{calloutType}">
      <span class="mixed-callout-icon">{calloutIcons[calloutType] ?? 'i'}</span>
      <div class="mixed-callout-body">
        <span class="mixed-callout-label">{calloutLabel[calloutType] ?? 'INFO'}</span>
        <div class="mixed-callout-content">{@html calloutContent}</div>
      </div>
    </div>
  {/if}
</div>

<style>
  .component-mixed {
    width: 100%;
    padding: 4mm 15mm 4mm 15mm;
  }

  .mixed-heading {
    font-family: var(--font-display);
    font-size: var(--font-size-lg);
    color: var(--color-text);
    margin-bottom: 3mm;
    padding-bottom: 2mm;
    border-bottom: 1pt solid var(--color-border);
  }

  .mixed-theory {
    font-family: var(--font-serif);
    font-size: var(--font-size-base);
    line-height: var(--line-height-base);
    color: var(--color-text);
  }

  .mixed-theory p {
    margin-bottom: 2mm;
  }

  /* Code block dentro do Mixed */
  .mixed-code {
    margin: 3mm 0;
    border-radius: var(--radius-md);
    overflow: hidden;
    background: #1e1e2e;
  }

  .mixed-code-toolbar {
    display: flex;
    align-items: center;
    gap: 4pt;
    padding: 3mm 4mm;
    background: #181825;
  }

  .mixed-code-dot {
    width: 8pt;
    height: 8pt;
    border-radius: 50%;
    background: #ff5f57;
  }

  .mixed-code-dot:nth-child(2) { background: #febc2e; }
  .mixed-code-dot:nth-child(3) { background: #28c840; }

  .mixed-code-lang {
    margin-left: auto;
    color: #6c7086;
    font-family: var(--font-mono);
    font-size: 8pt;
    text-transform: uppercase;
  }

  .mixed-code-pre {
    margin: 0;
    padding: 3mm 4mm;
    overflow-x: auto;
  }

  .mixed-code-pre code {
    font-family: var(--font-mono);
    font-size: var(--font-size-xs);
    color: #cdd6f4;
    white-space: pre-wrap;
    word-break: break-all;
  }

  /* Callout dentro do Mixed */
  .mixed-callout {
    display: flex;
    gap: 3mm;
    margin: 3mm 0;
    padding: 3mm 4mm;
    border-radius: var(--radius-sm);
    border-left: 3pt solid var(--callout-color);
  }

  .mixed-callout-info {
    --callout-color: #3498db;
    background: #ebf5fb;
  }

  .mixed-callout-warning {
    --callout-color: #e67e22;
    background: #fef5e7;
  }

  .mixed-callout-tip {
    --callout-color: #27ae60;
    background: #eafaf1;
  }

  .mixed-callout-note {
    --callout-color: #95a5a6;
    background: #f8f9fa;
  }

  .mixed-callout-icon {
    font-size: 14pt;
    line-height: 1;
    flex-shrink: 0;
  }

  .mixed-callout-label {
    font-family: var(--font-sans);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-bold);
    color: var(--callout-color);
    text-transform: uppercase;
    letter-spacing: 1pt;
  }
</style>
