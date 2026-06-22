<script lang="ts">
  interface Props {
    chapterTitle: string;
    pageNumber: number;
    heading: string;
    contentHtml: string;
  }
  let { chapterTitle, pageNumber, heading, contentHtml }: Props = $props();
</script>

<div class="table-container">
  {#if heading}
    <div class="table-header">
      <span class="table-icon">📊</span>
      <h3 class="table-heading">{heading}</h3>
    </div>
  {/if}
  <div class="table-body">
    {@html contentHtml}
  </div>
</div>

<style>
  .table-container {
    padding: 2mm 0;
    overflow: hidden;
  }

  .table-header {
    display: flex;
    align-items: center;
    gap: 2mm;
    margin-bottom: 2mm;
  }

  .table-icon {
    font-size: var(--font-size-md);
  }

  .table-heading {
    font-size: var(--font-size-md);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text);
    margin: 0;
  }

  .table-body {
    overflow: hidden;
    font-size: var(--font-size-sm);
  }

  .table-body :global(table) {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--font-size-sm);
  }

  .table-body :global(th) {
    background: var(--color-warning-light);
    font-weight: var(--font-weight-semibold);
    text-align: left;
    padding: 2mm 3mm;
    border: 0.5pt solid var(--color-border-strong);
    color: var(--color-warning);
    text-transform: uppercase;
    font-size: var(--font-size-xs);
    letter-spacing: 0.5pt;
  }

  .table-body :global(td) {
    padding: 2mm 3mm;
    border: 0.5pt solid var(--color-border);
  }

  .table-body :global(tr:nth-child(even)) {
    background: var(--color-bg-secondary);
  }
</style>
