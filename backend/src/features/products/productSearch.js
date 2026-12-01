export const normalizeSearchText = (text) =>
  String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/**
 * Restricted Damerau-Levenshtein (Optimal String Alignment) distance.
 * Treats adjacent character transpositions (e.g. "noen" <-> "neon") as cost 1.
 */
export const damerauLevenshtein = (a, b, maxDist = 2) => {
  const lenA = a.length;
  const lenB = b.length;
  if (a === b) return 0;
  if (Math.abs(lenA - lenB) > maxDist) return maxDist + 1;
  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;

  const dp = Array.from({ length: lenA + 1 }, () => new Array(lenB + 1).fill(0));
  for (let i = 0; i <= lenA; i += 1) dp[i][0] = i;
  for (let j = 0; j <= lenB; j += 1) dp[0][j] = j;

  for (let i = 1; i <= lenA; i += 1) {
    let rowMin = Infinity;
    for (let j = 1; j <= lenB; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + cost);
      }
      dp[i][j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
  }

  return dp[lenA][lenB];
};

const tokenize = (norm) => (norm ? norm.split(' ').filter(Boolean) : []);

export const prepareSearchEntry = (doc) => {
  const nameNorm = normalizeSearchText(doc.name);
  const slugNorm = normalizeSearchText(doc.slug);
  const catNorm = normalizeSearchText(doc.categoryName);
  const originNorm = normalizeSearchText(doc.origin);
  const nameTokens = tokenize(nameNorm);

  return {
    doc,
    nameNorm,
    nameCompact: nameTokens.join(''),
    nameTokens,
    slugNorm,
    catTokens: tokenize(catNorm),
    originTokens: tokenize(originNorm),
  };
};

const scoreTokenAgainstList = (qt, tokens, weight = 1) => {
  let best = 0;
  for (const t of tokens) {
    if (t === qt) {
      return 100 * weight;
    }
    if (t.startsWith(qt)) {
      best = Math.max(best, 88 * weight);
      continue;
    }
    if (qt.length >= 3 && t.includes(qt)) {
      best = Math.max(best, 78 * weight);
      continue;
    }

    const maxLen = Math.max(t.length, qt.length);
    if (maxLen < 3) continue;

    const allowedDist = maxLen <= 5 ? 1 : 2;
    const dist = damerauLevenshtein(qt, t, allowedDist);
    if (dist <= allowedDist) {
      const base = dist === 1 ? 68 : 52;
      const sameFirstBonus = qt[0] === t[0] ? 4 : 0;
      best = Math.max(best, (base + sameFirstBonus) * weight);
    }
  }
  return best;
};

const scoreSingleTerm = (entry, rawTerm, includeOrigin = false) => {
  const qNorm = normalizeSearchText(rawTerm);
  if (!qNorm) return 0;

  const qTokens = tokenize(qNorm);
  const qCompact = qTokens.join('');

  if (entry.nameNorm === qNorm) return 1000;
  if (entry.nameNorm.startsWith(qNorm)) return 900;
  if (entry.nameNorm.includes(qNorm)) return 820;
  if (entry.slugNorm && entry.slugNorm.includes(qNorm)) return 780;
  if (qCompact.length >= 3 && entry.nameCompact.includes(qCompact)) return 740;

  let totalScore = 0;
  let matchedCount = 0;

  for (const qt of qTokens) {
    let tokenScore = scoreTokenAgainstList(qt, entry.nameTokens, 1);
    if (tokenScore === 0) {
      tokenScore = scoreTokenAgainstList(qt, entry.catTokens, 0.75);
    }
    if (tokenScore === 0 && includeOrigin) {
      tokenScore = scoreTokenAgainstList(qt, entry.originTokens, 0.7);
    }
    if (tokenScore > 0) {
      matchedCount += 1;
      totalScore += tokenScore;
    }
  }

  const minRequired = qTokens.length <= 2 ? qTokens.length : qTokens.length - 1;
  if (matchedCount < minRequired) return 0;

  const avgScore = totalScore / qTokens.length;
  const fullMatchBonus = matchedCount === qTokens.length ? 100 : 0;
  return avgScore + fullMatchBonus;
};

export const scoreSearchEntry = (entry, rawSearch) => {
  const trimmed = String(rawSearch || '').trim();
  if (!trimmed) return 0;

  if (trimmed.includes(',')) {
    const terms = trimmed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    let best = 0;
    for (const term of terms) {
      best = Math.max(best, scoreSingleTerm(entry, term, true));
    }
    return best;
  }

  return scoreSingleTerm(entry, trimmed, false);
};

