/* ==========================================================
   JSON 阅读器 — 核心逻辑
   纯前端 SPA · Hash 路由 · localStorage 持久化 · 零依赖
   ========================================================== */

// 发版时请与 sw.js 里的 VERSION 保持一致（见《PWA 更新机制说明》）。
const APP_VERSION = '1.4.2-beta.1';

// 统一的内联线性图标，避免各平台 Emoji 字体差异造成界面杂乱。
const UI_ICONS = Object.freeze({
  'chevron-left': '<path d="m15 18-6-6 6-6"/>',
  'chevron-right': '<path d="m9 18 6-6-6-6"/>',
  'menu': '<path d="M4 7h16M4 12h16M4 17h16"/>',
  'moon': '<path d="M20.7 14.3A8.5 8.5 0 0 1 9.7 3.3a8.5 8.5 0 1 0 11 11Z"/>',
  'sun': '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/>',
  'library': '<path d="M4 5.5c2.6-.9 5.3-.8 8 .6 2.7-1.4 5.4-1.5 8-.6v12.1c-2.6-.9-5.3-.8-8 .6-2.7-1.4-5.4-1.5-8-.6V5.5Z"/><path d="M12 6.1v12.1"/>',
  'folder': '<path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h4l2 2h6A2.5 2.5 0 0 1 20.5 9.5v7A2.5 2.5 0 0 1 18 19H6a2.5 2.5 0 0 1-2.5-2.5v-9Z"/>',
  'folder-plus': '<path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h4l2 2h6A2.5 2.5 0 0 1 20.5 9.5v7A2.5 2.5 0 0 1 18 19H6a2.5 2.5 0 0 1-2.5-2.5v-9Z"/><path d="M12 11v5M9.5 13.5h5"/>',
  'edit': '<path d="M4 20h4l10.3-10.3a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m12.8 8.2 3 3"/>',
  'layers': '<path d="M12 3.5 3.5 8l8.5 4.5L20.5 8 12 3.5Z"/><path d="m3.5 12 8.5 4.5 8.5-4.5"/><path d="m3.5 16 8.5 4.5 8.5-4.5"/>',
  'search': '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  'sort': '<path d="M8 4v16M4.5 7.5 8 4l3.5 3.5M16 20V4M12.5 16.5 16 20l3.5-3.5"/>',
  'filter': '<path d="M4 5h16l-6.2 7.2v5.3l-3.6 2v-7.3L4 5Z"/>',
  'hash': '<path d="M9.5 4 7.8 20M16.2 4l-1.7 16M4.5 9h15M3.8 15h15"/>',
  'arrow-up': '<path d="M12 19V5M6 11l6-6 6 6"/>',
  'download': '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
  'upload': '<path d="M12 16V5M7.5 9.5 12 5l4.5 4.5M5 19.5h14"/>',
  'trash': '<path d="M4.5 7h15M9 7V4.5h6V7M7 7l.8 12h8.4L17 7M10 10.5v5.5M14 10.5v5.5"/>',
  'chat': '<path d="M5 5.5h14A1.5 1.5 0 0 1 20.5 7v8a1.5 1.5 0 0 1-1.5 1.5h-8l-4.5 3v-3H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5Z"/>',
  'user': '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.4-3.8 2.8-6 7-6s6.6 2.2 7 6"/>',
  'sparkles': '<path d="m11 3 1.7 4.6L17.3 9.3l-4.6 1.7L11 15.6l-1.7-4.6L4.7 9.3l4.6-1.7L11 3Z"/><path d="m18.3 14.2.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8.8-2.1Z"/>',
  'bookmark': '<path d="M6.5 4h11v16L12 16.5 6.5 20V4Z"/>',
  'star': '<path d="m12 3.6 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.8l5.9-.8L12 3.6Z"/>',
  'close': '<path d="m6 6 12 12M18 6 6 18"/>',
  'move': '<path d="M12 3v18M3 12h18M12 3 9.5 5.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5"/>',
  'plus': '<path d="M12 5v14M5 12h14"/>',
  'check': '<path d="m5 12.5 4.5 4.5L19 6.5"/>',
  'more': '<circle cx="5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.3" fill="currentColor" stroke="none"/>',
  'inbox': '<path d="M4.5 5.5h15l1.5 8.5v4A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5v-4l1.5-8Z"/><path d="M3 14h5l1 2h6l1-2h5"/>',
  'highlighter': '<path d="m14.5 4.5 5 5L9 20H4v-5L14.5 4.5Z"/><path d="m12 7 5 5"/>',
  'refresh': '<path d="M20 11a8 8 0 0 0-14.7-4.4L4 8M4 4v4h4M4 13a8 8 0 0 0 14.7 4.4L20 16M20 20v-4h-4"/>',
  'warning': '<path d="M12 4 3 20h18L12 4Z"/><path d="M12 9v5M12 17.2v.2"/>',
  'file': '<path d="M6 3.5h7l5 5V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20V3.5Z"/><path d="M13 3.5v5h5M9 13h6M9 16.5h4.5"/>',
  'type': '<path d="M5 6h14M12 6v13M8.5 19h7"/>',
});

function icon(name, className) {
  return `<svg class="ui-icon${className ? ' ' + className : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${UI_ICONS[name] || ''}</svg>`;
}

// ============================================================
// 状态
// ============================================================
const state = {
  items: [],       // 解析后的条目列表
  fileName: '',    // 当前文件名
  sortOrder: 'asc',  // 'asc' | 'desc'
  fontSize: 'medium',// 'small' | 'medium' | 'large' | 'xlarge'
  filterMode: 'all', // 'all' | 'ph'
  highlights: [],    // [{ itemIdx, source, start, end, color }]
  folders: [],       // [{ id, name, itemIndices }]
  activeTab: 'all',  // 'all' | 'folders'
  autoGroupThreshold: 80, // 提示词相似度阈值（百分比）
  detailMode: 'card', // 'card' 卡片模式 | 'reading' 阅读模式
};

// 记录列表滚动位置，返回时恢复
let listScrollPos = null;
// 文件夹视图的展开状态与滚动位置（进入详情再返回时恢复）
let folderScrollPos = null;
const folderExpandedIds = new Set();

// 当前详情页上下文（荧光笔用）
let detailCtx = { idx: -1 };

// ============================================================
// DOM 快捷引用
// ============================================================
const $ = (sel, ctx) => (ctx || document).querySelector(sel);
const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));

const dom = {
  fileInput:      $('#file-input'),
  importBtn:      $('#import-btn'),
  reimportBtn:    $('#reimport-btn'),
  clearBtn:       $('#clear-btn'),
  backBtn:        $('#back-btn'),
  menuBtn:        $('#menu-btn'),
  navTitle:       $('#nav-title'),
  toast:          $('#toast'),
  listWrap:       $('#list-wrap'),
  listCount:      $('#list-count'),
  detailWrap:     $('#detail-wrap'),
  modalOverlay:   $('#modal-overlay'),
  modalBody:      $('#modal-body'),
  settingsOverlay:$('#settings-overlay'),
  settingsBody:   $('#settings-body'),
  scrollTopBtn:   $('#scroll-top-btn'),
  backupInput:    $('#backup-input'),
  hlBtn:          $('#hl-float-btn'),
  folderWrap:     $('#folder-wrap'),
  autoGroupBtn:   $('#autogroup-btn'),
  groupingOverlay:$('#grouping-overlay'),
  groupingBody:   $('#grouping-body'),
};

// ============================================================
// 持久化存储（IndexedDB + localStorage 双方案）
// ============================================================

// IndexedDB 连接（模块级单例）
let _idb = null;
function getIDB() {
  if (_idb) return Promise.resolve(_idb);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('jsonReader', 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('kv')) {
        // 简单的键值对存储，不用 keyPath
        db.createObjectStore('kv');
      }
    };
    req.onsuccess = (e) => { _idb = e.target.result; resolve(_idb); };
    req.onerror   = () => { _idb = null; reject(req.error); };
  });
}

const Storage = {
  KEY: 'main',
  CACHE_NAME: 'jrDataCache',

  // ── IndexedDB 辅助（兜底用） ──
  async _idbPut(key, value) {
    const db = await getIDB();
    await new Promise((resolve, reject) => {
      const tx  = db.transaction('kv', 'readwrite');
      const req = tx.objectStore('kv').put(value, key);
      req.onsuccess = () => resolve();
      req.onerror   = () => reject(req.error);
    });
  },
  async _idbGet(key) {
    const db = await getIDB();
    return new Promise((resolve, reject) => {
      const tx  = db.transaction('kv', 'readonly');
      const req = tx.objectStore('kv').get(key);
      req.onsuccess = () => resolve(req.value ?? null);
      req.onerror   = () => reject(req.error);
    });
  },
  async _idbDel(key) {
    const db = await getIDB();
    await new Promise((resolve, reject) => {
      const tx  = db.transaction('kv', 'readwrite');
      const req = tx.objectStore('kv').delete(key);
      req.onsuccess = () => resolve();
      req.onerror   = () => reject(req.error);
    });
  },

  // ── 保存 ──
  async save(data) {
    const raw = JSON.stringify(data);

    // 1. localStorage（小数据快速通道，≤ 5MB）
    try {
      localStorage.setItem('jsonReaderData', raw);
      console.log(`[存储] ✅ localStorage: ${data.items?.length || 0} 条`);
      return;
    } catch (e) {
      if (e.name !== 'QuotaExceededError') throw e;
    }

    // 2. Cache API（大数据通道，几百 MB 容量，MIUI 一般不碰）
    try {
      const cache = await caches.open(this.CACHE_NAME);
      await cache.put('chatData', new Response(raw, {
        headers: { 'Content-Type': 'application/json' }
      }));
      // 清理旧 localStorage 碎片
      localStorage.removeItem('jsonReaderData');
      const size = (raw.length / 1024 / 1024).toFixed(1);
      console.log(`[存储] ✅ Cache API: ${data.items?.length || 0} 条 (${size}MB)`);
      return;
    } catch (e) {
      console.error('[存储] Cache API 写入失败:', e);
    }

    // 3. IndexedDB（最后兜底）
    console.log('[存储] 回退 IndexedDB…');
    await this._idbPut(this.KEY, data);
    console.log(`[存储] ✅ IndexedDB: ${data.items?.length || 0} 条`);
  },

  // ── 加载 ──
  async load() {
    // 1. localStorage
    const raw = localStorage.getItem('jsonReaderData');
    if (raw) {
      try {
        const data = JSON.parse(raw);
        console.log(`[存储] localStorage 加载: ${data.items?.length || 0} 条`);
        return data;
      } catch (e) { console.warn('[存储] 解析失败'); }
    }

    // 2. Cache API
    try {
      const cache = await caches.open(this.CACHE_NAME);
      const resp = await cache.match('chatData');
      if (resp) {
        const text = await resp.text();
        const data = JSON.parse(text);
        console.log(`[存储] Cache API 加载: ${data.items?.length || 0} 条`);
        return data;
      }
    } catch (e) { console.warn('[存储] Cache API 读取失败:', e); }

    // 3. IndexedDB
    const data = await this._idbGet(this.KEY);
    if (data) { console.log(`[存储] IndexedDB 加载: ${data.items?.length || 0} 条`); return data; }

    console.log('[存储] 无数据');
    return null;
  },

  async clear() {
    localStorage.removeItem('jsonReaderData');
    try { await caches.delete(this.CACHE_NAME); } catch (_) {}
    try { await this._idbDel(this.KEY); } catch (_) {}
    console.log('[存储] 已清空');
  },
};

// ============================================================
// 存储连通性测试（诊断用）
// ============================================================
async function testStorage() {
  try {
    const testVal = { items: [{ bookmark: null, userContent: '诊断测试', assistantContent: 'ok' }], fileName: 'test.json' };
    await Storage.save(testVal);
    const loaded = await Storage.load();
    if (loaded && loaded.items && loaded.items[0].userContent === '诊断测试') {
      showToast('存储正常');
      await Storage.clear();
      console.log('[存储] 诊断测试通过');
      return true;
    } else {
      showToast('存储异常，请查看浏览器控制台');
      console.error('[存储] 诊断失败: 读出:', loaded);
      return false;
    }
  } catch (err) {
    showToast('存储错误：' + err.message);
    console.error('[存储] 诊断异常:', err);
    return false;
  }
}

