import test from 'node:test';
import assert from 'node:assert/strict';
import { crosswalk } from '../core/crosswalk.js';

test('Crosswalk: Maps key repealed IPC provisions to BNS 2023 equivalents', () => {
  const cases = [
    { ipc: '302', expectedBns: '103(1)' },
    { ipc: '420', expectedBns: '318(4)' },
    { ipc: '376', expectedBns: '64' },
    { ipc: '304A', expectedBns: '106(1)' },
    { ipc: '498A', expectedBns: '85' },
    { ipc: '124A', expectedBns: '152' },
    { ipc: '379', expectedBns: '303(2)' }
  ];

  for (const item of cases) {
    const res = crosswalk.translateIpc(item.ipc);
    assert.ok(res, `IPC ${item.ipc} must have a valid mapping`);
    assert.equal(res.bnsSection, item.expectedBns, `IPC ${item.ipc} must map to BNS ${item.expectedBns}`);
  }
});

test('Crosswalk: Handles invalid or out-of-scope IPC codes gracefully', () => {
  const invalid = crosswalk.translateIpc('9999');
  assert.equal(invalid, null);
});
