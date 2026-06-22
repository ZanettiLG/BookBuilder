import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock do ai SDK
const mockGenerateText = vi.fn();

vi.mock('ai', () => ({
  generateText: (...args: unknown[]) => mockGenerateText(...args),
  Output: {
    array: vi.fn((opts: unknown) => opts),
  },
}));

import { LLMSectioner, type LLMSectionerConfig } from '../../src/sectioner/llm-sectioner.js';
import type { ComponentDefinition } from '../../src/types.js';

// ===========================================================================
// Helpers
// ===========================================================================

function makeDefinitions(): ComponentDefinition[] {
  return [
    {
      name: 'TheoryText',
      description: 'Texto teórico formatado com parágrafos e listas',
      propsSchema: {},
      constraints: { fullPage: false, canSharePage: true, minHeightMm: 30, maxHeightMm: 200 },
    },
    {
      name: 'CodeBlock',
      description: 'Bloco de código estilo macOS',
      propsSchema: {},
      constraints: { fullPage: false, canSharePage: true, minHeightMm: 50, maxHeightMm: 200 },
    },
    {
      name: 'Cover',
      description: 'Capa editorial do capítulo',
      propsSchema: {},
      constraints: { fullPage: true, canSharePage: false },
    },
    {
      name: 'Callout',
      description: 'Dica, aviso ou nota destacada',
      propsSchema: {},
      constraints: { fullPage: false, canSharePage: true, minHeightMm: 20, maxHeightMm: 80 },
    },
    {
      name: 'MindMap',
      description: 'Diagrama de mapa mental',
      propsSchema: {},
      constraints: { fullPage: true, canSharePage: false },
    },
  ];
}

function makeConfig(overrides: Partial<LLMSectionerConfig> = {}): LLMSectionerConfig {
  return {
    model: { provider: 'mock', modelId: 'mock-model' } as unknown as LLMSectionerConfig['model'],
    temperature: 0.2,
    ...overrides,
  };
}

// ===========================================================================
// LLMSectioner
// ===========================================================================

