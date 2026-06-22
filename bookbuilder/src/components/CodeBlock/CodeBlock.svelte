<script lang="ts">
  interface Props {
    chapterTitle: string;
    pageNumber: number;
    heading: string;
    contentHtml: string;
    language?: string;
  }
  let { chapterTitle, pageNumber, heading, contentHtml, language = 'code' }: Props = $props();
</script>

<header class="page-header">
  <span class="brand-mark">{chapterTitle}</span>
  <span class="page-number-pill">{pageNumber}</span>
</header>

<div class="code-content">
  {#if heading}
    <div class="code-intro">
      <div class="code-eyebrow">
        <span class="code-eyebrow-line"></span>
        <span class="code-eyebrow-text">code</span>
      </div>
      <h3 class="code-heading">{heading}</h3>
    </div>
  {/if}

  <div class="code-area">
    <div class="code-toolbar">
      <span class="code-toolbar-dot"></span>
      <span class="code-toolbar-dot"></span>
      <span class="code-toolbar-dot"></span>
      <span class="code-toolbar-title">{language}</span>
    </div>
    <div class="code-body">
      {@html contentHtml}
    </div>
  </div>
</div>

<style>
  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 5mm 15mm;
    border-bottom: 0.5pt solid var(--color-border);
    background: var(--color-bg);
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

  .code-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding: 6mm 12mm;
    min-height: 0;
    overflow: hidden;
  }

  .code-intro {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 4mm;
    margin-bottom: 3mm;
    border-bottom: 0.5pt solid var(--color-border);
    flex-shrink: 0;
  }

  .code-eyebrow {
    display: flex;
    align-items: center;
    gap: 6pt;
  }

  .code-eyebrow-line {
    width: 8mm;
    height: 1.5pt;
    background: var(--color-info);
    border-radius: var(--radius-sm);
  }

  .code-eyebrow-text {
    font-size: var(--font-size-xs);
    color: var(--color-info);
    text-transform: uppercase;
    letter-spacing: 1.5pt;
    font-weight: var(--font-weight-bold);
  }

  .code-heading {
    font-size: var(--font-size-md);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text);
    margin: 0;
  }

  .code-area {
    flex: 1;
    display: flex;
    flex-direction: column;
    background: #0f172a;
    border-radius: var(--radius-md);
    overflow: hidden;
    min-height: 0;
  }

  .code-toolbar {
    display: flex;
    align-items: center;
    gap: 6pt;
    padding: 8pt 12pt;
    background: #1e293b;
    border-bottom: 0.5pt solid #334155;
    flex-shrink: 0;
  }

  .code-toolbar-dot {
    width: 9pt;
    height: 9pt;
    border-radius: 50%;
  }

  .code-toolbar-dot:nth-child(1) { background: #ef4444; }
  .code-toolbar-dot:nth-child(2) { background: #f59e0b; }
  .code-toolbar-dot:nth-child(3) { background: #22c55e; }

  .code-toolbar-title {
    margin-left: 8pt;
    font-family: var(--font-mono);
    font-size: var(--font-size-xs);
    color: #94a3b8;
  }

  .code-body {
    flex: 1;
    padding: 3mm;
    overflow: hidden;
    font-family: var(--font-mono);
    font-size: var(--font-size-sm);
    line-height: 1.5;
    color: #e2e8f0;
  }

  .code-body :global(pre) {
    margin: 0;
    padding: 0;
    background: transparent;
    border-radius: 0;
    font-size: inherit;
  }

  .code-body :global(code) {
    background: transparent;
    padding: 0;
    font-size: inherit;
    color: inherit;
  }
</style>