// ============================================================
// 状态持久化辅助
// ============================================================
async function saveState() {
  await Storage.save({
    items: state.items,
    fileName: state.fileName,
    sortOrder: state.sortOrder,
    fontSize: state.fontSize,
    filterMode: state.filterMode,
    highlights: state.highlights,
    folders: state.folders,
    autoGroupThreshold: state.autoGroupThreshold,
    detailMode: state.detailMode,
    theme: getCurrentTheme(),
    detailMode: state.detailMode,
  });
}

async function clearState() {
  state.items    = [];
  state.fileName = '';
  state.sortOrder = 'asc';
  state.fontSize  = 'medium';
  state.filterMode = 'all';
  state.highlights = [];
  state.folders   = [];
  state.activeTab = 'all';
  state.autoGroupThreshold = 80;
  state.detailMode = 'card';
  folderExpandedIds.clear();
  folderScrollPos = null;
  listScrollPos = null;
  await Storage.clear();
}

// ============================================================
// 解析器：chatData.history → items[]
// 支持普通配对、连续 AI 消息（Case 2）、ph 标注（Case 3）
// ============================================================
function parseChatJSON(json) {
  const items = [];
  const history = json?.chatData?.history;
  if (!Array.isArray(history)) return items;

  for (const entry of history) {
    const sharedHistory = entry?.payload?.sharedHistory;
    if (!Array.isArray(sharedHistory) || sharedHistory.length === 0) continue;

    // ── Case 3：检测 ph 标注（最后一条是 user content "ph"）──
    const last = sharedHistory[sharedHistory.length - 1];
    const hasPHMarker = last?.role === 'user' && last?.content === 'ph';

    // 剔除 ph 标注消息
    const messages = hasPHMarker ? sharedHistory.slice(0, -1) : sharedHistory;

    // 找 user 和所有 assistant 消息
    const userMsg  = messages.find(m => m.role === 'user');
    const asstMsgs = messages.filter(m => m.role === 'assistant');
    if (!userMsg && asstMsgs.length === 0) continue;

    // ── 书签提取（user 消息的第一个 \n）──
    const raw = userMsg?.content || '';
    let bookmark = null;
    let body = raw;
    const nl = raw.indexOf('\n');
    if (nl !== -1) {
      const before = raw.substring(0, nl).trim();
      if (before) bookmark = before;
      body = raw.substring(nl + 1).trim();
    }

    const hasMultiple = asstMsgs.length > 1;

    items.push({
      bookmark,
      userContent:           nl === -1 ? raw : body,
      assistantContent:      hasMultiple ? asstMsgs.map(m => m.content || '') : (asstMsgs[0]?.content || '[无内容]'),
      assistantList:         asstMsgs.map(m => m.content || ''),
      hasMultipleAssistant:  hasMultiple,
      timestamp:             entry.timestamp || null,
      hasPHMarker,
    });
  }
  return items;
}

// ============================================================
// 文件处理（含覆盖 / 追加逻辑）
// ============================================================
function handleFile(file) {
  const reader = new FileReader();

  reader.onload = async (e) => {
    try {
      const json  = JSON.parse(e.target.result);
      const items = parseChatJSON(json);
      if (items.length === 0) {
        showToast('未找到聊天记录，请检查 JSON 格式');
        return;
      }

      // ── 已有数据 → 询问覆盖还是追加 ──
      if (state.items.length > 0) {
        const action = await showImportOptions(state.items.length);
        if (action === 'cancel') return;

        if (action === 'overwrite') {
          state.items    = items;
          state.fileName = file.name;
          // 文件夹与荧光笔用 itemIdx 指向旧记录；覆盖后旧下标失效，必须一并清掉。
          state.folders = [];
          state.highlights = [];
          folderExpandedIds.clear();
          folderScrollPos = null;
        } else { // append
          state.items = [...state.items, ...items];
          // fileName 保留原样，不改
        }
      } else {
        // ── 首次导入 ──
        state.items    = items;
        state.fileName = file.name;
      }

      await saveState();
      location.hash = '#/';
      handleRoute();     // 显式刷新：hash 可能没变化，但视图需要更新
    } catch (err) {
      showToast('无法解析 JSON 文件：' + err.message);
    }
  };

  reader.onerror = () => showToast('文件读取失败，请重试');
  reader.readAsText(file);
}

function openFilePicker() {
  dom.fileInput.value = '';
  dom.fileInput.click();
}

// ============================================================
// 清空全部记录
// ============================================================
async function handleClearAll() {
  const confirmed = await showClearConfirm(state.items.length);
  if (!confirmed) return;

  await clearState();
  showToast('已清除全部记录');
  location.hash = '#/';
  handleRoute();     // 显式刷新视图
}

// ============================================================
// 路由
// ============================================================
function handleRoute() {
  const hash = location.hash || '#/';

  if (hash.startsWith('#/item/')) {
    const idx = parseInt(hash.split('/')[2], 10);
    if (isNaN(idx) || idx < 0 || idx >= state.items.length) {
      location.hash = '#/';
      return;
    }
    renderDetail(idx);
  } else {
    if (state.items.length > 0) renderList();
    else                         showPage('page-import');
  }
}

// ============================================================
// 页面切换
// ============================================================
function showPage(pageId) {
  $$('.page').forEach(p => p.classList.remove('active'));
  const page = document.getElementById(pageId);
  if (page) page.classList.add('active');

  dom.backBtn.style.display = pageId === 'page-detail' ? 'flex' : 'none';

  const titles = {
    'page-import': 'JSON 阅读器',
    'page-list':   'JSON 阅读器',
    'page-detail': '对话详情',
  };
  dom.navTitle.textContent = titles[pageId] || 'JSON 阅读器';
}

// 按排序 + 筛选获取 [ { item, idx } ] 数组
function getSortedItems() {
  let indices = state.items.map((_, i) => i);
  if (state.filterMode === 'ph') {
    indices = indices.filter(i => state.items[i].hasPHMarker);
  }
  if (state.sortOrder === 'desc') indices.reverse();
  return indices.map(idx => ({ item: state.items[idx], idx }));
}

// ============================================================
// 渲染：列表页
// ============================================================
function renderList() {
  showPage('page-list');

  // ── 选项卡切换 ──
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === state.activeTab);
  });
  const showAll = state.activeTab === 'all';
  dom.listWrap.style.display   = showAll ? '' : 'none';
  dom.folderWrap.style.display = showAll ? 'none' : '';
  document.getElementById('list-toolbar').style.display = showAll ? 'flex' : 'none';

  if (!showAll) {
    renderFolders();
    return;
  }

  const sorted = getSortedItems();
  if (state.filterMode === 'ph') {
    dom.listCount.textContent = `仅 ph · ${sorted.length}/${state.items.length} 条`;
  } else {
    dom.listCount.textContent = `共 ${state.items.length} 条记录`;
  }

  dom.listWrap.innerHTML = sorted.map(({ item, idx }, displayIdx) => {
    const hasBookmark = !!item.bookmark;
    const phBadge = item.hasPHMarker
      ? `<span class="card-ph-badge" title="带 ph 标注">${icon('star')}<span>ph</span></span>`
      : '';
    const cardClass = `list-card${hasBookmark ? ' has-bookmark' : ''}${item.hasPHMarker ? ' has-ph' : ''}`;
    const head = `
      <div class="card-head">
        <span class="card-index">#${displayIdx + 1}</span>
        ${phBadge}
        <span class="card-arrow">${icon('chevron-right')}</span>
      </div>`;

    if (hasBookmark) {
      const preview = item.userContent
        ? truncate(item.userContent, 30)
        : '';
      return `
        <div class="${cardClass}" data-idx="${idx}">
          ${head}
          <h3 class="card-bookmark">${esc(item.bookmark)}</h3>
          <p class="card-preview">${esc(preview)}</p>
        </div>
      `;
    }

    const preview = item.userContent
      ? truncate(item.userContent, 50)
      : '(空)';
    return `
      <div class="${cardClass}" data-idx="${idx}">
        ${head}
        <p class="card-body-preview">${esc(preview)}</p>
      </div>
    `;
  }).join('');

  dom.listWrap.addEventListener('click', (e) => {
    const card = e.target.closest('.list-card');
    if (card) {
      listScrollPos = window.scrollY;
      location.hash = `#/item/${card.dataset.idx}`;
    }
  });

  // ── 长按菜单（手机触摸） ──
  let lpTimer = null;
  dom.listWrap.addEventListener('touchstart', (e) => {
    const card = e.target.closest('.list-card');
    if (!card) return;
    lpTimer = setTimeout(async () => {
      const idx = parseInt(card.dataset.idx);
      const action = await showCardMenu(idx);
      if (action === 'delete') {
        const confirmed = await confirmDeleteItem(idx);
        if (confirmed) {
          state.items.splice(idx, 1);
          removeItemFromFolders(idx);
          await saveState();
          renderList();
          showToast(`已删除第 ${idx + 1} 条`);
        }
      } else if (action === 'folder') {
        await showFolderPicker(idx);
        renderList();
      }
    }, 600);
  }, { passive: true });
  dom.listWrap.addEventListener('touchend', () => clearTimeout(lpTimer));
  dom.listWrap.addEventListener('touchmove', () => clearTimeout(lpTimer));
  // PC 端右键菜单
  dom.listWrap.addEventListener('contextmenu', async (e) => {
    const card = e.target.closest('.list-card');
    if (!card) return;
    e.preventDefault();
    const idx = parseInt(card.dataset.idx);
    const action = await showCardMenu(idx);
    if (action === 'delete') {
      const confirmed = await confirmDeleteItem(idx);
      if (confirmed) {
        state.items.splice(idx, 1);
        removeItemFromFolders(idx);
        await saveState();
        renderList();
        showToast(`已删除第 ${idx + 1} 条`);
      }
    } else if (action === 'folder') {
      await showFolderPicker(idx);
      renderList();
    }
  });

  if (listScrollPos !== null) {
    requestAnimationFrame(() => {
      window.scrollTo(0, listScrollPos);
      listScrollPos = null;
    });
  }
}

