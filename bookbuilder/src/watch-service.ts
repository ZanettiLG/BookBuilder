import chokidar from 'chokidar';
import { relative, resolve, basename } from 'path';
import { Pipeline } from './pipeline.js';
import { logger, logBuildMetrics } from './logger.js';
import { statSync } from 'fs';

export interface WatchOptions {
  useLLM: boolean;
  generateDocx: boolean;
  outputDir: string;
}

export class WatchService {
  private pipeline: Pipeline;
  private options: WatchOptions;

  constructor(options: WatchOptions) {
    this.options = options;
    this.pipeline = new Pipeline({
      useLLM: options.useLLM,
      generateDocx: options.generateDocx,
    });
  }

  // eslint-disable-next-line max-lines-per-function
  async start(inputPath: string): Promise<void> {
    const resolvedPath = resolve(inputPath);
    const isDir = statSync(resolvedPath).isDirectory();

    logger.info({ path: resolvedPath, isDir }, '👀 watch mode iniciado');

    const watcher = chokidar.watch(resolvedPath, {
      ignored: /(^|[/\\])\../, // dotfiles
      persistent: true,
      ignoreInitial: true,
      awaitWriteFinish: {
        stabilityThreshold: 300,
        pollInterval: 100,
      },
    });

    watcher.on('change', async (filePath: string) => {
      const ext = filePath.toLowerCase();
      if (!ext.endsWith('.md')) return;

      const relPath = relative(resolvedPath, filePath);
      const name = basename(filePath, '.md');
      const outputBase = basename(resolvedPath);
      const outputFilename = isDir ? outputBase : name;

      logger.info({ file: relPath }, '📝 arquivo modificado, rebuildando...');

      try {
        // Start tracking
        const result = isDir
          ? await this.pipeline.processBook(resolvedPath, this.options.outputDir, outputFilename)
          : await this.pipeline.processFile(filePath, this.options.outputDir, name);

        logBuildMetrics({
          durationMs: result.renderingTimeMs,
          pageCount: result.pageCount,
          componentCount: result.sectionCount,
          sectionCount: result.sectionCount,
          hasErrors: false,
          providerUsed: this.options.useLLM ? 'default' : 'deterministic',
        });

        logger.info(
          { file: relPath, pages: result.pageCount, time: `${(result.renderingTimeMs / 1000).toFixed(1)}s` },
          '✅ rebuild concluido',
        );
      } catch (err) {
        logger.error(
          { file: relPath, error: (err as Error).message },
          '❌ rebuild falhou',
        );
      }
    });

    watcher.on('add', (filePath: string) => {
      if (!filePath.toLowerCase().endsWith('.md')) return;
      const relPath = relative(resolvedPath, filePath);
      logger.info({ file: relPath }, '📄 novo arquivo markdown detectado');
    });

    logger.info('⏳ aguardando alteracoes... (Ctrl+C para parar)');

    // Mantém o processo vivo
    await new Promise<void>((resolvePromise) => {
      process.on('SIGINT', () => {
        logger.info('👋 watch mode encerrado');
        resolvePromise();
      });
    });
  }
}
