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

<div class="objectives-content">
  <div class="objectives-card">
    <div class="objectives-header">
      <span class="objectives-icon">🎯</span>
      <h2 class="objectives-heading">{heading}</h2>
    </div>
    <div class="objectives-body">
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

  .objectives-content {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 10mm 20mm;
    overflow: hidden;
  }

  .objectives-card {
    width: 100%;
    max-height: 100%;
    background: var(--color-primary-xlight);
    border: 1pt solid var(--color-primary-light);
    border-radius: var(--radius-lg);
    padding: 8mm;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .objectives-header {
    display: flex;
    align-items: center;
    gap: 3mm;
    margin-bottom: 4mm;
    padding-bottom: 3mm;
    border-bottom: 1pt solid var(--color-primary-light);
    flex-shrink: 0;
  }

  .objectives-icon {
    font-size: var(--font-size-xl);
  }

  .objectives-heading {
    font-family: var(--font-display);
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-bold);
    color: var(--color-primary-dark);
    margin: 0;
  }

  .objectives-body {
    overflow: hidden;
    font-size: var(--font-size-base);
    line-height: var(--line-height-loose);
  }

  .objectives-body :global(ul) {
    list-style: none;
    padding-left: 0;
  }

  .objectives-body :global(li) {
    padding: 2mm 0;
    border-bottom: 0.5pt solid var(--color-primary-light);
  }

  .objectives-body :global(li:last-child) {
    border-bottom: none;
  }

  .objectives-body :global(input[type="checkbox"]) {
    margin-right: 3mm;
  }
</style>
