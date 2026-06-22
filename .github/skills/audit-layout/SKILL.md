---
name: audit-layout
description: Opens BookBuilder HTML output in browser and performs visual audit — checks overflow, empty space, page breaks, component classification, and component fit. Activates when user asks to audit, inspect, check layout, review output, or debug page rendering.
applyTo: "bookbuilder/output/**"
---

# Audit Layout — BookBuilder Skill

## When to Use

- After building a chapter and wanting to inspect visual quality
- Suspecting overflow (content bleeding past page boundary)
- Checking if components are correctly assigned (TheoryText vs CodeBlock vs Exercise etc.)
- Evaluating page-filling efficiency (too much empty space?)
- User asks: "audit", "inspecionar", "checar layout", "revisar output", "debug página"

## Audit Workflow

### Step 1: Open HTML Output in Browser

The HTML file is at `bookbuilder/output/<name>.html`. Open it using the browser tool:

```
open_browser_page → file:///C:/Users/luisg/Projects/BookBuilder/bookbuilder/output/<name>.html
```

### Step 2: Run Visual Checks

For each page (each `<div class="page">`), check:

#### A. Overflow Check (CRITICAL)
- Scroll through every page
- Look for content beyond the 210×297mm boundary
- Red flags: text cut off mid-sentence, code blocks extending past footer, images exceeding page width
- **Root cause**: `estimatedHeightMm` was too low, component was larger than expected

#### B. Empty Space Check
- Large white gaps at bottom of pages
- **Root cause**: `estimatedHeightMm` was too high, component was smaller than expected, or fullPage component forced a new page
- Ideal fill: >70% per page

#### C. Page Break Quality
- Are components broken at logical points?
- Does a heading appear at the bottom of a page with content on the next?
- Are code blocks split across pages without "continues" indicators?
- **Root cause**: `keepWithNext` not set, or component should have `canSharePage: true`

#### D. Component Fit
- Does the component match the content type?
- Code rendered as TheoryText? Table rendered as CodeBlock?
- **Root cause**: LLM assigned wrong component, or `deterministic-sectioner` regex missed the content type

#### E. Component Sequence (CRITICAL)
- Are components appearing in the SAME order as the original markdown?
- Does any component appear before one that precedes it in the source document?
- **Root cause**: PageFitter reordering bug, or LLM sectioner reorganized content
- **How to verify**: Compare H2 heading sequence in HTML output vs original markdown
  ```powershell
  # Source H2 count and order:
  Select-String -Path "<file>.md" -Pattern '^## ' | ForEach-Object { $_.Line -replace '^## ','', '' }
  # HTML H2 count and order:
  Select-String -Path "output/<file>.html" -Pattern '<h2[ >]' | ForEach-Object { $_.Line -replace '<[^>]+>','' }
  # Both counts MUST match; sequence MUST be identical
  ```
- **Red flag**: H2 count in source ≠ H2 count in HTML
- **Red flag**: Cover page contém mais de 1 componente (deveria estar sozinha)

#### F. Typography & Spacing
- Are fonts rendering correctly?
- Is line-height readable?
- Are margins consistent across pages?

#### G. Page Spreads (Left/Right)
- Do left and right pages have asymmetric margins (wider inner for binding)?
- Are page numbers on the outside edge of each page?
- Are running headers correct per side (chapter title on right, section on left)?

#### H. Orphans & Widows
- Any single line isolated at top of page? (widow)
- Any single line isolated at bottom of page? (orphan)
- Fix: ensure CSS has `orphans: 2; widows: 2;` on body text

#### I. Accessibility
- Is heading hierarchy correct (h1 → h2 → h3, no skips)?
- Are semantic HTML elements used (`<main>`, `<article>`, `<aside>`)?
- Is contrast sufficient (≥ 4.5:1 for body text)?
- Are `role` attributes present for PDF/UA tagging?

### Step 3: Use Browser DevTools

Run this Playwright snippet to measure actual page element heights:

```javascript
// In browser console or via Playwright
document.querySelectorAll('.page').forEach((page, i) => {
  const rect = page.getBoundingClientRect();
  const contentHeight = page.scrollHeight;
  const pageHeight = 1122; // 297mm in px at 96dpi
  const fillPercent = ((contentHeight / pageHeight) * 100).toFixed(1);
  console.log(`Page ${i+1}: ${fillPercent}% filled, ${contentHeight}px / ${pageHeight}px`);
});
```