// ============================================================
// 渲染：详情页（支持单条 / 多条 AI 消息 + 可编辑书签）
// ============================================================
function renderDetail(index) {
  showPage('page-detail');
  detailCtx = { idx: index };
  const item = state.items[index];
  const readingMode = state.detailMode === 'reading';
  const assistantMessages = item.hasMultipleAssistant && Array.isArray(item.assistantList)
    ? item.assistantList.map(content => content || '[无内容]')
    : [Array.isArray(item.assistantContent) ? item.assistantContent[0] : (item.assistantContent || '[无内容]')];
  const multiple = assistantMessages.length > 1;

  dom.detailWrap.classList.toggle('reading-mode', readingMode);
  document.getElementById('page-detail')?.classList.toggle('reading-view', readingMode);
  document.querySelectorAll('.detail-mode-btn').forEach(btn => {
    const active = btn.dataset.detailMode === (readingMode ? 'reading' : 'card');
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  // ── User 部分 ──
  const bookmarkHtml = item.bookmark
    ? `<div class="detail-bookmark" contenteditable="true" id="editable-bookmark">${esc(item.bookmark)}</div>
       <button class="bookmark-save-btn" id="save-bookmark-btn">${icon('bookmark')}<span>保存书签</span></button>`
    : '';
  const sectionClass = readingMode ? ' reading-section' : '';
  let html = `
    <div class="detail-section user-section${sectionClass}">
      ${readingMode ? '' : `<div class="detail-label">${icon('user')}<span>用户 · 提示词</span></div>`}
      ${bookmarkHtml}
      <div class="detail-content">${renderWithHighlights(item.userContent || '(空)', index, 'user', null)}</div>
    </div>
  `;

  // ── 阅读模式：角色间的分隔线。单条 AI 明显一些，多条则用弱分隔 + 序号 ──
  if (readingMode) {
    html += `<div class="reading-role-divider${multiple ? '' : ' prominent'}" role="separator"></div>`;
  }

  // ── AI 部分 ──
  assistantMessages.forEach((content, i) => {
    if (i > 0) {
      html += `<div class="ai-message-divider${readingMode ? ' reading-ai-divider' : ''}" role="separator"></div>`;
    }
    html += `
      <div class="detail-section assistant-section${sectionClass}${readingMode ? ' reading-ai-section' : ''}">
        ${readingMode && multiple
          ? `<span class="ai-message-number" aria-label="消息 ${i + 1}/${assistantMessages.length}">${i + 1}/${assistantMessages.length}</span>`
          : ''}
        ${readingMode
          ? ''
          : `<div class="detail-label">${icon('sparkles')}<span>${multiple ? `AI 助手（消息 ${i + 1}/${assistantMessages.length}）` : 'AI 助手 · 回复'}</span></div>`}
        <div class="detail-content">${renderWithHighlights(content, index, 'assistant', i, { aiMarkdown: true })}</div>
      </div>
    `;
  });

  dom.detailWrap.innerHTML = html;

  // ── 书签编辑 ──
  const bookmarkEl = document.getElementById('editable-bookmark');
  const saveBtn = document.getElementById('save-bookmark-btn');
  if (bookmarkEl && saveBtn) {
    const saveBookmark = () => {
      const newBookmark = bookmarkEl.textContent.trim();
      if (newBookmark !== item.bookmark) {
        state.items[index].bookmark = newBookmark;
        saveState();
        showToast('书签已更新');
      }
    };
    saveBtn.addEventListener('click', saveBookmark);
    bookmarkEl.addEventListener('blur', saveBookmark);
    bookmarkEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        bookmarkEl.blur();
      }
    });
  }
}

function setDetailMode(mode) {
  if (mode !== 'card' && mode !== 'reading') return;
  if (state.detailMode === mode) return;
  state.detailMode = mode;
  saveState();
  if (location.hash.startsWith('#/item/') && detailCtx.idx >= 0) {
    renderDetail(detailCtx.idx);
  }
}

// ============================================================
// 模态弹窗
// ============================================================
function showModal(html) {
  return new Promise((resolve) => {
    dom.modalBody.innerHTML = html;
    dom.modalOverlay.classList.add('show');

    const handler = (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      dom.modalOverlay.classList.remove('show');
      dom.modalBody.removeEventListener('click', handler);
      setTimeout(() => resolve(btn.dataset.action), 150);
    };
    dom.modalBody.addEventListener('click', handler);
  });
}

function showImportOptions(existingCount) {
  return showModal(`
    <div class="modal-icon">${icon('inbox')}</div>
    <h3>已有 ${existingCount} 条记录</h3>
    <p>新文件要如何处理？</p>
    <div class="modal-actions">
      <button class="btn-danger"  data-action="overwrite">覆盖已有记录</button>
      <button class="btn-primary" data-action="append">追加到末尾</button>
      <button class="btn-ghost"   data-action="cancel">取消</button>
    </div>
  `);
}

function showClearConfirm(count) {
  return showModal(`
    <div class="modal-icon danger">${icon('trash')}</div>
    <h3>确定要清除全部 ${count} 条记录吗？</h3>
    <p class="modal-warning">此操作不可撤销</p>
    <div class="modal-actions">
      <button class="btn-danger" data-action="confirm">确认清除</button>
      <button class="btn-ghost"  data-action="cancel">取消</button>
    </div>
  `).then(a => a === 'confirm');
}

function confirmDeleteItem(index) {
  return showModal(`
    <div class="modal-icon danger">${icon('trash')}</div>
    <h3>确定要删除第 ${index + 1} 条记录吗？</h3>
    <p class="modal-warning">此操作不可撤销</p>
    <div class="modal-actions">
      <button class="btn-danger" data-action="confirm">确认删除</button>
      <button class="btn-ghost"  data-action="cancel">取消</button>
    </div>
  `).then(a => a === 'confirm');
}

// ============================================================
// 设置面板
// ============================================================
function renderSettings() {
  const orderLabel = state.sortOrder === 'asc' ? '正序' : '倒序';
  const size = state.fontSize || 'medium';
  const sizeHtml = ['small','medium','large','xlarge'].map(s =>
    `<button class="setting-btn small size-btn${s === size ? ' active' : ''}" data-size="${s}">${FONT_LABELS[s]}</button>`
  ).join('');

  dom.settingsBody.innerHTML = `
    <div class="settings-header">
      <h2>设置</h2>
      <button class="settings-close" id="settings-close-btn" aria-label="关闭设置">${icon('close')}</button>
    </div>
    <div class="settings-body">
      <!-- 搜索 -->
      <div class="settings-search-section">
        <div class="settings-section-title">搜索记录</div>
        <div class="search-wrap">
          <span class="search-leading-icon">${icon('search')}</span>
          <input class="search-input" id="search-input" type="search" placeholder="多个关键词用空格分隔">
        </div>
        <div id="search-results" class="search-result-wrap"></div>
      </div>

      <div class="settings-section-title">阅读主题</div>
      <div class="theme-grid" role="group" aria-label="阅读主题">
        ${THEME_OPTIONS.map(theme => `
          <button type="button" class="theme-option${getCurrentTheme() === theme.id ? ' active' : ''}" data-theme-choice="${theme.id}" aria-pressed="${getCurrentTheme() === theme.id}">
            <span class="theme-swatch" aria-hidden="true"></span>
            <span class="theme-option-label">${theme.label}</span>
            <span class="theme-check">${icon('check')}</span>
          </button>`).join('')}
      </div>

      <div class="settings-section-title">整理与筛选</div>
      <!-- 排序 -->
      <div class="setting-item" id="sort-toggle">
        <span class="setting-label"><span class="icon">${icon('sort')}</span><span>排序方式</span></span>
        <button class="setting-btn small" id="sort-btn">${orderLabel}</button>
      </div>

      <!-- 筛选 -->
      <div class="setting-item" id="filter-toggle">
        <span class="setting-label"><span class="icon">${icon('filter')}</span><span>筛选</span></span>
        <button class="setting-btn small" id="filter-btn">${state.filterMode === 'ph' ? '仅 ph' : '全部'}</button>
      </div>

      <!-- 自动分组 -->
      <div class="setting-item" id="settings-grouping-btn">
        <span class="setting-label">
          <span class="icon">${icon('layers')}</span>
          <span>按提示词自动分组</span>
        </span>
        <button class="setting-btn small" id="grouping-open-btn">开始</button>
      </div>

      <!-- 字号 -->
      <div class="setting-item">
        <span class="setting-label"><span class="icon">${icon('type')}</span><span>正文字号</span></span>
        <div class="size-btn-group">${sizeHtml}</div>
      </div>

      <!-- 跳转编号 -->
      <div class="setting-item">
        <span class="setting-label"><span class="icon">${icon('hash')}</span><span>跳到编号</span></span>
        <div class="jump-control">
          <input class="setting-input" id="jump-input" type="number" min="1" max="${state.items.length}" placeholder="1-${state.items.length}">
          <button class="setting-btn small" id="jump-btn">前往</button>
        </div>
      </div>

      <!-- 回顶 -->
      <div class="setting-item clickable" id="scroll-top-item">
        <span class="setting-label"><span class="icon">${icon('arrow-up')}</span><span>回到顶部</span></span>
      </div>

      <div class="settings-section-title">数据与备份</div>
      <!-- 导出备份 -->
      <div class="setting-item clickable" id="export-btn">
        <span class="setting-label"><span class="icon">${icon('download')}</span><span>导出备份</span></span>
        <span class="setting-row-arrow">${icon('chevron-right')}</span>
      </div>

      <!-- 导入备份 -->
      <div class="setting-item clickable" id="import-backup-btn">
        <span class="setting-label"><span class="icon">${icon('upload')}</span><span>导入备份</span></span>
        <span class="setting-row-arrow">${icon('chevron-right')}</span>
      </div>

      <!-- 清空 -->
      <div class="setting-item clickable danger" id="settings-clear-btn">
        <span class="setting-label"><span class="icon">${icon('trash')}</span><span>清空全部记录</span></span>
      </div>

      <!-- 关于 -->
      <div class="settings-about">
        <span class="settings-about-brand">${icon('library')}<span>JSON 阅读器</span></span>
        <span>v${APP_VERSION} · 全部数据保存在本机</span>
      </div>
    </div>
  `;

  // ── 事件绑定 ──
  closeSettingsOnOutsideTap();

  document.getElementById('settings-close-btn')?.addEventListener('click', closeSettings);
  document.getElementById('sort-btn')?.addEventListener('click', toggleSort);

  // 筛选
  document.getElementById('filter-btn')?.addEventListener('click', toggleFilter);

  // 阅读主题
  document.querySelectorAll('.theme-option').forEach(btn => {
    btn.addEventListener('click', () => applyTheme(btn.dataset.themeChoice, true));
  });

  // 自动分组
  document.getElementById('grouping-open-btn')?.addEventListener('click', () => {
    closeSettings();
    openGrouping();
  });

  // 字号
  document.querySelectorAll('.size-btn').forEach(btn => {
    btn.addEventListener('click', () => setFontSize(btn.dataset.size));
  });

  // 跳转
  document.getElementById('jump-btn')?.addEventListener('click', handleJump);
  document.getElementById('jump-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleJump();
  });

  // 回顶
  document.getElementById('scroll-top-item')?.addEventListener('click', () => {
    closeSettings(); scrollToTop();
  });

  // 导出
  document.getElementById('export-btn')?.addEventListener('click', handleExport);

  // 导入备份
  document.getElementById('import-backup-btn')?.addEventListener('click', () => {
    dom.backupInput.value = '';
    dom.backupInput.click();
  });

  // 清空
  document.getElementById('settings-clear-btn')?.addEventListener('click', async () => {
    closeSettings(); await handleClearAll();
  });

  // 搜索
  const searchInput = document.getElementById('search-input');
  let searchTimer = null;
  searchInput?.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => handleSearch(searchInput.value.trim()), 300);
  });
}

function openSettings() {
  renderSettings();
  dom.settingsOverlay.classList.add('show');
}

function closeSettings() {
  dom.settingsOverlay.classList.remove('show');
}

function closeSettingsOnOutsideTap() {
  dom.settingsOverlay.onclick = (e) => {
    if (e.target === dom.settingsOverlay) closeSettings();
  };
}

// ============================================================
// 排序切换
// ============================================================
function toggleSort() {
  state.sortOrder = state.sortOrder === 'asc' ? 'desc' : 'asc';
  renderSettings();   // 更新面板里的按钮文本
  listScrollPos = window.scrollY;
  if (document.getElementById('page-list')?.classList.contains('active')) {
    renderList();
  }
}

// ============================================================
// 筛选切换
// ============================================================
function toggleFilter() {
  state.filterMode = state.filterMode === 'all' ? 'ph' : 'all';
  renderSettings();
  listScrollPos = window.scrollY;
  if (document.getElementById('page-list')?.classList.contains('active')) {
    renderList();
  }
}

// ============================================================
// 荧光笔系统
// ============================================================
// 文件夹系统
// ============================================================

function removeItemFromFolders(idx) {
  state.folders.forEach(f => {
    f.itemIndices = f.itemIndices.filter(i => i !== idx);
  });
  state.folders = state.folders.filter(f => f.itemIndices.length > 0);
  for (const id of folderExpandedIds) {
    if (!state.folders.some(folder => folder.id === id)) folderExpandedIds.delete(id);
  }
}

