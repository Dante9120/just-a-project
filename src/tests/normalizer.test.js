import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizer } from '../core/normalizer.js';

test('Normalizer: Prunes conversational Indic noise by > 40%', () => {
  const query = 'Mera padosi mujhe dhokha dekar 5 lakh rupaye le gaya aur wapas nahi kar raha, IPC 420 lagega kya?';
  const result = normalizer.process(query);

  assert.ok(result.metrics.rawTokens >= 15, 'Should count raw tokens accurately');
  assert.ok(result.metrics.prunedTokens < result.metrics.rawTokens, 'Pruned count should be strictly smaller');
  assert.ok(result.metrics.pruningRatio >= 40.0, `Pruning ratio must exceed 40%, got ${result.metrics.pruningRatio}%`);
  assert.ok(result.canonicalConcepts.includes('cheating'), 'Should extract canonical concept cheating');
  assert.deepEqual(result.legacyIpcDetected, ['420'], 'Should detect legacy IPC 420 mention');
  assert.ok(result.metrics.processingTimeMs < 5.0, 'Phonetic normalization must execute in < 5ms');
});

test('Normalizer: Handles multi-word phonetic clusters (e.g., chain chheen li -> snatching)', () => {
  const query = 'Bike par do ladke aaye aur chain chheen li meri';
  const result = normalizer.process(query);

  assert.ok(result.canonicalConcepts.includes('snatching') || result.prunedTokens.includes('snatching'), 'Should identify snatching cluster');
  assert.ok(result.metrics.processingTimeMs < 2.0, 'Sub-2ms execution');
});

test('Normalizer: Memory safety on large buffer inputs', () => {
  const hugeInput = 'dhoka '.repeat(5000);
  const result = normalizer.process(hugeInput);
  
  assert.ok(result.metrics.byteBufferAllocated <= 8192, 'Must enforce ring buffer ceiling');
});
