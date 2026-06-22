import { readFile, readdir, mkdir } from 'fs/promises';
import { join, extname, basename } from 'path';
import { MarkdownParser } from './parser/markdown-parser.js';
import { HTMLMerger } from './merger/html-merger.js';
import { PDFRenderer } from './renderers/pdf-renderer.js';
import { DOCXRenderer } from './renderers/docx-renderer.js';
import { renderMermaidBlocks } from './renderers/mermaid-renderer.js';
import { PageFitter } from './layout/page-fitter.js';
import { ComponentRegistry } from './components/registry.js';
import { SvelteRenderer } from './renderers/svelte-renderer.js';
import { LLMSectioner } from './sectioner/llm-sectioner.js';
import { analyzeChapter } from './sectioner/deterministic-sectioner.js';
import { loadConfig, createModelFromConfig } from './config/loader.js';
import type { Page, PageDimensions, BookMetadata, BuildResult, ComponentInstance } from './types.js';

/**
 * Pipeline — Orquestra todo o fluxo de renderização.
 *
 * Dois caminhos:
 * 1. NOVO (com --llm): LLM analisa capítulo → componentes → Svelte SSR → PDF
 * 2. LEGADO (--no-llm / fallback): Regex determinístico → templates Handlebars → PDF
 */
export class Pipeline {
  private parser: MarkdownParser;
  private pdfRenderer: PDFRenderer;
  private pageDimensions: PageDimensions;
  private componentRegistry: ComponentRegistry;
  private useLLM: boolean;
  private generateDocx: boolean;
  private docxRenderer: DOCXRenderer;

  constructor(options?: { useLLM?: boolean; generateDocx?: boolean; pageDimensions?: PageDimensions }) {
    this.parser = new MarkdownParser();
    this.pdfRenderer = new PDFRenderer();
    this.docxRenderer = new DOCXRenderer();
    this.componentRegistry = new ComponentRegistry();
    this.useLLM = options?.useLLM ?? true;
    this.generateDocx = options?.generateDocx ?? false;

    this.pageDimensions = options?.pageDimensions ?? {
      width: 210, height: 297,
      marginTop: 20, marginBottom: 20,
      marginLeft: 15, marginRight: 15,
    };
  }

  /**
   * Processa um arquivo markdown para PDF.
   */
  async processFile(
    markdownPath: string,
    outputDir: string,
    outputFilename: string,
  ): Promise<BuildResult> {
    const startTime = Date.now();

    await mkdir(outputDir, { recursive: true });

    // 1. Analisar capítulo
    const { pages, sectionCount, chapterTitle } = await this.analyzeChapterContent(markdownPath);

    // 2. Merge HTML
    const merger = this.createMerger();
    const mergedHTML = await merger.merge(pages, { chapterTitle });

    // 3. Renderizar diagramas Mermaid → SVG
    const completeHTML = await renderMermaidBlocks(mergedHTML);
    const htmlPath = await merger.saveHTML(completeHTML, outputDir, outputFilename);
    console.warn(`📄 HTML intermédio: ${htmlPath}`);

    // 4. Renderizar PDF
    const pdfPath = await this.pdfRenderer.renderPages(completeHTML, outputDir, outputFilename);

    // 5. Renderizar DOCX (opcional, via --docx)
    let docxPath: string | undefined;
    if (this.generateDocx) {
      docxPath = join(outputDir, `${outputFilename}.docx`);
      await this.docxRenderer.renderToFile(completeHTML, docxPath);
      console.warn(`📝 DOCX gerado: ${docxPath}`);
    }

    const elapsed = Date.now() - startTime;
    console.warn(`✅ PDF gerado em ${(elapsed / 1000).toFixed(1)}s: ${pdfPath}`);

    return {
      pdfPath,
      docxPath,
      pageCount: pages.length,
      sectionCount,
      renderingTimeMs: elapsed,
    };
  }