// 卡片长按菜单
function showCardMenu(index) {
  return showModal(`
    <div class="modal-icon">${icon('more')}</div>
    <h3>操作</h3>
    <p>#${index + 1} ${truncate(state.items[index]?.bookmark || state.items[index]?.userContent || '', 30)}</p>
    <div class="modal-actions">
      <button class="btn-danger"  data-action="delete">删除此条</button>
      <button class="btn-primary" data-action="folder">加入文件夹</button>
      <button class="btn-ghost"   data-action="cancel">取消</button>
    </div>
  `);
}

// 文件夹选择弹窗
async function showFolderPicker(itemIdx) {
  const existingIds = state.folders.filter(f => f.itemIndices.includes(itemIdx)).map(f => f.id);
  let selected = new Set(existingIds);

  // 循环直到用户确定或取消
  let done = false;
  while (!done) {
    const folderList = state.folders.map(f => `
      <label class="folder-pick-item">
        <input type="checkbox" class="folder-cb" value="${esc(f.id)}" ${selected.has(f.id) ? 'checked' : ''}>
        <span class="folder-pick-icon">${icon('folder')}</span>
        <span class="folder-pick-name">${esc(f.name)}<small>${f.itemIndices.length} 条</small></span>
      </label>
    `).join('');

    const html = `
      <div class="modal-icon">${icon('folder')}</div>
      <h3>加入文件夹</h3>
      <div class="folder-pick-list">
        ${folderList || '<p class="folder-pick-empty">还没有文件夹，新建一个吧</p>'}
      </div>
      <div class="modal-actions">
        <button class="btn-secondary" data-action="new">新建文件夹</button>
        <button class="btn-primary" data-action="confirm">确定</button>
        <button class="btn-ghost"  data-action="cancel">取消</button>
      </div>
    `;

    const action = await showModal(html);

    // 收集复选框状态
    document.querySelectorAll('.folder-cb').forEach(cb => {
      if (cb.checked) selected.add(cb.value);
      else selected.delete(cb.value);
    });

    if (action === 'new') {
      const name = await showNewFolderPrompt();
      if (name) {
        const newId = 'f_' + Date.now();
        state.folders.push({ id: newId, name, itemIndices: [] });
        selected.add(newId);
        // 重新渲染弹窗（循环继续）
      }
    } else if (action === 'confirm') {
      // 更新每个文件夹的包含关系
      state.folders.forEach(f => {
        if (selected.has(f.id)) {
          if (!f.itemIndices.includes(itemIdx)) f.itemIndices.push(itemIdx);
        } else {
          f.itemIndices = f.itemIndices.filter(i => i !== itemIdx);
        }
      });
      await saveState();
      showToast('文件夹已更新');
      done = true;
    } else {
      done = true; // 取消
    }
  }
}

// 新建 / 重命名文件夹的命名弹窗
function showFolderNamePrompt(options = {}) {
  const renaming = options.mode === 'rename';
  const initialName = options.initialName || '';
  const title = renaming ? '重命名文件夹' : '新建文件夹';
  const confirmLabel = renaming ? '保存' : '创建';
  return new Promise((resolve) => {
    const html = `
      <div class="modal-icon">${icon(renaming ? 'edit' : 'folder-plus')}</div>
      <h3>${title}</h3>
      <input id="new-folder-input" class="setting-input modal-input" placeholder="文件夹名称" maxlength="30" value="${esc(initialName)}">
      <div class="modal-actions">
        <button class="btn-primary" data-action="confirm">${confirmLabel}</button>
        <button class="btn-ghost"  data-action="cancel">取消</button>
      </div>
    `;
    dom.modalBody.innerHTML = html;
    dom.modalOverlay.classList.add('show');
    const input = document.getElementById('new-folder-input');
    if (input) {
      setTimeout(() => {
        input.focus();
        if (renaming) input.select();
      }, 100);
    }

    const handler = (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      dom.modalOverlay.classList.remove('show');
      dom.modalBody.removeEventListener('click', handler);
      if (btn.dataset.action === 'confirm') {
        resolve(input?.value.trim() || null);
      } else {
        resolve(null);
      }
    };
    dom.modalBody.addEventListener('click', handler);
    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          dom.modalOverlay.classList.remove('show');
          dom.modalBody.removeEventListener('click', handler);
          resolve(input.value.trim() || null);
        }
      });
    }
  });
}

function showNewFolderPrompt() {
  return showFolderNamePrompt();
}

async function renameFolder(folderId) {
  const folder = state.folders.find(candidate => candidate.id === folderId);
  if (!folder) return;
  const name = await showFolderNamePrompt({ mode: 'rename', initialName: folder.name });
  if (!name || name === folder.name) return;
  if (state.folders.some(candidate => candidate.id !== folder.id && candidate.name === name)) {
    showToast('已存在同名文件夹');
    return;
  }
  folder.name = name.slice(0, 30);
  await saveState();
  renderList();
  showToast('文件夹已重命名');
}

// 文件夹视图渲染（手风琴）
function renderFolders() {
  const wrap = document.getElementById('folder-wrap');
  if (!wrap) return;

  if (state.folders.length === 0) {
    wrap.innerHTML = `<div class="empty-state folder-empty-state"><div class="empty-icon">${icon('folder')}</div><p class="empty-title">还没有文件夹</p><p class="empty-desc">长按记录卡片（电脑上右键）即可新建文件夹或把卡片加入分组</p></div>`;
    return;
  }

  wrap.innerHTML = state.folders.map(f => {
    const isExpanded = folderExpandedIds.has(f.id);
    const entries = f.itemIndices
      .map(idx => ({ idx, item: state.items[idx] }))
      .filter(entry => entry.item);
    const itemCount = entries.length;
    const items = entries
      .map(({ idx: realIdx, item }) => {
        const title = item.bookmark || truncate(item.userContent || '(空)', 48);
        const sub = item.bookmark && item.userContent
          ? truncate(item.userContent.replace(/\s+/g, ' '), 60)
          : '';
        const phBadge = item.hasPHMarker
          ? `<span class="folder-ph-badge" title="带 ph 标注">${icon('star')}<span>ph</span></span>`
          : '';
        return `<div class="folder-item" data-idx="${realIdx}">
          <div class="folder-item-preview">${phBadge}<span>${esc(title)}</span></div>
          ${sub ? `<div class="folder-item-sub">${esc(sub)}</div>` : ''}
          <div class="folder-item-meta">#${(state.sortOrder === 'asc' ? realIdx + 1 : state.items.length - realIdx)}</div>
        </div>`;
      }).join('');

    return `<div class="folder-card">
      <div class="folder-header" data-folder="${f.id}" role="button" tabindex="0" aria-expanded="${isExpanded}">
        <span class="folder-title">
          <span class="folder-icon">${icon('folder')}</span>
          <span class="folder-name">${esc(f.name)}</span>
        </span>
        <span class="folder-meta">
          <span class="folder-count">${itemCount} 条</span>
          <button type="button" class="folder-rename-btn" data-rename-folder="${esc(f.id)}" aria-label="重命名文件夹：${esc(f.name)}" title="重命名">${icon('edit')}</button>
          ${icon('chevron-right', 'folder-chevron')}
        </span>
      </div>
      <div class="folder-body${isExpanded ? ' expanded' : ''}" id="fb_${f.id}">
        <div class="folder-body-inner">${items || '<span class="folder-body-empty">（无记录）</span>'}</div>
      </div>
    </div>`;
  }).join('');

  // 手风琴展开/折叠
  wrap.querySelectorAll('.folder-header').forEach(header => {
    const toggleFolder = () => {
      const fid = header.dataset.folder;
      const body = document.getElementById('fb_' + fid);
      if (!body) return;
      const expanded = body.classList.toggle('expanded');
      if (expanded) folderExpandedIds.add(fid);
      else folderExpandedIds.delete(fid);
      header.setAttribute('aria-expanded', String(expanded));
    };
    header.addEventListener('click', toggleFolder);
    header.addEventListener('keydown', (event) => {
      if (event.target.closest('button')) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleFolder();
      }
    });
  });

  // 文件夹重命名（按钮点击不触发展开/收起）
  wrap.querySelectorAll('.folder-rename-btn').forEach(button => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      renameFolder(button.dataset.renameFolder);
    });
  });

  // 点击文件夹内条目跳转
  wrap.querySelectorAll('.folder-item').forEach(el => {
    el.addEventListener('click', () => {
      folderScrollPos = window.scrollY;
      location.hash = `#/item/${el.dataset.idx}`;
    });
  });

  // 从详情页返回时恢复之前展开的文件夹与滚动位置
  if (folderScrollPos !== null) {
    const targetY = folderScrollPos;
    folderScrollPos = null;
    requestAnimationFrame(() => window.scrollTo({ top: targetY, left: 0, behavior: 'instant' }));
  }
}

// ============================================================
// 提示词自动分组
// 预览阶段只改内存中的 grouping.groups；点“确认”后才写入 state.folders。
// ============================================================
const AUTO_GROUP_CONFIRM_COUNT = 600;
const grouping = {
  requestId: 0,
  worker: null,
  status: 'idle',       // idle | preparing | running | confirm | ready | empty | error
  thresholdPercent: 80, // 当前预览实际使用的阈值
  pendingThreshold: 80, // 滑块显示、尚未计算的阈值
  groups: [],           // [{ name, indices, destination, adjusted, minSimilarity, averageSimilarity }]
  result: null,
  progress: { checked: 0, total: 0 },
  error: '',
};

function clampGroupingThreshold(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 80;
  return Math.max(50, Math.min(100, Math.round(number)));
}

function hasGroupingPrompt(item) {
  return !!(item && typeof item.userContent === 'string' && item.userContent.trim());
}

function groupingDisplayNumber(idx) {
  return state.sortOrder === 'asc' ? idx + 1 : state.items.length - idx;
}

function groupingCardTitle(item, maxLen) {
  const source = ((item && item.bookmark) || (item && item.userContent) || '').trim();
  return truncate(source || '(空)', maxLen || 32);
}

function autoGroupName(usedNames) {
  let n = 1;
  let name;
  do {
    name = `自动分组 ${String(n).padStart(2, '0')}`;
    n++;
  } while (usedNames.has(name));
  return name;
}

function stopGroupingWorker() {
  if (grouping.worker) {
    try { grouping.worker.terminate(); } catch (_) {}
    grouping.worker = null;
  }
}

function openGrouping() {
  if (state.items.length < 2) {
    showToast('至少需要 2 条记录才能自动分组');
    return;
  }
  closeSettings();
  grouping.thresholdPercent = clampGroupingThreshold(state.autoGroupThreshold);
  grouping.pendingThreshold = grouping.thresholdPercent;
  grouping.groups = [];
  grouping.result = null;
  grouping.error = '';
  grouping.progress = { checked: 0, total: 0 };
  grouping.status = 'idle';
  dom.groupingOverlay.classList.add('show');
  dom.groupingOverlay.setAttribute('aria-hidden', 'false');
  document.body.classList.add('grouping-open');
  renderGroupingShell();
  startGroupingCompute(false);
  setTimeout(() => document.getElementById('grouping-close-btn')?.focus(), 80);
}

function closeGrouping() {
  grouping.requestId++;
  stopGroupingWorker();
  grouping.status = 'idle';
  dom.groupingOverlay.classList.remove('show');
  dom.groupingOverlay.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('grouping-open');
  setTimeout(() => { if (!dom.groupingOverlay.classList.contains('show')) dom.groupingBody.innerHTML = ''; }, 220);
}

