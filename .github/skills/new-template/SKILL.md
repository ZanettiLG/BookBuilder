---
name: new-component
description: Scaffolds a new Svelte component for BookBuilder following the established pattern (folder + .svelte + manifest.json + constraints). Activates when user asks to create a component, add a page layout, or mentions component, template, layout, cover, theory, code, diagram, exercise, etc.
applyTo: "bookbuilder/src/components/**"
---

# New Component — BookBuilder Skill

## When to Use

- Creating a new component under `bookbuilder/src/components/<Nome>/`
- Adding a new content type (e.g., `Timeline`, `Quote`, `ImageGallery`, `ComparisonTable`)
- The user asks for: "componente", "template", "layout", "página", "criar componente", "novo tipo"

## Prerequisites (read these files first)

Before scaffolding, read the current state of these files to ensure consistency:

| File | Purpose |
|------|---------|
| `bookbuilder/src/components/registry.ts` | `ComponentRegistry` — auto-discovers components; no manual registration needed |
| `bookbuilder/src/components/types.ts` | `ComponentManifest`, `CompiledSvelteComponent` interfaces |
| `bookbuilder/src/types.ts` | `SectionType` union, `ComponentDefinition`, `ComponentInstance` — add new type here |
| `bookbuilder/src/components/theme/variables.css` | CSS custom properties (colors, fonts, spacing) — reuse, don't redefine |
| `bookbuilder/src/sectioner/deterministic-sectioner.ts` | `analyzeChapter()` / `classifySection()` — where new types are mapped from markdown (fallback path) |
| `bookbuilder/src/sectioner/llm-sectioner.ts` | `LLMSectioner` — component definitions listed in system prompt |
| `bookbuilder/src/layout/page-fitter.ts` | `PageFitter` — respects `fullPage` and `canSharePage` constraints |
| Existing components: `CodeBlock/`, `Cover/`, `TheoryText/`, etc. | Pattern reference for `.svelte` and `manifest.json` |

## Component Architecture

Every component follows the same structure:

```
src/components/<Nome>/
  ├── <Nome>.svelte      — Svelte 5 component (SSR-ready, generate: 'server')
  └── manifest.json      — Metadata: constraints, props schema, defaults
```

### Manifest Schema (`manifest.json`)

```json
{
  "name": "NomeDoComponente",
  "description": "Descrição do que o componente faz e quando usá-lo. Esta descrição vai para o system prompt do LLM.",
  "version": "1.0.0",
  "constraints": {
    "fullPage": false,
    "canSharePage": true,
    "minHeightMm": 50,
    "maxHeightMm": 200
  },
  "defaults": {
    "contentHtml": ""
  }
}
```

### Constraints Rules

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `fullPage` | boolean | Se `true`, ocupa página inteira sozinho (Cover, MindMap, DiagramBlock) |
| `canSharePage` | boolean | Se `true`, pode compartilhar página com outros componentes |
| `minHeightMm` | number | Altura mínima estimada em mm |
| `maxHeightMm` | number | Altura máxima estimada em mm (≤257mm) |

**Constraint compatibility:**
- `fullPage: true` → `canSharePage` MUST be `false`
- `minHeightMm` / `maxHeightMm` only apply when `fullPage: false`
- `maxHeightMm` should NEVER exceed 257mm (usable A4 height)

### Svelte Component Template

Svelte 5 components use runes syntax (`$props()`, `{#if}`, `{#each}`). The component receives props from the pipeline:

```svelte
<script lang="ts">
  interface Props {
    contentHtml: string;
    heading?: string;
    language?: string;
    variant?: string;
    // ... additional props defined in manifest.defaults
  }

  let { contentHtml, heading, language = 'text', variant = 'default' }: Props = $props();
</script>

<div class="component-{NomeLowerCase} component-{NomeLowerCase}--{variant}">
  {#if heading}
    <h2 class="component-heading">{heading}</h2>
  {/if}
  <div class="component-body">
    {@html contentHtml}
  </div>
</div>

<style>
  .component-{NomeLowerCase} {
    /* Use theme variables */
    font-family: var(--font-sans);
    color: var(--color-text);
    background: var(--color-bg);

    /* NEVER set fixed width/height — page handles that */
    /* NEVER use overflow: hidden on the component itself */
  }

  .component-body {
    line-height: var(--line-height-body, 1.6);
  }
</style>
```

## Step-by-Step Scaffolding Checklist

### Step 1: Add Type to `types.ts`

In `bookbuilder/src/types.ts`, add the new type to the `SectionType` union:

```typescript
export type SectionType =
  | 'cover'
  | 'objectives'
  | 'mindmap'
  | 'theory'
  | 'theory-full'
  | 'code'
  | 'code-full'
  | 'table'
  | 'diagram'
  | 'exercise'
  | 'callout'
  | 'summary'
  | 'image'
  | 'mixed'
  | 'my-new-type';  // ← ADD HERE
```