For **component-specific checks**, inspect the component containers:
```javascript
// Check which components are on each page
document.querySelectorAll('.page').forEach((page, i) => {
  const components = page.querySelectorAll('[class*="component-"]');
  const names = [...components].map(c => c.className.match(/component-(\w+)/)?.[1]);
  console.log(`Page ${i+1}: ${names.join(', ')}`);
});
```

For **print-specific checks**, use Puppeteer to render to PDF and inspect:
```bash
npx tsx src/cli.ts build "<input>" -o output -n test
# Then open the PDF and verify:
# - Running headers appear in margin boxes
# - Page numbers are correct and positioned in margin boxes
# - @page size is A4 exactly
```

### Step 4: Check Terminal Warnings

Look for these patterns in the build output:
- `⚠ Componente "X" (Ymm) excede altura da página (257mm)` → Component too large
- Low `avgFillPercent` → Too much empty space, heuristics too conservative
- Missing component types in classification → All sections classified as "TheoryText"
- `⚠ LLM falhou, usando fallback determinístico` → LLM path failed, check .env config

## Common Issues & Fixes

| Symptom | Likely Cause | Fix |
|---------|-------------|-----|
| Text cut at page bottom | `estimatedHeightMm` too low | Increase heuristic factor in height estimation |
| Large empty space at bottom | Full-page component forced new page | Make component shareable (`canSharePage: true`) or reduce `estimatedHeightMm` |
| Code in TheoryText layout | LLM assigned wrong component | Check LLM prompt; verify `deterministic-sectioner` regex |
| Cover page has header/footer | Wrong component applied | Ensure first component is Cover (`fullPage: true`) |
| Mermaid diagram overflows | Diagram height > 257mm | Scale diagram or split into multiple diagrams |
| Page numbers wrong | PageFitter page numbering bug | Check sequential fill and renumbering |
| Components out of order | PageFitter reordered, or LLM reorganized | PageFitter uses sequential fill; LLM must preserve document order |
| Heading missing from output | H2 stripped by renderer | Check `SvelteRenderer.renderPage()` preserves headings |
| Cover page has other components | Cover `fullPage: true` but PageFitter added more | Check PageFitter respects `fullPage` constraint |
| Subheadings (H3) missing | Split on all heading levels | Only H2 splits; H3+ stay within parent section |
| Single line at page top/bottom | Missing `orphans`/`widows` CSS | Add `p { orphans: 2; widows: 2; }` to theme |
| Running headers show wrong chapter | `string-set` not updated | Check `string-set: doctitle content()` on h1/h2 |
| Margin boxes missing in PDF | `@page` margin-box rules not rendering | Puppeteer may not support margin boxes; test with `preferCSSPageSize: true` |
| Left/right margins symmetric | No `:left`/`:right` spread rules | Add `@page :left` / `@page :right` with asymmetric margins |
| PDF not tagged/accessible | No semantic roles in HTML | Add `role="doc-chapter"` etc. and use Prince/PDFreactor for PDF/UA |

## Report Format

After auditing, produce a concise report:

```markdown
## Layout Audit: <filename>.html

### Verificação de Ordem
| Posição | Heading Original | Heading no HTML | ✅/❌ |
|---------|-----------------|-----------------|-------|
| 1 | Introdução | Introdução | ✅ |
| 2 | Objetivos | Objetivos | ✅ |

### Páginas
| Página | Componentes | Fill % | Problemas |
|--------|-------------|--------|-----------|
| 1 | Cover | 85% | ✅ OK |
| 2 | TheoryText | 45% | ⚠ Muito espaço vazio (55% não usado) |
| 3 | TheoryText + CodeBlock | 110% | ❌ Overflow! Código ultrapassa footer |
| 4 | TheoryText | 72% | ✅ OK |

### Ações Recomendadas
1. Página 2: Componente "Objetivos" renderizado como TheoryText (deveria ser ObjectivesChecklist)
2. Página 3: CodeBlock com 80+ linhas — precisa de splitting ou `maxHeightMm` menor
```
