import { bench, describe } from 'vitest';
import { writeFile, mkdir, rm } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

// ===========================================================================
// Benchmark Suite (RF-26) — Mede performance do pipeline determinístico
// ===========================================================================

const BENCH_MD = `---
titulo: "Benchmark de Performance"
modulo: "Testes"
---

# Benchmark

## Introducao
Texto introdutorio para benchmark.

## Secao 1
Conteudo da secao 1 com algum texto para encher espaco.

## Secao 2
Conteudo da secao 2 com mais texto para encher espaco.

## Objetivos
- [ ] Item 1
- [ ] Item 2
- [ ] Item 3

## Codigo TypeScript
\`\`\`typescript
function hello(): string {
  return "Hello, World!";
}
\`\`\`

## Resumo
Este e um resumo do capitulo de benchmark.
`;

const LARGE_MD = `---
titulo: "Benchmark de Livro Grande"
modulo: "Testes"
---

# Benchmark Grande

` + Array.from({ length: 30 }, (_, i) => `
## Secao ${i + 1}
Conteudo da secao ${i + 1} com texto para preencher espaco.

### Subsecao ${i + 1}.1
Mais detalhes sobre a secao ${i + 1}.

\`\`\`typescript
const x${i} = ${i * 42};
console.warn(x${i});
\`\`\`

- [ ] Item A da secao ${i + 1}
- [ ] Item B da secao ${i + 1}

> Callout importante na secao ${i + 1}.
`).join('\n');

describe('Pipeline — Benchmark (RF-26)', () => {
  const TMP_DIR = join(process.cwd(), 'tests', '.bench-tmp');
  const MD_PATH = join(TMP_DIR, 'bench-chapter.md');
  const LARGE_PATH = join(TMP_DIR, 'bench-large.md');
  const OUTPUT_DIR = join(TMP_DIR, 'output');

  beforeAll(async () => {
    if (!existsSync(TMP_DIR)) {
      await mkdir(TMP_DIR, { recursive: true });
    }
    await writeFile(MD_PATH, BENCH_MD, 'utf-8');
    await writeFile(LARGE_PATH, LARGE_MD, 'utf-8');
  });

  afterAll(async () => {
    try {
      await rm(TMP_DIR, { recursive: true, force: true });
    } catch { /* ignore */ }
  });

  bench('deve processar capítulo pequeno (6 secoes) em < 1s', async () => {
    const { Pipeline } = await import('../../src/pipeline.js');
    const pipeline = new Pipeline({ useLLM: false });
    await pipeline.processFile(MD_PATH, OUTPUT_DIR, 'bench-small');
  });

  bench('deve processar capítulo grande (30 secoes) em < 3s', async () => {
    const { Pipeline } = await import('../../src/pipeline.js');
    const pipeline = new Pipeline({ useLLM: false });
    await pipeline.processFile(LARGE_PATH, OUTPUT_DIR, 'bench-large');
  });
});
