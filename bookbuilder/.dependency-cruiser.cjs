/* eslint-env node, commonjs */
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'parser-no-renderers',
      comment: 'Parser não pode depender de renderers (separação de parsing/apresentação)',
      severity: 'error',
      from: { path: 'src/parser' },
      to: { path: 'src/renderers' },
    },
    {
      name: 'parser-no-merger',
      comment: 'Parser não pode depender do merger (separação de parsing/merge)',
      severity: 'error',
      from: { path: 'src/parser' },
      to: { path: 'src/merger' },
    },
    {
      name: 'layout-no-components',
      comment: 'Layout (PageFitter) não pode depender de componentes Svelte (separação algoritmo/conteúdo)',
      severity: 'error',
      from: { path: 'src/layout' },
      to: { path: 'src/components' },
    },
    {
      name: 'layout-no-renderers',
      comment: 'Layout não pode depender de renderers',
      severity: 'error',
      from: { path: 'src/layout' },
      to: { path: 'src/renderers' },
    },
    {
      name: 'types-no-concrete',
      comment: 'types.ts não pode importar de módulos concretos (apenas types puros)',
      severity: 'error',
      from: { path: 'src/types\\.ts$' },
      to: {
        path: 'src/',
        pathNot: '^src/types\\.ts$',
      },
    },
    {
      name: 'no-circular',
      comment: 'Dependências circulares não são permitidas',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: {
      path: 'node_modules',
    },
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: 'tsconfig.json',
    },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node'],
    },
    exclude: {
      path: '(tests|output|dist|coverage|\\.svelte)',
    },
  },
};