  /**
   * Processa um diretório com múltiplos capítulos markdown e gera um PDF único.
   * Cada .md no diretório é tratado como um capítulo independente.
   * Arquivos com "-questoes-" no nome são ignorados (exercícios auxiliares).
   */
  async processBook(
    dirPath: string,
    outputDir: string,
    outputFilename: string,
  ): Promise<BuildResult> {
    const startTime = Date.now();

    await mkdir(outputDir, { recursive: true });

    // 1. Encontrar arquivos .md principais no diretório
    const mdFiles = await this.findChapterFiles(dirPath);
    if (mdFiles.length === 0) {
      throw new Error(`Nenhum arquivo .md encontrado em: ${dirPath}`);
    }

    console.warn(`📚 Processando livro com ${mdFiles.length} capítulos em: ${dirPath}`);

    // 2. Analisar cada capítulo
    const allPages: Page[] = [];
    let totalSections = 0;
    const chapterTitles: string[] = [];

    for (let i = 0; i < mdFiles.length; i++) {
      const mdFile = mdFiles[i];
      console.warn(`\n📖 Capítulo ${i + 1}/${mdFiles.length}: ${basename(mdFile)}`);
      const { pages, sectionCount, chapterTitle } = await this.analyzeChapterContent(mdFile);
      chapterTitles.push(chapterTitle);
      totalSections += sectionCount;
      allPages.push(...pages);
    }

    // 3. Renumerar páginas sequencialmente
    allPages.forEach((p, i) => (p.pageNumber = i + 1));

    const bookTitle = basename(dirPath);
    console.warn(`\n📘 Título do livro: ${bookTitle}`);
    console.warn(`📊 Total: ${allPages.length} páginas, ${totalSections} seções`);

    // 4. Merge HTML de todos os capítulos
    const merger = this.createMerger();
    const mergedHTML = await merger.merge(allPages, { chapterTitle: bookTitle });

    // 5. Renderizar diagramas Mermaid → SVG
    const completeHTML = await renderMermaidBlocks(mergedHTML);
    const htmlPath = await merger.saveHTML(completeHTML, outputDir, outputFilename);
    console.warn(`📄 HTML intermédio: ${htmlPath}`);

    // 6. Renderizar PDF único
    const pdfPath = await this.pdfRenderer.renderPages(completeHTML, outputDir, outputFilename);

    // 7. Renderizar DOCX (opcional, via --docx)
    let docxPath: string | undefined;
    if (this.generateDocx) {
      docxPath = join(outputDir, `${outputFilename}.docx`);
      await this.docxRenderer.renderToFile(completeHTML, docxPath);
      console.warn(`📝 DOCX gerado: ${docxPath}`);
    }

    const elapsed = Date.now() - startTime;
    console.warn(`✅ PDF gerado em ${(elapsed / 1000).toFixed(1)}s: ${pdfPath}`);

    return {
      pdfPath,
      docxPath,
      pageCount: allPages.length,
      sectionCount: totalSections,
      renderingTimeMs: elapsed,
    };
  }

  /**
   * Analisa o conteúdo de um capítulo (LLM ou determinístico) e retorna páginas.
   * Extraído de processFile para ser reutilizado por processBook.
   */
  private async analyzeChapterContent(
    markdownPath: string,
  ): Promise<{ pages: Page[]; sectionCount: number; chapterTitle: string }> {
    console.warn(`📖 Lendo: ${markdownPath}`);
    const markdown = await readFile(markdownPath, 'utf-8');
    const { frontmatter } = this.parser.parse(markdown);

    const metadata: BookMetadata = {
      title: (frontmatter.titulo as string) || (frontmatter.title as string),
      author: (frontmatter.autor as string) || (frontmatter.author as string),
      date: (frontmatter.data as string) || (frontmatter.date as string),
      tags: frontmatter.tags as string[],
    };
    const chapterTitle = metadata.title || basename(markdownPath, '.md');
    console.warn(`📝 Título: ${chapterTitle}`);

    let pages: Page[];
    let sectionCount: number;

    if (this.useLLM) {
      try {
        pages = await this.processWithLLM(markdown, chapterTitle);
        sectionCount = pages.reduce((s, p) => s + (p.components?.length ?? 0), 0);
      } catch (err) {
        console.warn(`⚠ LLM falhou, usando fallback determinístico: ${(err as Error).message}`);
        pages = await this.processDeterministic(markdown, chapterTitle);
        sectionCount = pages.reduce((s, p) => s + (p.components?.length ?? 0), 0);
      }
    } else {
      pages = await this.processDeterministic(markdown, chapterTitle);
      sectionCount = pages.reduce((s, p) => s + (p.components?.length ?? 0), 0);
    }

    return { pages, sectionCount, chapterTitle };
  }

  /**
   * Encontra arquivos .md principais em um diretório.
   * Ignora arquivos com "-questoes-" no nome (exercícios auxiliares).
   * Ordena alfabeticamente para garantir ordem consistente dos capítulos.
   */
  private async findChapterFiles(dirPath: string): Promise<string[]> {
    const entries = await readdir(dirPath, { withFileTypes: true });
    const mdFiles: string[] = [];

    for (const entry of entries) {
      if (entry.isFile() && extname(entry.name) === '.md') {
        // Ignora arquivos auxiliares
        if (entry.name.includes('-questoes-')) continue;
        if (entry.name === 'README.md') continue;
        mdFiles.push(join(dirPath, entry.name));
      } else if (entry.isDirectory()) {
        // Recursivamente busca em subdiretórios (ex: docker-ci-cd/aula01/)
        const subFiles = await this.findChapterFiles(join(dirPath, entry.name));
        mdFiles.push(...subFiles);
      }
    }

    // Ordena alfabeticamente para garantir ordem consistente
    mdFiles.sort();
    return mdFiles;
  }

  // =========================================================================
  // Caminho LLM + Componentes + Svelte SSR
  // =========================================================================

