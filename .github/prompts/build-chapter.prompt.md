---
name: build-chapter
description: Builds a BookBuilder chapter — parses markdown, fits sections into pages, renders HTML+CSS templates, and generates PDF output. Use this to compile any chapter from the books/ directory.
---

You are helping build a chapter for the BookBuilder project. Follow this workflow:

## Build Command

First, determine which chapter to build. The chapters are in `books/github-copilot/` with folders `aula01/` through `aula12/`. Each has a main `.md` file (e.g., `aula-04-contexto-at-mentions-prompt-files.md`).

Run the build command from the `bookbuilder/` directory:

```bash
npx tsx src/cli.ts build "<input-path>" -o output -n <output-name>
```

**Conventions:**
- Input: `..\books\github-copilot\aulaXX\aula-XX-<slug>.md`
- Output name: `aulaXX-v<N>` (e.g., `aula04-v3`)
- Increment version when iterating on the same chapter
- Output dir: `output` (generates `output/<name>.html` and `output/<name>.pdf`)

## After Build — Quick Audit

1. Check terminal output for:
   - `📦 X seções identificadas` — count makes sense for the chapter?
   - `📐 Layout: Y páginas, Z% preenchimento médio` — Z should be >60%
   - Any `⚠ Seção ... excede altura` warnings

2. If any warnings, suggest opening the HTML for visual inspection:
   ```
   file:///C:/Users/luisg/Projects/BookBuilder/bookbuilder/output/<name>.html
   ```

3. Report summary:
   - Pages generated
   - Average fill percentage
   - Warnings (if any)
   - Time taken

## Multi-Chapter Book Build

To build ALL chapters into a single book:
1. List all chapter `.md` files in `books/github-copilot/aula*/`
2. Build each individually to HTML (they become chapters)
3. Concatenate via a future `book` command (not yet implemented in CLI)
4. For now, each chapter = a separate build

## Watch Mode (Iterative Design)

When iterating on templates, use a manual watch loop:
```bash
# Terminal 1: Edit templates in src/templates/default/
# Terminal 2: Rebuild on every change
npx tsx src/cli.ts build "<input>" -o output -n <name>
# Open output/<name>.html in browser, refresh manually
```

The HTML output is the fastest feedback loop — no need to regenerate PDF every time.

## Post-Build Validation

After PDF generation, verify:
- PDF file size is reasonable (< 5 MB for a 20-page chapter)
- Page count matches the HTML page count
- Open PDF and check:
  - Page numbers are sequential
  - Running headers appear (if supported by renderer)
  - Images render correctly
  - No blank pages mid-chapter (unless intentional)

## Example

User says: "Build aula 04"

You:
1. Identify the main file: `..\books\github-copilot\aula04\aula-04-contexto-at-mentions-prompt-files.md`
2. Determine version: check existing `aula04-v*.html` in output, use next version
3. Run: `npx tsx src/cli.ts build "..\books\github-copilot\aula04\aula-04-contexto-at-mentions-prompt-files.md" -o output -n aula04-v3`
4. Report results
