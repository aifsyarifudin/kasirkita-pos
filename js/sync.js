(function () {
  const CFG_KEY = 'kk_supabase_cfg';
  const SYNC_META_PREFIX = 'kk_sync_meta:';

  const DEFAULT_CFG = {
    url: 'https://vvoyqtroqpdmxuhkmqkz.supabase.co',
    anonKey: 'sb_publishable_I2FB2YjlLRwPGSZKbCDj1Q_BGqZYVrg',
    storeId: 'koperasi-madrasah-01'
  };

  function normalizeStoreId(val) {
    return String(val || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  function getMetaKey(storeId) {
    const sid = normalizeStoreId(storeId || getConfig().storeId) || 'default';
    return `${SYNC_META_PREFIX}${sid}`;
  }

  function getConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(CFG_KEY) || '{}');
      const merged = { ...DEFAULT_CFG, ...saved };
      merged.storeId = normalizeStoreId(merged.storeId) || DEFAULT_CFG.storeId;
      return merged;
    } catch (e) {
      return { ...DEFAULT_CFG };
    }
  }

  function saveConfig(cfg) {
    const prev = getConfig();
    const next = { ...prev, ...(cfg || {}) };
    next.url = String(next.url || '').trim().replace(/\/+$/, '');
    next.anonKey = String(next.anonKey || '').trim();
    next.storeId = normalizeStoreId(next.storeId) || prev.storeId;
    localStorage.setItem(CFG_KEY, JSON.stringify(next));
    return next;
  }

  function getMeta(storeId) {
    try {
      return JSON.parse(localStorage.getItem(getMetaKey(storeId)) || '{}');
    } catch (e) {
      return {};
    }
  }

  function saveMeta(meta, storeId) {
    localStorage.setItem(getMetaKey(storeId), JSON.stringify(meta || {}));
  }

  function resetMeta(storeId) {
    localStorage.removeItem(getMetaKey(storeId));
  }

  function isConfigured() {
    const cfg = getConfig();
    return !!(cfg.url && cfg.anonKey && cfg.storeId);
  }

  function headers(cfg) {
    return {
      'Content-Type': 'application/json',
      'apikey': cfg.anonKey,
      'Authorization': `Bearer ${cfg.anonKey}`,
      'Prefer': 'resolution=merge-duplicates,return=minimal'
    };
  }

  async function pushQueue(queueItems = [], overrideStoreId) {
    const cfg = getConfig();
    const storeId = normalizeStoreId(overrideStoreId || cfg.storeId);
    if (!cfg.url || !cfg.anonKey || !storeId || !queueItems.length) {
      return { ok: true, pushed: 0 };
    }

    const rows = queueItems.map((q) => ({
      id: String(q.id),
      store_id: storeId,
      entity: String(q.entity),
      payload: q.payload || {},
      updated_at: q.updatedAt || new Date().toISOString(),
      deleted: !!q.deleted
    }));

    const endpoint = `${cfg.url}/rest/v1/kk_records?on_conflict=store_id,entity,id`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: headers(cfg),
      body: JSON.stringify(rows)
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Push gagal (${res.status}): ${txt}`);
    }
    return { ok: true, pushed: rows.length };
  }

  async function pullSince(lastSyncIso, overrideStoreId) {
    const cfg = getConfig();
    const storeId = normalizeStoreId(overrideStoreId || cfg.storeId);
    if (!cfg.url || !cfg.anonKey || !storeId) return [];

    const base = `${cfg.url}/rest/v1/kk_records`;
    const params = new URLSearchParams({
      store_id: `eq.${storeId}`,
      order: 'updated_at.asc',
      limit: '500'
    });

    if (lastSyncIso) {
      const safeDate = new Date(Date.parse(lastSyncIso) - 2000);
      if (!Number.isNaN(safeDate.getTime())) {
        params.set('updated_at', `gte.${safeDate.toISOString()}`);
      }
    }

    const res = await fetch(`${base}?${params.toString()}`, {
      method: 'GET',
      headers: {
        'apikey': cfg.anonKey,
        'Authorization': `Bearer ${cfg.anonKey}`
      }
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Pull gagal (${res.status}): ${txt}`);
    }
    return await res.json();
  }

  async function syncNow({ onApplyPulled, getQueue, clearQueue } = {}) {
    if (!navigator.onLine) {
      return { ok: false, reason: 'offline' };
    }
    if (!isConfigured()) {
      return { ok: false, reason: 'unconfigured' };
    }

    const cfg = getConfig();
    const storeId = cfg.storeId;

    const queue = typeof getQueue === 'function' ? getQueue(storeId) : [];
    if (queue.length) {
      await pushQueue(queue, storeId);
      if (typeof clearQueue === 'function') {
        clearQueue(queue.map((x) => x.queueId), storeId);
      }
    }

    const meta = getMeta(storeId);
    const pulled = await pullSince(meta.lastSyncAt || '', storeId);
    if (pulled.length && typeof onApplyPulled === 'function') {
      onApplyPulled(pulled, storeId);
    }

    const latestTs = pulled.length
      ? pulled[pulled.length - 1].updated_at
      : new Date().toISOString();
    saveMeta({ ...meta, lastSyncAt: latestTs }, storeId);

    return { ok: true, storeId, pushed: queue.length, pulled: pulled.length };
  }

  window.KasirSync = {
    normalizeStoreId,
    getConfig,
    saveConfig,
    getMeta,
    saveMeta,
    resetMeta,
    isConfigured,
    pushQueue,
    pullSince,
    syncNow
  };
})();