  private async processWithLLM(markdown: string, chapterTitle: string): Promise<Page[]> {
    // Inicializa registry e compila componentes
    await this.componentRegistry.init();

    // Configura LLM com provider (OpenCode, OpenAI, etc.)
    const config = loadConfig();
    const model = await createModelFromConfig(config.llm);
    const sectioner = new LLMSectioner({
      model,
      temperature: config.llm.temperature,
    });

    // Analisa capítulo
    console.warn(`🤖 Analisando capítulo com LLM (${config.llm.provider}/${config.llm.model})...`);
    const analysis = await sectioner.analyze(
      markdown,
      chapterTitle,
      this.componentRegistry.getDefinitions(),
    );

    console.warn(`📦 ${analysis.components.length} componentes identificados`);

    // Renderiza markdown → HTML para cada componente
    for (const comp of analysis.components) {
      const mdContent = this.extractMarkdownForComponent(comp, markdown);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- ComponentInstance tem campos dinâmicos adicionados pelo LLM
      (comp as any).contentHtml = this.parser.parse(mdContent).html;
    }

    // Page-fitting com componentes
    const fitter = new PageFitter(this.pageDimensions);
    const constraints = new Map<string, { fullPage: boolean; canSharePage: boolean }>();
    for (const comp of analysis.components) {
      const manifest = this.componentRegistry.getManifest(comp.type);
      if (manifest) {
        constraints.set(comp.type, manifest.constraints);
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- PageFitter aceita ComponentInstance[] mas constraints são genéricos
    const pages = fitter.fitComponents(analysis.components as any, constraints);
    const stats = fitter.getStats(pages);
    console.warn(
      `📐 Layout: ${stats.pageCount} páginas, ${stats.avgFillPercent}% preenchimento médio`,
    );

    return pages;
  }

  /**
   * Extrai o markdown correspondente a um componente do conteúdo original.
   * Como o LLM analisa o capítulo inteiro e identifica componentes na ordem,
   * usamos o conteúdo original para cada componente.
   */
  private extractMarkdownForComponent(comp: ComponentInstance, fullMarkdown: string): string {
    // Cover: extrai conteúdo antes do primeiro H2 (H1 + parágrafo introdutório)
    if (comp.type === 'Cover') {
      // Remove frontmatter YAML antes de extrair (evita que --- vire <hr> no HTML)
      const withoutFM = fullMarkdown.replace(/^---\n[\s\S]*?\n---\n?/, '');
      const firstH2Index = withoutFM.search(/\n##\s/);
      const intro = firstH2Index !== -1
        ? withoutFM.slice(0, firstH2Index).trim()
        : withoutFM.trim();
      // Remove o H1 (já renderizado como heading do componente Cover)
      return intro.replace(/^#\s+.+(\n|$)/m, '').trim();
    }

    // Se o componente tem heading, procuramos pela seção correspondente
    if (comp.props?.heading) {
      const heading = comp.props.heading as string;
      const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`##\\s+${escaped}\\s*\\n([\\s\\S]*?)(?=\\n##\\s|$)`, 'i');
      const match = fullMarkdown.match(regex);
      if (match) {
        // Retorna apenas o conteúdo, sem o heading (componente já renderiza seu próprio heading)
        return match[1].trim();
      }
    }
    // Fallback: usa o conteúdo markdown original (pode ser cover etc)
    return fullMarkdown;
  }

  // =========================================================================
  // Caminho Determinístico + Svelte (unificado — RF-14)
  // =========================================================================

  private async processDeterministic(markdown: string, chapterTitle: string): Promise<Page[]> {
    console.warn('🔧 Usando análise determinística (regex)...');

    // Inicializa registry para ter componentes disponíveis
    await this.componentRegistry.init();

    const analysis = analyzeChapter(markdown, chapterTitle);
    console.warn(`📦 ${analysis.components.length} seções identificadas`);

    // Renderiza markdown → HTML para cada componente
    for (const comp of analysis.components) {
      const mdContent = this.extractMarkdownForComponent(comp, markdown);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (comp as any).contentHtml = this.parser.parse(mdContent).html;
    }

    // Page-fitting com componentes (mesmo caminho do LLM)
    const fitter = new PageFitter(this.pageDimensions);
    const constraints = new Map<string, { fullPage: boolean; canSharePage: boolean }>();
    for (const comp of analysis.components) {
      const manifest = this.componentRegistry.getManifest(comp.type);
      if (manifest) {
        constraints.set(comp.type, manifest.constraints);
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pages = fitter.fitComponents(analysis.components as any, constraints);
    const stats = fitter.getStats(pages);
    console.warn(
      `📐 Layout: ${stats.pageCount} páginas, ${stats.avgFillPercent}% preenchimento médio`,
    );

    return pages;
  }

  /**
   * Cria o merger — sempre usa Svelte (Handlebars removido — RF-14).
   */
  private createMerger(): HTMLMerger {
    const svelteRenderer = new SvelteRenderer(this.componentRegistry);
    return new HTMLMerger(svelteRenderer);
  }
}