function renderGroupingShell() {
  const threshold = grouping.pendingThreshold;
  dom.groupingBody.innerHTML = `
    <section class="grouping-intro">
      <p>只比较每张卡片里「用户 · 提示词」的正文，不读取书签和 AI 回复。相似度使用本机运行的编辑距离算法，提示词不会上传。</p>
      <p>下方只是预览：点「确认归入文件夹」之前，不会改动任何文件夹。</p>
    </section>

    <section class="grouping-controls" aria-label="相似度阈值">
      <div class="grouping-threshold-head">
        <label for="grouping-threshold">相似度阈值</label>
        <output id="grouping-threshold-value" for="grouping-threshold">${threshold}%</output>
      </div>
      <input type="range" id="grouping-threshold" min="50" max="100" step="1" value="${threshold}" aria-label="相似度阈值">
      <p class="grouping-help">数值越高越严格。只有同一组内任意两张卡片的相似度都达到阈值时才会自动成组，避免 A≈B、B≈C 就把 A 和 C 连成一组。</p>
      <div class="grouping-control-actions">
        <span id="grouping-threshold-hint" class="grouping-threshold-hint" aria-live="polite"></span>
        <button type="button" id="grouping-recompute-btn" class="grouping-secondary-btn" data-group-action="recompute">重新计算</button>
      </div>
    </section>

    <div id="grouping-status" class="grouping-status" aria-live="polite"></div>
    <div id="grouping-preview" class="grouping-preview"></div>
  `;
  renderGroupingStatus();
  renderGroupingPreview();
}

function renderGroupingStatus() {
  const statusEl = document.getElementById('grouping-status');
  if (!statusEl) return;
  if (grouping.status === 'preparing' || grouping.status === 'running') {
    const pct = grouping.progress.total > 0
      ? Math.min(100, Math.floor(grouping.progress.checked / grouping.progress.total * 100))
      : 0;
    statusEl.innerHTML = `
      <div class="grouping-progress-block">
        <div class="grouping-progress-head">
          <span>正在本机比较提示词…</span>
          <span id="grouping-progress-percent">${pct}%</span>
        </div>
        <div class="grouping-progress-track" id="grouping-progress-track" role="progressbar" aria-label="自动分组计算进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}">
          <div class="grouping-progress-bar" id="grouping-progress-bar" style="width:${pct}%"></div>
        </div>
        <div class="grouping-progress-meta" id="grouping-progress-meta">比较只在后台进行，关闭本面板即可停止。</div>
      </div>`;
  } else if (grouping.status === 'confirm') {
    const comparable = state.items.filter(hasGroupingPrompt).length;
    statusEl.innerHTML = `
      <div class="grouping-confirm-block">
        <strong>共有 ${comparable} 条可比较的提示词</strong>
        <p>数据较多，成对比较可能需要一些时间。计算在后台进行、不会卡住页面，可随时关闭本面板停止。</p>
        <button type="button" class="primary-btn grouping-start-btn" data-group-action="confirm-start">开始计算</button>
      </div>`;
  } else if (grouping.status === 'empty') {
    statusEl.innerHTML = `
      <div class="grouping-empty-status">当前没有足够的用户提示词可供比较：至少需要 2 条非空正文。空提示词和只有书签的卡片会被跳过。</div>`;
  } else if (grouping.status === 'error') {
    statusEl.innerHTML = `<div class="grouping-error">自动分组没有完成：${esc(grouping.error || '未知错误')}</div>`;
  } else {
    statusEl.innerHTML = '';
  }
}

function updateGroupingProgressDom() {
  const checked = grouping.progress.checked;
  const total = grouping.progress.total;
  const pct = total > 0 ? Math.min(100, Math.floor(checked / total * 100)) : 0;
  const bar = document.getElementById('grouping-progress-bar');
  const track = document.getElementById('grouping-progress-track');
  const pctEl = document.getElementById('grouping-progress-percent');
  const meta = document.getElementById('grouping-progress-meta');
  if (bar) bar.style.width = pct + '%';
  if (track) track.setAttribute('aria-valuenow', String(pct));
  if (pctEl) pctEl.textContent = pct + '%';
  if (meta) meta.textContent = total > 0
    ? `已比较 ${checked.toLocaleString()} / ${total.toLocaleString()} 对 · 关闭面板可停止`
    : '比较只在后台进行，关闭本面板即可停止。';
}

function startGroupingCompute(force) {
  grouping.requestId++;
  stopGroupingWorker();
  const requestId = grouping.requestId;
  const prompts = state.items.map(item => (hasGroupingPrompt(item) ? item.userContent : ''));
  const comparable = prompts.filter(text => text && text.trim()).length;
  grouping.result = null;
  grouping.groups = [];
  grouping.error = '';
  grouping.progress = { checked: 0, total: 0 };

  if (comparable < 2) {
    grouping.status = 'empty';
    renderGroupingStatus();
    renderGroupingPreview();
    return;
  }

  if (comparable > AUTO_GROUP_CONFIRM_COUNT && !force) {
    grouping.status = 'confirm';
    renderGroupingStatus();
    renderGroupingPreview();
    return;
  }

  grouping.thresholdPercent = grouping.pendingThreshold;
  grouping.status = 'preparing';
  renderGroupingStatus();
  renderGroupingPreview();

  const thresholdPercent = grouping.thresholdPercent;
  const handleProgress = (checked, total) => {
    if (requestId !== grouping.requestId) return;
    grouping.status = 'running';
    grouping.progress = { checked, total };
    updateGroupingProgressDom();
  };
  const runFallback = () => {
    setTimeout(() => {
      if (requestId !== grouping.requestId) return;
      grouping.status = 'running';
      renderGroupingStatus();
      try {
        const result = window.JRGrouping.clusterPrompts(prompts, {
          thresholdPercent,
          shouldCancel: () => requestId !== grouping.requestId,
          onProgress: progress => handleProgress(progress.checked, progress.total),
        });
        if (requestId !== grouping.requestId) return;
        applyGroupingResult(result, requestId);
      } catch (error) {
        if (requestId !== grouping.requestId) return;
        grouping.status = 'error';
        grouping.error = error && error.message ? error.message : String(error);
        renderGroupingStatus();
        renderGroupingPreview();
      }
    }, 30);
  };

  let worker;
  try {
    if (typeof Worker === 'undefined' || !window.JRGrouping) throw new Error('Web Worker 不可用');
    worker = new Worker('./grouping-worker.js');
  } catch (error) {
    console.warn('[自动分组] 使用主线程计算：', error);
    runFallback();
    return;
  }

  grouping.worker = worker;
  worker.onmessage = (event) => {
    if (requestId !== grouping.requestId) return;
    const data = event.data || {};
    if (data.type === 'progress') {
      handleProgress(data.checked || 0, data.total || 0);
    } else if (data.type === 'result') {
      stopGroupingWorker();
      applyGroupingResult(data.result, requestId);
    } else if (data.type === 'error') {
      stopGroupingWorker();
      grouping.status = 'error';
      grouping.error = data.message || '计算进程出错';
      renderGroupingStatus();
      renderGroupingPreview();
    }
  };
  worker.onerror = (event) => {
    if (requestId !== grouping.requestId) return;
    console.warn('[自动分组] Worker 出错，改用主线程：', event.message || event);
    if (event.preventDefault) event.preventDefault();
    stopGroupingWorker();
    runFallback();
  };
  worker.postMessage({
    type: 'cluster',
    requestId,
    prompts,
    thresholdPercent,
  });
}

function applyGroupingResult(result, requestId) {
  if (requestId !== grouping.requestId) return;
  stopGroupingWorker();
  grouping.result = result;
  grouping.status = 'ready';
  const usedNames = new Set(state.folders.map(folder => folder.name));
  grouping.groups = (result.clusters || []).map(cluster => {
    const name = autoGroupName(usedNames);
    usedNames.add(name);
    return {
      name,
      indices: cluster.indices.slice(),
      destination: '__new__',
      adjusted: false,
      minSimilarity: cluster.minSimilarity,
      averageSimilarity: cluster.averageSimilarity,
    };
  });
  renderGroupingStatus();
  renderGroupingPreview();
}

function renderGroupingPreview() {
  const wrap = document.getElementById('grouping-preview');
  if (!wrap) return;
  if (grouping.status !== 'ready') {
    wrap.innerHTML = '';
    return;
  }

  const comparable = grouping.result?.comparableCount || 0;
  const covered = grouping.groups.reduce((sum, group) => sum + group.indices.length, 0);
  const excluded = state.items.length - comparable;
  const ungrouped = state.items.length - covered;
  let html = `
    <div class="grouping-summary">
      <span><strong>${grouping.thresholdPercent}%</strong> 阈值下找到 <strong>${grouping.groups.length}</strong> 组</span>
      <span>覆盖 ${covered} 条 · 未归组 ${ungrouped} 条${excluded > 0 ? ` · 其中 ${excluded} 条无提示词` : ''}</span>
    </div>`;

  if (grouping.groups.length === 0) {
    html += `
      <div class="grouping-no-groups">
        当前阈值下没有找到可以成组的提示词。可以降低阈值后重新计算，或关闭面板回到阅读器。
      </div>
      <div class="grouping-footer-actions">
        <button type="button" class="grouping-secondary-btn" data-group-action="cancel">关闭</button>
      </div>`;
    wrap.innerHTML = html;
    return;
  }

  html += grouping.groups.map((group, gi) => {
    const confidence = group.adjusted || !Number.isFinite(group.minSimilarity)
      ? '<span class="grouping-confidence adjusted">含手动调整</span>'
      : `<span class="grouping-confidence">最低两两相似度 ${Math.round(group.minSimilarity * 100)}%</span>`;
    const folderOptions = state.folders.map(folder =>
      `<option value="${esc(folder.id)}"${group.destination === folder.id ? ' selected' : ''}>归入已有：${esc(folder.name)}（${folder.itemIndices.length} 条）</option>`
    ).join('');
    const members = group.indices.map(idx => {
      const item = state.items[idx];
      if (!item) return '';
      return `
        <li class="grouping-member">
          <div class="grouping-member-main">
            <div class="grouping-member-title">
              <span class="grouping-member-number">#${groupingDisplayNumber(idx)}</span>
              <span>${esc(groupingCardTitle(item, 42))}</span>
              ${item.hasPHMarker ? '<span class="grouping-ph-badge">ph</span>' : ''}
            </div>
            <div class="grouping-member-prompt">${esc(truncate((item.userContent || '').replace(/\s+/g, ' '), 96))}</div>
          </div>
          <div class="grouping-member-actions">
            <button type="button" class="grouping-chip-btn" data-group-action="move-item" data-from="${gi}" data-idx="${idx}">移到…</button>
            <button type="button" class="grouping-chip-btn danger" data-group-action="remove-item" data-from="${gi}" data-idx="${idx}">移出</button>
          </div>
        </li>`;
    }).join('');
    return `
      <section class="grouping-group" data-group-index="${gi}">
        <div class="grouping-group-head">
          <div class="grouping-group-title-row">
            <label class="grouping-name-label" for="grouping-name-${gi}">分组名称</label>
            <input id="grouping-name-${gi}" class="grouping-name-input" type="text" maxlength="30"
              data-group-name="${gi}" value="${esc(group.name)}" aria-label="第 ${gi + 1} 组名称">
          </div>
          <div class="grouping-group-meta">
            <span>${group.indices.length} 条</span>
            ${confidence}
            <button type="button" class="grouping-link-btn" data-group-action="remove-group" data-group="${gi}">移除本组</button>
          </div>
        </div>
        <div class="grouping-destination-row">
          <label for="grouping-dest-${gi}">归入</label>
          <select id="grouping-dest-${gi}" class="grouping-destination-select" data-group-dest="${gi}">
            <option value="__new__"${group.destination === '__new__' ? ' selected' : ''}>新建文件夹</option>
            ${folderOptions}
            <option value="__skip__"${group.destination === '__skip__' ? ' selected' : ''}>暂不归入</option>
          </select>
        </div>
        <ul class="grouping-members">${members}</ul>
      </section>`;
  }).join('');

  html += `
    <div class="grouping-apply-note">确认后只向所选文件夹追加卡片，不会修改卡片、书签或 AI 回复，也不会把它们移出已有的其他文件夹。</div>
    <div class="grouping-footer-actions">
      <button type="button" class="primary-btn grouping-apply-btn" data-group-action="apply">确认归入文件夹</button>
      <button type="button" class="grouping-secondary-btn" data-group-action="cancel">取消</button>
    </div>`;
  wrap.innerHTML = html;
}

