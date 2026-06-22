#!/usr/bin/env node

import { Command } from 'commander';
import { Pipeline } from './pipeline.js';
import { resolve } from 'path';
import { statSync } from 'fs';
import { logger, logBuildMetrics } from './logger.js';

const program = new Command();

program
  .name('bookbuilder')
  .description('Transforma livros Markdown em PDF e DOCX')
  .version('0.2.0');

program
  .command('build')
  .description('Renderiza um arquivo ou diretorio markdown para PDF (e DOCX com --docx)')
  .argument('<input>', 'Arquivo .md ou diretorio com capitulos .md')
  .option('-o, --output <dir>', 'Diretorio de saida', './output')
  .option('-n, --name <name>', 'Nome do arquivo de saida (sem extensao)', 'book')
  .option('--no-llm', 'Usa analise deterministica (regex) em vez de LLM')
  .option('--docx', 'Tambem gera output DOCX alem do PDF')
  .option('--provider <provider>', 'Provedor LLM (openai, anthropic, google, ollama)')
  .option('--model <model>', 'Modelo LLM especifico')
  .action(async (input: string, options: {
    output: string;
    name: string;
    llm: boolean;
    docx?: boolean;
    provider?: string;
    model?: string;
  }) => {
    const pipeline = new Pipeline({
      useLLM: options.llm !== false,
      generateDocx: options.docx === true,
    });
    const inputPath = resolve(input);
    const outputDir = resolve(options.output);

    try {
      logger.info(
        { input: inputPath, outputDir, name: options.name, llm: options.llm !== false },
        'iniciando build',
      );

      const isDir = statSync(inputPath).isDirectory();
      const result = isDir
        ? await pipeline.processBook(inputPath, outputDir, options.name)
        : await pipeline.processFile(inputPath, outputDir, options.name);

      logBuildMetrics({
        durationMs: result.renderingTimeMs,
        pageCount: result.pageCount,
        componentCount: result.sectionCount,
        sectionCount: result.sectionCount,
        hasErrors: false,
        providerUsed: options.llm !== false
          ? (options.provider ?? 'default')
          : 'deterministic',
      });

      logger.info(
        { pdfPath: result.pdfPath, docxPath: result.docxPath },
        'build concluido',
      );
    } catch (err) {
      logger.error(
        { error: (err as Error).message, input: inputPath },
        'build falhou',
      );
      process.exit(1);
    }
  });


program
  .command('watch')
  .description('Observa alteracoes em arquivo/diretorio markdown e rebuilda automaticamente')
  .argument('<input>', 'Arquivo .md ou diretorio com capitulos .md')
  .option('-o, --output <dir>', 'Diretorio de saida', './output')
  .option('--no-llm', 'Usa analise deterministica (regex) em vez de LLM')
  .option('--docx', 'Tambem gera output DOCX')
  .action(async (input: string, options: { output: string; llm: boolean; docx?: boolean }) => {
    const { WatchService } = await import('./watch-service.js');
    const service = new WatchService({
      useLLM: options.llm !== false,
      generateDocx: options.docx === true,
      outputDir: resolve(options.output),
    });
    await service.start(input);
  });
program
  .command('serve')
  .description('Inicia servidor HTTP para preview de componentes')
  .option('-p, --port <port>', 'Porta do servidor', '3000')
  .action(async (options: { port?: string }) => {
    const { TemplateServer } = await import('./template-server.js');
    const server = new TemplateServer(parseInt(options.port ?? '3000', 10));
    await server.start();
  });
program.parse(process.argv);