export const matchesProductFilters = (doc, filters = {}, homeSectionConfig = {}) => {
  if (filters.isActive !== undefined && filters.isActive !== '' && filters.isActive !== 'all') {
    const expected = filters.isActive === true || filters.isActive === 'true';
    if (Boolean(doc.isActive) !== expected) return false;
  } else if (filters.all !== 'true') {
    if (!doc.isActive) return false;
  }

  if (filters.categories) {
    const categoryList = String(filters.categories)
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    if (categoryList.length > 0 && !categoryList.includes(doc.category)) return false;
  } else if (filters.category && filters.category !== 'all') {
    if (doc.category !== filters.category) return false;
  }

  if (filters.subCategory && filters.subCategory !== 'all') {
    if (doc.subCategory !== filters.subCategory) return false;
  }

  const sections = Array.isArray(doc.homeSections) ? doc.homeSections : [];

  if (filters.homeSection && !sections.includes(filters.homeSection)) {
    return false;
  }

  if (filters.sectionGroup && homeSectionConfig[filters.sectionGroup]) {
    const cfg = homeSectionConfig[filters.sectionGroup];
    if (!sections.includes(cfg.homeSection) && doc.subCategory !== cfg.subCategory) {
      return false;
    }
  }

  if (filters.collection) {
    if (!sections.includes(`collection:${filters.collection}`) && doc.subCategory !== filters.collection) {
      return false;
    }
  }

  if (filters.fishSubCategory || filters.fishKeyword) {
    const matchSub = filters.fishSubCategory && doc.subCategory === filters.fishSubCategory;
    const matchKw =
      filters.fishKeyword &&
      String(doc.name || '').toLowerCase().includes(String(filters.fishKeyword).toLowerCase());
    if (!matchSub && !matchKw) return false;
  }

  if (filters.waterType && filters.waterType !== 'all') {
    if (doc.waterType !== filters.waterType) return false;
  }

  if (filters.sale === 'true' || filters.sale === true) {
    const hasDiscount = doc.discount !== '' && doc.discount !== null && doc.discount !== undefined;
    const hasOldPrice = typeof doc.oldPrice === 'number' && doc.oldPrice > (doc.price ?? 0);
    if (!hasDiscount && !hasOldPrice) return false;
  }

  if (filters.maxStock !== undefined && filters.maxStock !== '') {
    const maxStock = Number(filters.maxStock);
    if (!Number.isNaN(maxStock) && Number(doc.stock) > maxStock) return false;
  }

  if (filters.minPrice !== undefined && filters.minPrice !== '') {
    const minPrice = Number(filters.minPrice);
    if (!Number.isNaN(minPrice) && minPrice >= 0 && Number(doc.price) < minPrice) return false;
  }

  if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
    const maxPrice = Number(filters.maxPrice);
    if (!Number.isNaN(maxPrice) && maxPrice >= 0 && Number(doc.price) > maxPrice) return false;
  }

  return true;
};

export const sortSearchMatches = (matches, sortBy = 'newest') => {
  const byNewest = (a, b) => new Date(b.doc.createdAt || 0) - new Date(a.doc.createdAt || 0);

  switch (sortBy) {
    case 'name-asc':
      return matches.sort((a, b) => String(a.doc.name || '').localeCompare(String(b.doc.name || ''), 'vi'));
    case 'name-desc':
      return matches.sort((a, b) => String(b.doc.name || '').localeCompare(String(a.doc.name || ''), 'vi'));
    case 'price-asc':
      return matches.sort((a, b) => (a.doc.price - b.doc.price) || byNewest(a, b));
    case 'price-desc':
      return matches.sort((a, b) => (b.doc.price - a.doc.price) || byNewest(a, b));
    case 'stock-asc':
      return matches.sort((a, b) => (a.doc.stock - b.doc.stock) || byNewest(a, b));
    case 'newest':
    case 'default':
    default:
      return matches.sort((a, b) => (b.score - a.score) || byNewest(a, b));
  }
};

export const buildProductSearchTokens = (doc = {}) => {
  const parts = [doc.name, doc.slug, doc.categoryName, doc.origin];
  const tokens = new Set();
  for (const part of parts) {
    const norm = normalizeSearchText(part);
    if (!norm) continue;
    for (const token of norm.split(' ')) {
      if (token) tokens.add(token);
    }
  }
  return Array.from(tokens);
};

const escapeRegexLiteral = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildTermTokenCondition = (term) => {
  const norm = normalizeSearchText(term);
  const tokens = tokenize(norm);
  if (tokens.length === 0) return null;

  const matchers = tokens.map((token, idx) => {
    const isLast = idx === tokens.length - 1;
    if (isLast && token.length >= 3) {
      return new RegExp(`^${escapeRegexLiteral(token)}`);
    }
    return token;
  });

  return matchers.length === 1
    ? { searchTokens: matchers[0] }
    : { searchTokens: { $all: matchers } };
};

export const buildSearchTokenConditions = (rawSearch) => {
  const trimmed = String(rawSearch || '').trim();
  if (!trimmed) return null;

  if (trimmed.includes(',')) {
    const terms = trimmed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const orClauses = terms.map(buildTermTokenCondition).filter(Boolean);
    if (orClauses.length === 0) return null;
    return orClauses.length === 1 ? orClauses[0] : { $or: orClauses };
  }

  return buildTermTokenCondition(trimmed);
};
