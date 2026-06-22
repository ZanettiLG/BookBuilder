import { describe, it, expect } from 'vitest';
import { loadConfig, getOpencodeConfig } from '../../src/config/loader.js';

describe('loadConfig', () => {
  it('deve retornar defaults quando sem env vars', () => {
    const config = loadConfig();
    expect(config.llm.provider).toBeDefined();
    expect(config.llm.model).toBeDefined();
    expect(config.llm.temperature).toBeGreaterThan(0);
    expect(config.page.width).toBe(210);
    expect(config.page.height).toBe(297);
    expect(config.page.marginTop).toBe(20);
    expect(config.page.marginBottom).toBe(20);
    expect(config.pdf.engine).toBe('puppeteer');
    expect(config.output.dir).toBe('./output');
  });

  it('deve permitir sobrescrita via parâmetros', () => {
    const config = loadConfig({
      llm: {
        provider: 'openai',
        model: 'gpt-5',
        temperature: 0.5,
      },
      output: {
        dir: '/custom/output',
        filename: 'custom-book',
      },
    });
    expect(config.llm.provider).toBe('openai');
    expect(config.llm.model).toBe('gpt-5');
    expect(config.output.dir).toBe('/custom/output');
    expect(config.output.filename).toBe('custom-book');
  });

  it('deve preservar valores não sobrescritos', () => {
    const config = loadConfig({
      llm: {
        provider: 'anthropic',
        model: 'claude-sonnet',
        temperature: 0.3,
      },
    });
    // Other defaults preserved
    expect(config.page.width).toBe(210);
    expect(config.pdf.engine).toBe('puppeteer');
  });
});

describe('getOpencodeConfig', () => {
  it('deve retornar defaults do OpenCode', () => {
    const oc = getOpencodeConfig();
    expect(oc.host).toBeDefined();
    expect(oc.port).toBe(4096);
    expect(oc.autoStart).toBe(true);
  });
});