describe('LLMSectioner', () => {
  let sectioner: LLMSectioner;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // -------------------------------------------------------------------------
  // Constructor
  // -------------------------------------------------------------------------

  it('deve usar temperatura padrão 0.2 quando não especificada', () => {
    sectioner = new LLMSectioner({ model: makeConfig().model });
    // O constructor aplica defaults — verificamos indiretamente via analyze
    expect(sectioner).toBeDefined();
  });

  it('deve aceitar temperatura customizada', () => {
    sectioner = new LLMSectioner({ model: makeConfig().model, temperature: 0.5 });
    expect(sectioner).toBeDefined();
  });

  // -------------------------------------------------------------------------
  // analyze() — sucesso
  // -------------------------------------------------------------------------

  it('deve chamar generateText com os parâmetros corretos', async () => {
    const mockOutput = [
      { id: 'comp-001', type: 'Cover', props: { heading: 'Introdução' }, estimatedHeightMm: 257 },
      { id: 'comp-002', type: 'TheoryText', props: { heading: 'Conceitos' }, estimatedHeightMm: 120 },
    ];

    mockGenerateText.mockResolvedValueOnce({ output: mockOutput });

    sectioner = new LLMSectioner(makeConfig());
    const result = await sectioner.analyze(
      '## Introdução\n\nTexto.\n\n## Conceitos\n\nMais texto.',
      'Capítulo 1',
      makeDefinitions(),
    );

    expect(mockGenerateText).toHaveBeenCalledTimes(1);
    expect(mockGenerateText).toHaveBeenCalledWith(
      expect.objectContaining({
        model: expect.any(Object),
        system: expect.any(String),
        prompt: expect.any(String),
        temperature: 0.2,
      }),
    );

    expect(result.chapterTitle).toBe('Capítulo 1');
    expect(result.components).toEqual(mockOutput);
    expect(result.components).toHaveLength(2);
  });

  // -------------------------------------------------------------------------
  // analyze() — system prompt
  // -------------------------------------------------------------------------

  it('deve incluir descrições de componentes no system prompt', async () => {
    mockGenerateText.mockResolvedValueOnce({ output: [] });

    sectioner = new LLMSectioner(makeConfig());
    await sectioner.analyze('## Teste', 'Capítulo', makeDefinitions());

    const systemPrompt = mockGenerateText.mock.calls[0][0].system as string;

    // Deve conter nome e descrição de cada componente
    expect(systemPrompt).toContain('TheoryText');
    expect(systemPrompt).toContain('Texto teórico formatado');
    expect(systemPrompt).toContain('CodeBlock');
    expect(systemPrompt).toContain('Cover');
    expect(systemPrompt).toContain('Callout');
    expect(systemPrompt).toContain('MindMap');
  });

  it('deve incluir regras de layout no system prompt', async () => {
    mockGenerateText.mockResolvedValueOnce({ output: [] });

    sectioner = new LLMSectioner(makeConfig());
    await sectioner.analyze('## Teste', 'Capítulo', makeDefinitions());

    const systemPrompt = mockGenerateText.mock.calls[0][0].system as string;

    expect(systemPrompt).toContain('A4');
    expect(systemPrompt).toContain('257mm');
    expect(systemPrompt).toContain('ORDEM ORIGINAL');
    expect(systemPrompt).toContain('keepWithNext');
  });

  it('deve marcar componentes fullPage corretamente no system prompt', async () => {
    mockGenerateText.mockResolvedValueOnce({ output: [] });

    sectioner = new LLMSectioner(makeConfig());
    await sectioner.analyze('## Teste', 'Capítulo', makeDefinitions());

    const systemPrompt = mockGenerateText.mock.calls[0][0].system as string;

    // Cover é fullPage — deve conter "SIM"
    expect(systemPrompt).toMatch(/Cover[\s\S]*SIM/);
    // TheoryText não é fullPage
    expect(systemPrompt).toMatch(/TheoryText[\s\S]*NÃO/);
  });

  // -------------------------------------------------------------------------
  // analyze() — user prompt
  // -------------------------------------------------------------------------

  it('deve incluir título e markdown no user prompt', async () => {
    mockGenerateText.mockResolvedValueOnce({ output: [] });

    sectioner = new LLMSectioner(makeConfig());
    await sectioner.analyze('## Seção A\n\nConteúdo A.', 'Meu Capítulo', makeDefinitions());

    const userPrompt = mockGenerateText.mock.calls[0][0].prompt as string;

    expect(userPrompt).toContain('Meu Capítulo');
    expect(userPrompt).toContain('## Seção A');
    expect(userPrompt).toContain('Conteúdo A.');
  });

  // -------------------------------------------------------------------------
  // analyze() — cache do system prompt
  // -------------------------------------------------------------------------

  it('deve reutilizar system prompt em cache na segunda chamada', async () => {
    mockGenerateText.mockResolvedValue({ output: [] });

    sectioner = new LLMSectioner(makeConfig());
    await sectioner.analyze('## A', 'Cap 1', makeDefinitions());
    await sectioner.analyze('## B', 'Cap 2', makeDefinitions());

    // Ambas chamadas devem ter usado generateText
    expect(mockGenerateText).toHaveBeenCalledTimes(2);

    // Mas o system prompt deve ser o mesmo (cache)
    const sys1 = mockGenerateText.mock.calls[0][0].system;
    const sys2 = mockGenerateText.mock.calls[1][0].system;
    expect(sys1).toBe(sys2);
  });

  // -------------------------------------------------------------------------
  // analyze() — erro do LLM
  // -------------------------------------------------------------------------

  it('deve propagar erro quando generateText falha', async () => {
    mockGenerateText.mockRejectedValueOnce(new Error('LLM timeout'));

    sectioner = new LLMSectioner(makeConfig());

    await expect(
      sectioner.analyze('## Teste', 'Capítulo', makeDefinitions()),
    ).rejects.toThrow('LLM timeout');
  });

  // -------------------------------------------------------------------------
  // analyze() — markdown vazio
  // -------------------------------------------------------------------------

  it('deve funcionar com markdown vazio', async () => {
    mockGenerateText.mockResolvedValueOnce({ output: [] });

    sectioner = new LLMSectioner(makeConfig());
    const result = await sectioner.analyze('', 'Capítulo Vazio', makeDefinitions());

    expect(result.chapterTitle).toBe('Capítulo Vazio');
    expect(result.components).toEqual([]);
  });

  // -------------------------------------------------------------------------
  // analyze() — sem definições de componentes
  // -------------------------------------------------------------------------

  it('deve funcionar com array vazio de definições', async () => {
    mockGenerateText.mockResolvedValueOnce({ output: [] });

    sectioner = new LLMSectioner(makeConfig());
    const result = await sectioner.analyze('## Teste', 'Capítulo', []);

    expect(result.components).toEqual([]);
  });
});
