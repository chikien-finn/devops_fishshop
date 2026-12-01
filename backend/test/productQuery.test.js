import test from 'node:test';
import assert from 'node:assert';
import app from '../src/app.js';
import { buildProductQuery, buildSortOption } from '../src/features/products/product.service.js';
import {
  prepareSearchEntry,
  scoreSearchEntry,
  matchesProductFilters,
  sortSearchMatches,
  buildProductSearchTokens,
  buildSearchTokenConditions,
} from '../src/features/products/productSearch.js';

test('buildProductQuery defaults to active products and supports categories list', () => {
  const defaultQuery = buildProductQuery({});
  assert.strictEqual(defaultQuery.isActive, true);

  const suppliesQuery = buildProductQuery({ categories: 'food,accessory,tank' });
  assert.deepStrictEqual(suppliesQuery.category, { $in: ['food', 'accessory', 'tank'] });

  const adminAllQuery = buildProductQuery({ all: 'true', isActive: 'false' });
  assert.strictEqual(adminAllQuery.isActive, false);
});

test('buildProductQuery escapes regex in search and supports non-accented slug matching without touching description', () => {
  const query = buildProductQuery({ search: 'Cá Dĩa, (neon)' });
  assert.ok(Array.isArray(query.$and));
  const searchOr = query.$and[0].$or;
  assert.ok(searchOr.some((cond) => cond.name instanceof RegExp && cond.name.test('Cá Dĩa')));
  assert.ok(searchOr.some((cond) => cond.slug instanceof RegExp && cond.slug.test('ca-dia-do')));
  assert.ok(searchOr.some((cond) => cond.name instanceof RegExp && cond.name.test('(neon)')));
  assert.ok(searchOr.every((cond) => !('description' in cond)));
});

test('buildProductQuery combines collection, sale, fish filter, price range, and text search safely in $and', () => {
  const query = buildProductQuery({
    collection: 'ca-chuot',
    sale: 'true',
    search: 'panda',
    maxStock: '5',
    minPrice: '50000',
    maxPrice: '200000',
  });
  assert.strictEqual(query.$and.length, 3);
  assert.ok(Array.isArray(query.$and[2].$or));
  assert.ok(query.$and[2].$or.some((c) => c.name === 'panda' || c.slug === 'panda'));
  assert.deepStrictEqual(query.stock, { $lte: 5 });
  assert.deepStrictEqual(query.price, { $gte: 50000, $lte: 200000 });
});

test('buildSortOption maps supported sort modes', () => {
  assert.deepStrictEqual(buildSortOption('name-asc'), { name: 1, _id: 1 });
  assert.deepStrictEqual(buildSortOption('name-desc'), { name: -1, _id: 1 });
  assert.deepStrictEqual(buildSortOption('price-asc'), { price: 1, createdAt: -1 });
  assert.deepStrictEqual(buildSortOption('price-desc'), { price: -1, createdAt: -1 });
  assert.deepStrictEqual(buildSortOption('stock-asc'), { stock: 1, createdAt: -1 });
  assert.deepStrictEqual(buildSortOption('newest'), { createdAt: -1 });
});

test('GET /api/products/stats is matched before /:id and protected by auth', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  try {
    const res = await fetch(`http://localhost:${port}/api/products/stats`);
    assert.strictEqual(res.status, 401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('fuzzy search matches typos, transposed letters, missing diacritics, and compact queries', () => {
  const neon = prepareSearchEntry({
    _id: '1',
    name: 'Cá Neon Bạc - Gold Tetra',
    slug: 'ca-neon-bac-gold-tetra',
    category: 'fish',
    categoryName: 'Cá Cảnh',
    isActive: true,
    price: 18000,
    stock: 10,
  });
  const guppy = prepareSearchEntry({
    _id: '2',
    name: 'Cá Bảy Màu Guppy Full Gold',
    slug: 'ca-bay-mau-guppy-full-gold',
    category: 'fish',
    categoryName: 'Cá Cảnh',
    isActive: true,
    price: 35000,
    stock: 5,
  });

  // Transposed letters: "noen" -> "neon"
  assert.ok(scoreSearchEntry(neon, 'cá noen') > 0);
  // Missing diacritics & compact
  assert.ok(scoreSearchEntry(neon, 'ca neon') > scoreSearchEntry(neon, 'cá noen'));
  assert.ok(scoreSearchEntry(neon, 'caneon') > 0);
  // Missing double letter: "gupy" -> "guppy"
  assert.ok(scoreSearchEntry(guppy, 'gupy') > 0);
  // Unrelated word should not match
  assert.strictEqual(scoreSearchEntry(guppy, 'cá noen'), 0);
  assert.strictEqual(scoreSearchEntry(neon, 'cá xyz'), 0);
});

test('matchesProductFilters and sortSearchMatches respect filters and relevance/price order', () => {
  const cheapNeon = {
    _id: '1',
    name: 'Cá Neon Đen',
    category: 'fish',
    waterType: 'freshwater',
    isActive: true,
    price: 6000,
    stock: 20,
    createdAt: '2026-01-01T00:00:00Z',
  };
  const exactNeon = {
    _id: '2',
    name: 'Cá Neon',
    category: 'fish',
    waterType: 'freshwater',
    isActive: true,
    price: 18000,
    stock: 10,
    createdAt: '2026-01-02T00:00:00Z',
  };
  const inactiveNeon = {
    _id: '3',
    name: 'Cá Neon Ẩn',
    category: 'fish',
    waterType: 'freshwater',
    isActive: false,
    price: 5000,
    stock: 0,
  };

  assert.strictEqual(matchesProductFilters(inactiveNeon, {}), false);
  assert.strictEqual(matchesProductFilters(cheapNeon, { minPrice: 10000 }), false);
  assert.strictEqual(matchesProductFilters(exactNeon, { minPrice: 10000, maxPrice: 20000 }), true);

  const scored = [cheapNeon, exactNeon].map((doc) => ({
    doc,
    score: scoreSearchEntry(prepareSearchEntry(doc), 'cá neon'),
  }));

  sortSearchMatches([...scored], 'newest');
  assert.strictEqual(sortSearchMatches([...scored], 'newest')[0].doc._id, '2');
  assert.strictEqual(sortSearchMatches([...scored], 'price-asc')[0].doc._id, '1');
});

test('buildProductSearchTokens and buildSearchTokenConditions build indexed non-accented queries', () => {
  const tokens = buildProductSearchTokens({
    name: 'Cá Neon Bạc',
    slug: 'ca-neon-bac',
    categoryName: 'Cá Cảnh',
    origin: 'Việt Nam',
  });
  assert.ok(tokens.includes('ca'));
  assert.ok(tokens.includes('neon'));
  assert.ok(tokens.includes('bac'));
  assert.ok(tokens.includes('canh'));

  const single = buildSearchTokenConditions('cá');
  assert.deepStrictEqual(single, { searchTokens: 'ca' });

  const multiToken = buildSearchTokenConditions('cá neo');
  assert.ok(Array.isArray(multiToken.searchTokens.$all));
  assert.strictEqual(multiToken.searchTokens.$all[0], 'ca');
  assert.ok(multiToken.searchTokens.$all[1] instanceof RegExp);
  assert.ok(multiToken.searchTokens.$all[1].test('neon'));

  const commaOr = buildSearchTokenConditions('Cá Dĩa, neon');
  assert.strictEqual(commaOr.$or.length, 2);
});
