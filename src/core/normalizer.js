/**
 * Ring-Buffered Indic Phonetic Normalizer & Pruner (RB-IPNP)
 * Indian Patent CRI Specification: System Component 1
 * 
 * Implements deterministic token normalization and conversational noise pruning
 * over multilingual and code-mixed (Hinglish/Indic) statutory queries.
 */

import fs from 'node:fs';

const lexicon = JSON.parse(fs.readFileSync(new URL('../data/indic_lexicon.json', import.meta.url), 'utf8'));

export class IndicPhoneticNormalizer {
  constructor(bufferCapacity = 8192) {
    this.bufferCapacity = bufferCapacity;
    this.stopTokenSet = new Set(lexicon.stopTokens.map(t => t.toLowerCase()));
    this.clusterMap = new Map();

    // Invert phonetic cluster mapping for O(1) lookup
    for (const [canonical, variants] of Object.entries(lexicon.phoneticClusters)) {
      for (const variant of variants) {
        this.clusterMap.set(variant.toLowerCase(), canonical);
      }
    }
  }

  /**
   * Process incoming text stream through simulated ring-buffer
   * @param {string} rawInput - Multilingual query string
   * @returns {Object} - Pruned tokens, canonical concepts, IPC references, and telemetry
   */
  process(rawInput) {
    const startTime = performance.now();

    if (!rawInput || typeof rawInput !== 'string') {
      return {
        normalizedQuery: '',
        prunedTokens: [],
        canonicalConcepts: [],
        legacyIpcDetected: [],
        metrics: { rawTokens: 0, prunedTokens: 0, pruningRatio: 0, processingTimeMs: 0 }
      };
    }

    // 1. Buffer boundary validation (simulating ring-buffer capacity check)
    const byteLength = Buffer.byteLength(rawInput, 'utf8');
    const safeInput = byteLength > this.bufferCapacity 
      ? rawInput.slice(0, Math.floor(this.bufferCapacity / 2)) 
      : rawInput;

    const lower = safeInput.toLowerCase();

    // 2. Extract legacy IPC (Indian Penal Code 1860) section mentions
    const legacyIpcDetected = [];
    for (const item of lexicon.ipcRegexPatterns) {
      const regex = new RegExp(item.pattern, item.flag);
      let match;
      while ((match = regex.exec(lower)) !== null) {
        const sec = match[1].toUpperCase();
        if (!legacyIpcDetected.includes(sec)) {
          legacyIpcDetected.push(sec);
        }
      }
    }

    // 3. Tokenize into raw word units (preserving Indic and Latin scripts)
    const rawTokens = lower
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter(Boolean);

    // 4. Noise pruning and phonetic cluster resolution
    const prunedTokens = [];
    const canonicalConcepts = new Set();

    for (let i = 0; i < rawTokens.length; i++) {
      const token = rawTokens[i];

      // Check multi-word cluster patterns (2-word n-gram lookahead)
      if (i < rawTokens.length - 1) {
        const bigram = `${token} ${rawTokens[i + 1]}`;
        if (this.clusterMap.has(bigram)) {
          const concept = this.clusterMap.get(bigram);
          canonicalConcepts.add(concept);
          prunedTokens.push(concept);
          i++; // Skip next token
          continue;
        }
      }

      // Check 1-word cluster
      if (this.clusterMap.has(token)) {
        const concept = this.clusterMap.get(token);
        canonicalConcepts.add(concept);
        prunedTokens.push(concept);
        continue;
      }

      // Skip conversational stop-words
      if (this.stopTokenSet.has(token)) {
        continue;
      }

      // Retain legal / numeric / meaningful terms
      if (token.length > 2 || /^\d+$/.test(token)) {
        prunedTokens.push(token);
      }
    }

    const elapsed = performance.now() - startTime;
    const rawCount = rawTokens.length || 1;
    const prunedCount = prunedTokens.length;
    const pruningRatio = Math.max(0, ((rawCount - prunedCount) / rawCount) * 100);

    return {
      normalizedQuery: prunedTokens.join(' '),
      prunedTokens,
      canonicalConcepts: Array.from(canonicalConcepts),
      legacyIpcDetected,
      metrics: {
        rawTokens: rawCount,
        prunedTokens: prunedCount,
        pruningRatio: Number(pruningRatio.toFixed(1)),
        processingTimeMs: Number(elapsed.toFixed(3)),
        byteBufferAllocated: Math.min(byteLength, this.bufferCapacity)
      }
    };
  }
}

export const normalizer = new IndicPhoneticNormalizer();
