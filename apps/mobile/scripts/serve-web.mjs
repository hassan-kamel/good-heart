import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildWebSecurityHeaders } from './web-security-headers.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(__dirname, '../dist');
const port = Number(process.env.PORT || 8081);
const securityHeaders = buildWebSecurityHeaders({
  apiOrigin: process.env.EXPO_PUBLIC_API_URL,
});

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.map': 'application/json',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0] || '/');
    let filePath = path.normalize(
      path.join(dist, urlPath === '/' ? 'index.html' : urlPath),
    );
    // Directory jail: require a path.sep after dist (bare startsWith allows
    // siblings like …/dist-backup via /../dist-backup/…).
    const distRoot = dist.endsWith(path.sep) ? dist : dist + path.sep;
    if (filePath !== dist && !filePath.startsWith(distRoot)) {
      res.writeHead(403, securityHeaders).end('Forbidden');
      return;
    }

    let data;
    try {
      data = await readFile(filePath);
    } catch {
      // Expo Router static export + client navigations: fall back to SPA shell.
      data = await readFile(path.join(dist, 'index.html'));
      filePath = path.join(dist, 'index.html');
    }

    const ext = path.extname(filePath);
    res.writeHead(200, {
      'content-type': types[ext] || 'application/octet-stream',
      ...securityHeaders,
    });
    res.end(data);
  } catch {
    res.writeHead(500, securityHeaders).end('Internal Server Error');
  }
}).listen(port, '0.0.0.0', () => {
  console.log(`Sidq web listening on 0.0.0.0:${port}`);
});
