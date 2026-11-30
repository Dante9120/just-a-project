import { renderPipelineWaterfall, renderBitmaskVisualizer } from './charts.js';

// DOM Elements
const queryInput = document.getElementById('queryInput');
const btnAnalyze = document.getElementById('btnAnalyze');
const btnRunBenchmark = document.getElementById('btnRunBenchmark');
const presetChips = document.querySelectorAll('.preset-chip');
const tabs = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

// State
let currentTelemetry = null;

// Presets data
const PRESET_QUERIES = {
  'cheating': 'Mera padosi mujhe dhokha dekar 5 lakh rupaye le gaya aur wapas nahi kar raha, IPC 420 lagega kya?',
  'snatching': 'Bhai kal raat bike par do ladke aaye aur meri behan ka mobile phone hath se jhapatta maar kar chheen le gaye.',
  'hitrun': 'Ek tez raftaar car ne bike ko takkar maari jisse rider ki maut ho gayi, aur car driver police ko inform kiye bina bhag gaya.',
  'domestic': 'Sasural wale dahej ke liye patni ko lagatar physical aur mental torture kar rahe hain, IPC 498A me complaint karni hai.',
  'murder': 'A group of five or more persons attacked in mob lynching and intentionally killed a man on grounds of personal belief.'
};

// Tab Switching
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(t => t.classList.remove('active'));
    tabContents.forEach(c => c.style.display = 'none');
    
    tab.classList.add('active');
    const target = tab.getAttribute('data-tab');
    const el = document.getElementById(`tab-${target}`);
    if (el) el.style.display = 'block';
  });
});

// Preset selection
presetChips.forEach(chip => {
  chip.addEventListener('click', () => {
    const key = chip.getAttribute('data-preset');
    if (PRESET_QUERIES[key]) {
      queryInput.value = PRESET_QUERIES[key];
      executeQuery(PRESET_QUERIES[key]);
    }
  });
});

// Analyze Query Execution
async function executeQuery(queryText) {
  if (!queryText.trim()) return;

  btnAnalyze.disabled = true;
  btnAnalyze.innerText = 'Evaluating Pipeline...';

  try {
    const res = await fetch('/api/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: queryText })
    });

    const data = await res.json();
    if (data.error) throw new Error(data.error);

    currentTelemetry = data.telemetry;
    renderStatutoryResult(data);
    renderLiveTelemetry(data);
  } catch (err) {
    console.error('Execution error:', err);
    alert('Query analysis failed: ' + err.message);
  } finally {
    btnAnalyze.disabled = false;
    btnAnalyze.innerText = 'Analyze Statutory Provision';
  }
}

// Render Results
function renderStatutoryResult(data) {
  const resultContainer = document.getElementById('statutoryResultContainer');
  if (!resultContainer) return;

  const citation = data.verifiedCitation.canonicalCitation;
  const proof = data.verifiedCitation.verificationProof;
  const legacyFound = data.normResult.legacyIpcDetected;

  let badgesHtml = `
    <span class="badge badge-bns">BNS § ${citation.section}</span>
    <span class="badge ${citation.cognizable ? 'badge-cognizable' : 'badge-bailable'}">
      ${citation.cognizable ? 'COGNIZABLE' : 'NON-COGNIZABLE'}
    </span>
    <span class="badge ${citation.bailable ? 'badge-bailable' : 'badge-non-bailable'}">
      ${citation.bailable ? 'BAILABLE' : 'NON-BAILABLE'}
    </span>
  `;

  if (citation.legacyIpcEquivalents && citation.legacyIpcEquivalents.length > 0) {
    badgesHtml += `<span class="badge badge-ipc">REPLACES IPC § ${citation.legacyIpcEquivalents.join(', ')}</span>`;
  }

  resultContainer.innerHTML = `
    <div class="statutory-card">
      <div class="statutory-badge-row">${badgesHtml}</div>
      <div class="section-title">${citation.title}</div>
      <div style="font-size: 12px; color: var(--text-muted);">${citation.enactment} • ${citation.chapterName} (Ch. ${citation.chapter})</div>
      
      <div class="section-punishment">
        <strong>Prescribed Punishment:</strong> ${citation.punishment}
        <br><span style="font-size: 11.5px; color: var(--text-muted);">Jurisdiction: Triable by ${citation.triableBy}</span>
      </div>

      <div style="font-size: 12px; font-weight: 600; color: var(--text-primary); margin-top: 4px;">Essential Legal Ingredients:</div>
      <ul class="elements-list">
        ${citation.essentialElements.map(e => `<li>${e}</li>`).join('')}
      </ul>

      <div class="gazette-quote">
        <strong>Official Gazette Extract:</strong> "${data.retrievalResult.primarySection.gazetteText}"
      </div>

      <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: var(--text-muted); padding-top: 8px; border-top: 1px solid var(--border-subtle);">
        <span>VERIFICATION STATUS: <strong style="color: var(--accent-emerald);">${data.verifiedCitation.status}</strong></span>
        <span class="mono">${citation.gazetteDigest}</span>
      </div>
    </div>
  `;
}

