<script lang="ts">
  interface Props {
    chapterTitle: string;
    pageNumber: number;
    heading: string;
    contentHtml: string;
  }
  let { chapterTitle, pageNumber, heading, contentHtml }: Props = $props();
</script>

<header class="page-header">
  <span class="brand-mark">{chapterTitle}</span>
  <span class="page-number-pill">{pageNumber}</span>
</header>

<div class="theory-content">
  <div class="content-main">
    {#if heading}
      <h2 class="section-heading">{heading}</h2>
    {/if}
    <div class="content-inner">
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

  .theory-content {
    flex: 1;
    display: flex;
    padding: 8mm 15mm 8mm 15mm;
    min-height: 0;
    overflow: hidden;
  }

  .content-main {
    flex: 1;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }

  .section-heading {
    font-family: var(--font-display);
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-bold);
    line-height: var(--line-height-tight);
    color: var(--color-text);
    margin: 0 0 4mm 0;
    padding-bottom: 3mm;
    border-bottom: 1.5pt solid var(--color-primary-light);
  }

  .content-inner {
    height: 100%;
    overflow: hidden;
    font-size: var(--font-size-base);
    line-height: var(--line-height-base);
  }

  .content-inner :global(*:first-child) { margin-top: 0; }
  .content-inner :global(*:last-child) { margin-bottom: 0; }
</style>
