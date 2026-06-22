<script lang="ts">
  interface Props {
    chapterTitle: string;
    pageNumber: number;
    heading: string;
    contentHtml: string;
  }
  let { chapterTitle, pageNumber, heading, contentHtml }: Props = $props();
</script>

<div class="exercise-container">
  <div class="exercise-box">
    <div class="exercise-header">
      <span class="exercise-icon">✏️</span>
      <span class="exercise-label">Quick Check</span>
    </div>
    {#if heading}
      <h3 class="exercise-heading">{heading}</h3>
    {/if}
    <div class="exercise-body">
      {@html contentHtml}
    </div>
  </div>
</div>

<style>
  .exercise-container {
    padding: 2mm 0;
  }

  .exercise-box {
    border: 1pt solid var(--color-accent-light);
    border-radius: var(--radius-md);
    padding: 4mm;
    background: linear-gradient(135deg, var(--color-accent-light) 0%, var(--color-bg) 100%);
  }

  .exercise-header {
    display: flex;
    align-items: center;
    gap: 2mm;
    margin-bottom: 2mm;
  }

  .exercise-icon {
    font-size: var(--font-size-md);
  }

  .exercise-label {
    font-size: var(--font-size-xs);
    text-transform: uppercase;
    letter-spacing: 1.5pt;
    color: var(--color-accent);
    font-weight: var(--font-weight-bold);
  }

  .exercise-heading {
    font-size: var(--font-size-md);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text);
    margin: 0 0 2mm 0;
  }

  .exercise-body {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    line-height: var(--line-height-base);
  }

  .exercise-body :global(p) { margin: 0 0 1mm 0; }
  .exercise-body :global(p:last-child) { margin: 0; }
</style>
