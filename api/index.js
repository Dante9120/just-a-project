import fs from 'node:fs';
import { telemetryEngine } from '../src/core/telemetry.js';
import { verifier } from '../src/core/verifier.js';
import { crosswalk } from '../src/core/crosswalk.js';

const bnsCorpus = JSON.parse(fs.readFileSync(new URL('../src/data/bns_corpus.json', import.meta.url), 'utf8'));

export default async function handler(req, res) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  const url = new URL(req.url, `https://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  try {
    if (pathname.endsWith('/health') || pathname === '/api/health') {
      const mem = process.memoryUsage();
      const payload = {
        status: 'HEALTHY',
        uptimeSeconds: Math.floor(process.uptime()),
        residentSetSizeMb: Number((mem.rss / (1024 * 1024)).toFixed(2)),
        heapUsedMb: Number((mem.heapUsed / (1024 * 1024)).toFixed(2)),
        timestamp: new Date().toISOString()
      };
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify(payload));
    }

    if (pathname.endsWith('/query') || pathname === '/api/query') {
      let body = req.body;
      if (typeof body === 'string') {
        try { body = JSON.parse(body || '{}'); } catch (e) { body = {}; }
      }
      if (!body) {
        // Fallback for raw streams
        body = await new Promise((resolve) => {
          let str = '';
          req.on('data', chunk => str += chunk);
          req.on('end', () => {
            try { resolve(JSON.parse(str || '{}')); } catch (e) { resolve({}); }
          });
        });
      }
      const query = (body && body.query) || '';
      if (!query.trim()) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({ error: 'Query text is required' }));
      }
      const result = await telemetryEngine.executePipeline(query);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify(result));
    }

    if (pathname.endsWith('/benchmark') || pathname === '/api/benchmark') {
      let body = req.body;
      if (typeof body === 'string') {
        try { body = JSON.parse(body || '{}'); } catch (e) { body = {}; }
      }
      if (!body) {
        body = await new Promise((resolve) => {
          let str = '';
          req.on('data', chunk => str += chunk);
          req.on('end', () => {
            try { resolve(JSON.parse(str || '{}')); } catch (e) { resolve({}); }
          });
        });
      }
      const query = (body && body.query) || 'Mera padosi mujhe dhokha dekar 5 lakh rupaye le gaya, IPC 420 lagega kya?';
      const benchmarkResult = await telemetryEngine.runComparativeBenchmark(query);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify(benchmarkResult));
    }

    if (pathname.endsWith('/bns-sections') || pathname === '/api/bns-sections') {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ total: bnsCorpus.length, sections: bnsCorpus }));
    }

    if (pathname.endsWith('/verify-citation') || pathname === '/api/verify-citation') {
      let body = req.body;
      if (typeof body === 'string') {
        try { body = JSON.parse(body || '{}'); } catch (e) { body = {}; }
      }
      const candidateId = (body && body.candidateId) || '';
      const legacyIpc = (body && body.legacyIpc) || [];
      const candidateNode = bnsCorpus.find(n => n.id === candidateId || n.section === candidateId) || {
        id: candidateId,
        section: candidateId,
        title: 'Unverified Citation',
        chapter: 'Unknown'
      };
      const verification = verifier.verify(candidateNode, legacyIpc);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify(verification));
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({
      status: 'NyayaSetu Serverless API Online',
      endpoints: ['/api/query', '/api/benchmark', '/api/health']
    }));
  } catch (err) {
    console.error('API Error:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ error: err.message || 'Internal error' }));
  }
}
