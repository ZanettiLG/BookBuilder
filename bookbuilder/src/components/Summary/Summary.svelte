<script lang="ts">
  interface Props {
    chapterTitle: string;
    pageNumber: number;
    heading: string;
    contentHtml: string;
  }
  let { chapterTitle, pageNumber, heading, contentHtml }: Props = $props();
</script>

<div class="summary-container">
  <div class="summary-card">
    <div class="summary-header">
      <span class="summary-icon">📋</span>
      <h2 class="summary-heading">{heading}</h2>
    </div>
    <div class="summary-divider"></div>
    <div class="summary-body">
      {@html contentHtml}
    </div>
  </div>
</div>

<style>
  .summary-container {
    padding: 3mm 0;
  }

  .summary-card {
    background: linear-gradient(135deg, var(--color-bg-secondary) 0%, var(--color-primary-xlight) 100%);
    border: 1pt solid var(--color-primary-light);
    border-radius: var(--radius-lg);
    padding: 6mm;
    overflow: hidden;
  }

  .summary-header {
    display: flex;
    align-items: center;
    gap: 3mm;
    margin-bottom: 3mm;
  }

  .summary-icon {
    font-size: var(--font-size-xl);
  }

  .summary-heading {
    font-family: var(--font-display);
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-bold);
    color: var(--color-primary-dark);
    margin: 0;
  }

  .summary-divider {
    height: 1pt;
    background: linear-gradient(to right, var(--color-primary), transparent);
    margin-bottom: 3mm;
  }

  .summary-body {
    font-size: var(--font-size-base);
    line-height: var(--line-height-loose);
    color: var(--color-text);
  }
</style>
