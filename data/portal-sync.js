/* 天琴海家装规划门户 · 全站跨设备云同步引擎 (portal-sync.js)
 * 零外部依赖 · 全家共享私有云进度 (users/portal-state.json) · 按 Key 时间戳合并 · 409 自动重试
 * 复用客厅风格决策助手的本机同步密钥 (tqh-atlas-gh-pat-v1)，与 room-atlas 双用户数据严格隔离
 */
(function () {
  'use strict';

  if (window.__TQH_PORTAL_SYNC_LOADED__) return;
  window.__TQH_PORTAL_SYNC_LOADED__ = true;

  var GH_CONFIG = {
    owner: 'cxy940814-cmyk',
    repo: 'tqh-atlas-private',
    branch: 'main',
    filePath: 'users/portal-state.json'
  };

  var SCHEMA = 'tqh-portal-state-v1';
  var GH_PAT_KEY = 'tqh-atlas-gh-pat-v1';
  var META_KEY = 'tqh-portal-sync-meta-v1';
  var SMARTHOME_PREFIX = 'tqh-smart-v5_1';
  var POLL_INTERVAL_MS = 1500;
  var DEBOUNCE_PUSH_MS = 1800;
  var INITIAL_PULL_TIMEOUT_MS = 2500;
  var NORMAL_TIMEOUT_MS = 12000;

  var SENSITIVE_RE = /pat|token|secret|apikey|api_key|api-key|password|passwd/i;

  // 全站核心交互模块注册表（面向用户的展示名称严禁出现内部版本号）
  var MODULE_DEFS = [
    { key: 'tqh-total-budget-v1',      label: '全屋装修总预算',       tab: 'totalBudget',    icon: '📊' },
    { key: 'tqh-dec31-decision-20261230', label: '12.31 节点决策清单', tab: 'dec31_decision', icon: '⚖️' },
    { key: 'tqh-cabinets-20261223',    label: '全屋定制柜',           tab: 'cabinets',    icon: '🪵' },
    { key: 'tqh-paint-v1',             label: '墙面涂刷方案',         tab: 'paint',       icon: '🎨' },
    { key: 'tqh-checklist-v1',         label: '现场复尺单',           tab: 'checklist',   icon: '📏' },
    { key: 'tqh-smart-v5_1',           label: '智能家居规划',         tab: 'smarthome',   icon: '🏡' },
    { key: 'tqh-tv-v1',                label: '客厅电视',             tab: 'tv',          icon: '📺' },
    { key: 'tqh-network-v1',           label: '网络与影音',           tab: 'network',     icon: '🔌' },
    { key: 'tqh-vac-g30-20261229.v1',  label: '扫地机器人',           tab: 'robot',       icon: '🤖' },
    { key: 'tqh-laundry-20261223.v3',  label: '洗烘方案',             tab: 'laundry',     icon: '🧺' },
    { key: 'tqh-toilet-guide-v1',      label: '智能马桶选购',         tab: 'toilet',      icon: '🚽' },
    { key: 'tqh_report_chk_wall_sample', label: '风格收敛报告 · 墙面小样', tab: 'room_report', icon: '📋', group: '风格收敛复盘报告' },
    { key: 'tqh_report_chk_tv_grate',    label: '风格收敛报告 · 西墙格栅', tab: 'room_report', icon: '📋', group: '风格收敛复盘报告' },
    { key: 'tqh_report_chk_no_rug',      label: '风格收敛报告 · 初期裸砖', tab: 'room_report', icon: '📋', group: '风格收敛复盘报告' },
    { key: 'tqh_report_chk_handoff_go',  label: '风格收敛报告 · 移交签核', tab: 'room_report', icon: '📋', group: '风格收敛复盘报告' }
  ];

  // 兼容历史上可能残留或未来新增的已知别名
  var EXTRA_LABELS = {
    'tqh-vac-20261221.v1': { label: '扫地机器人（历史记录）', tab: 'robot', icon: '🤖' }
  };

  var MODULE_MAP = {};
  MODULE_DEFS.forEach(function (m) { MODULE_MAP[m.key] = m; });
  Object.keys(EXTRA_LABELS).forEach(function (k) { MODULE_MAP[k] = Object.assign({ key: k }, EXTRA_LABELS[k]); });

  // ================= 安全过滤与键名规范化 =================

  function isExcludedKey(rawKey) {
    if (typeof rawKey !== 'string' || !rawKey) return true;
    var k = rawKey.trim();
    if (!k) return true;
    if (k === GH_PAT_KEY || k === 'tqh-portal-auth-v1' || k === META_KEY) return true;
    var lower = k.toLowerCase();
    if (lower.indexOf('tqh-room-atlas-') === 0) return true;
    if (lower.indexOf('tqh-atlas-') === 0) return true;
    if (lower.indexOf('tqh-portal-') === 0) return true;
    if (SENSITIVE_RE.test(k)) return true;
    return false;
  }

  function isManagedKey(rawKey) {
    if (isExcludedKey(rawKey)) return false;
    if (MODULE_MAP[rawKey]) return true;
    if (rawKey.indexOf(SMARTHOME_PREFIX) === 0) return true;
    if (rawKey.indexOf('tqh_report_') === 0) return true;
    if (rawKey.indexOf('tqh-') === 0 || rawKey.indexOf('tqh_') === 0) return true;
    return false;
  }

  function canonicalizeKey(rawKey) {
    if (typeof rawKey !== 'string') return '';
    if (rawKey.indexOf(SMARTHOME_PREFIX) === 0) return SMARTHOME_PREFIX;
    return rawKey;
  }

  function getKeyMetaInfo(canonicalKey) {
    if (MODULE_MAP[canonicalKey]) return MODULE_MAP[canonicalKey];
    if (canonicalKey.indexOf('tqh_report_') === 0) {
      return { key: canonicalKey, label: '风格收敛复盘报告', tab: 'room_report', icon: '📋', group: '风格收敛复盘报告' };
    }
    return { key: canonicalKey, label: '扩展模块记录', tab: '', icon: '🗂️' };
  }

  function getSmartHomePathname() {
    try {
      var frame = document.querySelector('iframe.tab-frame[data-tab="smarthome"]');
      if (frame && frame.contentWindow && frame.contentWindow.location && frame.contentWindow.location.pathname) {
        return frame.contentWindow.location.pathname;
      }
    } catch (e) {}
    var url = '';
    try {
      if (window.__TQH_PORTAL__ && typeof window.__TQH_PORTAL__.getTabUrl === 'function') {
        url = window.__TQH_PORTAL__.getTabUrl('smarthome') || '';
      }
    } catch (e) {}
    if (!url) url = '../05_guides/天琴海智能家居规划.html';
    try {
      return new URL(url, window.location.href).pathname;
    } catch (e) {
      return '';
    }
  }

  function hashString(str) {
    var s = String(str == null ? '' : str);
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return s.length + ':' + ((h >>> 0).toString(16));
  }

  // UTF-8 安全 Base64 编解码（分块处理防大文本栈溢出）
  function utf8ToBase64(str) {
    var bytes = new TextEncoder().encode(str);
    var chunks = [];
    var step = 0x8000;
    for (var i = 0; i < bytes.length; i += step) {
      var sub = bytes.subarray(i, Math.min(i + step, bytes.length));
      chunks.push(String.fromCharCode.apply(null, sub));
    }
    return btoa(chunks.join(''));
  }

  function base64ToUtf8(b64) {
    var clean = String(b64 || '').replace(/\s+/g, '');
    if (!clean) return '';
    var bin = atob(clean);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new TextDecoder('utf-8').decode(bytes);
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatHHMM(isoOrDate) {
    var d = isoOrDate ? new Date(isoOrDate) : new Date();
    if (isNaN(d.getTime())) d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function formatDateTimeShort(iso) {
    if (!iso) return '未记录';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '未记录';
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var dd = String(d.getDate()).padStart(2, '0');
    return mm + '-' + dd + ' ' + formatHHMM(d);
  }

  function parseTs(iso) {
    if (!iso) return 0;
    var t = Date.parse(iso);
    return isNaN(t) ? 0 : t;
  }

  // ================= 本机 PAT 与元数据存储 =================

  function getPAT() {
    try {
      return (localStorage.getItem(GH_PAT_KEY) || '').trim();
    } catch (e) {
      return '';
    }
  }

  function setPAT(token) {
    var clean = String(token || '').trim();
    try {
      if (clean) {
        localStorage.setItem(GH_PAT_KEY, clean);
      } else {
        localStorage.removeItem(GH_PAT_KEY);
      }
    } catch (e) {}
    lastObservedPAT = clean;
  }

  function loadMeta() {
    try {
      var raw = localStorage.getItem(META_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            sha: typeof parsed.sha === 'string' ? parsed.sha : null,
            lastSyncAt: typeof parsed.lastSyncAt === 'string' ? parsed.lastSyncAt : '',
            keys: parsed.keys && typeof parsed.keys === 'object' ? parsed.keys : {}
          };
        }
      }
    } catch (e) {}
    return { sha: null, lastSyncAt: '', keys: {} };
  }

  function saveMeta(meta) {
    try {
      localStorage.setItem(META_KEY, JSON.stringify({
        sha: meta.sha || null,
        lastSyncAt: meta.lastSyncAt || '',
        keys: meta.keys || {}
      }));
    } catch (e) {}
  }

  // ================= 运行时状态 =================

  var meta = loadMeta();
  var remoteCache = null;         // 最近一次云端规范键对象 { [canonicalKey]: { value, updatedAt, label } }
  var lastRawSnapshot = {};       // 内存中各原始本地键的哈希快照 { [rawKey]: hash }
  var lastObservedPAT = getPAT();
  var initialPullDone = false;
  var booted = false;
  var isSyncing = false;
  var pendingSyncAfterCurrent = false;
  var debounceTimer = null;
  var pollTimer = null;
  var hookedFrames = new WeakSet();
  var suppressScanUntil = 0;

  var uiState = {
    status: getPAT() ? 'idle' : 'local', // 'local' | 'idle' | 'syncing' | 'synced' | 'error'
    lastSyncedAt: meta.lastSyncAt ? formatHHMM(meta.lastSyncAt) : '',
    error: ''
  };

  // ================= 本地读写与变更检测 =================

  function listLocalManagedRawKeys() {
    var out = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && isManagedKey(k)) {
          out.push(k);
        }
      }
    } catch (e) {}
    return out;
  }

  function buildRawSnapshot() {
    var snap = {};
    var keys = listLocalManagedRawKeys();
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      try {
        snap[k] = hashString(localStorage.getItem(k));
      } catch (e) {}
    }
    return snap;
  }

  function writeCanonicalToLocal(canonicalKey, value) {
    if (isExcludedKey(canonicalKey)) return;
    suppressScanUntil = Date.now() + 250;
    try {
      if (canonicalKey === SMARTHOME_PREFIX) {
        var smartPath = getSmartHomePathname();
        var targetKeys = [];
        if (smartPath) targetKeys.push(SMARTHOME_PREFIX + smartPath);
        // 同步已存在的其他 smart 路径变体键，防止旧路径残留造成回写污染
        var existing = listLocalManagedRawKeys();
        for (var i = 0; i < existing.length; i++) {
          if (existing[i].indexOf(SMARTHOME_PREFIX) === 0 && targetKeys.indexOf(existing[i]) === -1) {
            targetKeys.push(existing[i]);
          }
        }
        if (targetKeys.length === 0) targetKeys.push(SMARTHOME_PREFIX);

        for (var j = 0; j < targetKeys.length; j++) {
          if (value === null || value === undefined) {
            localStorage.removeItem(targetKeys[j]);
            delete lastRawSnapshot[targetKeys[j]];
          } else {
            localStorage.setItem(targetKeys[j], String(value));
            lastRawSnapshot[targetKeys[j]] = hashString(String(value));
          }
        }
        return;
      }

      if (value === null || value === undefined) {
        localStorage.removeItem(canonicalKey);
        delete lastRawSnapshot[canonicalKey];
      } else {
        var strVal = String(value);
        localStorage.setItem(canonicalKey, strVal);
        lastRawSnapshot[canonicalKey] = hashString(strVal);
      }
    } catch (e) {
      // 忽略无痕/配额异常
    }
  }

  // 读取本机全部受管规范键及其元数据
  function readLocalCanonicalMap() {
    var result = {};
    var rawKeys = listLocalManagedRawKeys();
    var smartPath = getSmartHomePathname();
    var preferredSmartKey = smartPath ? (SMARTHOME_PREFIX + smartPath) : SMARTHOME_PREFIX;

    // 优先保证当前站点路径的 smarthome 键最后写入（覆盖同前缀旧路径键）
    rawKeys.sort(function (a, b) {
      if (a === preferredSmartKey) return 1;
      if (b === preferredSmartKey) return -1;
      return a.localeCompare(b);
    });

    for (var i = 0; i < rawKeys.length; i++) {
      var rk = rawKeys[i];
      if (isExcludedKey(rk)) continue;
      var ck = canonicalizeKey(rk);
      if (isExcludedKey(ck)) continue;
      var val = null;
      try { val = localStorage.getItem(rk); } catch (e) {}
      if (val === null) continue;

      var mEntry = meta.keys[ck];
      var info = getKeyMetaInfo(ck);
      // 若此前已有同步时间戳记录则复用；否则给极早时间让云端已知更新优先，若云端无则仍会正常上传
      var ts = (mEntry && mEntry.updatedAt) ? mEntry.updatedAt : '1970-01-01T00:00:01.000Z';
      result[ck] = {
        value: val,
        updatedAt: ts,
        label: info.label
      };
    }
    return result;
  }

  // 扫描本机变更（由 1.5s 轮询、storage 事件、iframe 交互冒泡共同驱动）
  function scanLocalChanges(allowSchedulePush) {
    // 检查 PAT 是否在其他页面（例如客厅风格决策助手）被新增或清除
    var currentPAT = getPAT();
    if (currentPAT !== lastObservedPAT) {
      lastObservedPAT = currentPAT;
      if (currentPAT) {
        uiState.status = 'idle';
        uiState.error = '';
        updateSyncButtonUI();
        renderModalContentIfOpen();
        syncNow({ reason: 'pat-detected', silent: true });
      } else {
        uiState.status = 'local';
        uiState.error = '';
        updateSyncButtonUI();
        renderModalContentIfOpen();
      }
    }

    if (Date.now() < suppressScanUntil) return false;

    var rawKeys = listLocalManagedRawKeys();
    var currentSet = {};
    var changedCanonicals = {};
    var hasChanges = false;
    var nowIso = new Date().toISOString();

    for (var i = 0; i < rawKeys.length; i++) {
      var rk = rawKeys[i];
      currentSet[rk] = true;
      var rawVal = null;
      try { rawVal = localStorage.getItem(rk); } catch (e) {}
      if (rawVal === null) continue;
      var h = hashString(rawVal);

      if (lastRawSnapshot[rk] !== h) {
        lastRawSnapshot[rk] = h;
        var ck = canonicalizeKey(rk);
        if (isExcludedKey(ck)) continue;

        // 首屏首次预拉取尚未完成时，不给子页初始自动写入打 now 时间戳，防止覆盖云端真实进度
        if (!initialPullDone && getPAT()) {
          if (!meta.keys[ck]) {
            meta.keys[ck] = { updatedAt: '1970-01-01T00:00:01.000Z', hash: h, deleted: false };
          }
          continue;
        }

        // 若该键是 smart 同前缀的其他变体，顺手保持其余同前缀键一致
        if (ck === SMARTHOME_PREFIX) {
          writeCanonicalToLocal(SMARTHOME_PREFIX, rawVal);
        }

        meta.keys[ck] = {
          updatedAt: nowIso,
          hash: h,
          deleted: false
        };
        changedCanonicals[ck] = true;
        hasChanges = true;
      }
    }

    // 检查是否已有被追踪键被页面重置删除
    var prevKeys = Object.keys(lastRawSnapshot);
    for (var j = 0; j < prevKeys.length; j++) {
      var pk = prevKeys[j];
      if (!currentSet[pk]) {
        delete lastRawSnapshot[pk];
        var pck = canonicalizeKey(pk);
        if (!isExcludedKey(pck) && (initialPullDone || !getPAT())) {
          // 只有当同规范键没有其他残留本地键时，才标记删除
          var stillExists = rawKeys.some(function (rk2) { return canonicalizeKey(rk2) === pck; });
          if (!stillExists) {
            meta.keys[pck] = {
              updatedAt: nowIso,
              hash: '',
              deleted: true
            };
            changedCanonicals[pck] = true;
            hasChanges = true;
          }
        }
      }
    }

    if (hasChanges) {
      saveMeta(meta);
      renderModalContentIfOpen();
      if (allowSchedulePush !== false && getPAT() && initialPullDone) {
        scheduleAutoPush();
      }
    }
    return hasChanges;
  }

  function scheduleAutoPush() {
    if (!getPAT()) return;
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () {
      debounceTimer = null;
      syncNow({ reason: 'auto-push', silent: true });
    }, DEBOUNCE_PUSH_MS);
  }

  // ================= GitHub 私有仓库通信 =================

  function ghContentUrl(withRef) {
    var base = 'https://api.github.com/repos/' + GH_CONFIG.owner + '/' + GH_CONFIG.repo + '/contents/' + GH_CONFIG.filePath;
    return withRef ? (base + '?ref=' + encodeURIComponent(GH_CONFIG.branch)) : base;
  }

  async function fetchWithTimeout(url, options, timeoutMs) {
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = null;
    var opts = Object.assign({ cache: 'no-store' }, options || {});
    if (controller) {
      opts.signal = controller.signal;
      timer = setTimeout(function () { controller.abort(); }, timeoutMs || NORMAL_TIMEOUT_MS);
    }
    try {
      return await fetch(url, opts);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function normalizeRemoteKeys(parsed) {
    var out = {};
    if (!parsed || typeof parsed !== 'object' || !parsed.keys || typeof parsed.keys !== 'object') {
      return out;
    }
    var rawKeys = Object.keys(parsed.keys);
    for (var i = 0; i < rawKeys.length; i++) {
      var rk = rawKeys[i];
      if (isExcludedKey(rk)) continue;
      var ck = canonicalizeKey(rk);
      if (isExcludedKey(ck)) continue;
      var entry = parsed.keys[rk];
      if (!entry || typeof entry !== 'object') continue;
      if (entry.value === undefined || entry.value === null) continue;
      var strVal = typeof entry.value === 'string' ? entry.value : JSON.stringify(entry.value);
      var ts = typeof entry.updatedAt === 'string' ? entry.updatedAt : (parsed.updatedAt || '');
      var info = getKeyMetaInfo(ck);
      var candidate = {
        value: strVal,
        updatedAt: ts,
        label: entry.label || info.label
      };
      // 如果云端同时存在同规范键的多个路径变体，保留时间戳较新者
      if (!out[ck] || parseTs(candidate.updatedAt) >= parseTs(out[ck].updatedAt)) {
        out[ck] = candidate;
      }
    }
    return out;
  }

  async function ghGetPortalState(pat, timeoutMs) {
    var res = await fetchWithTimeout(ghContentUrl(true), {
      method: 'GET',
      headers: {
        'Authorization': 'Bearer ' + pat,
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28'
      }
    }, timeoutMs || NORMAL_TIMEOUT_MS);

    if (res.status === 404) {
      return { notFound: true, sha: null, keys: {}, updatedAt: null };
    }
    if (!res.ok) {
      var errTxt = await res.text().catch(function () { return ''; });
      throw new Error(formatHttpError(res.status, errTxt));
    }
    var json = await res.json();
    var sha = json && json.sha ? json.sha : null;
    var parsed = null;
    if (json && json.content) {
      var decoded = base64ToUtf8(json.content);
      parsed = decoded.trim() ? JSON.parse(decoded) : null;
    }
    return {
      notFound: false,
      sha: sha,
      updatedAt: parsed && parsed.updatedAt ? parsed.updatedAt : null,
      keys: normalizeRemoteKeys(parsed)
    };
  }

  async function ghPutPortalState(pat, keysMap, sha, timeoutMs) {
    // 最后一道安全闸门：提交前再次彻底剥离任何敏感或排除键
    var safeKeys = {};
    var all = Object.keys(keysMap || {}).sort();
    for (var i = 0; i < all.length; i++) {
      var k = all[i];
      if (isExcludedKey(k)) continue;
      var item = keysMap[k];
      if (!item || item.value === undefined || item.value === null) continue;
      var info = getKeyMetaInfo(k);
      safeKeys[k] = {
        value: typeof item.value === 'string' ? item.value : JSON.stringify(item.value),
        updatedAt: item.updatedAt || new Date().toISOString(),
        label: item.label || info.label
      };
    }

    var nowIso = new Date().toISOString();
    var payload = {
      schema: SCHEMA,
      updatedAt: nowIso,
      keys: safeKeys
    };
    var bodyObj = {
      message: 'sync(portal): update shared state ' + nowIso,
      content: utf8ToBase64(JSON.stringify(payload, null, 2)),
      branch: GH_CONFIG.branch
    };
    if (sha) bodyObj.sha = sha;

    var res = await fetchWithTimeout(ghContentUrl(false), {
      method: 'PUT',
      headers: {
        'Authorization': 'Bearer ' + pat,
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(bodyObj)
    }, timeoutMs || NORMAL_TIMEOUT_MS);

    if (res.status === 409) {
      return { conflict: true };
    }
    if (!res.ok) {
      var errTxt = await res.text().catch(function () { return ''; });
      throw new Error(formatHttpError(res.status, errTxt));
    }
    var json = await res.json();
    return {
      conflict: false,
      sha: (json && json.content && json.content.sha) ? json.content.sha : sha,
      payload: payload
    };
  }

  function formatHttpError(status, body) {
    if (status === 401) return '同步密钥无效或已过期（HTTP 401）';
    if (status === 403) return '仓库权限不足或触发限流（HTTP 403）';
    if (status === 404) return '未找到私有仓库或路径（HTTP 404）';
    return 'HTTP ' + status + (body ? ': ' + body.slice(0, 60) : '');
  }

  // ================= Key 级时间戳智能合并 =================

  function mergeKeyMaps(localMap, remoteMap) {
    var merged = {};
    var toApplyLocal = {};
    var needsPush = false;

    var keySet = {};
    Object.keys(localMap || {}).forEach(function (k) { if (!isExcludedKey(k)) keySet[k] = true; });
    Object.keys(remoteMap || {}).forEach(function (k) { if (!isExcludedKey(k)) keySet[k] = true; });

    var allKeys = Object.keys(keySet);
    for (var i = 0; i < allKeys.length; i++) {
      var k = allKeys[i];
      var L = localMap[k] || null;
      var R = remoteMap[k] || null;
      var mEntry = meta.keys[k] || null;

      if (L && !R) {
        // 仅本地存在 -> 保留并推送上云
        var pushTs = parseTs(L.updatedAt) > 1000 ? L.updatedAt : new Date().toISOString();
        merged[k] = { value: L.value, updatedAt: pushTs, label: L.label };
        meta.keys[k] = { updatedAt: pushTs, hash: hashString(L.value), deleted: false };
        needsPush = true;
      } else if (!L && R) {
        // 仅云端存在：检查是否在本机明确主动删除且删除晚于云端
        if (mEntry && mEntry.deleted && parseTs(mEntry.updatedAt) > parseTs(R.updatedAt)) {
          needsPush = true;
        } else {
          merged[k] = { value: R.value, updatedAt: R.updatedAt || new Date().toISOString(), label: R.label };
          toApplyLocal[k] = merged[k];
        }
      } else if (L && R) {
        if (L.value === R.value) {
          var newerTs = parseTs(R.updatedAt) >= parseTs(L.updatedAt) ? (R.updatedAt || L.updatedAt) : L.updatedAt;
          if (!parseTs(newerTs)) newerTs = new Date().toISOString();
          merged[k] = { value: L.value, updatedAt: newerTs, label: L.label || R.label };
          meta.keys[k] = { updatedAt: newerTs, hash: hashString(L.value), deleted: false };
        } else {
          var lTs = parseTs(L.updatedAt);
          var rTs = parseTs(R.updatedAt);
          if (rTs > lTs) {
            // 云端较新 -> 还原到本地
            merged[k] = { value: R.value, updatedAt: R.updatedAt, label: R.label || L.label };
            toApplyLocal[k] = merged[k];
          } else if (lTs > rTs) {
            // 本机较新 -> 推送上云
            merged[k] = { value: L.value, updatedAt: L.updatedAt, label: L.label || R.label };
            needsPush = true;
          } else {
            // 同时间戳边界：有云端时间戳优先云端，否则本机
            if (R.updatedAt) {
              merged[k] = { value: R.value, updatedAt: R.updatedAt, label: R.label || L.label };
              toApplyLocal[k] = merged[k];
            } else {
              var fixTs = new Date().toISOString();
              merged[k] = { value: L.value, updatedAt: fixTs, label: L.label || R.label };
              meta.keys[k] = { updatedAt: fixTs, hash: hashString(L.value), deleted: false };
              needsPush = true;
            }
          }
        }
      }
    }

    return {
      merged: merged,
      toApplyLocal: toApplyLocal,
      needsPush: needsPush
    };
  }

  function applyKeysToLocalAndRefresh(toApplyLocal, opts) {
    var keys = Object.keys(toApplyLocal || {});
    if (keys.length === 0) return [];

    var tabsToReload = {};
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var entry = toApplyLocal[k];
      writeCanonicalToLocal(k, entry.value);
      meta.keys[k] = {
        updatedAt: entry.updatedAt || new Date().toISOString(),
        hash: hashString(entry.value),
        deleted: false
      };
      var info = getKeyMetaInfo(k);
      if (info && info.tab) tabsToReload[info.tab] = true;
    }
    saveMeta(meta);

    var reloadedTabs = [];
    var loadedTabs = (window.__TQH_PORTAL__ && typeof window.__TQH_PORTAL__.getLoadedTabs === 'function')
      ? window.__TQH_PORTAL__.getLoadedTabs()
      : [];
    var activeTab = (window.__TQH_PORTAL__ && typeof window.__TQH_PORTAL__.getActiveTab === 'function')
      ? window.__TQH_PORTAL__.getActiveTab()
      : '';

    Object.keys(tabsToReload).forEach(function (tabId) {
      if (loadedTabs.indexOf(tabId) !== -1) {
        try {
          if (window.__TQH_PORTAL__ && window.__TQH_PORTAL__.reloadTab(tabId)) {
            reloadedTabs.push(tabId);
          }
        } catch (e) {}
      }
    });

    if (reloadedTabs.length > 0 && !(opts && opts.noToast)) {
      if (reloadedTabs.indexOf(activeTab) !== -1) {
        showToast('☁️ 已从云端还原最新数据，并刷新当前页面');
      } else {
        showToast('☁️ 已从云端同步 ' + keys.length + ' 项最新模块进度');
      }
    }
    return reloadedTabs;
  }

  // ================= 核心双向同步与 409 重试 =================

  async function syncNow(opts) {
    opts = opts || {};
    var pat = getPAT();
    if (!pat) {
      uiState.status = 'local';
      uiState.error = '';
      updateSyncButtonUI();
      renderModalContentIfOpen();
      if (opts.notify) showToast('尚未配置本机同步密钥，当前为仅本地保存');
      return false;
    }

    if (isSyncing) {
      pendingSyncAfterCurrent = true;
      return false;
    }

    isSyncing = true;
    uiState.status = 'syncing';
    uiState.error = '';
    updateSyncButtonUI();
    renderModalContentIfOpen();

    var timeoutMs = opts.isInitial ? INITIAL_PULL_TIMEOUT_MS : NORMAL_TIMEOUT_MS;
    var needPullFirst = opts.reason !== 'auto-push' || remoteCache === null || !meta.sha;

    try {
      // 1. 拉取云端最新状态（首次/手动/无 sha 时必拉；自动推送且已有缓存时可直接乐观 PUT，遇 409 自动拉取合并重试）
      if (needPullFirst) {
        var remote = await ghGetPortalState(pat, timeoutMs);
        meta.sha = remote.sha;
        remoteCache = remote.keys;
      }

      // 2. 与本机状态按键级时间戳智能合并
      var localMap = readLocalCanonicalMap();
      var res = mergeKeyMaps(localMap, remoteCache || {});
      applyKeysToLocalAndRefresh(res.toApplyLocal, { noToast: opts.isInitial && Object.keys(res.toApplyLocal).length === 0 });

      // 3. 若本机有更新或云端缺键，执行回写（409 Conflict 自动拉取最新 sha 合并重试一次）
      if (res.needsPush || opts.forcePush) {
        var putRes = await ghPutPortalState(pat, res.merged, meta.sha, NORMAL_TIMEOUT_MS);

        if (putRes.conflict) {
          // 遇到 409 Conflict：重新 GET 最新 sha 与云端数据 → 按 key 合并保留双端改动 → 重试 PUT 一次
          meta.sha = null;
          var latestRemote = await ghGetPortalState(pat, NORMAL_TIMEOUT_MS);
          meta.sha = latestRemote.sha;
          remoteCache = latestRemote.keys;

          var freshLocal = readLocalCanonicalMap();
          var reMerged = mergeKeyMaps(freshLocal, remoteCache);
          applyKeysToLocalAndRefresh(reMerged.toApplyLocal, {});

          var retryRes = await ghPutPortalState(pat, reMerged.merged, meta.sha, NORMAL_TIMEOUT_MS);
          if (retryRes.conflict) {
            throw new Error('云端并发写入冲突，请稍后重试（HTTP 409）');
          }
          meta.sha = retryRes.sha;
          remoteCache = reMerged.merged;
        } else {
          meta.sha = putRes.sha;
          remoteCache = res.merged;
        }
      }

      meta.lastSyncAt = new Date().toISOString();
      saveMeta(meta);
      lastRawSnapshot = buildRawSnapshot();

      uiState.status = 'synced';
      uiState.lastSyncedAt = formatHHMM(meta.lastSyncAt);
      uiState.error = '';
      initialPullDone = true;

      updateSyncButtonUI();
      renderModalContentIfOpen();
      if (opts.notify) {
        var appliedCount = Object.keys(res.toApplyLocal).length;
        if (appliedCount > 0 && res.needsPush) {
          showToast('☁️ 双向同步完成：拉取 ' + appliedCount + ' 项并推送本机更新');
        } else if (appliedCount > 0) {
          showToast('☁️ 已从云端同步 ' + appliedCount + ' 项最新进度');
        } else if (res.needsPush) {
          showToast('☁️ 本机进度已同步至私有云（' + uiState.lastSyncedAt + '）');
        } else {
          showToast('☁️ 云端与本机已是最新（' + uiState.lastSyncedAt + '）');
        }
      }
      return true;
    } catch (err) {
      var msg = (err && err.name === 'AbortError')
        ? '连接超时，已保持本地运行'
        : ((err && err.message) ? err.message : '网络请求异常');
      uiState.status = 'error';
      uiState.error = msg;
      // 即使首屏拉取失败/超时，也解除首屏锁以便本机交互可正常记录并在恢复后同步
      if (opts.isInitial) {
        initialPullDone = true;
        lastRawSnapshot = buildRawSnapshot();
      }
      updateSyncButtonUI();
      renderModalContentIfOpen();
      if (opts.notify) showToast('⚠️ 同步失败：' + msg);
      return false;
    } finally {
      isSyncing = false;
      if (pendingSyncAfterCurrent) {
        pendingSyncAfterCurrent = false;
        setTimeout(function () {
          syncNow({ reason: 'auto-push', silent: true });
        }, 300);
      }
    }
  }

  async function pullOverwriteLocal() {
    var pat = getPAT();
    if (!pat) {
      showToast('请先配置本机同步密钥');
      return false;
    }
    if (isSyncing) return false;

    isSyncing = true;
    uiState.status = 'syncing';
    uiState.error = '';
    updateSyncButtonUI();
    renderModalContentIfOpen();

    try {
      var remote = await ghGetPortalState(pat, NORMAL_TIMEOUT_MS);
      meta.sha = remote.sha;
      remoteCache = remote.keys;

      // 用云端各受管键覆盖本地对应键
      var toApply = {};
      Object.keys(remote.keys).forEach(function (k) {
        if (!isExcludedKey(k)) {
          toApply[k] = remote.keys[k];
        }
      });

      applyKeysToLocalAndRefresh(toApply, { noToast: true });

      meta.lastSyncAt = new Date().toISOString();
      saveMeta(meta);
      lastRawSnapshot = buildRawSnapshot();
      initialPullDone = true;

      uiState.status = 'synced';
      uiState.lastSyncedAt = formatHHMM(meta.lastSyncAt);
      uiState.error = '';
      updateSyncButtonUI();
      renderModalContentIfOpen();

      var cnt = Object.keys(toApply).length;
      showToast(cnt > 0 ? ('☁️ 已从云端覆盖还原 ' + cnt + ' 项模块记录') : '云端当前暂无模块记录');
      return true;
    } catch (err) {
      var msg = (err && err.name === 'AbortError') ? '请求超时' : ((err && err.message) || '拉取失败');
      uiState.status = 'error';
      uiState.error = msg;
      updateSyncButtonUI();
      renderModalContentIfOpen();
      showToast('⚠️ 云端拉取失败：' + msg);
      return false;
    } finally {
      isSyncing = false;
    }
  }

  // ================= 导入 / 导出全站备份 JSON =================

  function exportAllBackup() {
    var localMap = readLocalCanonicalMap();
    var safeKeys = {};
    Object.keys(localMap).sort().forEach(function (k) {
      if (isExcludedKey(k)) return;
      safeKeys[k] = {
        value: localMap[k].value,
        updatedAt: localMap[k].updatedAt,
        label: localMap[k].label
      };
    });
    var backup = {
      schema: SCHEMA,
      exportedAt: new Date().toISOString(),
      keys: safeKeys
    };
    var blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var d = new Date();
    var stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    a.href = url;
    a.download = '天琴海28F-全站进度备份-' + stamp + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2500);
    showToast('已导出全站进度备份（共 ' + Object.keys(safeKeys).length + ' 项，不含密钥）');
  }

  function importAllBackupFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ''));
        if (!parsed || typeof parsed !== 'object' || !parsed.keys || typeof parsed.keys !== 'object') {
          throw new Error('文件结构无效');
        }
        var nowIso = new Date().toISOString();
        var normalized = normalizeRemoteKeys(parsed);
        var toApply = {};
        Object.keys(normalized).forEach(function (k) {
          toApply[k] = {
            value: normalized[k].value,
            updatedAt: nowIso,
            label: normalized[k].label
          };
        });
        var cnt = Object.keys(toApply).length;
        if (cnt === 0) {
          showToast('备份文件中没有可导入的模块记录');
          return;
        }
        applyKeysToLocalAndRefresh(toApply, { noToast: true });
        renderModalContentIfOpen();
        showToast('已导入 ' + cnt + ' 项模块记录' + (getPAT() ? '，正在同步至云端…' : ''));
        if (getPAT()) {
          syncNow({ reason: 'import', silent: true });
        }
      } catch (e) {
        showToast('⚠️ 导入失败：请选择本门户导出的有效 JSON 备份文件');
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  // ================= 零侵入监听 iframe 子页 =================

  function attachFrameHook(iframe) {
    if (!iframe || hookedFrames.has(iframe)) return;
    hookedFrames.add(iframe);

    function bindInnerEvents() {
      try {
        var doc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
        if (!doc || doc.__tqhSyncHooked) return;
        doc.__tqhSyncHooked = true;
        var nudge = function () {
          setTimeout(function () { scanLocalChanges(true); }, 60);
        };
        doc.addEventListener('change', nudge, true);
        doc.addEventListener('input', nudge, true);
        doc.addEventListener('click', nudge, true);
      } catch (e) {
        // 跨域 iframe 静默跳过
      }
    }

    iframe.addEventListener('load', bindInnerEvents);
    bindInnerEvents();
  }

  function observeViewportFrames() {
    var viewport = document.getElementById('viewport');
    if (!viewport) return;
    var existing = viewport.querySelectorAll('iframe.tab-frame');
    for (var i = 0; i < existing.length; i++) attachFrameHook(existing[i]);

    if (typeof MutationObserver !== 'undefined') {
      var obs = new MutationObserver(function (mutations) {
        for (var m = 0; m < mutations.length; m++) {
          var added = mutations[m].addedNodes;
          for (var n = 0; n < added.length; n++) {
            var node = added[n];
            if (node && node.tagName === 'IFRAME') {
              attachFrameHook(node);
            }
          }
        }
      });
      obs.observe(viewport, { childList: true });
    }
  }

  // ================= 顶栏按钮与模态框 UI =================

  function injectStyles() {
    if (document.getElementById('portalSyncStyles')) return;
    var style = document.createElement('style');
    style.id = 'portalSyncStyles';
    style.textContent = [
      '.portal-sync-btn { font-weight: 650; }',
      '.portal-sync-btn.is-synced { border-color: #b7d6c5; background: #eef7f2; color: #155c47; }',
      '.portal-sync-btn.is-synced:hover { background: #e1f1e8; border-color: #88bda2; }',
      '.portal-sync-btn.is-syncing { border-color: #dfc39a; background: #fdf6ea; color: #8c551f; }',
      '.portal-sync-btn.is-local { border-color: #d6dcd7; background: #f8f9f6; color: #566a65; }',
      '.portal-sync-btn.is-error { border-color: #e4b4a8; background: #fdf1ee; color: #a33b20; }',
      '.ps-overlay { position: fixed; inset: 0; z-index: 9500; background: rgba(14, 41, 37, 0.52); backdrop-filter: blur(3px); display: none; align-items: center; justify-content: center; padding: 16px; }',
      '.ps-overlay.open { display: flex; }',
      '.ps-modal { width: min(100%, 600px); max-height: min(90vh, 760px); background: #fff; border: 1px solid #dce2da; border-radius: 18px; box-shadow: 0 22px 54px rgba(12, 39, 35, 0.24); display: flex; flex-direction: column; overflow: hidden; color: #17332f; }',
      '.ps-head { padding: 16px 20px; background: linear-gradient(135deg, #123d38 0%, #19514a 100%); color: #fff; display: flex; align-items: center; justify-content: space-between; gap: 12px; }',
      '.ps-head-title { font-size: 16px; font-weight: 700; display: flex; align-items: center; gap: 8px; }',
      '.ps-head-sub { font-size: 12px; color: #b9d4cc; margin-top: 2px; }',
      '.ps-close { width: 30px; height: 30px; border: 0; border-radius: 8px; background: rgba(255,255,255,0.14); color: #fff; font-size: 18px; cursor: pointer; line-height: 1; }',
      '.ps-close:hover { background: rgba(255,255,255,0.24); }',
      '.ps-body { padding: 16px 20px 20px; overflow-y: auto; display: flex; flex-direction: column; gap: 14px; }',
      '.ps-card { background: #f8f9f5; border: 1px solid #e2e7df; border-radius: 12px; padding: 12px 14px; }',
      '.ps-card-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }',
      '.ps-badge { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 99px; }',
      '.ps-badge.is-synced { background: #e3f3ea; color: #155c47; }',
      '.ps-badge.is-syncing { background: #fbf0db; color: #8c551f; }',
      '.ps-badge.is-local { background: #ecefe9; color: #566a65; }',
      '.ps-badge.is-error { background: #fbe8e3; color: #a33b20; }',
      '.ps-meta-lines { margin-top: 8px; font-size: 12.5px; color: #4d645f; line-height: 1.6; }',
      '.ps-meta-lines code { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 11.5px; background: #edf1eb; padding: 1px 6px; border-radius: 5px; color: #17332f; }',
      '.ps-sec-title { font-size: 13px; font-weight: 700; color: #123d38; margin: 0 0 8px; display: flex; align-items: center; justify-content: space-between; }',
      '.ps-sec-hint { font-size: 11.5px; font-weight: 500; color: #677d78; }',
      '.ps-mod-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }',
      '.ps-mod-item { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 10px; border-radius: 10px; border: 1px solid #e4e9e2; background: #fff; font-size: 12.5px; }',
      '.ps-mod-item.has-data { border-color: #c7dfd3; background: #f7fcf9; }',
      '.ps-mod-left { display: flex; align-items: center; gap: 7px; min-width: 0; }',
      '.ps-mod-dot { width: 7px; height: 7px; border-radius: 99px; background: #cfd8d3; flex-shrink: 0; }',
      '.ps-mod-item.has-data .ps-mod-dot { background: #1e8762; }',
      '.ps-mod-name { font-weight: 600; color: #17332f; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.ps-mod-time { font-size: 11px; color: #6c817c; white-space: nowrap; flex-shrink: 0; }',
      '.ps-actions { display: flex; flex-wrap: wrap; gap: 8px; }',
      '.ps-btn { height: 34px; padding: 0 13px; border-radius: 9px; border: 1px solid #cfd9d3; background: #fff; color: #17332f; font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; }',
      '.ps-btn:hover { background: #eff4f1; border-color: #a9bfb5; }',
      '.ps-btn:disabled { opacity: 0.55; cursor: not-allowed; }',
      '.ps-btn.primary { background: #123d38; border-color: #123d38; color: #fff; }',
      '.ps-btn.primary:hover { background: #1a544c; }',
      '.ps-btn.warn { border-color: #dec095; background: #fcf6ec; color: #8c521e; }',
      '.ps-btn.warn:hover { background: #f7ead6; }',
      '.ps-btn.danger { border-color: #e4bbb0; background: #fdf3f0; color: #a33b20; }',
      '.ps-btn.danger:hover { background: #fae5df; }',
      '.ps-pat-box { display: none; margin-top: 10px; padding-top: 10px; border-top: 1px dashed #d7dfd9; }',
      '.ps-pat-box.open { display: block; }',
      '.ps-pat-row { display: flex; gap: 8px; margin-top: 6px; }',
      '.ps-input { flex: 1; height: 36px; padding: 0 11px; border: 1px solid #c9d4cd; border-radius: 9px; font: inherit; font-size: 13px; color: #17332f; background: #fff; outline: none; }',
      '.ps-input:focus { border-color: #123d38; box-shadow: 0 0 0 3px rgba(18, 61, 56, 0.1); }',
      '.ps-err-box { margin-top: 8px; padding: 8px 10px; border-radius: 8px; background: #fdf1ee; border: 1px solid #ebc3b7; color: #9c341a; font-size: 12px; }',
      '.ps-toast { position: fixed; right: 18px; bottom: 18px; z-index: 9800; background: rgba(18, 61, 56, 0.95); color: #fff; padding: 10px 15px; border-radius: 11px; font-size: 13px; box-shadow: 0 10px 26px rgba(0,0,0,0.2); opacity: 0; transform: translateY(8px); pointer-events: none; transition: opacity 0.2s ease, transform 0.2s ease; max-width: min(90vw, 380px); }',
      '.ps-toast.show { opacity: 1; transform: translateY(0); }',
      '@media (max-width: 640px) { .ps-mod-list { grid-template-columns: 1fr; } }'
    ].join('\n');
    document.head.appendChild(style);
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('portalSyncToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'portalSyncToast';
      el.className = 'ps-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 3000);
  }

  function getStatusDisplay() {
    var hasPat = !!getPAT();
    if (!hasPat) {
      return { cls: 'is-local', btnText: '📱 仅本地', fullText: '📱 仅本地保存（未配置密钥）' };
    }
    if (uiState.status === 'syncing') {
      return { cls: 'is-syncing', btnText: '🔄 同步中...', fullText: '🔄 正在与私有云同步...' };
    }
    if (uiState.status === 'error') {
      return { cls: 'is-error', btnText: '⚠️ 同步异常', fullText: '⚠️ 同步异常（点击重试或检查密钥）' };
    }
    if (uiState.status === 'synced') {
      var tm = uiState.lastSyncedAt || formatHHMM();
      return { cls: 'is-synced', btnText: '☁️ 已同步 ' + tm, fullText: '☁️ 已同步 · ' + tm };
    }
    return { cls: 'is-synced', btnText: '☁️ 云同步', fullText: '☁️ 已配置云同步（待同步）' };
  }

  function updateSyncButtonUI() {
    var btn = document.getElementById('portalSyncBtn');
    var txt = document.getElementById('portalSyncText');
    if (!btn) return;
    var disp = getStatusDisplay();
    btn.className = 'icon-btn portal-sync-btn ' + disp.cls;
    if (txt) {
      txt.textContent = disp.btnText;
    } else {
      btn.textContent = disp.btnText;
    }
  }

  function buildModuleSummaryList() {
    var localMap = readLocalCanonicalMap();
    var rows = [];
    var reportDone = 0;
    var reportTs = '';
    var seenKeys = {};

    MODULE_DEFS.forEach(function (def) {
      seenKeys[def.key] = true;
      if (def.group === '风格收敛复盘报告') {
        if (localMap[def.key]) {
          reportDone++;
          var ts = (meta.keys[def.key] && meta.keys[def.key].updatedAt) || localMap[def.key].updatedAt;
          if (parseTs(ts) > parseTs(reportTs)) reportTs = ts;
        }
        return;
      }
      var entry = localMap[def.key];
      var mTs = (meta.keys[def.key] && meta.keys[def.key].updatedAt) || (entry && entry.updatedAt) || '';
      rows.push({
        icon: def.icon,
        name: def.label,
        hasData: !!entry,
        timeText: entry ? (parseTs(mTs) > 1000 ? formatDateTimeShort(mTs) : '已记录') : '暂无记录'
      });
    });

    rows.push({
      icon: '📋',
      name: '风格收敛复盘报告',
      hasData: reportDone > 0,
      timeText: reportDone > 0 ? (reportDone + ' 项签核 · ' + (parseTs(reportTs) > 1000 ? formatDateTimeShort(reportTs) : '已记录')) : '暂无记录'
    });

    // 若本地还有其他受管扩展键（如冰箱/阳台/蒸烤未来记录），一并列出
    Object.keys(localMap).forEach(function (ck) {
      if (seenKeys[ck] || ck.indexOf('tqh_report_') === 0) return;
      var info = getKeyMetaInfo(ck);
      var mTs = (meta.keys[ck] && meta.keys[ck].updatedAt) || localMap[ck].updatedAt;
      rows.push({
        icon: info.icon || '🗂️',
        name: info.label,
        hasData: true,
        timeText: parseTs(mTs) > 1000 ? formatDateTimeShort(mTs) : '已记录'
      });
    });

    return rows;
  }

  function ensureModalDom() {
    var overlay = document.getElementById('portalSyncOverlay');
    if (overlay) return overlay;

    overlay = document.createElement('div');
    overlay.id = 'portalSyncOverlay';
    overlay.className = 'ps-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '全站跨设备云同步');
    overlay.innerHTML = [
      '<div class="ps-modal">',
      '  <div class="ps-head">',
      '    <div>',
      '      <div class="ps-head-title">☁️ 全站跨设备云同步</div>',
      '      <div class="ps-head-sub">全家共用私有云进度 · 各模块按时间智能合并，双端互不覆盖</div>',
      '    </div>',
      '    <button type="button" class="ps-close" id="psCloseBtn" aria-label="关闭">×</button>',
      '  </div>',
      '  <div class="ps-body" id="psModalBody"></div>',
      '  <input type="file" id="psImportInput" accept="application/json,.json" hidden>',
      '</div>'
    ].join('');

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeModal();
    });
    document.body.appendChild(overlay);

    var closeBtn = document.getElementById('psCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    var importInput = document.getElementById('psImportInput');
    if (importInput) {
      importInput.addEventListener('change', function (e) {
        var f = e.target.files && e.target.files[0];
        if (f) importAllBackupFile(f);
        importInput.value = '';
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay.classList.contains('open')) {
        closeModal();
      }
    });

    return overlay;
  }

  var patEditorOpen = false;

  function renderModalContent() {
    var body = document.getElementById('psModalBody');
    if (!body) return;
    var hasPat = !!getPAT();
    var disp = getStatusDisplay();
    var rows = buildModuleSummaryList();
    var activeCount = rows.filter(function (r) { return r.hasData; }).length;

    var modsHtml = rows.map(function (r) {
      return [
        '<div class="ps-mod-item ' + (r.hasData ? 'has-data' : '') + '">',
        '  <div class="ps-mod-left">',
        '    <span class="ps-mod-dot"></span>',
        '    <span aria-hidden="true">' + r.icon + '</span>',
        '    <span class="ps-mod-name">' + escapeHtml(r.name) + '</span>',
        '  </div>',
        '  <span class="ps-mod-time">' + escapeHtml(r.timeText) + '</span>',
        '</div>'
      ].join('');
    }).join('');

    body.innerHTML = [
      '<div class="ps-card">',
      '  <div class="ps-card-row">',
      '    <span class="ps-badge ' + disp.cls + '">' + escapeHtml(disp.fullText) + '</span>',
      '    <span class="ps-sec-hint">' + (hasPat ? '本机密钥已就绪（与客厅风格助手共用）' : '仅保存于当前浏览器') + '</span>',
      '  </div>',
      '  <div class="ps-meta-lines">',
      '    <div>目标仓库：<code>' + escapeHtml(GH_CONFIG.owner + '/' + GH_CONFIG.repo) + '</code> · 文件：<code>' + escapeHtml(GH_CONFIG.filePath) + '</code>（全家共享）</div>',
      '    <div>客厅风格决策助手仍保持 <strong>CXY / CJJ</strong> 各自独立云同步，与本页共用同一把本机同步密钥，互不干扰。</div>',
      '  </div>',
      (uiState.error ? '<div class="ps-err-box">最近异常：' + escapeHtml(uiState.error) + '</div>' : ''),
      '</div>',

      '<div>',
      '  <div class="ps-sec-title">',
      '    <span>全站模块同步明细</span>',
      '    <span class="ps-sec-hint">已记录 ' + activeCount + ' / ' + rows.length + ' 个模块</span>',
      '  </div>',
      '  <div class="ps-mod-list">' + modsHtml + '</div>',
      '</div>',

      '<div class="ps-card">',
      '  <div class="ps-sec-title"><span>同步与密钥操作</span></div>',
      '  <div class="ps-actions">',
      '    <button type="button" class="ps-btn primary" id="psSyncNowBtn"' + ((!hasPat || isSyncing) ? ' disabled' : '') + '>🔄 立即双向同步</button>',
      '    <button type="button" class="ps-btn warn" id="psPullOverwriteBtn"' + ((!hasPat || isSyncing) ? ' disabled' : '') + '>⬇️ 仅从云端拉取覆盖本地</button>',
      '    <button type="button" class="ps-btn" id="psTogglePatBtn">🔑 ' + (hasPat ? '更换本机同步密钥' : '配置本机同步密钥') + '</button>',
      (hasPat ? '    <button type="button" class="ps-btn danger" id="psClearPatBtn">🗑️ 清除本机密钥</button>' : ''),
      '    <button type="button" class="ps-btn" id="psExportBtn">📤 导出全站备份 JSON</button>',
      '    <button type="button" class="ps-btn" id="psImportBtn">📥 导入全站备份 JSON</button>',
      '  </div>',
      '  <div class="ps-pat-box ' + (patEditorOpen || !hasPat ? 'open' : '') + '" id="psPatBox">',
      '    <div class="ps-sec-hint">输入私有仓库同步密钥（仅保存在当前设备浏览器，绝不上传；填过一次后全站与客厅风格助手自动互通）：</div>',
      '    <div class="ps-pat-row">',
      '      <input type="password" class="ps-input" id="psPatInput" placeholder="粘贴 GitHub 私有仓库同步密钥" autocomplete="off">',
      '      <button type="button" class="ps-btn primary" id="psSavePatBtn">保存并同步</button>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');

    var syncBtn = document.getElementById('psSyncNowBtn');
    if (syncBtn) syncBtn.addEventListener('click', function () { syncNow({ reason: 'manual', notify: true }); });

    var pullBtn = document.getElementById('psPullOverwriteBtn');
    if (pullBtn) {
      pullBtn.addEventListener('click', function () {
        if (!window.confirm('确认仅从云端拉取并覆盖本机各模块记录吗？未同步的本机改动将被替换。')) return;
        pullOverwriteLocal();
      });
    }

    var togglePatBtn = document.getElementById('psTogglePatBtn');
    if (togglePatBtn) {
      togglePatBtn.addEventListener('click', function () {
        patEditorOpen = !patEditorOpen;
        var box = document.getElementById('psPatBox');
        if (box) box.classList.toggle('open', patEditorOpen);
        var inp = document.getElementById('psPatInput');
        if (patEditorOpen && inp) inp.focus();
      });
    }

    var savePatBtn = document.getElementById('psSavePatBtn');
    if (savePatBtn) {
      savePatBtn.addEventListener('click', function () {
        var inp = document.getElementById('psPatInput');
        var val = inp ? inp.value.trim() : '';
        if (!val) {
          showToast('请先输入有效的同步密钥');
          return;
        }
        setPAT(val);
        patEditorOpen = false;
        uiState.status = 'idle';
        uiState.error = '';
        updateSyncButtonUI();
        renderModalContent();
        showToast('✅ 本机同步密钥已保存，正在执行双向同步…');
        syncNow({ reason: 'pat-saved', notify: true });
      });
    }

    var clearPatBtn = document.getElementById('psClearPatBtn');
    if (clearPatBtn) {
      clearPatBtn.addEventListener('click', function () {
        if (!window.confirm('确认清除本机保存的同步密钥吗？不会删除云端与本机已有进度。')) return;
        setPAT('');
        remoteCache = null;
        uiState.status = 'local';
        uiState.error = '';
        updateSyncButtonUI();
        renderModalContent();
        showToast('已清除本机同步密钥，已切换为仅本地保存');
      });
    }

    var exportBtn = document.getElementById('psExportBtn');
    if (exportBtn) exportBtn.addEventListener('click', exportAllBackup);

    var importBtn = document.getElementById('psImportBtn');
    if (importBtn) {
      importBtn.addEventListener('click', function () {
        var inp = document.getElementById('psImportInput');
        if (inp) inp.click();
      });
    }
  }

  function renderModalContentIfOpen() {
    var overlay = document.getElementById('portalSyncOverlay');
    if (overlay && overlay.classList.contains('open')) {
      renderModalContent();
    }
  }

  function openModal() {
    var overlay = ensureModalDom();
    renderModalContent();
    overlay.classList.add('open');
  }

  function closeModal() {
    var overlay = document.getElementById('portalSyncOverlay');
    if (overlay) overlay.classList.remove('open');
  }

  // ================= 启动引导（兼容本地与云端 #authGate） =================

  function bootSync() {
    if (booted) return;
    booted = true;

    injectStyles();
    lastRawSnapshot = buildRawSnapshot();
    updateSyncButtonUI();

    var syncBtn = document.getElementById('portalSyncBtn');
    if (syncBtn && !syncBtn.__tqhBound) {
      syncBtn.__tqhBound = true;
      syncBtn.addEventListener('click', openModal);
    }

    observeViewportFrames();

    // 跨标签页即时感知
    window.addEventListener('storage', function (e) {
      if (!e) return;
      if (e.key === GH_PAT_KEY || !e.key || isManagedKey(e.key)) {
        scanLocalChanges(true);
      }
    });

    // 轻量轮询（1.5s）实时监听所有同源 iframe 子页写入
    pollTimer = setInterval(function () {
      scanLocalChanges(true);
    }, POLL_INTERVAL_MS);

    // 首屏自动预拉取（超时上限 2.5s，不阻塞主界面加载）
    if (getPAT()) {
      syncNow({ reason: 'initial', isInitial: true, silent: true });
    } else {
      initialPullDone = true;
    }
  }

  function initWhenUnlocked() {
    var gate = document.getElementById('authGate');
    if (!gate || gate.hidden) {
      bootSync();
      return;
    }
    // 云端密码门未解锁前仅准备顶栏静态态，不发起任何私有云请求；解锁后自动激活
    injectStyles();
    updateSyncButtonUI();
    if (typeof MutationObserver !== 'undefined') {
      var obs = new MutationObserver(function () {
        if (gate.hidden) {
          obs.disconnect();
          bootSync();
        }
      });
      obs.observe(gate, { attributes: true, attributeFilter: ['hidden', 'style', 'class'] });
    }
    var fallbackCheck = setInterval(function () {
      if (!document.getElementById('authGate') || gate.hidden) {
        clearInterval(fallbackCheck);
        bootSync();
      }
    }, 500);
  }

  // 对外暴露精简只读与操作句柄（不暴露密钥明文）
  window.TQHPortalSync = {
    syncNow: function (opts) { return syncNow(opts || { reason: 'manual', notify: true }); },
    pullOverwrite: pullOverwriteLocal,
    openModal: openModal,
    closeModal: closeModal,
    isExcludedKey: isExcludedKey,
    canonicalizeKey: canonicalizeKey,
    getStatus: function () {
      return {
        status: uiState.status,
        hasPAT: !!getPAT(),
        lastSyncedAt: uiState.lastSyncedAt,
        error: uiState.error,
        initialPullDone: initialPullDone
      };
    },
    getManagedKeys: function () {
      return Object.keys(readLocalCanonicalMap());
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWhenUnlocked);
  } else {
    initWhenUnlocked();
  }
})();
