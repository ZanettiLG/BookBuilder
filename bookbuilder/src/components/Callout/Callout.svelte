<script lang="ts">
  interface Props {
    chapterTitle: string;
    pageNumber: number;
    heading: string;
    contentHtml: string;
    calloutType?: 'info' | 'tip' | 'warning' | 'note';
  }
  let { chapterTitle, pageNumber, heading, contentHtml, calloutType = 'info' }: Props = $props();

  const icons: Record<string, string> = {
    info: 'ℹ️',
    tip: '💡',
    warning: '⚠️',
    note: '📝',
  };
  const icon = $derived(icons[calloutType] ?? icons.info);
</script>

<div class="callout-container">
  <div class="callout-box callout-{calloutType}">
    <div class="callout-icon">{icon}</div>
    <div class="callout-body">
      {#if heading}
        <strong class="callout-heading">{heading}</strong>
      {/if}
      <div class="callout-text">
        {@html contentHtml}
      </div>
    </div>
  </div>
</div>

<style>
  .callout-container {
    padding: 2mm 0;
  }

  .callout-box {
    display: flex;
    gap: 3mm;
    padding: 4mm;
    border-radius: var(--radius-md);
    border-left: 3pt solid;
  }

  .callout-info {
    background: var(--color-primary-xlight);
    border-color: var(--color-primary);
  }

  .callout-tip {
    background: var(--color-success-light);
    border-color: var(--color-success);
  }

  .callout-warning {
    background: var(--color-warning-light);
    border-color: var(--color-warning);
  }

  .callout-note {
    background: var(--color-bg-secondary);
    border-color: var(--color-text-tertiary);
  }

  .callout-icon {
    font-size: var(--font-size-lg);
    flex-shrink: 0;
    line-height: 1;
  }

  .callout-body {
    flex: 1;
    min-width: 0;
  }

  .callout-heading {
    display: block;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-bold);
    color: var(--color-text);
    margin-bottom: 1mm;
    text-transform: uppercase;
    letter-spacing: 0.5pt;
  }

  .callout-text {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }

  .callout-text :global(p) { margin: 0; }
</style>
