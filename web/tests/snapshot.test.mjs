import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../../', import.meta.url);

test('the recorded motion and plot data match the exported snapshot', async () => {
  const hashes = JSON.parse(await readFile(new URL('snapshot-sha256.json', root)));
  const data = Object.entries(hashes).filter(([file]) => file.startsWith('assets/'));
  assert.ok(data.length > 0);
  for (const [file, expected] of data) {
    const bytes = await readFile(new URL(file, root));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), expected, file);
  }
});