### Step 2: Create Component Folder

Create `bookbuilder/src/components/<Nome>/` with two files:

**`<Nome>.svelte`** — Svelte 5 SSR component (see template above)

**`manifest.json`** — Constraints and metadata (see schema above)

### Step 3: Auto-Discovery

The `ComponentRegistry.init()` scans `src/components/` for folders containing `manifest.json`. **No manual registration needed** — the component is automatically discovered, compiled, and cached.

### Step 4: Update Deterministic Sectioner (Fallback Path)

In `bookbuilder/src/sectioner/deterministic-sectioner.ts`, add a classification rule in `classifySection()`:

```typescript
// My New Type — add before default fallback
if (heading.toLowerCase().includes('keyword') || content.includes('pattern')) {
  return 'my-new-type';
}
```

### Step 5: Update LLM System Prompt

In `bookbuilder/src/sectioner/llm-sectioner.ts`, the component list is generated dynamically from `ComponentRegistry.getDefinitions()`. No manual update needed — the new component's `manifest.json` description is automatically included.

### Step 6: Add Height Estimation

In `bookbuilder/src/sectioner/deterministic-sectioner.ts`, add height estimation for the new type:

```typescript
case 'my-new-type':
  return Math.min(200, Math.max(40, chars / 15));  // Adjust heuristic
```

## Layout Constraints (MUST follow)

- **Page size**: The `<div class="page">` wrapper handles `210mm × 297mm` — components NEVER set page dimensions
- **Usable height**: 257mm (297 - 20 top - 20 bottom) — component `maxHeightMm` must respect this
- **Component scaling**: Components fill available width automatically; height is estimated by the pipeline
- **Use theme variables**: Colors from `theme/variables.css`, never hardcode `#0969da` etc.
- **No overflow hidden on component**: Components flow naturally within their page container
- **CSS scoped**: Svelte scopes styles automatically; prefix classes with `component-<nome>` for clarity

## Component Design Patterns

### Shareable Components (canSharePage: true)

These can stack vertically with other components on the same page. They should:
- Have a natural height that's estimable (e.g., chars ÷ N = mm)
- Include a visual separator or spacing at top/bottom
- Never exceed `maxHeightMm`

Examples: `TheoryText`, `CodeBlock`, `Callout`, `Exercise`, `TableBlock`, `Summary`, `ObjectivesChecklist`

### Full-Page Components (fullPage: true)

These occupy an entire page alone. They should:
- Fill the full 257mm usable height
- Have `canSharePage: false` and `minHeightMm = maxHeightMm = 257`
- Handle their own internal layout (header, body, footer)

Examples: `Cover`, `MindMap`, `DiagramBlock`

## Verification Checklist

After creating a component, verify:

- [ ] `manifest.json` has valid JSON syntax
- [ ] `.svelte` file compiles successfully (`ComponentRegistry.init()` logs "✓ Componente registrado")
- [ ] New type added to `SectionType` union
- [ ] Fallback classification rule added to `deterministic-sectioner.ts`
- [ ] Height estimation added for new type
- [ ] Component renders correctly: `npx tsx src/cli.ts build "<test.md>" -o output -n test --no-llm`
- [ ] Component appears in LLM component list: check `ComponentRegistry.getDefinitions()` output
- [ ] No overflow: run `audit-layout` skill on the output
p  { orphans: 2; widows: 2; }                 /* Min 2 lines at top/bottom of page */
pre, table, figure { page-break-inside: avoid; } /* Don't split code/tables/figures */
```

**Orphans & Widows**: ALWAYS set `orphans: 2; widows: 2;` on body text. This prevents single lines isolated at page top/bottom — a hallmark of amateur typography.

**Accessibility (WCAG 2.0)**: Ensure templates support screen readers and tagged PDF:
- Use semantic HTML (`<main>`, `<article>`, `<aside>`, `<nav>`)
- Maintain heading hierarchy (h1 → h2 → h3, no skips)
- Contrast ratio ≥ 4.5:1 for body text
- Add `role="doc-chapter"`, `role="doc-cover"` etc. for PDF/UA tagging

**`target-counter` for TOC**: Generate table of contents with automatic page numbers:
```css
.toc a::after { content: leader('.') target-counter(attr(href), page); }
```

## After Scaffolding — Validate

Run these checks:
1. `npx tsc --noEmit` — no type errors
2. Build a test chapter: `npx tsx src/cli.ts build "..\books\github-copilot\aula04\*.md" -o output -n test`
3. Open the HTML output in browser — check for overflow, spacing, readability
4. **Print-specific**: Check `@page` rules render correctly (margins, running headers, page numbers)
5. **Spreads**: Verify left/right pages have correct asymmetric margins
6. **Orphans/Widows**: No single lines isolated at page boundaries
