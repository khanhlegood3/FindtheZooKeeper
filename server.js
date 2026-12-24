import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleApiRequest } from './server/apiHandler.js';

const rootDir = resolve(fileURLToPath(new URL('.', import.meta.url)));
const distDir = resolve(rootDir, 'dist');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function isSafeRegularFile(filePath) {
  try {
    if (!existsSync(filePath)) return false;
    const st = lstatSync(filePath);
    return st.isFile() && !st.isSymbolicLink();
  } catch {
    return false;
  }
}

export function createAppServer(options = {}) {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://localhost');
      if (url.pathname.startsWith('/api/')) {
        await handleApiRequest(req, res, options);
        return;
      }

      if (url.pathname === '/favicon.ico') {
        const faviconPng = resolve(distDir, 'favicon.png');
        if (isSafeRegularFile(faviconPng)) {
          res.setHeader('Content-Type', 'image/png');
          res.setHeader('Cache-Control', 'public, max-age=86400');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          if (req.method === 'HEAD') {
            res.end();
            return;
          }
          res.end(readFileSync(faviconPng));
          return;
        }
        res.statusCode = 204;
        res.end();
        return;
      }

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.statusCode = 405;
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.end('Method Not Allowed');
        return;
      }

      let decodedRaw = '/';
      try {
        decodedRaw = decodeURIComponent(url.pathname);
      } catch {
        res.statusCode = 400;
        res.end('Bad Request');
        return;
      }
      if (decodedRaw.includes('\0')) {
        res.statusCode = 400;
        res.end('Bad Request');
        return;
      }
      const segments = decodedRaw.split(/[\\/]+/).filter(Boolean);
      if (segments.some((seg) => seg.startsWith('.'))) {
        res.statusCode = 400;
        res.end('Bad Request');
        return;
      }

      const decodedPath = decodedRaw.replace(/^\/+/, '');
      const candidate = resolve(distDir, decodedPath);
      if (candidate !== distDir && !candidate.startsWith(distDir + sep)) {
        res.statusCode = 400;
        res.end('Bad Request');
        return;
      }

      const isFile = isSafeRegularFile(candidate);
      const spaIndex = resolve(distDir, 'index.html');
      const target = isFile
        ? candidate
        : !extname(candidate) && isSafeRegularFile(spaIndex)
          ? spaIndex
          : '';

      if (!target) {
        res.statusCode = 404;
        res.end('Not Found');
        return;
      }

      if (url.pathname.startsWith('/assets/')) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else if (target.endsWith('index.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      }

      const ext = extname(target).toLowerCase();
      res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      res.end(readFileSync(target));
    } catch (err) {
      console.error('Find the Zoo Keeper static request error:', err);
      if (!res.writableEnded) {
        res.statusCode = 500;
        res.end('Internal Server Error');
      }
    }
  });
}

const isDirectMain =
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isDirectMain) {
  const port = Number(process.env.PORT || 3000);
  createAppServer().listen(port, '0.0.0.0', () => {
    console.log(`Find the Zoo Keeper server listening on http://0.0.0.0:${port}`);
  });
}
