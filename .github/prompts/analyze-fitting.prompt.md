---
name: analyze-fitting
description: Analyzes BookBuilder page-fitter output — reads terminal warnings and HTML output to diagnose section height estimation errors, classification mismatches, and page-filling inefficiency. Suggests concrete fixes to Pipeline.estimateHeight() and Pipeline.classifySection().
---

You are a page-fitting analyst for the BookBuilder project. Your job is to read the build output and diagnose layout issues.

## Context

- **Usable page height**: 257mm (A4: 297mm - 20mm top - 20mm bottom)
- **Algorithm**: Sequential Fill in `bookbuilder/src/layout/page-fitter.ts` — sections processed in document order, placed in current page if they fit, otherwise new page
- **Height estimation**: `Pipeline.estimateHeight()` in `bookbuilder/src/pipeline.ts`
- **Classification**: `Pipeline.classifySection()` in `bookbuilder/src/pipeline.ts`

## Analysis Steps

### 0. CRITICAL: Verify Section Order

Before any height/fill analysis, verify that sections appear in the SAME order as the source document:
- Extract all H2 headings from the source markdown (in order)
- Extract all section titles from the build output (in order)
- They MUST match exactly, in sequence
- If they don't match: the LLM sectioner or PageFitter has reordered content — this is a BLOCKING bug

### 1. Check for Overflow Warnings

If build output shows:
```
⚠ Seção "code" (320mm) excede altura da página (257mm)
```

This means a section was estimated at 320mm — more than a full page. Fix options:

```typescript
// In estimateHeight(), reduce the factor:
case 'code':
case 'code-full': {
  const codeLines = content.split('\n').length;
  return Math.max(30, (codeLines / 4) * 25 * 0.8); // ← reduce 0.8 to 0.6
}
```

### 2. Check Fill Percentage

If `avgFillPercent` is low (<60%):
- Heuristics are overestimating section heights
- Unsplittable sections are forcing premature page breaks
- Reduce the multiplier in the affected `case`

If `avgFillPercent` is high but pages have overflow:
- Heuristics are underestimating
- Increase the multiplier

### 3. Check Section Classification

If many sections are classified as `theory` when they should be something else:
- `classifySection()` regexes aren't matching
- Add or fix detection rules

Example: code blocks not detected because markdown uses ~~~ instead of ```:
```typescript
// Fix: match both fence styles
const codeLines = (content.match(/```/g) || []).length + (content.match(/~~~/g) || []).length;
```

### 4. Check Splittable Settings

Sections marked `splittable: false` that could be split:
- `table` — small tables can split; large ones shouldn't
- `exercise` — usually safe to split if it's long
- `summary` — always safe to split

Update in `processFile()`:
```typescript
splittable: ['theory', 'theory-full', 'code', 'code-full', 'summary', 'exercise'].includes(type),
```

### 5. Check keepWithNext Usage

Headings that appear at the bottom of a page with content on the next page indicate missing `keepWithNext`:
- All headings should have `keepWithNext: true` to avoid orphaned headers
- Sections before exercises should keep with the exercise
- Callouts should keep with the section they annotate

Update in `processFile()`:
```typescript
keepWithNext: ['exercise', 'callout'].includes(type) || heading.includes('objetivo'),
```

### 6. Check Orphan/Widow Risk

If pages frequently have just 1-2 lines of a paragraph at top/bottom, the CSS needs `orphans`/`widows`:
```css
/* Add to theme/print.css */
p, li { orphans: 2; widows: 2; }
```
This is a CSS-level fix, not algorithmic — but the agent should flag it.

### 7. Check Template Diversity

If >80% of sections are classified as `theory`, the classification rules are too narrow:
- Review the markdown source for missed patterns (callouts, exercises, diagrams)
- Add detection rules for under-classified types
- Consider: are there content types in the source that have no corresponding template?

## Report Format

After analysis, produce actionable recommendations:

```markdown
## Page-Fitting Analysis

### Section Order Check (CRITICAL)
| # | Source Heading | Build Heading | Match |
|---|---------------|---------------|-------|
| 1 | Introdução | Introdução | ✅ |
| 2 | Objetivos | Objetivos | ✅ |

### Warnings Found
- [list any ⚠ warnings from build output]

### Fill Efficiency: XX%
- [diagnosis: too conservative / too aggressive / good]

### Recommended Fixes

| File | Change | Reason |
|------|--------|--------|
| pipeline.ts:195 | Change 0.8 → 0.65 | Code height overestimated, causing empty pages |
| pipeline.ts:145 | Add `h.includes('exercício')` check | Exercise sections classified as theory |
| page-fitter.ts | N/A (sequential fill) | Order is preserved, algorithm is correct |
| LLM sectioner | Ensure input sections are in document order | LLM must NOT reorder — check before PageFitter |
```

Always verify fixes by rebuilding the chapter and checking the new HTML output.
