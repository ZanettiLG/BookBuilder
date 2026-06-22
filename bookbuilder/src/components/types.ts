/**
 * Component type definitions for BookBuilder's component system.
 * Each content type (cover, theory, code, etc.) is an independent
 * Svelte component with a manifest describing its props and constraints.
 */

import type { ComponentDefinition } from '../types.js';

/** Manifest file structure (manifest.json alongside each .svelte) */
export interface ComponentManifest {
  name: string;
  description: string;
  version: string;
  constraints: ComponentDefinition['constraints'];
  /** Default props applied when LLM doesn't specify */
  defaults?: Record<string, unknown>;
}

/** Result of compiling a Svelte component for server-side rendering */
export interface CompiledSvelteComponent {
  /** The compiled component constructor */
  component: unknown; // Svelte component type (opaque)
  /** CSS extracted from the component (scoped) */
  css: string;
  /** The manifest metadata */
  manifest: ComponentManifest;
}

/** Props passed to Svelte's render() function */
export interface SvelteRenderProps {
  [key: string]: unknown;
}

/** Result of rendering a Svelte component via svelte/server */
export interface SvelteRenderResult {
  /** HTML body content */
  body: string;
  /** HTML head content (styles, meta) */
  head: string;
}
