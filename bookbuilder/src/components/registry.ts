/**
 * ComponentRegistry — Carrega, compila e renderiza componentes Svelte.
 *
 * Fluxo:
 * 1. init() — Escaneia src/components/, compila cada .svelte com
 *    svelte/compiler (generate: 'server'), faz eval do módulo JS,
 *    armazena em cache.
 * 2. list() — Retorna descrições dos componentes para o LLM.
 * 3. render() — Renderiza um componente compilado via svelte/server.
 *
 * GAP 1 resolvido: compilação on-the-fly no registry.init().
 * GAP 9 resolvido: sem necessidade de bundler externo.
 */

import { readFile, readdir, mkdir, writeFile, unlink } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import type { ComponentDefinition } from '../types.js';
import type { CompiledSvelteComponent, ComponentManifest, SvelteRenderProps, SvelteRenderResult } from './types.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const COMPONENTS_DIR = __dirname;

export class ComponentRegistry {
  private components: Map<string, CompiledSvelteComponent> = new Map();
  private initialized = false;

  /**
   * Inicializa o registry: escaneia diretório, compila .svelte, carrega manifestos.
   * Deve ser chamado UMA vez antes de qualquer uso.
   */
  async init(): Promise<void> {
    if (this.initialized) return;

    const entries = await readdir(COMPONENTS_DIR, { withFileTypes: true });

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      if (entry.name === 'theme') continue; // Skip theme directory

      const componentDir = join(COMPONENTS_DIR, entry.name);
      const svelteFile = join(componentDir, `${entry.name}.svelte`);
      const manifestFile = join(componentDir, 'manifest.json');

      try {
        // Carrega o manifesto
        const manifestRaw = await readFile(manifestFile, 'utf-8');
        const manifest: ComponentManifest = JSON.parse(manifestRaw);

        // Lê e compila o Svelte component
        const source = await readFile(svelteFile, 'utf-8');
        const compiled = await this.compileSvelte(source);

        this.components.set(manifest.name, {
          component: compiled,
          css: '', // CSS is embedded in the compiled output
          manifest,
        });

        console.warn(`  ✓ Componente registrado: ${manifest.name}`);
      } catch (err) {
        console.warn(`  ⚠ Falha ao carregar componente "${entry.name}": ${(err as Error).message}`);
      }
    }

    this.initialized = true;
    console.warn(`📦 ${this.components.size} componentes carregados`);
  }

  /**
   * Compila código-fonte Svelte para SSR.
   * Usa svelte/compiler com a opção generate: 'server'.
   */
  private async compileSvelte(source: string): Promise<unknown> {
    const { compile } = await import('svelte/compiler');

    const result = compile(source, {
      generate: 'server',
      dev: false,
      css: 'injected',
      discloseVersion: false,
    });

    // Escreve em .mjs temporário porque o Svelte gera ESM com import()
    // que o new Function() nao consegue executar
    const tmpDir = join(process.cwd(), 'node_modules', '.bookbuilder-cache');
    await mkdir(tmpDir, { recursive: true });
    const tmpFile = join(tmpDir, `comp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.mjs`);
    await writeFile(tmpFile, result.js.code, 'utf-8');

    try {
      const mod = await import(pathToFileURL(tmpFile).href);
      return mod.default;
    } finally {
      try { await unlink(tmpFile); } catch { /* ignore */ }
    }
  }

  /**
   * Retorna definições de componentes para o LLM (system prompt).
   */
  getDefinitions(): ComponentDefinition[] {
    const defs: ComponentDefinition[] = [];
    for (const [, compiled] of this.components) {
      defs.push({
        name: compiled.manifest.name,
        description: compiled.manifest.description,
        propsSchema: {}, // Será populado com Zod schema inline no LLM sectioner
        constraints: compiled.manifest.constraints,
      });
    }
    return defs;
  }

  /**
   * Retorna o manifesto de um componente específico.
   */
  getManifest(name: string): ComponentManifest | undefined {
    return this.components.get(name)?.manifest;
  }

  /**
   * Renderiza um componente Svelte via svelte/server.
   * Retorna { body, head } com o HTML renderizado.
   */
  async render(name: string, props: SvelteRenderProps): Promise<SvelteRenderResult> {
    const compiled = this.components.get(name);
    if (!compiled) {
      throw new Error(`Componente "${name}" não encontrado no registry`);
    }

    // Dynamic import para não quebrar se svelte não estiver instalado
    const { render } = await import('svelte/server');

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Svelte render API requer any para props dinâmicas
    const result = render(compiled.component as any, {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      props: props as any,
    });

    return {
      body: result.body,
      head: result.head,
    };
  }

  /**
   * Verifica se um componente está registrado.
   */
  has(name: string): boolean {
    return this.components.has(name);
  }

  /**
   * Lista nomes de todos os componentes registrados.
   */
  getNames(): string[] {
    return Array.from(this.components.keys());
  }
}
