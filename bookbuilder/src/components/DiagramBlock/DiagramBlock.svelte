<script lang="ts">
  interface Props {
    chapterTitle: string;
    pageNumber: number;
    heading: string;
    contentHtml: string;
    diagramType?: string;
  }
  let { chapterTitle, pageNumber, heading, contentHtml, diagramType = 'diagram' }: Props = $props();
</script>

<div class="diagram-page">
  <header class="diagram-header">
    <span class="brand-mark">{chapterTitle}</span>
    <span class="page-number-pill">{pageNumber}</span>
  </header>

  <div class="diagram-content">
    <div class="diagram-eyebrow">
      <span class="diagram-eyebrow-line"></span>
      <span class="diagram-eyebrow-text">{diagramType}</span>
    </div>

    {#if heading}
      <h2 class="diagram-heading">{heading}</h2>
    {/if}

    <div class="diagram-body">
      {@html contentHtml}
      <div class="diagram-placeholder">
        <span class="placeholder-icon">📐</span>
        <span class="placeholder-text">Diagrama — renderize com mermaid-cli para PDF</span>
      </div>
    </div>
  </div>
</div>

<style>
  .diagram-page {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    background: var(--color-bg);
    overflow: hidden;
  }

  .diagram-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 5mm 15mm;
    border-bottom: 0.5pt solid var(--color-border);
    flex-shrink: 0;
  }

  .brand-mark {
    display: flex;
    align-items: center;
    gap: 6pt;
    font-family: var(--font-sans);
    font-size: var(--font-size-xs);
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 1.5pt;
    font-weight: var(--font-weight-semibold);
  }

  .brand-mark::before {
    content: '';
    display: inline-block;
    width: 8pt;
    height: 8pt;
    background: linear-gradient(135deg, var(--color-primary), var(--color-accent));
    border-radius: 2pt;
  }

  .page-number-pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 24pt;
    height: 18pt;
    padding: 0 8pt;
    background: var(--color-primary-xlight);
    color: var(--color-primary-dark);
    font-family: var(--font-sans);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    border-radius: var(--radius-full);
  }

  .diagram-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding: 6mm 12mm;
    overflow: hidden;
  }

  .diagram-eyebrow {
    display: flex;
    align-items: center;
    gap: 6pt;
    margin-bottom: 3mm;
    flex-shrink: 0;
  }

  .diagram-eyebrow-line {
    width: 8mm;
    height: 1.5pt;
    background: var(--color-success);
    border-radius: var(--radius-sm);
  }

  .diagram-eyebrow-text {
    font-size: var(--font-size-xs);
    color: var(--color-success);
    text-transform: uppercase;
    letter-spacing: 1.5pt;
    font-weight: var(--font-weight-bold);
  }

  .diagram-heading {
    font-family: var(--font-display);
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-bold);
    color: var(--color-text);
    margin: 0 0 3mm 0;
    flex-shrink: 0;
  }

  .diagram-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border: 1pt dashed var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--color-bg-secondary);
    overflow: hidden;
    min-height: 0;
  }

  .mermaid-code {
    display: none;
  }

  .diagram-placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3mm;
    color: var(--color-text-tertiary);
  }

  .placeholder-icon {
    font-size: 32pt;
  }

  .placeholder-text {
    font-size: var(--font-size-sm);
    font-style: italic;
  }
</style>
