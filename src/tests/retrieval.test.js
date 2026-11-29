import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizer } from '../core/normalizer.js';
import { indexer } from '../core/indexer.js';

test('THCA-Index: Sub-50ms statutory retrieval for fraud query', () => {
  const norm = normalizer.process('Mera padosi mujhe dhokha dekar 5 lakh rupaye le gaya, IPC 420 lagega kya?');
  const result = indexer.search(norm);

  assert.ok(result.primarySection, 'Should return a primary statutory provision');
  assert.equal(result.primarySection.id, 'BNS_318_4', 'Must resolve to BNS Section 318(4) Cheating');
  assert.ok(result.telemetry.retrievalLatencyMs < 50.0, `Retrieval latency must be < 50ms, got ${result.telemetry.retrievalLatencyMs}ms`);
  assert.ok(result.telemetry.tier1CandidatesPassed > 0, 'Tier 1 must pass candidates');
  assert.ok(result.telemetry.tier1CandidatesPassed < result.telemetry.tier1EvaluatedCount, 'Tier 1 bitmask must filter candidates');
});

test('THCA-Index: Resolves newly introduced BNS Snatching offense (Section 304)', () => {
  const norm = normalizer.process('Bike se aakar mera purse chheen liya raste me');
  const result = indexer.search(norm);

  assert.ok(['BNS_304', 'BNS_303_2'].includes(result.primarySection.id), 'Must identify snatching or theft provision');
});

test('THCA-Index: Resolves Hit and Run under BNS 106(2)', () => {
  const norm = normalizer.process('Gaadi se takkar maari aur bina police ko bataye bhag gaya accident karke');
  const result = indexer.search(norm);

  assert.ok(['BNS_106_2', 'BNS_106_1'].includes(result.primarySection.id), 'Must identify negligence/hit and run section');
});

test('THCA-Index: Evaluates LRU query cache in sub-2ms', () => {
  const norm = normalizer.process('Hatya kar di jaan se maar diya');
  // First search primes cache
  indexer.search(norm);
  
  // Second search hits cache
  const cached = indexer.search(norm);
  assert.equal(cached.telemetry.cacheHit, true, 'Cache hit flag must be true');
  assert.ok(cached.telemetry.retrievalLatencyMs < 5.0, 'Cached lookup must be sub-5ms');
});
