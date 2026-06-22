<script>
  /** @type {{ heading?: string; contentHtml?: string; imageSrc?: string; imageAlt?: string }} */
  let { heading = '', contentHtml = '', imageSrc = '', imageAlt = '' } = $props();
</script>

<div class="component-image">
  {#if heading}
    <h2 class="image-heading">{heading}</h2>
  {/if}

  <figure class="image-figure">
    {#if imageSrc}
      <img src={imageSrc} alt={imageAlt || heading} class="image-content" />
    {:else if contentHtml}
      {@html contentHtml}
    {:else}
      <div class="image-placeholder">[Imagem]</div>
    {/if}

    {#if imageAlt}
      <figcaption class="image-caption">{imageAlt}</figcaption>
    {/if}
  </figure>
</div>

<style>
  .component-image {
    width: 100%;
    padding: 8mm 0;
    text-align: center;
  }

  .image-heading {
    font-family: Georgia, serif;
    font-size: 12pt;
    color: #2d3436;
    margin-bottom: 4mm;
    text-align: left;
  }

  .image-figure {
    margin: 0;
    max-width: 100%;
  }

  .image-content {
    max-width: 100%;
    max-height: 180mm;
    object-fit: contain;
    border-radius: 2px;
    box-shadow: 0 1px 4px rgba(0,0,0,0.1);
  }

  .image-placeholder {
    width: 100%;
    height: 60mm;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #f0f0f0;
    border: 1px dashed #ccc;
    font-family: Georgia, serif;
    font-size: 14pt;
    color: #999;
    border-radius: 4px;
  }

  .image-caption {
    font-family: Georgia, serif;
    font-size: 9pt;
    color: #636e72;
    font-style: italic;
    margin-top: 3mm;
  }
</style>
