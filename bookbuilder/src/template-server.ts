import { createServer, type IncomingMessage, type ServerResponse } from 'http';
import { join, extname } from 'path';
import { readFile, readdir } from 'fs/promises';
import { existsSync } from 'fs';
import { logger } from './logger.js';

const COMPONENTS_DIR = join(process.cwd(), 'src', 'components');
const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
};

export class TemplateServer {
  private port: number;
  private server: ReturnType<typeof createServer> | null = null;

  constructor(port = 3000) {
    this.port = port;
  }

  async start(): Promise<void> {
    this.server = createServer((req, res) => this.handleRequest(req, res));

    return new Promise((resolve) => {
      this.server!.listen(this.port, () => {
        logger.info({ port: this.port }, 'Template HTTP server iniciado');
        console.warn(`   http://localhost:${this.port}/`);
        resolve();
      });
    });
  }

  async stop(): Promise<void> {
    return new Promise((resolve) => {
      if (this.server) {
        this.server.close(() => resolve());
      } else {
        resolve();
      }
    });
  }

  // eslint-disable-next-line complexity
  private async handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = req.url ?? '/';
    const method = req.method ?? 'GET';

    try {
      if (method === 'GET' && url === '/') { return this.serveIndex(res); }
      if (method === 'GET' && url === '/api/components') { return this.serveComponentList(res); }
      if (method === 'GET' && url === '/api/health') { return this.serveHealth(res); }
      if (method === 'GET' && url.startsWith('/api/component/')) {
        const name = url.replace('/api/component/', '');
        return this.serveComponentHTML(name, res);
      }
      if (method === 'GET' && url.startsWith('/static/')) {
        const filePath = url.replace('/static/', '');
        return this.serveStatic(filePath, res);
      }
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Not Found', url }));
    } catch (err) {
      logger.error({ error: (err as Error).message, url }, 'erro template server');
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: (err as Error).message }));
    }
  }

  private async serveIndex(res: ServerResponse): Promise<void> {
    const html = [
      '<!DOCTYPE html>',
      '<html lang="pt-BR">',
      '<head><meta charset="UTF-8"><title>BookBuilder - Template Server</title>',
      '<style>',
      '*{margin:0;padding:0;box-sizing:border-box}',
      'body{font-family:Georgia,serif;padding:20mm;background:#f5f5f5;color:#2d3436}',
      'h1{font-size:24pt;margin-bottom:5mm;color:#1a1a2e}',
      'p{font-size:12pt;line-height:1.6;margin-bottom:3mm}',
      'a{color:#2980b9;text-decoration:none;font-size:12pt}',
      'a:hover{text-decoration:underline}',
      '.card{background:white;border-radius:4px;padding:5mm;margin-bottom:4mm;box-shadow:0 1px 4px rgba(0,0,0,0.1)}',
      '.card h3{font-size:14pt;margin-bottom:2mm}',
      '</style></head><body>',
      '<h1>BookBuilder - Template Server</h1>',
      '<div class="card"><h3>Componentes</h3>',
      '<p><a href="/api/components">/api/components</a> - lista JSON</p>',
      '<p><a href="/api/component/TheoryText">/api/component/TheoryText</a> - preview</p>',
      '<p><a href="/api/component/Mixed">/api/component/Mixed</a> - Mixed</p>',
      '</div>',
      '<div class="card"><h3>Saude</h3>',
      '<p><a href="/api/health">/api/health</a></p>',
      '</div>',
      '</body></html>',
    ].join('\n');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  }

  private async serveComponentList(res: ServerResponse): Promise<void> {
    const entries = await readdir(COMPONENTS_DIR, { withFileTypes: true });
    const components: Array<{ name: string; description: string; fullPage: boolean }> = [];

    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name === 'theme') continue;
      try {
        const m = JSON.parse(await readFile(join(COMPONENTS_DIR, entry.name, 'manifest.json'), 'utf-8'));
        components.push({ name: m.name, description: m.description, fullPage: m.constraints?.fullPage ?? false });
      } catch { /* skip */ }
    }

    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ components, count: components.length }, null, 2));
  }

  // eslint-disable-next-line complexity
  private async serveComponentHTML(name: string, res: ServerResponse): Promise<void> {
    const componentDir = join(COMPONENTS_DIR, name);
    if (!existsSync(componentDir)) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: `Componente "${name}" nao encontrado` }));
      return;
    }

    try {
      const manifest = JSON.parse(await readFile(join(componentDir, 'manifest.json'), 'utf-8'));

      const themeDir = join(COMPONENTS_DIR, 'theme');
      const cssFiles = ['variables.css', 'print.css', 'page-layout.css'];
      let themeCSS = '';
      for (const file of cssFiles) {
        try { themeCSS += await readFile(join(themeDir, file), 'utf-8') + '\n'; } catch { /* skip */ }
      }

      const html = [
        '<!DOCTYPE html>',
        '<html lang="pt-BR">',
        '<head><meta charset="UTF-8"><title>' + manifest.name + '</title><style>' + themeCSS + '</style></head>',
        '<body>',
        '<div class="page" style="padding:20mm 15mm">',
        '<h1 style="font-family:Georgia;font-size:18pt;margin-bottom:5mm">Componente: ' + manifest.name + '</h1>',
        '<p style="font-family:Georgia;font-size:10pt;color:#636e72;margin-bottom:3mm">' + manifest.description + '</p>',
        '<p style="font-family:monospace;font-size:9pt;color:#b2bec3;margin-bottom:5mm">',
        'fullPage: ' + (manifest.constraints?.fullPage ? 'sim' : 'nao') + ' | ',
        'canSharePage: ' + (manifest.constraints?.canSharePage ? 'sim' : 'nao') + ' | ',
        'minHeight: ' + (manifest.constraints?.minHeightMm ?? 'N/A') + 'mm | ',
        'maxHeight: ' + (manifest.constraints?.maxHeightMm ?? 'N/A') + 'mm',
        '</p><hr style="border:none;border-top:0.5pt solid #dfe6e9;margin-bottom:5mm" />',
        '<p><em>Preview do componente. Renderizado via Svelte SSR.</em></p>',
        '</div></body></html>',
      ].join('\n');

      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: (err as Error).message }));
    }
  }

  private async serveHealth(res: ServerResponse): Promise<void> {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', uptime: process.uptime(), node: process.version }));
  }

  private async serveStatic(filePath: string, res: ServerResponse): Promise<void> {
    const fullPath = join(process.cwd(), 'src', 'components', 'theme', filePath);
    if (!existsSync(fullPath)) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'File not found' }));
      return;
    }
    const ext = extname(filePath);
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
    const content = await readFile(fullPath, 'utf-8');
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  }
}
