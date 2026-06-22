/**
 * Configuration Loader — Carrega configuração via .env e bookbuilder.config.ts.
 *
 * Variáveis de ambiente suportadas:
 * - BOOKBUILDER_PROVIDER — Provedor LLM (opencode, openai, anthropic, google, ollama)
 * - BOOKBUILDER_MODEL — Modelo (ex: deepseek/deepseek-v4-flash, openai/gpt-4o)
 * - BOOKBUILDER_TEMPERATURE — Temperatura do LLM (default: 0.2)
 * - OPENCODE_HOST — Host do servidor OpenCode (default: 127.0.0.1)
 * - OPENCODE_PORT — Porta do servidor OpenCode (default: 4096)
 * - OPENCODE_AUTO_START — Auto-iniciar servidor OpenCode (default: true)
 */

import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import type { BookBuilderConfig, LLMConfig } from '../types.js';

// Carrega variáveis do .env manualmente (sem dependência dotenv)
const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(__dirname, '..', '..', '.env');
if (existsSync(envPath)) {
  const envContent = readFileSync(envPath, 'utf-8');
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    // Remove aspas
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

const DEFAULT_CONFIG: BookBuilderConfig = {
  templates: {
    sources: [],
    theme: 'modern',
  },
  llm: {
    provider: 'opencode',
    model: 'deepseek/deepseek-v4-flash',
    temperature: 0.2,
    fallback: {
      provider: 'ollama',
      model: 'llama3.2',
    },
  },
  page: {
    width: 210,
    height: 297,
    marginTop: 20,
    marginBottom: 20,
    marginLeft: 15,
    marginRight: 15,
  },
  pdf: {
    engine: 'puppeteer',
    outline: true,
    outlineTags: 'h2',
  },
  docx: {
    referenceDocx: undefined,
  },
  output: {
    dir: './output',
    filename: 'book',
  },
};

/**
 * Carrega a configuração do BookBuilder.
 * Prioridade: env vars > overrides > defaults.
 */
// eslint-disable-next-line complexity -- TODO: refatorar na Sprint 2 (extrair sub-funções)
export function loadConfig(overrides?: Partial<BookBuilderConfig>): BookBuilderConfig {
  const envProvider = process.env.BOOKBUILDER_PROVIDER as LLMConfig['provider'] | undefined;
  const envModel = process.env.BOOKBUILDER_MODEL;
  const envTemperature = process.env.BOOKBUILDER_TEMPERATURE
    ? parseFloat(process.env.BOOKBUILDER_TEMPERATURE)
    : undefined;

  const llmOverrides: Partial<LLMConfig> = {};
  if (envProvider) llmOverrides.provider = envProvider;
  if (envModel) llmOverrides.model = envModel;
  if (envTemperature !== undefined) llmOverrides.temperature = envTemperature;

  return {
    ...DEFAULT_CONFIG,
    ...overrides,
    templates: { ...DEFAULT_CONFIG.templates, ...(overrides?.templates ?? {}) },
    llm: { ...DEFAULT_CONFIG.llm, ...llmOverrides, ...(overrides?.llm ?? {}) },
    page: { ...DEFAULT_CONFIG.page, ...(overrides?.page ?? {}) },
    pdf: { ...DEFAULT_CONFIG.pdf, ...(overrides?.pdf ?? {}) },
    docx: { ...DEFAULT_CONFIG.docx, ...(overrides?.docx ?? {}) },
    output: { ...DEFAULT_CONFIG.output, ...(overrides?.output ?? {}) },
  };
}

/**
 * Configuração específica para o provedor OpenCode.
 */
export interface OpencodeConfig {
  host: string;
  port: number;
  autoStart: boolean;
}

export function getOpencodeConfig(): OpencodeConfig {
  return {
    host: process.env.OPENCODE_HOST || '127.0.0.1',
    port: parseInt(process.env.OPENCODE_PORT || '4096', 10),
    autoStart: process.env.OPENCODE_AUTO_START !== 'false',
  };
}

/**
 * Cria uma LanguageModelV1 instance baseada na config do provedor.
 * Suporta: opencode, openai, anthropic, google, ollama.
 *
 * Para opencode, usa ai-sdk-provider-opencode-sdk com dynamic import
 * (evita crash se o pacote não estiver instalado).
 */
export async function createModelFromConfig(config: LLMConfig): Promise<import('ai').LanguageModel> {
  const provider = config.provider;
  const modelId = config.model;

  if (provider === 'opencode') {
    const { createOpencode } = await import('ai-sdk-provider-opencode-sdk');
    const ocConfig = getOpencodeConfig();
    const opencode = createOpencode({
      hostname: ocConfig.host,
      port: ocConfig.port,
      autoStartServer: ocConfig.autoStart,
    });
    return opencode(modelId) as import('ai').LanguageModel;
  }

  // Fallback: usa string de modelo (funciona com AI Gateway ou provider global)
  const { gateway } = await import('ai');
  return gateway(modelId) as import('ai').LanguageModel;
}