function groupingRemoveGroup(gi) {
  if (!grouping.groups[gi]) return;
  grouping.groups.splice(gi, 1);
  renderGroupingPreview();
}

function groupingRemoveItem(gi, idx) {
  const group = grouping.groups[gi];
  if (!group) return;
  group.indices = group.indices.filter(itemIdx => itemIdx !== idx);
  group.adjusted = true;
  if (group.indices.length === 0) grouping.groups.splice(gi, 1);
  renderGroupingPreview();
}

async function groupingMoveItem(gi, idx) {
  const source = grouping.groups[gi];
  const item = state.items[idx];
  if (!source || !item) return;
  const otherGroupButtons = grouping.groups.map((group, groupIndex) => {
    if (groupIndex === gi) return '';
    return `<button type="button" class="btn-primary" data-action="to:${groupIndex}">${esc(group.name || '未命名分组')}（${group.indices.length} 条）</button>`;
  }).join('');
  const action = await showModal(`
    <div class="modal-icon">${icon('move')}</div>
    <h3>移动这张卡片</h3>
    <p>${esc(groupingCardTitle(item, 42))}</p>
    <div class="modal-actions grouping-move-actions">
      ${otherGroupButtons}
      <button type="button" class="btn-ghost" data-action="new">＋ 新建一组并移入</button>
      <button type="button" class="btn-ghost" data-action="ungroup">移出分组，保持未归组</button>
      <button type="button" class="btn-ghost" data-action="cancel">取消</button>
    </div>
  `);
  if (!action || action === 'cancel') return;

  const target = action.startsWith('to:') ? grouping.groups[Number(action.slice(3))] : null;
  if (action.startsWith('to:') && !target) return;

  source.indices = source.indices.filter(itemIdx => itemIdx !== idx);
  source.adjusted = true;
  if (source.indices.length === 0) grouping.groups = grouping.groups.filter(group => group !== source);

  if (target) {
    target.indices.push(idx);
    target.adjusted = true;
  } else if (action === 'new') {
    const usedNames = new Set([
      ...state.folders.map(folder => folder.name),
      ...grouping.groups.map(group => group.name),
    ]);
    const newGroup = {
      name: autoGroupName(usedNames),
      indices: [idx],
      destination: '__new__',
      adjusted: true,
      minSimilarity: NaN,
      averageSimilarity: NaN,
    };
    grouping.groups.push(newGroup);
  }
  renderGroupingPreview();
}

function makeAutoFolderId() {
  let id;
  do {
    id = `f_auto_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  } while (state.folders.some(folder => folder.id === id));
  return id;
}

async function applyGroupingPreview() {
  if (grouping.status !== 'ready') return;
  const selected = grouping.groups.filter(group =>
    group.indices.length > 0 && group.destination !== '__skip__'
  );
  if (selected.length === 0) {
    showToast('请先选择至少一个要归入的分组');
    return;
  }

  // 先完整校验，避免只应用了一半才发现名称冲突。
  const newNames = new Set();
  for (const group of selected) {
    if (group.destination === '__new__') {
      const name = String(group.name || '').trim().slice(0, 30);
      if (!name) {
        showToast('分组名称不能为空，请填写或选择已有文件夹');
        document.querySelector(`[data-group-name="${grouping.groups.indexOf(group)}"]`)?.focus();
        return;
      }
      if (state.folders.some(folder => folder.name === name) || newNames.has(name)) {
        showToast(`文件夹“${name}”已存在，请改名或改为归入该文件夹`);
        document.querySelector(`[data-group-name="${grouping.groups.indexOf(group)}"]`)?.focus();
        return;
      }
      newNames.add(name);
    } else if (!state.folders.some(folder => folder.id === group.destination)) {
      showToast('所选的目标文件夹已不存在，请重新选择');
      return;
    }
  }

  const snapshot = state.folders.map(folder => ({
    ...folder,
    itemIndices: folder.itemIndices.slice(),
  }));
  let createdCount = 0;
  let mergedCount = 0;
  let addedLinks = 0;
  let appliedGroups = 0;
  let firstFolderId = null;

  try {
    for (const group of selected) {
      let folder;
      if (group.destination === '__new__') {
        folder = {
          id: makeAutoFolderId(),
          name: String(group.name || '').trim().slice(0, 30),
          itemIndices: [],
        };
        state.folders.push(folder);
        createdCount++;
      } else {
        folder = state.folders.find(candidate => candidate.id === group.destination);
        if (!folder) continue;
        mergedCount++;
      }
      for (const idx of group.indices) {
        if (!Number.isInteger(idx) || idx < 0 || idx >= state.items.length) continue;
        if (!folder.itemIndices.includes(idx)) {
          folder.itemIndices.push(idx);
          addedLinks++;
        }
      }
      appliedGroups++;
      if (!firstFolderId && folder.itemIndices.length > 0) firstFolderId = folder.id;
    }
    await saveState();
  } catch (error) {
    state.folders = snapshot;
    console.error('[自动分组] 写入失败:', error);
    showToast('保存失败，文件夹未改动，请重试');
    return;
  }

  closeGrouping();
  state.activeTab = 'folders';
  listScrollPos = 0;
  folderScrollPos = null;
  if (firstFolderId) folderExpandedIds.add(firstFolderId);
  renderList();
  if (firstFolderId) {
    requestAnimationFrame(() => {
      const header = document.querySelector(`.folder-header[data-folder="${firstFolderId}"]`);
      if (header) header.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  }
  showToast(`已归入 ${appliedGroups} 组，共 ${addedLinks} 条卡片关联` + (createdCount ? `（新建 ${createdCount} 个文件夹）` : ''));
}

function handleGroupingInput(event) {
  const target = event.target;
  if (target.id === 'grouping-threshold') {
    grouping.pendingThreshold = clampGroupingThreshold(target.value);
    const output = document.getElementById('grouping-threshold-value');
    if (output) output.textContent = grouping.pendingThreshold + '%';
    const pending = grouping.pendingThreshold !== grouping.thresholdPercent;
    const hint = document.getElementById('grouping-threshold-hint');
    if (hint) {
      hint.textContent = pending
        ? `当前预览仍按 ${grouping.thresholdPercent}% 计算，点右侧按钮后改用 ${grouping.pendingThreshold}%`
        : '';
      hint.classList.toggle('pending', pending);
    }
    const button = document.getElementById('grouping-recompute-btn');
    if (button) button.textContent = pending ? '按新阈值重新计算' : '重新计算';
  } else if (target.matches && target.matches('[data-group-name]')) {
    const gi = Number(target.dataset.groupName);
    if (grouping.groups[gi]) grouping.groups[gi].name = target.value;
  }
}

function handleGroupingChange(event) {
  const target = event.target;
  if (target.matches && target.matches('[data-group-dest]')) {
    const gi = Number(target.dataset.groupDest);
    if (grouping.groups[gi]) grouping.groups[gi].destination = target.value;
  }
}

async function handleGroupingClick(event) {
  if (event.target === dom.groupingOverlay) {
    closeGrouping();
    return;
  }
  const button = event.target.closest('[data-group-action]');
  if (!button) return;
  const action = button.dataset.groupAction;
  if (action === 'recompute') {
    grouping.thresholdPercent = grouping.pendingThreshold;
    state.autoGroupThreshold = grouping.thresholdPercent;
    saveState().catch(() => {});
    renderGroupingShell();
    startGroupingCompute(true);
  } else if (action === 'confirm-start') {
    startGroupingCompute(true);
  } else if (action === 'apply') {
    await applyGroupingPreview();
  } else if (action === 'cancel') {
    closeGrouping();
  } else if (action === 'remove-group') {
    groupingRemoveGroup(Number(button.dataset.group));
  } else if (action === 'remove-item') {
    groupingRemoveItem(Number(button.dataset.from), Number(button.dataset.idx));
  } else if (action === 'move-item') {
    await groupingMoveItem(Number(button.dataset.from), Number(button.dataset.idx));
  }
}

function initGroupingEvents() {
  document.getElementById('grouping-close-btn')?.addEventListener('click', closeGrouping);
  dom.groupingOverlay.addEventListener('click', handleGroupingClick);
  dom.groupingBody.addEventListener('input', handleGroupingInput);
  dom.groupingBody.addEventListener('change', handleGroupingChange);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && dom.groupingOverlay.classList.contains('show')) {
      if (dom.modalOverlay.classList.contains('show')) return;
      closeGrouping();
    }
  });
}

// ============================================================
// 文本渲染：荧光笔 + AI 回复的轻量 Markdown
//   *内容*  → 删除标记，内容显示为较淡的灰色斜体
//   <内容>  → 整段隐藏（连同尖括号），与简单的正则替换效果一致
//   “内容” / "内容" / 「内容」 / 『内容』 → 加上当前主题的淡色底纹
// 只改变显示结果，不修改 state.items 中的原始文本。
// 同时把旧的荧光笔位置映射到仍然可见的原始字符上。
// ============================================================
function renderAssistantMarkdown(text, highlights) {
  const raw = String(text == null ? '' : text);
  if (!raw) return '';

  // 1) 标记同一行内的尖括号及其内容为隐藏（不跨行，避免一个孤立的 < 吞掉后文）。
  const hidden = new Uint8Array(raw.length);
  const tagRe = /<[^>\n]*>/g;
  let match;
  while ((match = tagRe.exec(raw)) !== null) {
    if (match[0].length === 0) { tagRe.lastIndex++; continue; }
    hidden.fill(1, match.index, match.index + match[0].length);
  }

  // 2) 收集仍然可见的字符，同时记住它们在原文中的下标。
  const chars = [];
  const rawPositions = [];
  for (let i = 0; i < raw.length; i++) {
    if (hidden[i]) continue;
    chars.push(raw[i]);
    rawPositions.push(i);
  }
  const visible = chars.join('');
  if (!visible) return '';

  // 3) 查找同一行内的 *强调*（不多于一对星号包裹、不跨行，避免把单独星号误配）。
  const keep = new Uint8Array(chars.length);
  keep.fill(1);
  const emphasized = new Uint8Array(chars.length);
  const emphasisRe = /\*([^*\n]+?)\*/g;
  while ((match = emphasisRe.exec(visible)) !== null) {
    const open = match.index;
    const close = open + match[0].length - 1;
    keep[open] = 0;
    keep[close] = 0;
    for (let i = open + 1; i < close; i++) emphasized[i] = 1;
  }

  // 4) 对白引用：同一行内成对出现的中文双引号、英文双引号、直角引号。
  //    只标记整段（包含引号本身），不改文字颜色，也不跨行配对。
  const dialogue = new Uint8Array(chars.length);
  const quotePatterns = [
    /“([^“”\n]+?)”/g,
    /「([^「」\n]+?)」/g,
    /『([^『』\n]+?)』/g,
    /"([^"\n]+?)"/g,
  ];
  for (const pattern of quotePatterns) {
    while ((match = pattern.exec(visible)) !== null) {
      for (let i = match.index; i < match.index + match[0].length; i++) dialogue[i] = 1;
    }
  }

  // 5) 把旧的荧光笔区间映射到可见字符上；用户荧光笔优先于对白底纹。
  const highlighted = new Uint8Array(chars.length);
  if (Array.isArray(highlights) && highlights.length > 0) {
    for (const h of highlights) {
      if (!(h.end > h.start)) continue;
      for (let i = 0; i < chars.length; i++) {
        const rawIndex = rawPositions[i];
        if (rawIndex >= h.start && rawIndex < h.end) highlighted[i] = 1;
      }
    }
  }
  for (let i = 0; i < chars.length; i++) {
    if (highlighted[i]) dialogue[i] = 0;
  }

  // 6) 合并相邻且样式相同的字符，统一 HTML 转义后输出。
  let html = '';
  let runStart = -1;
  let runEmphasis = 0;
  let runHighlight = 0;
  let runDialogue = 0;
  const flush = (end) => {
    if (runStart < 0) return;
    const segment = visible.slice(runStart, end);
    if (segment) {
      const className = [
        runHighlight ? 'hl-marker' : '',
        runEmphasis ? 'md-emphasis' : '',
        runDialogue ? 'md-dialogue' : '',
      ].filter(Boolean).join(' ');
      const escaped = esc(segment);
      html += className ? `<span class="${className}">${escaped}</span>` : escaped;
    }
    runStart = -1;
  };

  for (let i = 0; i <= chars.length; i++) {
    if (i < chars.length && keep[i]) {
      if (runStart < 0) {
        runStart = i;
        runEmphasis = emphasized[i];
        runHighlight = highlighted[i];
        runDialogue = dialogue[i];
      } else if (emphasized[i] !== runEmphasis || highlighted[i] !== runHighlight || dialogue[i] !== runDialogue) {
        flush(i);
        runStart = i;
        runEmphasis = emphasized[i];
        runHighlight = highlighted[i];
        runDialogue = dialogue[i];
      }
    } else {
      flush(i);
    }
  }
  return html;
}

// 用高亮 span 包裹普通文本中的标记段落（用户提示词不应用 AI Markdown）。
function renderWithHighlights(text, itemIdx, source, msgIdx, options) {
  const hls = (state.highlights || [])
    .filter(h => h.itemIdx === itemIdx && h.source === source && h.msgIdx === msgIdx)
    .sort((a, b) => a.start - b.start);
  if (source === 'assistant' && options && options.aiMarkdown) {
    return renderAssistantMarkdown(text, hls);
  }
  if (hls.length === 0) return esc(text);

  let result = '';
  let pos = 0;
  for (const h of hls) {
    const start = Math.max(h.start, pos);
    const end   = Math.min(h.end, text.length);
    if (start > pos) result += esc(text.substring(pos, start));
    if (start < end) {
      result += `<span class="hl-marker">${esc(text.substring(start, end))}</span>`;
    }
    pos = Math.max(pos, end);
  }
  if (pos < text.length) result += esc(text.substring(pos));
  return result;
}

// 添加高亮：将当前文本选区标记为高亮
function addHighlight(itemIdx, source, msgIdx) {
  const sel = window.getSelection();
  if (!sel.rangeCount || sel.isCollapsed) { showToast('请先选中一段文字'); return; }

  const selectedText = sel.toString().trim();
  if (!selectedText) { showToast('选中内容为空'); return; }

  let el = sel.getRangeAt(0).commonAncestorContainer;
  while (el && !el.classList?.contains?.('detail-content')) el = el.parentElement;
  if (!el) { showToast('无法定位文本位置'); return; }

  const fullText = el.textContent;
  const pos = fullText.indexOf(selectedText);
  if (pos === -1) { showToast('无法定位选中位置'); return; }

  // 检查是否与已有的高亮重叠 → 重叠则取消高亮
  const overlapping = (state.highlights || []).filter(h =>
    h.itemIdx === itemIdx && h.source === source && h.msgIdx === msgIdx &&
    h.start < pos + selectedText.length && h.end > pos
  );
  if (overlapping.length > 0) {
    state.highlights = state.highlights.filter(h => !overlapping.includes(h));
    saveState();
    renderDetail(itemIdx);
    showToast('已移除荧光笔');
    return;
  }

  state.highlights.push({
    itemIdx, source, msgIdx,
    start: pos,
    end: pos + selectedText.length,
  });
  saveState();
  renderDetail(itemIdx);
  showToast('已添加荧光笔标记');
}

// 显示/隐藏荧光笔浮动按钮
function onSelectionChange() {
  const btn = document.getElementById('hl-float-btn');
  if (!btn) return;
  const onDetail = document.getElementById('page-detail')?.classList.contains('active');
  const sel = window.getSelection();
  if (onDetail && sel.rangeCount && !sel.isCollapsed) {
    const rect = sel.getRangeAt(0).getBoundingClientRect();
    btn.style.display = 'flex';
    btn.style.top  = Math.max(8, rect.top - 48) + 'px';
    btn.style.left = Math.max(8, rect.left + rect.width / 2 - 50) + 'px';
  } else {
    btn.style.display = 'none';
  }
}

// ============================================================
// 跳转到编号
// ============================================================
function handleJump() {
  const input = document.getElementById('jump-input');
  const val = parseInt(input?.value, 10);
  if (isNaN(val) || val < 1 || val > state.items.length) {
    showToast(`请输入 1-${state.items.length} 之间的编号`);
    return;
  }
  closeSettings();

  // 根据排序计算实际索引
  const sorted = getSortedItems();
  const target = sorted[val - 1];  // displayIdx = val - 1
  if (!target) return;

  // 找到对应的卡片元素，滚动居中
  const card = dom.listWrap.querySelector(`.list-card[data-idx="${target.idx}"]`);
  if (card) {
    card.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  input.value = '';
}

// ============================================================
// 一键回顶
// ============================================================
function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function handleScroll() {
  if (dom.scrollTopBtn) {
    if (window.scrollY > window.innerHeight * 0.8) {
      dom.scrollTopBtn.classList.add('show');
    } else {
      dom.scrollTopBtn.classList.remove('show');
    }
  }
}

// ============================================================
// 导出备份
// ============================================================
function handleExport() {
  // 保留旧备份的字段，同时把文件夹、荧光笔等当前状态一并导出。
  // 导入端仍兼容不含这些新字段的旧备份。
  const data = {
    app: 'json-reader',
    appVersion: APP_VERSION,
    exportedAt: new Date().toISOString(),
    items: state.items,
    fileName: state.fileName,
    sortOrder: state.sortOrder,
    fontSize: state.fontSize,
    filterMode: state.filterMode,
    highlights: state.highlights,
    folders: state.folders,
    autoGroupThreshold: state.autoGroupThreshold,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `json-reader-备份-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  closeSettings();
  showToast('备份已导出');
}

// ============================================================
// 字号调节
// ============================================================
const FONT_SIZES = { small: '14px', medium: '16px', large: '18px', xlarge: '20px' };
const FONT_LABELS = { small: '小', medium: '中', large: '大', xlarge: '特大' };

function applyFontSize(size) {
  const px = FONT_SIZES[size] || '16px';
  document.documentElement.style.setProperty('--content-font-size', px);
}

function setFontSize(size) {
  state.fontSize = size;
  applyFontSize(size);
  saveState();
  // 刷新设置面板里的激活态
  document.querySelectorAll('.size-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.size === size);
  });
}