function renderLiveTelemetry(data) {
  const t = data.telemetry;
  const n = data.normResult.metrics;

  document.getElementById('metricLatency').innerText = `${t.totalLatencyMs} ms`;
  document.getElementById('metricMemory').innerText = `${t.residentMemoryMb} MB`;
  document.getElementById('metricTokens').innerText = `${n.prunedTokens} / ${n.rawTokens}`;
  document.getElementById('metricPruningRatio').innerText = `-${n.pruningRatio}%`;
  document.getElementById('metricBitmask').innerText = t.cacheAlignedBitmaskHex;

  renderPipelineWaterfall('pipelineWaterfall', t);
  renderBitmaskVisualizer('bitmaskVisualizer', t.cacheAlignedBitmaskHex);
}

// Benchmark Runner
async function runComparativeBenchmark() {
  const query = queryInput.value.trim() || 'Mera padosi mujhe dhokha dekar 5 lakh rupaye le gaya, IPC 420 lagega kya?';

  btnRunBenchmark.disabled = true;
  btnRunBenchmark.innerText = 'Benchmarking Prior Art vs NyayaSetu...';

  try {
    const res = await fetch('/api/benchmark', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query })
    });

    const bench = await res.json();
    renderBenchmarkResults(bench);
  } catch (err) {
    console.error('Benchmark failed:', err);
    alert('Benchmark execution error: ' + err.message);
  } finally {
    btnRunBenchmark.disabled = false;
    btnRunBenchmark.innerText = 'Run Comparative Benchmark';
  }
}

function renderBenchmarkResults(bench) {
  const container = document.getElementById('benchmarkComparisonTableBody');
  if (!container) return;

  container.innerHTML = `
    <tr class="highlight-row">
      <td><strong>NyayaSetu THCA Engine (Claimed Invention)</strong></td>
      <td class="mono" style="color: var(--accent-emerald);">${bench.nyaya.latencyMs} ms</td>
      <td class="mono" style="color: var(--accent-emerald);">${bench.nyaya.memoryMb} MB</td>
      <td class="mono">${bench.nyaya.tokensContext}</td>
      <td class="mono" style="color: var(--accent-emerald);">${bench.nyaya.hallucinationRate}</td>
      <td class="mono">${bench.nyaya.canonicalSection}</td>
    </tr>
    <tr>
      <td>${bench.baseline.architecture}</td>
      <td class="mono" style="color: var(--accent-red);">${bench.baseline.latencyMs} ms</td>
      <td class="mono" style="color: var(--accent-red);">${bench.baseline.memoryMb} MB</td>
      <td class="mono">${bench.baseline.tokensContext}</td>
      <td class="mono" style="color: var(--accent-red);">${bench.baseline.hallucinationRate}</td>
      <td class="mono">${bench.baseline.citationStatus}</td>
    </tr>
  `;

  document.getElementById('benchSpeedup').innerText = bench.technicalEffect.speedupFactor;
  document.getElementById('benchMemSaved').innerText = bench.technicalEffect.memorySavedPercent;
  document.getElementById('benchTokensSaved').innerText = bench.technicalEffect.tokenReductionPercent;
}

// IPC Converter tool
const ipcInput = document.getElementById('ipcInput');
const btnConvertIpc = document.getElementById('btnConvertIpc');
const ipcConvertResult = document.getElementById('ipcConvertResult');

if (btnConvertIpc && ipcInput) {
  btnConvertIpc.addEventListener('click', async () => {
    const val = ipcInput.value.trim();
    if (!val) return;
    try {
      const res = await fetch('/api/verify-citation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateId: val, legacyIpc: [val] })
      });
      const data = await res.json();
      const cite = data.canonicalCitation;
      ipcConvertResult.innerHTML = `
        <div style="background: var(--bg-primary); padding: 10px; border-radius: 4px; border-left: 3px solid var(--accent-blue); margin-top: 8px;">
          <strong>Repealed IPC § ${val}</strong> translates to <strong style="color: var(--accent-emerald);">BNS § ${cite.section}</strong>: ${cite.title}
          <div style="font-size: 11.5px; color: var(--text-muted); margin-top: 4px;">Punishment: ${cite.punishment}</div>
        </div>
      `;
    } catch (e) {
      ipcConvertResult.innerText = 'Conversion error: ' + e.message;
    }
  });
}

// Event Listeners
btnAnalyze.addEventListener('click', () => executeQuery(queryInput.value));
queryInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    executeQuery(queryInput.value);
  }
});
btnRunBenchmark.addEventListener('click', runComparativeBenchmark);

// Auto-run initial query on load
window.addEventListener('DOMContentLoaded', () => {
  executeQuery(queryInput.value);
  runComparativeBenchmark();
});
