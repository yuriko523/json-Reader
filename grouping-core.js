/* ==========================================================
   JSON 阅读器 — 本地提示词相似度分组核心
   无 DOM、无网络依赖；主线程与 Web Worker 共用。
   相似度 = 1 − 字符级 Levenshtein 编辑距离 ÷ 较长文本长度
   ========================================================== */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.JRGrouping = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const Q_GRAM_SIZE = 3;
  const SCRATCH_LIMIT = 0x3fffffff;
  let scratchA = new Int32Array(0);
  let scratchB = new Int32Array(0);

  /**
   * 统一大小写、全半角与空白，保证只差空格/大小写的提示词被视为相同。
   * 不改动标点与正文用词——这些差异会正常计入编辑距离。
   */
  function normalizePrompt(text) {
    return String(text == null ? '' : text)
      .normalize('NFKC')
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .replace(/\s+/gu, ' ')
      .trim()
      .toLowerCase();
  }

  function ensureScratch(size) {
    if (scratchA.length < size) scratchA = new Int32Array(size);
    if (scratchB.length < size) scratchB = new Int32Array(size);
  }

  /**
   * 带阈值的 Levenshtein 距离（Ukkonen 带状 DP）。
   * 只保留 |i-j| <= maxDist 的格子；一旦某行最小值已超过阈值就提前退出。
   * 返回精确编辑距离；确定超过 maxDist 时返回 -1。
   */
  function levenshteinWithin(a, b, maxDist) {
    let n = a.length;
    let m = b.length;
    if (n === 0) return m <= maxDist ? m : -1;
    if (m === 0) return n <= maxDist ? n : -1;
    if (Math.abs(n - m) > maxDist) return -1;
    if (maxDist === 0) return a === b ? 0 : -1;
    if (a === b) return 0;

    // 让较短文本占据列，减少缓存数组宽度；距离对称，不影响结果。
    if (m > n) {
      const tmp = a; a = b; b = tmp;
      n = a.length; m = b.length;
    }

    ensureScratch(m + 1);
    let prev = scratchA;
    let cur = scratchB;
    for (let j = 0; j <= m; j++) prev[j] = j;

    for (let i = 1; i <= n; i++) {
      const jStart = Math.max(1, i - maxDist);
      const jEnd = Math.min(m, i + maxDist);
      cur[0] = i;
      if (jStart > 1) cur[jStart - 1] = SCRATCH_LIMIT;
      let rowMin = i;
      const ai = a.charCodeAt(i - 1);

      for (let j = jStart; j <= jEnd; j++) {
        let value;
        if (ai === b.charCodeAt(j - 1)) {
          value = prev[j - 1];
        } else {
          const del = prev[j];
          const ins = cur[j - 1];
          const sub = prev[j - 1];
          value = (del < ins ? (del < sub ? del : sub) : (ins < sub ? ins : sub)) + 1;
        }
        cur[j] = value;
        if (value < rowMin) rowMin = value;
      }

      if (jEnd < m) cur[jEnd + 1] = SCRATCH_LIMIT;
      if (rowMin > maxDist) return -1;

      const tmp = prev; prev = cur; cur = tmp;
    }

    const distance = prev[m];
    return distance <= maxDist ? distance : -1;
  }

  /**
   * 3-gram 频数向量的 L1 距离是编辑距离的可靠下界：
   *   Σ|count_x(g) − count_y(g)| <= 2 × q × editDistance(x, y)
   * 这里用 32 位哈希合并少量不同 3-gram 只会让该下界更保守，不会误杀。
   * 仅作为精确 DP 之前的加速过滤，不作为最终相似度。
   */
  function buildQGrams(text) {
    const q = Q_GRAM_SIZE;
    if (text.length < q) return { codes: new Uint32Array(0), counts: new Uint32Array(0) };
    const map = new Map();
    let a = text.charCodeAt(0);
    let b = text.charCodeAt(1);
    for (let i = 0; i + q <= text.length; i++) {
      const c = text.charCodeAt(i + q - 1);
      const code = ((a * 31 + b) * 31 + c) >>> 0;
      map.set(code, (map.get(code) || 0) + 1);
      a = b;
      b = c;
    }
    const codes = new Uint32Array(map.size);
    let k = 0;
    for (const code of map.keys()) codes[k++] = code;
    codes.sort();
    const counts = new Uint32Array(codes.length);
    for (let i = 0; i < codes.length; i++) counts[i] = map.get(codes[i]);
    return { codes, counts };
  }

  function qGramRejects(profileA, profileB, maxDist) {
    const ca = profileA.codes;
    const cb = profileB.codes;
    if (ca.length === 0 || cb.length === 0) return false;
    const limit = 2 * Q_GRAM_SIZE * maxDist;
    const na = profileA.counts;
    const nb = profileB.counts;
    let i = 0, j = 0, total = 0;

    while (i < ca.length && j < cb.length) {
      if (ca[i] === cb[j]) {
        total += Math.abs(na[i] - nb[j]);
        i++; j++;
      } else if (ca[i] < cb[j]) {
        total += na[i++];
      } else {
        total += nb[j++];
      }
      if (total > limit) return true;
    }
    while (i < ca.length) {
      total += na[i++];
      if (total > limit) return true;
    }
    while (j < cb.length) {
      total += nb[j++];
      if (total > limit) return true;
    }
    return total > limit;
  }

  function allowedDistance(maxLen, thresholdPercent) {
    return Math.floor(((100 - thresholdPercent) * maxLen) / 100 + 1e-9);
  }

  /**
   * 返回达到阈值时的真实相似度（0..1）；低于阈值返回 0。
   * a、b 需已经过 normalizePrompt。
   */
  function similarityAtLeast(a, b, thresholdPercent, profileA, profileB) {
    if (a === b) return 1;
    const maxLen = Math.max(a.length, b.length);
    if (maxLen === 0) return 1;
    const maxDist = allowedDistance(maxLen, thresholdPercent);
    if (Math.abs(a.length - b.length) > maxDist) return 0;
    const pa = profileA || buildQGrams(a);
    const pb = profileB || buildQGrams(b);
    if (qGramRejects(pa, pb, maxDist)) return 0;
    const distance = levenshteinWithin(a, b, maxDist);
    if (distance < 0) return 0;
    return 1 - distance / maxLen;
  }

  /**
   * 增量式完全连接聚类（complete-link）：
   * - 按原卡片顺序处理；
   * - 一张卡片只有在与某组“每一张”成员的相似度都 >= 阈值时才能加入；
   * - 有多个可加入的组时，选“组内最低相似度”最高的那个；
   * - 这样可避免 A≈B、B≈C 就把 A 和 C 连成同组的链式误合并。
   *
   * rawPrompts 中空字符串/纯空白的位置会被忽略，返回的下标仍是原数组下标。
   */
  function clusterPrompts(rawPrompts, options) {
    options = options || {};
    let thresholdPercent = Number(options.thresholdPercent);
    if (!Number.isFinite(thresholdPercent)) thresholdPercent = 80;
    thresholdPercent = Math.max(1, Math.min(100, thresholdPercent));

    const n = Array.isArray(rawPrompts) ? rawPrompts.length : 0;
    const texts = new Array(n);
    const profiles = new Array(n);
    const valid = [];
    for (let i = 0; i < n; i++) {
      const normalized = normalizePrompt(rawPrompts[i]);
      texts[i] = normalized;
      if (normalized) {
        profiles[i] = buildQGrams(normalized);
        valid.push(i);
      }
    }

    const totalPairs = (valid.length * (valid.length - 1)) / 2;
    let checked = 0;
    let lastReport = 0;
    const report = function (force) {
      if (typeof options.onProgress !== 'function') return;
      if (options.shouldCancel && options.shouldCancel()) throw new Error('GROUPING_CANCELLED');
      if (!force && checked - lastReport < 256) return;
      lastReport = checked;
      options.onProgress({ checked, total: totalPairs });
    };

    const clusters = [];
    for (let vi = 0; vi < valid.length; vi++) {
      const idx = valid[vi];
      const text = texts[idx];
      let best = null;
      let bestMin = -1;
      let bestSum = 0;
      let bestSize = 0;

      for (let ci = 0; ci < clusters.length; ci++) {
        const cluster = clusters[ci];
        let minSim = 1;
        let sum = 0;
        let ok = true;

        for (let k = 0; k < cluster.members.length; k++) {
          const other = cluster.members[k];
          const sim = similarityAtLeast(
            text,
            texts[other],
            thresholdPercent,
            profiles[idx],
            profiles[other]
          );
          checked++;
          if (sim === 0) { ok = false; break; }
          sum += sim;
          if (sim < minSim) minSim = sim;
        }
        report(false);

        if (ok && (minSim > bestMin || (minSim === bestMin && sum > bestSum))) {
          best = cluster;
          bestMin = minSim;
          bestSum = sum;
          bestSize = cluster.members.length;
        }
      }

      if (best) {
        best.members.push(idx);
        best.pairSum += bestSum;
        best.pairCount += bestSize;
        if (bestMin < best.minSimilarity) best.minSimilarity = bestMin;
      } else {
        clusters.push({
          members: [idx],
          minSimilarity: 1,
          pairSum: 0,
          pairCount: 0,
        });
      }
      report(false);
    }
    report(true);

    const grouped = new Set();
    for (const cluster of clusters) {
      if (cluster.members.length >= 2) {
        for (const idx of cluster.members) grouped.add(idx);
      }
    }

    return {
      thresholdPercent,
      comparableCount: valid.length,
      clusters: clusters
        .filter(function (cluster) { return cluster.members.length >= 2; })
        .map(function (cluster) {
          return {
            indices: cluster.members.slice(),
            minSimilarity: cluster.minSimilarity,
            averageSimilarity: cluster.pairCount ? cluster.pairSum / cluster.pairCount : 1,
          };
        })
        .sort(function (a, b) { return a.indices[0] - b.indices[0]; }),
      ungroupedIndices: valid.filter(function (idx) { return !grouped.has(idx); }),
    };
  }

  return {
    normalizePrompt,
    levenshteinWithin,
    buildQGrams,
    qGramRejects,
    similarityAtLeast,
    clusterPrompts,
  };
});