// ============================================================
// 导入备份
// ============================================================
function normalizeImportedFolders(folders, itemCount, offset) {
  if (!Array.isArray(folders)) return [];
  const now = Date.now().toString(36);
  return folders.map((folder, index) => {
    if (!folder || typeof folder !== 'object') return null;
    const name = String(folder.name || '').trim().slice(0, 30);
    if (!name) return null;
    const seen = new Set();
    const itemIndices = [];
    if (Array.isArray(folder.itemIndices)) {
      for (const raw of folder.itemIndices) {
        const idx = Number(raw);
        if (!Number.isInteger(idx) || idx < 0 || idx >= itemCount || seen.has(idx + offset)) continue;
        seen.add(idx + offset);
        itemIndices.push(idx + offset);
      }
    }
    // 导入时重新生成 id，避免与当前已有文件夹（尤其是“追加”）撞 id。
    return {
      id: `f_restored_${now}_${index}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      itemIndices,
    };
  }).filter(Boolean);
}

function normalizeImportedHighlights(highlights, itemCount, offset) {
  if (!Array.isArray(highlights)) return [];
  const result = [];
  for (const raw of highlights) {
    if (!raw || typeof raw !== 'object') continue;
    const idx = Number(raw.itemIdx);
    const start = Number(raw.start);
    const end = Number(raw.end);
    if (!Number.isInteger(idx) || idx < 0 || idx >= itemCount) continue;
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end <= start) continue;
    result.push({
      itemIdx: idx + offset,
      source: raw.source === 'assistant' ? 'assistant' : 'user',
      msgIdx: Number.isInteger(raw.msgIdx) ? raw.msgIdx : null,
      start,
      end,
    });
  }
  return result;
}

async function handleImportBackup(file) {
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    if (!data || !Array.isArray(data.items)) {
      showToast('无效的备份文件');
      return;
    }
    let action = 'overwrite';
    if (state.items.length > 0) {
      action = await showImportOptions(state.items.length);
      if (action === 'cancel') return;
    }

    const oldCount = state.items.length;
    const isAppend = action === 'append' && oldCount > 0;
    const offset = isAppend ? oldCount : 0;
    const incomingFolders = normalizeImportedFolders(data.folders, data.items.length, offset);
    const incomingHighlights = normalizeImportedHighlights(data.highlights, data.items.length, offset);

    if (!isAppend) {
      state.items    = data.items;
      state.fileName = data.fileName || '备份恢复';
      state.folders    = incomingFolders;
      state.highlights = incomingHighlights;
      folderExpandedIds.clear();
      folderScrollPos = null;
    } else {
      state.items = [...state.items, ...data.items];
      state.folders = [...state.folders, ...incomingFolders];
      state.highlights = [...state.highlights, ...incomingHighlights];
    }
    if (data.sortOrder) state.sortOrder = data.sortOrder;
    if (data.fontSize)  state.fontSize  = data.fontSize;
    if (data.filterMode === 'all' || data.filterMode === 'ph') state.filterMode = data.filterMode;
    if (data.autoGroupThreshold != null) state.autoGroupThreshold = clampGroupingThreshold(data.autoGroupThreshold);
    if (data.detailMode === 'card' || data.detailMode === 'reading') state.detailMode = data.detailMode;
    await saveState();
    applyFontSize(state.fontSize);
    if (data.theme) applyTheme(resolveThemeId(data.theme), true);
    location.hash = '#/';
    handleRoute();
    closeSettings();
    showToast('备份已恢复');
  } catch (err) {
    showToast('备份导入失败：' + err.message);
  }
}

// ============================================================
// 搜索
// ============================================================
function tokenizeSearchQuery(query) {
  const seen = new Set();
  const terms = [];
  for (const part of String(query || '').trim().split(/\s+/u)) {
    const term = part.toLowerCase();
    if (!term || seen.has(term)) continue;
    seen.add(term);
    terms.push(term);
  }
  return terms;
}

function textMatchesAllTerms(text, terms) {
  if (!terms.length) return false;
  const lower = String(text || '').toLowerCase();
  return terms.every(term => lower.includes(term));
}

function handleSearch(query) {
  const resultsEl = document.getElementById('search-results');
  if (!resultsEl) return;

  const terms = tokenizeSearchQuery(query);
  if (terms.length === 0) {
    resultsEl.innerHTML = '';
    return;
  }

  const results = [];

  state.items.forEach((item, idx) => {
    const fields = [];
    // 书签、用户正文、每条 AI 回复分别作为“目标文本”。
    if (item.bookmark) fields.push({ src: '书签', text: item.bookmark });
    if (item.userContent) fields.push({ src: '用户', text: item.userContent });
    const asstTexts = Array.isArray(item.assistantContent) ? item.assistantContent : [item.assistantContent];
    asstTexts.forEach(t => {
      if (t) fields.push({ src: 'AI', text: t });
    });

    fields.forEach(field => {
      // 多关键词 AND：同一段目标文本里必须全部出现，顺序与是否连续不限。
      if (textMatchesAllTerms(field.text, terms)) {
        results.push({ idx, src: field.src, text: field.text });
      }
    });
  });

  // 去重（同一个 item 可能匹配多个来源 → 合并）
  const seen = new Set();
  const unique = results.filter(r => {
    const key = `${r.idx}-${r.src}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  if (unique.length === 0) {
    resultsEl.innerHTML = '<div class="search-no-result">未找到相关结果</div>';
    return;
  }

  const summary = `<div class="search-summary">找到 ${unique.length} 处匹配${unique.length > 50 ? '，显示前 50 处' : ''}</div>`;
  resultsEl.innerHTML = summary + unique.slice(0, 50).map(r => {
    const snippet = getSnippet(r.text, terms, 40);
    return `
      <div class="search-result-item" data-idx="${r.idx}">
        <span class="match-src">#${r.idx + 1} · ${r.src}</span><br>
        ${snippet}
      </div>
    `;
  }).join('');

  resultsEl.querySelectorAll('.search-result-item').forEach(el => {
    el.addEventListener('click', () => {
      closeSettings();
      location.hash = `#/item/${el.dataset.idx}`;
    });
  });
}

// 截取关键词前后文并高亮所有关键词（AND 查询可能不止一个词）
function getSnippet(text, terms, radius) {
  if (typeof terms === 'string') terms = tokenizeSearchQuery(terms);
  if (!terms || terms.length === 0) return esc(String(text || '').substring(0, radius * 2));

  const lower = text.toLowerCase();
  const positions = terms.map(term => lower.indexOf(term));
  if (positions.some(pos => pos === -1)) return esc(text.substring(0, radius * 2));

  // 如果各关键词的首次出现位置相距不远，用一个能覆盖它们的窗口；
  // 否则围绕出现次数最少的词截取，避免稀有词被常见词淹没。
  const minPos = Math.min(...positions);
  const maxEnd = Math.max(...positions.map((pos, i) => pos + terms[i].length));
  const longestTerm = Math.max(...terms.map(term => term.length));
  const maxSpan = radius * 2 + longestTerm;
  let start, end;

  if (maxEnd - minPos <= maxSpan) {
    start = Math.max(0, minPos - Math.floor((maxSpan - (maxEnd - minPos)) / 2));
    end = Math.min(text.length, start + maxSpan);
  } else {
    let anchorIndex = 0;
    let rarestCount = Infinity;
    terms.forEach((term, i) => {
      let count = 0;
      let from = positions[i];
      while (from !== -1) {
        count++;
        from = lower.indexOf(term, from + Math.max(1, term.length));
      }
      if (count < rarestCount) {
        rarestCount = count;
        anchorIndex = i;
      }
    });
    const pos = positions[anchorIndex];
    start = Math.max(0, pos - radius);
    end = Math.min(text.length, pos + terms[anchorIndex].length + radius);
  }

  let snippet = '';
  if (start > 0) snippet += '…';
  snippet += text.substring(start, end);
  if (end < text.length) snippet += '…';

  return highlightSearchTerms(snippet, terms);
}

function highlightSearchTerms(text, terms) {
  const ranges = [];
  for (const term of terms) {
    if (!term) continue;
    const re = new RegExp(escapeRegex(term), 'gi');
    let match;
    while ((match = re.exec(text)) !== null) {
      if (!match[0]) { re.lastIndex++; continue; }
      ranges.push([match.index, match.index + match[0].length]);
      if (ranges.length > 2000) break;
    }
  }
  if (ranges.length === 0) return esc(text);
  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push(range.slice());
  }
  let html = '';
  let pos = 0;
  for (const [start, end] of merged) {
    if (start > pos) html += esc(text.substring(pos, start));
    html += `<span class="match-highlight">${esc(text.substring(start, end))}</span>`;
    pos = end;
  }
  if (pos < text.length) html += esc(text.substring(pos));
  return html;
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ============================================================
// Toast 消息
// ============================================================
let toastTimer = null;

function showToast(msg) {
  dom.toast.textContent = msg;
  dom.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => dom.toast.classList.remove('show'), 2500);
}

// ============================================================
// 工具函数
// ============================================================
function esc(str) {
  if (str == null) return '';
  const d = document.createElement('div');
  d.textContent = String(str);
  // 同时转义引号，便于安全地放进 value="..." 等属性。
  return d.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function truncate(str, maxLen) {
  if (!str) return '';
  return str.length > maxLen ? str.substring(0, maxLen) + '…' : str;
}

// ============================================================
// 主题切换
// ============================================================
const THEME_OPTIONS = [
  { id: 'teal',  label: '青绿', metaColor: '#246b65' },
  { id: 'paper', label: '纸黄', metaColor: '#9a6234' },
  { id: 'navy',  label: '深蓝', metaColor: '#244f8f' },
  { id: 'dark',  label: '夜间', metaColor: '#10171a' },
];

function resolveThemeId(value) {
  if (value === 'teal' || value === 'paper' || value === 'navy' || value === 'dark') return value;
  if (value === 'night') return 'dark';
  if (!value || value === 'auto') {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'teal';
  }
  // 旧版 light 统一回到默认青绿；无记录时沿用系统深浅色偏好。
  return 'teal';
}

function getCurrentTheme() {
  return resolveThemeId(document.documentElement.getAttribute('data-theme'));
}

function updateThemeOptions() {
  const current = getCurrentTheme();
  document.querySelectorAll('.theme-option').forEach(btn => {
    const active = btn.dataset.themeChoice === current;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function applyTheme(themeId, persist) {
  const id = resolveThemeId(themeId);
  document.documentElement.setAttribute('data-theme', id);
  if (persist) localStorage.setItem('theme', id);
  const theme = THEME_OPTIONS.find(option => option.id === id) || THEME_OPTIONS[0];
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.metaColor);
  updateThemeOptions();
}

function initTheme() {
  applyTheme(resolveThemeId(localStorage.getItem('theme')), true);
}

// ============================================================
// Service Worker 注册与“新版本已就绪”提示
// 更新只更换程序外壳；不清理 localStorage / IndexedDB / jrDataCache。
// ============================================================
let swRegistration = null;
let hadServiceWorkerController = false;

function requestServiceWorkerVersion(worker, timeoutMs) {
  return new Promise((resolve) => {
    if (!worker || typeof MessageChannel === 'undefined') {
      resolve('');
      return;
    }
    let settled = false;
    const channel = new MessageChannel();
    const finish = (version) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        channel.port1.onmessage = null;
        channel.port1.close();
      } catch (_) {}
      resolve(typeof version === 'string' ? version : '');
    };
    const timer = setTimeout(() => finish(''), timeoutMs || 1500);
    channel.port1.onmessage = (event) => {
      finish(event.data && event.data.version);
    };
    try {
      worker.postMessage({ type: 'GET_VERSION' }, [channel.port2]);
    } catch (_) {
      finish('');
    }
  });
}

async function checkServiceWorkerVersion() {
  if (!('serviceWorker' in navigator)) return;
  // 新 worker 正在 install / waiting 时不要给旧的 controller 发消息：
  // 版本查询的 MessagePort 会让旧 worker 在切换窗口内继续保持活动，
  // 可能把已经 skipWaiting 的新版本拖在 waiting 状态。等它接管后，
  // controllerchange 会再次调用本函数。
  const registration = swRegistration || await navigator.serviceWorker.getRegistration();
  if (registration && (registration.installing || registration.waiting)) return;
  const worker = navigator.serviceWorker.controller;
  if (!worker) return;
  const workerVersion = await requestServiceWorkerVersion(worker, 1500);
  if (workerVersion && workerVersion !== APP_VERSION) showUpdateBanner();
}

function showUpdateBanner() {
  if (document.getElementById('update-banner')) return;
  const banner = document.createElement('div');
  banner.id = 'update-banner';
  banner.className = 'update-banner';
  banner.setAttribute('role', 'status');
  banner.setAttribute('aria-live', 'polite');
  banner.innerHTML = `
    <span class="update-banner-icon">${icon('refresh')}</span>
    <div class="update-banner-copy">
      <strong>新版本已就绪</strong>
      <span>更新不会清除你的记录</span>
    </div>
    <button type="button" class="update-banner-btn" id="update-banner-btn">更新</button>`;
  document.body.appendChild(banner);
  document.body.classList.add('has-update-banner');
  const button = banner.querySelector('button');
  button.addEventListener('click', async () => {
    button.disabled = true;
    button.textContent = '正在更新…';
    // 刷新前再落盘一次，保证正在阅读/编辑中的状态也不丢。
    try { await saveState(); } catch (_) {}
    window.location.reload();
  });
  requestAnimationFrame(() => banner.classList.add('show'));
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  // 页面初次加载时是否已有 controller：首次安装不弹更新提示，后续接管才检查。
  hadServiceWorkerController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadServiceWorkerController) {
      checkServiceWorkerVersion();
    } else {
      // 第一次安装：页面本身就是这个 SW 对应的版本，不弹提示。
      hadServiceWorkerController = true;
    }
  });

  const refreshRegistration = () => {
    if (!swRegistration) return;
    // 只检查是否有新版 sw.js。新版接管后由 controllerchange 触发版本比对，
    // 不在切换窗口内查询旧 controller。
    swRegistration.update().catch(() => {});
  };

  navigator.serviceWorker.register('./sw.js').then((registration) => {
    swRegistration = registration;
    checkServiceWorkerVersion();
  }).catch((error) => {
    console.warn('[PWA] Service Worker 注册失败：', error);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshRegistration();
  });
  window.addEventListener('online', refreshRegistration);
}

