import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTypeScript } from './helpers/load-typescript.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let now = 1000;
const OriginalDate = Date;
class FixedDate extends OriginalDate { static now() { return now; } }
const mod = await loadTypeScript('src/lib/cache/queryCache.ts', { root, aliasRoot: path.join(root, 'src'), globals: { Date: FixedDate }, stubs: { '@/types/queryBuilder': { CompiledQueryPlan: {}, OrderRecord: {} } } });
const cache = new mod.QueryResultCache(100, 10);
const result = { records: [], totalCount: 0, pageCount: 1, page: 1, pageSize: 25, rowsScanned: 0, compiled: { sql: 'SELECT 1', parameters: [] } };

test('cache serves an entry before its expiry boundary', () => {
  now = 1000; cache.set('q', result); now = 1099; assert.equal(cache.get('q'), result);
});

test('cache evicts an entry at the exact expiry boundary', () => {
  now = 1000; cache.set('exact', result); now = 1100; assert.equal(cache.get('exact'), null); now = 1000; assert.equal(cache.get('exact'), null, 'expired entry was deleted even if the clock moves backward');
});

test('cache evicts an entry after expiry as well', () => {
  now = 1000; cache.set('later', result); now = 1101; assert.equal(cache.get('later'), null);
});

