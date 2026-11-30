import { telemetryEngine } from '../src/core/telemetry.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body || '{}'); } catch (e) { body = {}; }
  }
  if (!body || Object.keys(body).length === 0) {
    body = await new Promise((resolve) => {
      let str = '';
      const timer = setTimeout(() => resolve({}), 250);
      req.on('data', chunk => str += chunk);
      req.on('end', () => {
        clearTimeout(timer);
        try { resolve(JSON.parse(str || '{}')); } catch (e) { resolve({}); }
      });
      req.on('error', () => {
        clearTimeout(timer);
        resolve({});
      });
    });
  }

  const query = (body && body.query) || '';
  if (!query.trim()) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ error: 'Query text is required' }));
  }

  try {
    const result = await telemetryEngine.executePipeline(query);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify(result));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ error: err.message }));
  }
}