// ============================================================
// 启动
// ============================================================
document.addEventListener('DOMContentLoaded', async () => {

  initTheme();

  // ── 从 localStorage 恢复数据 ──
  try {
    const saved = await Storage.load();
    if (saved) {
      state.items     = saved.items || [];
      state.fileName  = saved.fileName || '';
      state.sortOrder  = saved.sortOrder || 'asc';
      state.fontSize   = saved.fontSize || 'medium';
      state.filterMode = saved.filterMode || 'all';
      state.highlights = saved.highlights || [];
      state.folders    = saved.folders || [];
      state.autoGroupThreshold = clampGroupingThreshold(saved.autoGroupThreshold);
      state.detailMode = saved.detailMode === 'reading' ? 'reading' : 'card';
    }
  } catch (err) {
    console.warn('localStorage 加载失败，走空状态:', err);
  }

  // ── 应用字号 ──
  applyFontSize(state.fontSize);

  // ── 文件导入 ──
  dom.fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) handleFile(e.target.files[0]);
  });
  dom.importBtn.addEventListener('click', openFilePicker);
  dom.reimportBtn.addEventListener('click', openFilePicker);

  // ── 备份导入 ──
  dom.backupInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) handleImportBackup(e.target.files[0]);
  });

  // ── 清空 ──
  dom.clearBtn.addEventListener('click', handleClearAll);
  dom.autoGroupBtn.addEventListener('click', openGrouping);

  // ── 导航 ──
  dom.backBtn.addEventListener('click', () => { location.hash = '#/'; });
  dom.menuBtn.addEventListener('click', openSettings);

  // ── 详情显示模式 ──
  document.querySelectorAll('.detail-mode-btn').forEach(btn => {
    btn.addEventListener('click', () => setDetailMode(btn.dataset.detailMode));
  });

  // ── 选项卡 ──
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.tab;
      renderList();
    });
  });

  // ── 一键回顶 ──
  dom.scrollTopBtn.addEventListener('click', scrollToTop);
  window.addEventListener('scroll', handleScroll, { passive: true });

  // ── 荧光笔 ──
  dom.hlBtn.addEventListener('click', () => {
    if (detailCtx.idx < 0) return;
    addHighlight(detailCtx.idx, 'user', null);
  });
  document.addEventListener('selectionchange', onSelectionChange);

  // ── 诊断：点标题 5 次测试 localStorage ──
  let tapCount = 0;
  dom.navTitle.addEventListener('click', () => {
    tapCount++;
    if (tapCount >= 5) {
      tapCount = 0;
      showToast('正在诊断存储…');
      testStorage().then(ok => {
        if (ok) showToast('存储正常');
        else    showToast('存储异常，请查看浏览器控制台');
      });
    }
  });

  // ── 路由 ──
  window.addEventListener('hashchange', handleRoute);
  handleRoute();

  // ── 自动分组面板事件 ──
  initGroupingEvents();

  // ── Service Worker（PWA 离线与更新提示） ──
  registerServiceWorker();
});
