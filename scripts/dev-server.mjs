#!/usr/bin/env node
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT_DIR, syncPhotosManifest } from './sync-photos.mjs';

const __filename = fileURLToPath(import.meta.url);
const PORT = Number(process.env.PORT) || 8000;
const HOST = process.env.HOST || 'localhost';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function resolveStaticPath(urlPathname) {
  const decoded = decodeURIComponent(urlPathname);
  const cleanRel = decoded.replace(/^\/+/, '').replace(/\/+$/, '');

  // 1. Direct file match (CSS, JS, images, manifest, etc.)
  if (cleanRel) {
    const direct = path.resolve(ROOT_DIR, cleanRel);
    if (direct !== ROOT_DIR && !direct.startsWith(`${ROOT_DIR}${path.sep}`)) {
      return null;
    }
    if (fs.existsSync(direct) && fs.statSync(direct).isFile()) {
      return direct;
    }
  }

  // 2. Clean route rewrites matching firebase.json:
  //    /configs, /configs/{id} -> configs/index.html
  //    /, /{id}                 -> index.html
  const segments = cleanRel ? cleanRel.split('/').filter(Boolean) : [];
  if (segments.length >= 1 && segments.length <= 2 && segments[0].toLowerCase() === 'configs') {
    return path.join(ROOT_DIR, 'configs', 'index.html');
  }

  if (segments.length <= 2) {
    return path.join(ROOT_DIR, 'index.html');
  }

  return null;
}

export function createDevServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    if (pathname === '/api/manifest' && req.method === 'GET') {
      const { photos, music, sprites } = syncPhotosManifest();
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(JSON.stringify({ ok: true, photos, music, sprites }, null, 2));
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method not allowed');
      return;
    }

    const filePath = resolveStaticPath(pathname);
    if (!filePath) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-store',
    });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    fs.createReadStream(filePath).pipe(res);
  });
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  syncPhotosManifest();
  const server = createDevServer();
  server.listen(PORT, HOST, () => {
    console.log('Birthday local server running:');
    console.log(`  Default wish:   http://${HOST}:${PORT}/`);
    console.log(`  Wish by ID:     http://${HOST}:${PORT}/1`);
    console.log(`  All configs:    http://${HOST}:${PORT}/configs`);
  });
}
