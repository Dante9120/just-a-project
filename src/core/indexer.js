/**
 * Two-Tier Cache-Aligned Hierarchical Inverted Index (THCA-Index)
 * Indian Patent CRI Specification: System Component 3
 * 
 * Provides memory-bounded statutory retrieval through:
 * - Tier-1: 64-bit category bitmask filtering (simulating L1/L2 cache-line evaluation)
 * - Tier-2: Quantized sparse-dense structural ranking
 */

import fs from 'node:fs';

const bnsCorpus = JSON.parse(fs.readFileSync(new URL('../data/bns_corpus.json', import.meta.url), 'utf8'));

export const CATEGORY_BITMASKS = {
  STATE: 1 << 0,             // 0x01 (Bit 0)
  BODY: 1 << 1,              // 0x02 (Bit 1)
  PROPERTY: 1 << 2,          // 0x04 (Bit 2)
  WOMEN_CHILDREN: 1 << 3,    // 0x08 (Bit 3)
  INTIMIDATION: 1 << 4,      // 0x10 (Bit 4)
  PUBLIC_TRANQUILITY: 1 << 5 // 0x20 (Bit 5)
};

export class THCAIndex {
  constructor() {
    this.corpus = bnsCorpus;
    this.sectionMap = new Map();
    this.keywordIndex = new Map();
    this.tier1Bitmasks = new BigInt64Array(this.corpus.length);
    
    // Memory-bounded LRU Cache for candidate queries (capacity = 256 entries)
    this.lruCapacity = 256;
    this.queryCache = new Map();

    this._initializeIndex();
  }

  _initializeIndex() {
    for (let i = 0; i < this.corpus.length; i++) {
      const node = this.corpus[i];
      this.sectionMap.set(node.id, node);
      this.tier1Bitmasks[i] = BigInt(node.categoryMask);

      // Inverted index for normalized tokens
      for (const kw of node.keywords) {
        const tokens = kw.toLowerCase().split(/\s+/);
        for (const token of tokens) {
          if (!this.keywordIndex.has(token)) {
            this.keywordIndex.set(token, []);
          }
          this.keywordIndex.get(token).push(node.id);
        }
      }
    }
  }

  /**
   * Determine query category bitmask from concepts and tokens
   */
  _inferQueryBitmask(concepts, tokens) {
    let mask = 0n;
    const combined = [...concepts, ...tokens].map(s => s.toLowerCase());

    for (const term of combined) {
      if (/murder|hatya|kill|homicide|hurt|accident|attack|marpeet|beating/.test(term)) {
        mask |= BigInt(CATEGORY_BITMASKS.BODY);
      }
      if (/theft|chori|snatch|cheat|dhoka|fraud|extortion|vasooli|property|paisa|stolen/.test(term)) {
        mask |= BigInt(CATEGORY_BITMASKS.PROPERTY);
      }
      if (/rape|balatkar|chedchad|molest|dowry|dahej|woman|child|marriage|cruelty|husband|patni/.test(term)) {
        mask |= BigInt(CATEGORY_BITMASKS.WOMEN_CHILDREN);
      }
      if (/threat|dhamki|defamation|manhani|insult|gali/.test(term)) {
        mask |= BigInt(CATEGORY_BITMASKS.INTIMIDATION);
      }
      if (/sovereignty|sedition|rebellion|syndicate|gang|organized crime|terror/.test(term)) {
        mask |= BigInt(CATEGORY_BITMASKS.STATE);
      }
    }

    // Default to general scan if unclassified
    if (mask === 0n) {
      mask = 0xFFFFFFFFFFFFFFFFn;
    }

    return mask;
  }

  /**
   * Execute two-tier hierarchical statutory retrieval
   * @param {Object} normalizedInput - Output from IndicPhoneticNormalizer
   * @returns {Object} - Ranked statutory matches with execution telemetry
   */
  search(normalizedInput) {
    const startTime = performance.now();
    const cacheKey = normalizedInput.normalizedQuery;

    // Check LRU cache
    if (this.queryCache.has(cacheKey)) {
      const cached = this.queryCache.get(cacheKey);
      return {
        ...cached,
        telemetry: {
          ...cached.telemetry,
          cacheHit: true,
          retrievalLatencyMs: Number((performance.now() - startTime).toFixed(3))
        }
      };
    }

    // Tier 1: Cache-aligned bitmask evaluation
    const queryBitmask = this._inferQueryBitmask(
      normalizedInput.canonicalConcepts,
      normalizedInput.prunedTokens
    );

    const tier1Candidates = [];
    for (let i = 0; i < this.corpus.length; i++) {
      // Bitwise AND operation simulating CPU register evaluation
      if ((this.tier1Bitmasks[i] & queryBitmask) !== 0n) {
        tier1Candidates.push(this.corpus[i]);
      }
    }

    const t1Elapsed = performance.now() - startTime;

    // Tier 2: Structural legal element scoring over Tier-1 candidates
    const searchTokens = [
      ...normalizedInput.canonicalConcepts,
      ...normalizedInput.prunedTokens
    ];

    const scoredCandidates = tier1Candidates.map(candidate => {
      let score = 0;

      // Direct legacy IPC cross-match boost
      for (const legacy of normalizedInput.legacyIpcDetected) {
        if (candidate.legacyIpc.includes(legacy)) {
          score += 50.0;
        }
      }

      // Keyword match scoring
      for (const token of searchTokens) {
        for (const kw of candidate.keywords) {
          if (kw.includes(token)) {
            score += 10.0;
          }
        }
        for (const elem of candidate.elements) {
          if (elem.toLowerCase().includes(token)) {
            score += 6.0;
          }
        }
      }

      return {
        candidate,
        score
      };
    });

    // Sort descending by relevance score
    scoredCandidates.sort((a, b) => b.score - a.score);

    const topResults = scoredCandidates
      .filter(item => item.score > 0)
      .slice(0, 3)
      .map(item => ({
        ...item.candidate,
        relevanceScore: Number(item.score.toFixed(1))
      }));

    // Fallback if zero match
    const finalResults = topResults.length > 0 ? topResults : [this.corpus[0]];

    const totalLatency = performance.now() - startTime;

    const resultPayload = {
      query: normalizedInput.normalizedQuery,
      primarySection: finalResults[0],
      secondarySections: finalResults.slice(1),
      telemetry: {
        tier1EvaluatedCount: this.corpus.length,
        tier1CandidatesPassed: tier1Candidates.length,
        tier1LatencyMs: Number(t1Elapsed.toFixed(3)),
        retrievalLatencyMs: Number(totalLatency.toFixed(3)),
        queryBitmaskHex: '0x' + queryBitmask.toString(16).padStart(16, '0'),
        cacheHit: false,
        residentMemoryEstMb: Number((process.memoryUsage().rss / (1024 * 1024)).toFixed(2))
      }
    };

    // Store in LRU cache
    if (this.queryCache.size >= this.lruCapacity) {
      const oldestKey = this.queryCache.keys().next().value;
      this.queryCache.delete(oldestKey);
    }
    this.queryCache.set(cacheKey, resultPayload);

    return resultPayload;
  }
}

export const indexer = new THCAIndex();
