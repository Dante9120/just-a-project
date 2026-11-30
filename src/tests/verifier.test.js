import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { verifier } from '../core/verifier.js';

const bnsCorpus = JSON.parse(fs.readFileSync(new URL('../data/bns_corpus.json', import.meta.url), 'utf8'));

test('Verifier: Validates canonical BNS section against Gazette SHA-256 digest', () => {
  const node = bnsCorpus.find(n => n.id === 'BNS_103_1');
  const result = verifier.verify(node, []);

  assert.equal(result.status, 'CANONICAL_VERIFIED');
  assert.equal(result.verificationProof.membershipBitmaskPassed, true);
  assert.equal(result.verificationProof.hallucinationSuppressed, false);
  assert.ok(result.canonicalCitation.gazetteDigest.startsWith('SHA256:'));
});

test('Verifier: Suppresses fabricated/hallucinated section node', () => {
  const fakeNode = {
    id: 'BNS_9999_FAKE',
    section: 'Section 9999',
    title: 'Phantom Non-Existent Section',
    elements: []
  };

  const result = verifier.verify(fakeNode, []);
  assert.equal(result.status, 'FALLBACK_APPLIED');
  assert.equal(result.verificationProof.hallucinationSuppressed, true);
  assert.equal(result.verificationProof.membershipBitmaskPassed, false);
  assert.ok(result.canonicalCitation.section !== 'Section 9999', 'Should replace with canonical fallback');
});

test('Verifier: Intercepts legacy IPC 420 and translates to BNS 318(4)', () => {
  const defaultNode = bnsCorpus[0];
  const result = verifier.verify(defaultNode, ['420']);

  assert.equal(result.status, 'TRANSLATED_AND_VERIFIED');
  assert.equal(result.canonicalCitation.section, '318(4)');
  assert.equal(result.verificationProof.crosswalkApplied, true);
});
