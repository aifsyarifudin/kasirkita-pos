(function () {
  const CFG_KEY = 'kk_supabase_cfg';
  const SYNC_META_KEY = 'kk_sync_meta';

  const DEFAULT_CFG = {
    url: 'https://vvoyqtroqpdmxuhkmqkz.supabase.co',
    anonKey: 'sb_publishable_I2FB2YjlLRwPGSZKbCDj1Q_BGqZYVrg',
    storeId: 'koperasi-madrasah-01'
  };

  function getConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(CFG_KEY) || '{}');
      return { ...DEFAULT_CFG, ...saved };
    } catch (e) {
      return { ...DEFAULT_CFG };
    }
  }

  function saveConfig(cfg) {
    localStorage.setItem(CFG_KEY, JSON.stringify({ ...getConfig(), ...(cfg || {}) }));
  }

  function getMeta() {
    try {
      return JSON.parse(localStorage.getItem(SYNC_META_KEY) || '{}');
    } catch (e) {
      return {};
    }
  }

  function saveMeta(meta) {
    localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta || {}));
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

  async function pushQueue(queueItems = []) {
    const cfg = getConfig();
    if (!isConfigured() || !queueItems.length) return { ok: true, pushed: 0 };

    const rows = queueItems.map((q) => ({
      id: String(q.id),
      store_id: String(cfg.storeId),
      entity: String(q.entity),
      payload: q.payload || {},
      updated_at: q.updatedAt || new Date().toISOString(),
      deleted: !!q.deleted
    }));

    const endpoint = `${cfg.url.replace(/\/+$/, '')}/rest/v1/kk_records?on_conflict=store_id,entity,id`;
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

  async function pullSince(lastSyncIso) {
    const cfg = getConfig();
    if (!isConfigured()) return [];

    const base = `${cfg.url.replace(/\/+$/, '')}/rest/v1/kk_records`;
    const params = new URLSearchParams({
      store_id: `eq.${cfg.storeId}`,
      order: 'updated_at.asc',
      limit: '500'
    });
    if (lastSyncIso) {
      params.set('updated_at', `gt.${lastSyncIso}`);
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

    const queue = typeof getQueue === 'function' ? getQueue() : [];
    if (queue.length) {
      await pushQueue(queue);
      if (typeof clearQueue === 'function') clearQueue(queue.map((x) => x.queueId));
    }

    const meta = getMeta();
    const pulled = await pullSince(meta.lastSyncAt || '');
    if (pulled.length && typeof onApplyPulled === 'function') {
      onApplyPulled(pulled);
    }

    const latestTs = pulled.length ? pulled[pulled.length - 1].updated_at : new Date().toISOString();
    saveMeta({ ...meta, lastSyncAt: latestTs });

    return { ok: true, pushed: queue.length, pulled: pulled.length };
  }

  window.KasirSync = {
    getConfig,
    saveConfig,
    isConfigured,
    pushQueue,
    pullSince,
    syncNow
  };
})();