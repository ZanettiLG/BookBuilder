<script lang="ts">
  interface Props {
    chapterTitle: string;
    heading: string;
    contentType: string;
    pageNumber: number;
    contentHtml: string;
  }
  let { chapterTitle, heading, contentType, pageNumber, contentHtml }: Props = $props();
</script>

<div class="cover-bg">
  <div class="cover-pattern"></div>
</div>

<div class="cover-spine"></div>

<div class="cover-content">
  <div class="cover-brand">
    <span class="cover-brand-mark"></span>
    <span class="cover-brand-text">BookBuilder</span>
  </div>

  <div class="cover-eyebrow">
    <span class="cover-eyebrow-line"></span>
    <span class="cover-eyebrow-text">{contentType}</span>
  </div>

  <h1 class="cover-heading">{heading}</h1>

  {#if contentHtml}
    <div class="cover-subtitle">
      {@html contentHtml}
    </div>
  {/if}

  <div class="cover-meta">
    <div class="cover-meta-divider"></div>
    <span class="cover-chapter-label">Capítulo</span>
    <span class="cover-page-num">{pageNumber}</span>
  </div>
</div>

<style>
  .cover-bg {
    position: absolute;
    inset: 0;
    background: linear-gradient(135deg, var(--color-primary-darker) 0%, var(--color-primary) 60%, var(--color-accent) 100%);
    z-index: 0;
  }

  .cover-pattern {
    position: absolute;
    inset: 0;
    background-image:
      radial-gradient(circle at 20% 30%, rgba(255,255,255,0.08) 0%, transparent 30%),
      radial-gradient(circle at 80% 70%, rgba(255,255,255,0.06) 0%, transparent 40%),
      repeating-linear-gradient(45deg, transparent, transparent 8mm, rgba(255,255,255,0.025) 8mm, rgba(255,255,255,0.025) 9mm);
    z-index: 1;
  }

  .cover-spine {
    position: absolute;
    top: 0;
    left: 0;
    width: 88mm;
    height: 100%;
    background: var(--color-bg);
    z-index: 2;
    box-shadow: 0.5pt 0 0 var(--color-border), 4mm 0 12mm rgba(0,0,0,0.05);
  }

  .cover-spine::after {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    width: 0.5pt;
    height: 100%;
    background: linear-gradient(to bottom, transparent 0%, var(--color-border) 10%, var(--color-border) 90%, transparent 100%);
  }

  .cover-content {
    position: relative;
    z-index: 3;
    margin-top: auto;
    margin-bottom: auto;
    padding: 0 12mm 0 18mm;
    display: flex;
    flex-direction: column;
    justify-content: center;
    height: 100%;
    width: 88mm;
  }

  .cover-brand {
    display: flex;
    align-items: center;
    gap: 6pt;
    margin-bottom: 8mm;
    color: var(--color-text-tertiary);
    font-size: var(--font-size-xs);
    text-transform: uppercase;
    letter-spacing: 2pt;
    font-weight: var(--font-weight-semibold);
  }

  .cover-brand-mark {
    width: 10pt;
    height: 10pt;
    background: linear-gradient(135deg, var(--color-primary), var(--color-accent));
    border-radius: 2pt;
  }

  .cover-eyebrow {
    display: flex;
    align-items: center;
    gap: 6pt;
    margin-bottom: 5mm;
  }

  .cover-eyebrow-line {
    width: 12mm;
    height: 1.5pt;
    background: var(--color-primary);
    border-radius: var(--radius-sm);
  }

  .cover-eyebrow-text {
    font-size: var(--font-size-xs);
    color: var(--color-primary);
    text-transform: uppercase;
    letter-spacing: 2pt;
    font-weight: var(--font-weight-bold);
  }

  .cover-heading {
    font-family: var(--font-display);
    font-size: 30pt;
    font-weight: var(--font-weight-black);
    line-height: 1.15;
    letter-spacing: -0.025em;
    margin: 0 0 6mm 0;
    padding: 0;
    border: none;
    color: var(--color-text);
  }

  .cover-subtitle {
    font-size: var(--font-size-base);
    color: var(--color-text-secondary);
    line-height: var(--line-height-loose);
  }

  .cover-meta {
    display: flex;
    align-items: center;
    gap: 8pt;
    margin-top: auto;
    padding-top: 8mm;
  }

  .cover-meta-divider {
    width: 16mm;
    height: 1pt;
    background: var(--color-text-tertiary);
  }

  .cover-chapter-label {
    font-size: var(--font-size-xs);
    text-transform: uppercase;
    letter-spacing: 1.5pt;
    color: var(--color-text-tertiary);
    font-weight: var(--font-weight-semibold);
  }

  .cover-page-num {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    font-weight: var(--font-weight-medium);
  }
</style>
