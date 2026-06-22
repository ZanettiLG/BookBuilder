import { describe, it, expect, afterAll } from 'vitest';
import { writeFile, mkdir, rm } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

// ===========================================================================
// Teste de Integração: Pipeline End-to-End
//
// Verifica o fluxo completo: Markdown → parse → section → render → merge
// usando o caminho determinístico (não requer LLM).
// ===========================================================================

const TEST_MD_CONTENT = `---
titulo: "Capítulo de Teste"
modulo: "Testes"
aula: 1
---

# Capítulo de Teste

## Introdução
Este é um capítulo de teste para validar o pipeline end-to-end.
O conteúdo é mínimo mas deve gerar um HTML válido.

## Objetivos de Aprendizagem
- [ ] Entender o fluxo do pipeline
- [ ] Validar a geração de HTML
- [ ] Verificar estrutura de páginas

## Código de Exemplo
\`\`\`typescript
const greeting: string = "Hello, BookBuilder!";
console.warn(greeting);
\`\`\`

## Resumo
Este capítulo demonstrou o funcionamento do pipeline determinístico.
`;

describe('Pipeline — Integração End-to-End', () => {
  const TEST_DIR = join(process.cwd(), 'tests', '.tmp');
  const TEST_MD_PATH = join(TEST_DIR, 'test-chapter.md');
  const OUTPUT_DIR = join(TEST_DIR, 'output');

  // -----------------------------------------------------------------------
  // Setup e Teardown
  // -----------------------------------------------------------------------

  beforeAll(async () => {
    // Criar diretório temporário
    if (!existsSync(TEST_DIR)) {
      await mkdir(TEST_DIR, { recursive: true });
    }
    // Criar arquivo markdown de teste
    await writeFile(TEST_MD_PATH, TEST_MD_CONTENT, 'utf-8');
  });

  afterAll(async () => {
    // Limpar diretório temporário
    try {
      await rm(TEST_DIR, { recursive: true, force: true });
    } catch {
      // ignore cleanup errors
    }
  });

  // -----------------------------------------------------------------------
  // Testes
  // -----------------------------------------------------------------------

  it('deve processar markdown → HTML completo (caminho determinístico)', async () => {
    // Importação dinâmica para evitar side-effects no carregamento
    const { Pipeline } = await import('../../src/pipeline.js');

    const pipeline = new Pipeline({ useLLM: false });

    const result = await pipeline.processFile(TEST_MD_PATH, OUTPUT_DIR, 'test-chapter');

    // Verificar resultado
    expect(result.pageCount).toBeGreaterThan(0);
    expect(result.sectionCount).toBeGreaterThan(0);
    expect(result.renderingTimeMs).toBeGreaterThan(0);
    expect(result.pdfPath).toBeDefined();
  });

  it('deve gerar HTML com estrutura de página correta', async () => {
    const { Pipeline } = await import('../../src/pipeline.js');

    const pipeline = new Pipeline({ useLLM: false });

    const result = await pipeline.processFile(TEST_MD_PATH, OUTPUT_DIR, 'test-chapter-2');

    expect(result.pageCount).toBeGreaterThan(0);

    // Verificar que o HTML foi gerado
    const htmlPath = join(OUTPUT_DIR, 'test-chapter-2.html');
    expect(existsSync(htmlPath)).toBe(true);

    if (existsSync(htmlPath)) {
      const { readFile } = await import('fs/promises');
      const html = await readFile(htmlPath, 'utf-8');

      // Estrutura mínima de HTML
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('<html');
      expect(html).toContain('<body');
      expect(html).toContain('<style>');

      // Título do capítulo
      expect(html).toContain('Capítulo de Teste');
    }
  });

  it('deve processar o mesmo arquivo consistentemente', async () => {
    const { Pipeline } = await import('../../src/pipeline.js');

    const pipeline1 = new Pipeline({ useLLM: false });
    const pipeline2 = new Pipeline({ useLLM: false });

    const result1 = await pipeline1.processFile(TEST_MD_PATH, OUTPUT_DIR, 'run-1');
    const result2 = await pipeline2.processFile(TEST_MD_PATH, OUTPUT_DIR, 'run-2');

    // Resultados determinísticos devem ser idênticos (mesmo page count)
    expect(result1.pageCount).toBe(result2.pageCount);
    expect(result1.sectionCount).toBe(result2.sectionCount);
  });
});
