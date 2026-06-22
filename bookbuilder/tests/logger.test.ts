import { describe, it, expect } from 'vitest';
import { logBuildMetrics, type BuildMetrics } from '../src/logger.js';

describe('logBuildMetrics', () => {
  it('deve aceitar métricas completas sem erro', () => {
    const metrics: BuildMetrics = {
      durationMs: 8500,
      pageCount: 12,
      componentCount: 45,
      sectionCount: 20,
      hasErrors: false,
      providerUsed: 'opencode',
    };

    expect(() => logBuildMetrics(metrics)).not.toThrow();
  });

  it('deve aceitar hasErrors true', () => {
    const metrics: BuildMetrics = {
      durationMs: 1200,
      pageCount: 1,
      componentCount: 3,
      sectionCount: 3,
      hasErrors: true,
      providerUsed: 'deterministic',
    };

    expect(() => logBuildMetrics(metrics)).not.toThrow();
  });

  it('deve aceitar valores zero', () => {
    const metrics: BuildMetrics = {
      durationMs: 0,
      pageCount: 0,
      componentCount: 0,
      sectionCount: 0,
      hasErrors: false,
      providerUsed: '',
    };

    expect(() => logBuildMetrics(metrics)).not.toThrow();
  });

  it('deve aceitar providerUsed vazio', () => {
    const metrics: BuildMetrics = {
      durationMs: 100,
      pageCount: 2,
      componentCount: 5,
      sectionCount: 3,
      hasErrors: false,
      providerUsed: '',
    };

    expect(() => logBuildMetrics(metrics)).not.toThrow();
  });

  it('deve aceitar durationMs fracionado', () => {
    const metrics: BuildMetrics = {
      durationMs: 4237,
      pageCount: 7,
      componentCount: 22,
      sectionCount: 10,
      hasErrors: false,
      providerUsed: 'openai',
    };

    expect(() => logBuildMetrics(metrics)).not.toThrow();
  });
});
