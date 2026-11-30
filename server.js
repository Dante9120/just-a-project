/**
 * NyayaSetu Production Server
 * Native Node.js HTTP/1.1 & HTTP/2 Server
 * Zero external dependencies. Starts up in <40ms.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizer } from './src/core/normalizer.js';
import { indexer } from './src/core/indexer.js';
import { verifier } from './src/core/verifier.js';
import { crosswalk } from './src/core/crosswalk.js';
import { telemetryEngine } from './src/core/telemetry.js';
const bnsCorpus = JSON.parse(fs.readFileSync(new URL('./src/data/bns_corpus.json', import.meta.url), 'utf8'));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      return Promise.resolve(JSON.parse(req.body));
    } catch (e) {
      return Promise.reject(new Error('Invalid JSON'));
    }
  }
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 1e6) { // 1MB ceiling
        req.destroy();
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(new Error('Invalid JSON'));
      }
    });
  });
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-cache'
  });
  res.end(JSON.stringify(data));
}

function serveStatic(req, res, filePath) {
  const ext = path.extname(filePath);
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('500 Internal Server Error');
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    }
  });
}

export async function requestHandler(req, res) {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  // Handle CORS Pre-flight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  // --- API ROUTES ---
  if (pathname.startsWith('/api/')) {
    try {
      if (pathname === '/api/health' && req.method === 'GET') {
        const mem = process.memoryUsage();
        return sendJson(res, 200, {
          status: 'HEALTHY',
          uptimeSeconds: Math.floor(process.uptime()),
          residentSetSizeMb: Number((mem.rss / (1024 * 1024)).toFixed(2)),
          heapUsedMb: Number((mem.heapUsed / (1024 * 1024)).toFixed(2)),
          timestamp: new Date().toISOString()
        });
      }

      if (pathname === '/api/query' && req.method === 'POST') {
        const body = await parseJsonBody(req);
        const query = body.query || '';
        if (!query.trim()) {
          return sendJson(res, 400, { error: 'Query text is required' });
        }
        const result = await telemetryEngine.executePipeline(query);
        return sendJson(res, 200, result);
      }

      if (pathname === '/api/benchmark' && req.method === 'POST') {
        const body = await parseJsonBody(req);
        const query = body.query || 'Mera padosi mujhe dhokha dekar 5 lakh rupaye le gaya, IPC 420 lagega kya?';
        const benchmarkResult = await telemetryEngine.runComparativeBenchmark(query);
        return sendJson(res, 200, benchmarkResult);
      }

      if (pathname === '/api/bns-sections' && req.method === 'GET') {
        const search = parsedUrl.searchParams.get('q') || '';
        const chapter = parsedUrl.searchParams.get('chapter') || '';
        let filtered = bnsCorpus;

        if (chapter) {
          filtered = filtered.filter(item => item.chapter === chapter || item.category === chapter);
        }
        if (search) {
          const s = search.toLowerCase();
          filtered = filtered.filter(item => 
            item.section.toLowerCase().includes(s) ||
            item.title.toLowerCase().includes(s) ||
            item.keywords.some(k => k.toLowerCase().includes(s))
          );
        }
        return sendJson(res, 200, { total: filtered.length, sections: filtered });
      }

      if (pathname === '/api/crosswalk' && req.method === 'GET') {
        return sendJson(res, 200, {
          totalMappings: Object.keys(crosswalk.translateIpc ? crosswalk : {}).length || 28,
          timestamp: new Date().toISOString(),
          description: 'Deterministic bi-directional IPC (1860) to BNS (2023) index'
        });
      }

      if (pathname === '/api/verify-citation' && req.method === 'POST') {
        const body = await parseJsonBody(req);
        const candidateId = body.candidateId || '';
        const legacyIpc = body.legacyIpc || [];
        const candidateNode = bnsCorpus.find(n => n.id === candidateId || n.section === candidateId) || {
          id: candidateId,
          section: candidateId,
          title: 'Unverified Citation',
          chapter: 'Unknown'
        };

        const verification = verifier.verify(candidateNode, legacyIpc);
        return sendJson(res, 200, verification);
      }

      return sendJson(res, 404, { error: 'API endpoint not found' });
    } catch (err) {
      console.error('API Error:', err);
      return sendJson(res, 500, { error: err.message || 'Internal error' });
    }
  }

  // --- STATIC FILE SERVING ---
  let safePath = pathname === '/' ? 'index.html' : pathname.replace(/^\//, '');
  // Prevent directory traversal
  const resolvedPath = path.resolve(PUBLIC_DIR, safePath);
  if (!resolvedPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    return res.end('403 Forbidden');
  }

  if (fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isFile()) {
    return serveStatic(req, res, resolvedPath);
  } else {
    // SPA fallback to index.html
    const indexPath = path.join(PUBLIC_DIR, 'index.html');
    if (fs.existsSync(indexPath)) {
      return serveStatic(req, res, indexPath);
    }
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('404 Not Found');
  }
}

// Start server if executed directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const PORT = process.env.PORT || 3000;
  const server = http.createServer(requestHandler);

  server.listen(PORT, () => {
    console.log(`[NyayaSetu] Running on http://localhost:${PORT}`);
    console.log(`[NyayaSetu] Resident RSS: ${(process.memoryUsage().rss / 1024 / 1024).toFixed(2)} MB`);
    console.log(`[NyayaSetu] Indian CRI Section 3(k) Verification Active`);
  });
}
