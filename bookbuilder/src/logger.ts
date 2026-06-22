/**
 * Logger estruturado — BookBuilder.
 *
 * Usa pino com pretty-print em desenvolvimento e JSON puro em CI/produção.
 * Substitui todos os console.warn/console.error do código por chamadas
 * tipadas com contexto rico.
 *
 * Baseado na Aula 20 (DevOps & Observabilidade) — logs estruturados.
 */

import pino from 'pino';

const isCI = process.env.CI === 'true' || process.env.NODE_ENV === 'production';

export const logger = pino({
  name: 'bookbuilder',
  level: process.env.LOG_LEVEL || (isCI ? 'info' : 'debug'),
  ...(isCI
    ? {}
    : {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'HH:MM:ss',
            ignore: 'pid,hostname',
          },
        },
      }),
});

/** Métricas simples de build (Aula 20) */
export interface BuildMetrics {
  durationMs: number;
  pageCount: number;
  componentCount: number;
  sectionCount: number;
  hasErrors: boolean;
  providerUsed: string;
}

/** Loga métricas ao final de um build */
export function logBuildMetrics(metrics: BuildMetrics): void {
  logger.info(
    {
      metric: 'build_complete',
      durationMs: metrics.durationMs,
      durationSec: (metrics.durationMs / 1000).toFixed(1),
      pageCount: metrics.pageCount,
      componentCount: metrics.componentCount,
      sectionCount: metrics.sectionCount,
      providerUsed: metrics.providerUsed,
      success: !metrics.hasErrors,
    },
    `Build concluído — ${metrics.pageCount}p, ${metrics.componentCount} componentes em ${(metrics.durationMs / 1000).toFixed(1)}s`,
  );
}

/**
 * NUNCA logar: tokens, API keys, conteúdo completo de documentos, secrets.
 * Use logger.debug apenas para troubleshooting local.
 */
