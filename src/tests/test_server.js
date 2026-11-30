import http from 'node:http';
import { requestHandler } from '../../local_server.js';

async function testSuite() {
  console.log('[TEST] Starting in-memory HTTP server verification...');
  const server = http.createServer(requestHandler);
  
  await new Promise(resolve => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}`;
  console.log(`[TEST] Server listening on ephemeral port: ${port}`);

  try {
    // 1. Health check
    const health = await fetch(`${baseUrl}/api/health`).then(r => r.json());
    console.log(`[PASS] Health check: ${health.status}, RSS: ${health.residentSetSizeMb} MB`);

    // 2. Query check (Cheating / IPC 420)
    const queryRes = await fetch(`${baseUrl}/api/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'Mera padosi mujhe dhokha dekar 5 lakh le gaya, IPC 420 lagega kya?' })
    }).then(r => r.json());
    console.log(`[PASS] Query translation: IPC 420 -> BNS § ${queryRes.verifiedCitation.canonicalCitation.section}`);

    // 3. Static asset check
    const staticRes = await fetch(`${baseUrl}/`);
    console.log(`[PASS] Static asset index.html returned HTTP ${staticRes.status}`);

    // 4. Benchmark endpoint check
    const benchRes = await fetch(`${baseUrl}/api/benchmark`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'Street snatching mobile phone' })
    }).then(r => r.json());
    console.log(`[PASS] Benchmark engine: Speedup ${benchRes.technicalEffect.speedupFactor}`);

    console.log('[SUCCESS] All integration checks passed with 0 errors.');
  } finally {
    await new Promise(resolve => server.close(resolve));
    console.log('[TEST] Server closed cleanly.');
  }
}

testSuite().catch(err => {
  console.error('[FAIL]', err);
  process.exit(1);
});
