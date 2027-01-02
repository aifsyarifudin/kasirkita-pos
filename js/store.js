(function () {
  const BASE_STORAGE_KEY = 'kasirkita_pos_db_v1';
  const BASE_ONLINE_MODE_KEY = 'kk_online_mode';
  const BASE_SYNC_QUEUE_KEY = 'kk_sync_queue';
  const listeners = new Set();

  let state = null;
  let serverAvailable = false;
  let syncTimer = null;
  let cloudSyncTimer = null;
  let isSyncing = false;

  function getActiveStoreId() {
    try {
      const cfg = window.KasirSync && typeof window.KasirSync.getConfig === 'function'
        ? window.KasirSync.getConfig()
        : null;
      const raw = cfg && cfg.storeId ? cfg.storeId : 'koperasi-madrasah-01';
      if (window.KasirSync && typeof window.KasirSync.normalizeStoreId === 'function') {
        return window.KasirSync.normalizeStoreId(raw) || 'koperasi-madrasah-01';
      }
      return String(raw).trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-') || 'koperasi-madrasah-01';
    } catch (e) {
      return 'koperasi-madrasah-01';
    }
  }

  function scopedKey(base, storeId) {
    const sid = storeId || getActiveStoreId();
    return `${base}:${sid}`;
  }

  function makeSeedData() {
    const d0 = Utils.dateOffsetISO(0);
    const d1 = Utils.dateOffsetISO(1);
    const d2 = Utils.dateOffsetISO(2);
    const d3 = Utils.dateOffsetISO(3);
    const d4 = Utils.dateOffsetISO(4);

    return {
      version: 1,
      settings: {
        storeName: 'Toko & Jasa Berkah',
        tagline: 'Melayani Ritel & Pesanan Cepat',
        address: 'Jl. Diponegoro No. 24, Yogyakarta',
        phone: '081234567890',
        footer: 'Terima kasih sudah berbelanja!\nBarang yang sudah dibeli tidak dapat ditukar.',
        logo: '',
        paperSize: '58',
        taxPercent: 0,
        invoicePrefix: 'INV',
        requirePin: false,
        defaultOrderStatus: 'Diambil'
      },
      users: [
        { id: 'u_owner', name: 'Owner', role: 'owner', pin: '1234', active: true },
        { id: 'u_kasir', name: 'Siti (Kasir)', role: 'kasir', pin: '0000', active: true }
      ],
      categories: [
        { id: 'cat_minuman', name: 'Minuman' },
        { id: 'cat_makanan', name: 'Makanan & Snack' },
        { id: 'cat_sembako', name: 'Kebutuhan Harian' },
        { id: 'cat_jasa', name: 'Jasa & Pesanan' }
      ],
      products: [
        { id: 'p_1', name: 'Kopi Susu Gula Aren', sku: 'MN01', categoryId: 'cat_minuman', type: 'barang', emoji: '🧋', cost: 8000, price: 15000, stock: 32, minStock: 8, unit: 'cup', active: true },
        { id: 'p_2', name: 'Es Teh Lemon Segar', sku: 'MN02', categoryId: 'cat_minuman', type: 'barang', emoji: '🍋', cost: 3000, price: 8000, stock: 45, minStock: 10, unit: 'cup', active: true },
        { id: 'p_3', name: 'Air Mineral 600ml', sku: 'MN03', categoryId: 'cat_minuman', type: 'barang', emoji: '💧', cost: 2200, price: 4000, stock: 5, minStock: 12, unit: 'btl', active: true },
        { id: 'p_4', name: 'Roti Bakar Coklat Keju', sku: 'MK01', categoryId: 'cat_makanan', type: 'barang', emoji: '🥪', cost: 9000, price: 18000, stock: 18, minStock: 5, unit: 'porsi', active: true },
        { id: 'p_5', name: 'Snack Keripik Singkong', sku: 'MK02', categoryId: 'cat_makanan', type: 'barang', emoji: '🥔', cost: 7500, price: 12000, stock: 24, minStock: 6, unit: 'bks', active: true },
        { id: 'p_6', name: 'Beras Premium 5kg', sku: 'SB01', categoryId: 'cat_sembako', type: 'barang', emoji: '🍚', cost: 64000, price: 74000, stock: 14, minStock: 4, unit: 'sak', active: true },
        { id: 'p_7', name: 'Minyak Goreng 1L', sku: 'SB02', categoryId: 'cat_sembako', type: 'barang', emoji: '🫗', cost: 15500, price: 18500, stock: 3, minStock: 6, unit: 'pouch', active: true },
        { id: 'p_8', name: 'Telur Ayam 1kg', sku: 'SB03', categoryId: 'cat_sembako', type: 'barang', emoji: '🥚', cost: 25000, price: 29000, stock: 20, minStock: 5, unit: 'kg', active: true },
        { id: 'p_9', name: 'Jasa Cuci Setrika (kg)', sku: 'JS01', categoryId: 'cat_jasa', type: 'jasa', emoji: '🧺', cost: 2500, price: 8000, stock: 0, minStock: 0, unit: 'kg', active: true },
        { id: 'p_10', name: 'Jasa Cetak Dokumen / Warna', sku: 'JS02', categoryId: 'cat_jasa', type: 'jasa', emoji: '🖨️', cost: 500, price: 2000, stock: 0, minStock: 0, unit: 'lbr', active: true },
        { id: 'p_11', name: 'Pesanan Nasi Box Hemat', sku: 'JS03', categoryId: 'cat_jasa', type: 'jasa', emoji: '🍱', cost: 14000, price: 22000, stock: 0, minStock: 0, unit: 'box', active: true }
      ],
      materials: [
        { id: 'mat_1', name: 'Biji Kopi House Blend', stock: 3.5, minStock: 1, unit: 'kg', costPerUnit: 130000, note: 'Roastery lokal' },
        { id: 'mat_2', name: 'Susu UHT Full Cream', stock: 6, minStock: 4, unit: 'ltr', costPerUnit: 19000, note: 'Stok kulkas depan' },
        { id: 'mat_3', name: 'Gelas Cup 16oz + Tutup', stock: 85, minStock: 100, unit: 'pcs', costPerUnit: 650, note: 'Perlu restock minggu ini' },
        { id: 'mat_4', name: 'Detergen Cair Laundry', stock: 4, minStock: 2, unit: 'ltr', costPerUnit: 24000, note: 'Aroma segar' }
      ],
      stockLogs: [
        { id: 'sl_1', date: `${d2}T09:00:00`, targetType: 'produk', targetId: 'p_1', targetName: 'Kopi Susu Gula Aren', change: 20, after: 32, note: 'Stok awal harian' },
        { id: 'sl_2', date: `${d1}T14:20:00`, targetType: 'produk', targetId: 'p_7', targetName: 'Minyak Goreng 1L', change: -2, after: 3, note: 'Penjualan eceran' }
      ],
      customers: [
        { id: 'c_umum', name: 'Pelanggan Umum', phone: '', address: '', note: 'Default kasir cepat' },
        { id: 'c_1', name: 'Ibu Ratna Dewi', phone: '081298765432', address: 'Perum Asri Blok B2', note: 'Langganan nasi box & laundry' },
        { id: 'c_2', name: 'Pak Budi Santoso', phone: '085611223344', address: 'Jl. Melati No. 8', note: 'Pembelian kebutuhan warung' },
        { id: 'c_3', name: 'Mbak Dinda', phone: '087812345678', address: 'Kos Putri Anggrek', note: 'Sering pesan kopi & cuci setrika' }
      ],
      suppliers: [
        { id: 's_1', name: 'CV Maju Sembako', phone: '081344556677', address: 'Pasar Induk Blok D', note: 'Pengiriman setiap Selasa & Jumat' },
        { id: 's_2', name: 'Sumber Kemasan Jogja', phone: '082199887766', address: 'Jl. Magelang Km 5', note: 'Supplier cup & kemasan box' }
      ],
      sales: [
        {
          id: 'tx_1',
          invoice: `INV-${d4.replace(/-/g, '')}-001`,
          date: `${d4}T10:15:00`,
          customerId: 'c_2',
          customerName: 'Pak Budi Santoso',
          cashier: 'Owner',
          items: [
            { productId: 'p_6', name: 'Beras Premium 5kg', type: 'barang', unit: 'sak', cost: 64000, price: 74000, qty: 2, note: '' },
            { productId: 'p_8', name: 'Telur Ayam 1kg', type: 'barang', unit: 'kg', cost: 25000, price: 29000, qty: 2, note: '' }
          ],
          subtotal: 206000,
          discount: 6000,
          tax: 0,
          total: 200000,
          totalCost: 178000,
          paidAmount: 200000,
          changeAmount: 0,
          remainingAmount: 0,
          paymentMethod: 'Tunai',
          paymentStatus: 'Lunas',
          orderStatus: 'Diambil',
          dueDate: '',
          note: '',
          payments: [
            { id: 'pay_1', date: `${d4}T10:15:00`, amount: 200000, method: 'Tunai', note: 'Pembayaran lunas' }
          ]
        },
        {
          id: 'tx_2',
          invoice: `INV-${d3.replace(/-/g, '')}-001`,
          date: `${d3}T13:30:00`,
          customerId: 'c_3',
          customerName: 'Mbak Dinda',
          cashier: 'Siti (Kasir)',
          items: [
            { productId: 'p_1', name: 'Kopi Susu Gula Aren', type: 'barang', unit: 'cup', cost: 8000, price: 15000, qty: 4, note: 'Es dikit' },
            { productId: 'p_4', name: 'Roti Bakar Coklat Keju', type: 'barang', unit: 'porsi', cost: 9000, price: 18000, qty: 2, note: '' }
          ],
          subtotal: 96000,
          discount: 0,
          tax: 0,
          total: 96000,
          totalCost: 50000,
          paidAmount: 96000,
          changeAmount: 0,
          remainingAmount: 0,
          paymentMethod: 'QRIS',
          paymentStatus: 'Lunas',
          orderStatus: 'Diambil',
          dueDate: '',
          note: '',
          payments: [
            { id: 'pay_2', date: `${d3}T13:30:00`, amount: 96000, method: 'QRIS', note: 'Scan QRIS toko' }
          ]
        },
        {
          id: 'tx_3',
          invoice: `INV-${d2.replace(/-/g, '')}-001`,
          date: `${d2}T09:40:00`,
          customerId: 'c_1',
          customerName: 'Ibu Ratna Dewi',
          cashier: 'Owner',
          items: [
            { productId: 'p_11', name: 'Pesanan Nasi Box Hemat', type: 'jasa', unit: 'box', cost: 14000, price: 22000, qty: 15, note: 'Acara arisan jam 11' }
          ],
          subtotal: 330000,
          discount: 0,
          tax: 0,
          total: 330000,
          totalCost: 210000,
          paidAmount: 150000,
          changeAmount: 0,
          remainingAmount: 180000,
          paymentMethod: 'Transfer',
          paymentStatus: 'DP',
          orderStatus: 'Proses',
          dueDate: Utils.dateOffsetISO(-2),
          note: 'DP awal 150rb, pelunasan saat diambil',
          payments: [
            { id: 'pay_3', date: `${d2}T09:40:00`, amount: 150000, method: 'Transfer', note: 'DP 150.000' }
          ]
        },
        {
          id: 'tx_4',
          invoice: `INV-${d1.replace(/-/g, '')}-001`,
          date: `${d1}T16:10:00`,
          customerId: 'c_3',
          customerName: 'Mbak Dinda',
          cashier: 'Siti (Kasir)',
          items: [
            { productId: 'p_9', name: 'Jasa Cuci Setrika (kg)', type: 'jasa', unit: 'kg', cost: 2500, price: 8000, qty: 5, note: 'Pewangi ocean fresh' }
          ],
          subtotal: 40000,
          discount: 0,
          tax: 0,
          total: 40000,
          totalCost: 12500,
          paidAmount: 40000,
          changeAmount: 0,
          remainingAmount: 0,
          paymentMethod: 'Tunai',
          paymentStatus: 'Lunas',
          orderStatus: 'Selesai',
          dueDate: '',
          note: 'Tinggal diambil pelanggan',
          payments: [
            { id: 'pay_4', date: `${d1}T16:10:00`, amount: 40000, method: 'Tunai', note: 'Lunas di depan' }
          ]
        },
        {
          id: 'tx_5',
          invoice: `INV-${d0.replace(/-/g, '')}-001`,
          date: `${d0}T09:15:00`,
          customerId: 'c_umum',
          customerName: 'Pelanggan Umum',
          cashier: 'Owner',
          items: [
            { productId: 'p_1', name: 'Kopi Susu Gula Aren', type: 'barang', unit: 'cup', cost: 8000, price: 15000, qty: 3, note: '' },
            { productId: 'p_5', name: 'Snack Keripik Singkong', type: 'barang', unit: 'bks', cost: 7500, price: 12000, qty: 2, note: '' }
          ],
          subtotal: 69000,
          discount: 0,
          tax: 0,
          total: 69000,
          totalCost: 39000,
          paidAmount: 100000,
          changeAmount: 31000,
          remainingAmount: 0,
          paymentMethod: 'Tunai',
          paymentStatus: 'Lunas',
          orderStatus: 'Diambil',
          dueDate: '',
          note: '',
          payments: [
            { id: 'pay_5', date: `${d0}T09:15:00`, amount: 69000, method: 'Tunai', note: 'Bayar Rp 100.000, kembali Rp 31.000' }
          ]
        },
        {
          id: 'tx_6',
          invoice: `INV-${d0.replace(/-/g, '')}-002`,
          date: `${d0}T11:05:00`,
          customerId: 'c_2',
          customerName: 'Pak Budi Santoso',
          cashier: 'Siti (Kasir)',
          items: [
            { productId: 'p_9', name: 'Jasa Cuci Setrika (kg)', type: 'jasa', unit: 'kg', cost: 2500, price: 8000, qty: 4, note: 'Selimut & sprei' },
            { productId: 'p_2', name: 'Es Teh Lemon Segar', type: 'barang', unit: 'cup', cost: 3000, price: 8000, qty: 2, note: '' }
          ],
          subtotal: 48000,
          discount: 0,
          tax: 0,
          total: 48000,
          totalCost: 16000,
          paidAmount: 0,
          changeAmount: 0,
          remainingAmount: 48000,
          paymentMethod: 'Tempo',
          paymentStatus: 'Belum',
          orderStatus: 'Antri',
          dueDate: Utils.dateOffsetISO(-5),
          note: 'Bayar saat cucian selesai',
          payments: []
        }
      ],
      purchases: [
        {
          id: 'pur_1',
          ref: `PB-${d2.replace(/-/g, '')}-001`,
          date: `${d2}T08:00:00`,
          supplierId: 's_1',
          supplierName: 'CV Maju Sembako',
          itemSummary: 'Beras 5kg (5 sak), Telur (10 kg)',
          productId: 'p_6',
          qty: 5,
          total: 570000,
          paidAmount: 300000,
          remainingAmount: 270000,
          paymentMethod: 'Transfer',
          paymentStatus: 'DP',
          dueDate: Utils.dateOffsetISO(-7),
          note: 'Tempo sisa pelunasan minggu depan',
          payments: [
            { id: 'pp_1', date: `${d2}T08:00:00`, amount: 300000, method: 'Transfer', note: 'DP pembelian' }
          ]
        }
      ],
      expenses: [
        { id: 'exp_1', date: `${d3}T17:00:00`, category: 'Listrik & Air', amount: 120000, method: 'Tunai', note: 'Token listrik toko' },
        { id: 'exp_2', date: `${d1}T15:30:00`, category: 'Kemasan & Plastik', amount: 45000, method: 'Tunai', note: 'Kresek & tisu' },
        { id: 'exp_3', date: `${d0}T08:30:00`, category: 'Operasional', amount: 30000, method: 'Tunai', note: 'Es batu kristal & galon' }
      ],
      cashManual: [
        { id: 'cm_1', date: `${d4}T08:00:00`, type: 'in', category: 'Modal Awal', amount: 1000000, note: 'Modal kas laci pembukaan' }
      ]
    };
  }

  function isOnlineMode(storeId) {
    try {
      const sid = storeId || getActiveStoreId();
      const scoped = localStorage.getItem(scopedKey(BASE_ONLINE_MODE_KEY, sid));
      if (scoped !== null) return scoped === '1';
      return localStorage.getItem(BASE_ONLINE_MODE_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function setOnlineMode(enabled, autoSync = true) {
    const sid = getActiveStoreId();
    try {
      localStorage.setItem(scopedKey(BASE_ONLINE_MODE_KEY, sid), enabled ? '1' : '0');
    } catch (e) {}
    if (enabled && autoSync) {
      scheduleCloudSync(true);
    }
    listeners.forEach((fn) => fn(state));
  }

  function getSyncQueue(storeId) {
    const sid = storeId || getActiveStoreId();
    try {
      const raw = localStorage.getItem(scopedKey(BASE_SYNC_QUEUE_KEY, sid));
      if (raw !== null) return JSON.parse(raw || '[]');
      return JSON.parse(localStorage.getItem(BASE_SYNC_QUEUE_KEY) || '[]');
    } catch (e) {
      return [];
    }
  }

  function saveSyncQueue(q, storeId) {
    const sid = storeId || getActiveStoreId();
    try {
      localStorage.setItem(scopedKey(BASE_SYNC_QUEUE_KEY, sid), JSON.stringify(q || []));
    } catch (e) {}
  }

  function enqueueSnapshot(storeId) {
    const sid = storeId || getActiveStoreId();
    const q = [{
      queueId: 'snap_' + sid + '_' + Date.now(),
      id: 'main',
      store_id: sid,
      entity: 'db_snapshot',
      payload: state,
      updatedAt: new Date().toISOString(),
      deleted: false
    }];
    saveSyncQueue(q, sid);
  }

  function clearQueue(queueIds = [], storeId) {
    if (!queueIds.length) return;
    const sid = storeId || getActiveStoreId();
    const idSet = new Set(queueIds);
    saveSyncQueue(getSyncQueue(sid).filter((x) => !idSet.has(x.queueId)), sid);
  }

  async function syncWithCloud(showToast = false) {
    if (!window.KasirSync || !window.KasirSync.isConfigured()) {
      return { ok: false, reason: 'unconfigured' };
    }
    if (!navigator.onLine) {
      if (showToast) Utils.toast('Sedang offline. Data tersimpan lokal & menunggu sinyal.', 'info');
      return { ok: false, reason: 'offline' };
    }
    if (isSyncing) return { ok: false, reason: 'busy' };

    const activeStoreId = getActiveStoreId();
    isSyncing = true;
    try {
      const res = await window.KasirSync.syncNow({
        getQueue: (sid) => getSyncQueue(sid || activeStoreId),
        clearQueue: (ids, sid) => clearQueue(ids, sid || activeStoreId),
        onApplyPulled: (rows, sid) => {
          const targetSid = sid || activeStoreId;
          const snap = rows.find(
            (r) => r.entity === 'db_snapshot' && r.id === 'main' && r.store_id === targetSid && !r.deleted && r.payload
          );
          if (snap && snap.payload && snap.payload.settings && Array.isArray(snap.payload.products)) {
            state = snap.payload;
            saveLocal(targetSid);
            listeners.forEach((fn) => fn(state));
          }
        }
      });
      if (showToast && res.ok) {
        if (res.pushed === 0 && res.pulled === 0) {
          Utils.toast('Data sudah sinkron (tidak ada perubahan)', 'info');
        } else {
          Utils.toast(`Sync berhasil! (Kirim: ${res.pushed}, Tarik: ${res.pulled})`, 'success');
        }
      }
      return res;
    } catch (e) {
      if (showToast) Utils.toast(`Sync gagal: ${e.message || e}`, 'error');
      return { ok: false, reason: 'error', error: e };
    } finally {
      isSyncing = false;
    }
  }

  function scheduleCloudSync(immediate = false) {
    if (!isOnlineMode() || !window.KasirSync) return;
    if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
    if (immediate) {
      syncWithCloud(false);
    } else {
      cloudSyncTimer = setTimeout(() => syncWithCloud(false), 2000);
    }
  }

  function loadLocal(storeId) {
    const sid = storeId || getActiveStoreId();
    try {
      const raw = localStorage.getItem(scopedKey(BASE_STORAGE_KEY, sid));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.settings && Array.isArray(parsed.products)) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Gagal membaca localStorage:', e);
    }
    const seed = makeSeedData();
    try {
      localStorage.setItem(scopedKey(BASE_STORAGE_KEY, sid), JSON.stringify(seed));
    } catch (e) {}
    return seed;
  }

  function saveLocal(storeId) {
    const sid = storeId || getActiveStoreId();
    try {
      localStorage.setItem(scopedKey(BASE_STORAGE_KEY, sid), JSON.stringify(state));
    } catch (e) {
      Utils.toast('Penyimpanan browser penuh! Lakukan Backup JSON.', 'warning');
    }
  }

  function scheduleServerSync(immediate = false) {
    if (!serverAvailable) return;
    if (syncTimer) clearTimeout(syncTimer);
    const run = () => {
      fetch('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state)
      }).catch(() => {});
    };
    if (immediate) {
      run();
    } else {
      syncTimer = setTimeout(run, 350);
    }
  }

  function emit(immediate = false) {
    const sid = getActiveStoreId();
    saveLocal(sid);
    enqueueSnapshot(sid);
    scheduleServerSync(immediate);
    scheduleCloudSync(immediate);
    listeners.forEach((fn) => fn(state));
  }

  async function init() {
    const sid = getActiveStoreId();
    state = loadLocal(sid);
    const isNativeApp = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
    if (!isNativeApp && (window.location.protocol === 'http:' || window.location.protocol === 'https:')) {
      try {
        const res = await fetch('/api/db', { cache: 'no-store' });
        if (res.ok) {
          const serverData = await res.json();
          serverAvailable = true;
          if (serverData && serverData.settings && Array.isArray(serverData.products)) {
            state = serverData;
            saveLocal(sid);
          } else {
            await fetch('/api/db', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(state)
            });
          }
        }
      } catch (e) {
        serverAvailable = false;
      }
    }

    window.addEventListener('online', () => {
      if (isOnlineMode()) scheduleCloudSync(true);
    });

    if (isOnlineMode() && navigator.onLine) {
      setTimeout(() => syncWithCloud(false), 1200);
    }

    return { state, serverAvailable };
  }

  function get() {
    return state;
  }

  function isServerMode() {
    return serverAvailable;
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function mutate(fn) {
    fn(state);
    emit();
  }

  function nextInvoiceNumber() {
    const prefix = (state.settings.invoicePrefix || 'INV').toUpperCase();
    const today = Utils.todayISO().replace(/-/g, '');
    const count = state.sales.filter((s) => String(s.invoice).includes(today)).length + 1;
    return `${prefix}-${today}-${String(count).padStart(3, '0')}`;
  }

  function nextPurchaseRef() {
    const today = Utils.todayISO().replace(/-/g, '');
    const count = state.purchases.filter((p) => String(p.ref).includes(today)).length + 1;
    return `PB-${today}-${String(count).padStart(3, '0')}`;
  }

  function addSale(saleData) {
    const sale = {
      id: Utils.uid('tx'),
      invoice: saleData.invoice || nextInvoiceNumber(),
      date: saleData.date || new Date().toISOString(),
      customerId: saleData.customerId || 'c_umum',
      customerName: saleData.customerName || 'Pelanggan Umum',
      cashier: saleData.cashier || 'Owner',
      items: saleData.items || [],
      subtotal: Number(saleData.subtotal) || 0,
      discount: Number(saleData.discount) || 0,
      tax: Number(saleData.tax) || 0,
      total: Number(saleData.total) || 0,
      totalCost: Number(saleData.totalCost) || 0,
      paidAmount: Number(saleData.paidAmount) || 0,
      changeAmount: Number(saleData.changeAmount) || 0,
      remainingAmount: Number(saleData.remainingAmount) || 0,
      paymentMethod: saleData.paymentMethod || 'Tunai',
      paymentStatus: saleData.paymentStatus || 'Lunas',
      orderStatus: saleData.orderStatus || 'Diambil',
      dueDate: saleData.dueDate || '',
      note: saleData.note || '',
      payments: []
    };

    const netReceived = Math.min(sale.paidAmount, sale.total);
    if (netReceived > 0) {
      sale.payments.push({
        id: Utils.uid('pay'),
        date: sale.date,
        amount: netReceived,
        method: sale.paymentMethod,
        note: sale.remainingAmount > 0 ? 'DP / Pembayaran awal' : 'Pembayaran lunas'
      });
    }

    mutate((db) => {
      db.sales.unshift(sale);
      sale.items.forEach((it) => {
        if (it.type !== 'jasa') {
          const prod = db.products.find((p) => p.id === it.productId);
          if (prod) {
            prod.stock = Math.max(0, Number(prod.stock || 0) - Number(it.qty || 0));
            db.stockLogs.unshift({
              id: Utils.uid('sl'),
              date: sale.date,
              targetType: 'produk',
              targetId: prod.id,
              targetName: prod.name,
              change: -Number(it.qty || 0),
              after: prod.stock,
              note: `Terjual (${sale.invoice})`
            });
          }
        }
      });
    });
    return sale;
  }

  function addSalePayment(saleId, amount, method, note) {
    const amt = Number(amount) || 0;
    if (amt <= 0) return;
    mutate((db) => {
      const sale = db.sales.find((s) => s.id === saleId);
      if (!sale) return;
      const payAmt = Math.min(amt, sale.remainingAmount);
      if (!Array.isArray(sale.payments)) sale.payments = [];
      sale.payments.push({
        id: Utils.uid('pay'),
        date: new Date().toISOString(),
        amount: payAmt,
        method: method || 'Tunai',
        note: note || 'Cicilan piutang'
      });
      sale.paidAmount = Number(sale.paidAmount || 0) + payAmt;
      sale.remainingAmount = Math.max(0, sale.total - sale.payments.reduce((s, p) => s + Number(p.amount || 0), 0));
      sale.paymentStatus = sale.remainingAmount <= 0 ? 'Lunas' : 'DP';
    });
  }

  function updateSaleStatus(saleId, orderStatus) {
    mutate((db) => {
      const sale = db.sales.find((s) => s.id === saleId);
      if (sale) sale.orderStatus = orderStatus;
    });
  }

  function deleteSale(saleId, restoreStock = true) {
    mutate((db) => {
      const idx = db.sales.findIndex((s) => s.id === saleId);
      if (idx === -1) return;
      const sale = db.sales[idx];
      if (restoreStock) {
        sale.items.forEach((it) => {
          if (it.type !== 'jasa') {
            const prod = db.products.find((p) => p.id === it.productId);
            if (prod) {
              prod.stock = Number(prod.stock || 0) + Number(it.qty || 0);
              db.stockLogs.unshift({
                id: Utils.uid('sl'),
                date: new Date().toISOString(),
                targetType: 'produk',
                targetId: prod.id,
                targetName: prod.name,
                change: Number(it.qty || 0),
                after: prod.stock,
                note: `Batal nota (${sale.invoice})`
              });
            }
          }
        });
      }
      db.sales.splice(idx, 1);
    });
  }

  function addPurchase(data) {
    const pur = {
      id: Utils.uid('pur'),
      ref: nextPurchaseRef(),
      date: data.date ? `${data.date}T${new Date().toTimeString().slice(0, 8)}` : new Date().toISOString(),
      supplierId: data.supplierId || '',
      supplierName: data.supplierName || 'Supplier Umum',
      itemSummary: data.itemSummary || 'Pembelian stok',
      productId: data.productId || '',
      qty: Number(data.qty) || 0,
      total: Number(data.total) || 0,
      paidAmount: Math.min(Number(data.paidAmount) || 0, Number(data.total) || 0),
      remainingAmount: Math.max(0, (Number(data.total) || 0) - (Number(data.paidAmount) || 0)),
      paymentMethod: data.paymentMethod || 'Tunai',
      dueDate: data.dueDate || '',
      note: data.note || '',
      payments: []
    };
    pur.paymentStatus = pur.remainingAmount <= 0 ? 'Lunas' : pur.paidAmount > 0 ? 'DP' : 'Belum';
    if (pur.paidAmount > 0) {
      pur.payments.push({
        id: Utils.uid('pp'),
        date: pur.date,
        amount: pur.paidAmount,
        method: pur.paymentMethod,
        note: pur.remainingAmount > 0 ? 'DP pembelian' : 'Bayar lunas'
      });
    }
    mutate((db) => {
      db.purchases.unshift(pur);
      if (pur.productId && pur.qty > 0) {
        const prod = db.products.find((p) => p.id === pur.productId);
        if (prod && prod.type !== 'jasa') {
          prod.stock = Number(prod.stock || 0) + pur.qty;
          db.stockLogs.unshift({
            id: Utils.uid('sl'),
            date: pur.date,
            targetType: 'produk',
            targetId: prod.id,
            targetName: prod.name,
            change: pur.qty,
            after: prod.stock,
            note: `Pembelian (${pur.ref})`
          });
        }
      }
    });
    return pur;
  }

  function addPurchasePayment(purchaseId, amount, method, note) {
    const amt = Number(amount) || 0;
    if (amt <= 0) return;
    mutate((db) => {
      const pur = db.purchases.find((p) => p.id === purchaseId);
      if (!pur) return;
      const payAmt = Math.min(amt, pur.remainingAmount);
      if (!Array.isArray(pur.payments)) pur.payments = [];
      pur.payments.push({
        id: Utils.uid('pp'),
        date: new Date().toISOString(),
        amount: payAmt,
        method: method || 'Tunai',
        note: note || 'Pelunasan utang supplier'
      });
      pur.paidAmount = pur.payments.reduce((s, p) => s + Number(p.amount || 0), 0);
      pur.remainingAmount = Math.max(0, pur.total - pur.paidAmount);
      pur.paymentStatus = pur.remainingAmount <= 0 ? 'Lunas' : 'DP';
    });
  }

  function adjustStock(targetType, targetId, delta, note) {
    mutate((db) => {
      const list = targetType === 'bahan' ? db.materials : db.products;
      const item = list.find((x) => x.id === targetId);
      if (!item) return;
      const next = Math.max(0, Number((Number(item.stock || 0) + Number(delta)).toFixed(2)));
      item.stock = next;
      db.stockLogs.unshift({
        id: Utils.uid('sl'),
        date: new Date().toISOString(),
        targetType,
        targetId,
        targetName: item.name,
        change: Number(delta),
        after: next,
        note: note || 'Stok opname'
      });
    });
  }

  function computeCashFlow() {
    const entries = [];
    state.sales.forEach((s) => {
      (s.payments || []).forEach((p) => {
        entries.push({
          id: p.id,
          date: p.date,
          type: 'in',
          category: s.remainingAmount > 0 || (s.payments.length > 1) ? 'Penjualan / Piutang' : 'Penjualan',
          amount: Number(p.amount) || 0,
          method: p.method || 'Tunai',
          ref: s.invoice,
          note: `${s.customerName} — ${p.note || ''}`
        });
      });
    });
    state.purchases.forEach((pur) => {
      (pur.payments || []).forEach((p) => {
        entries.push({
          id: p.id,
          date: p.date,
          type: 'out',
          category: 'Pembelian Stok',
          amount: Number(p.amount) || 0,
          method: p.method || 'Tunai',
          ref: pur.ref,
          note: `${pur.supplierName} — ${pur.itemSummary}`
        });
      });
    });
    state.expenses.forEach((ex) => {
      entries.push({
        id: ex.id,
        date: ex.date,
        type: 'out',
        category: ex.category || 'Pengeluaran',
        amount: Number(ex.amount) || 0,
        method: ex.method || 'Tunai',
        ref: 'OPR',
        note: ex.note || ''
      });
    });
    state.cashManual.forEach((cm) => {
      entries.push({
        id: cm.id,
        date: cm.date,
        type: cm.type === 'out' ? 'out' : 'in',
        category: cm.category || (cm.type === 'out' ? 'Tarik Kas' : 'Tambah Modal'),
        amount: Number(cm.amount) || 0,
        method: 'Tunai',
        ref: 'KAS',
        note: cm.note || ''
      });
    });

    entries.sort((a, b) => new Date(b.date) - new Date(a.date));
    return entries;
  }

  function replaceAll(newData) {
    if (!newData || !newData.settings || !Array.isArray(newData.products)) {
      throw new Error('Format file backup tidak valid');
    }
    state = newData;
    emit(true);
  }

  function resetDemo() {
    state = makeSeedData();
    emit(true);
  }

  function defaultSettings() {
    return {
      storeName: 'KasirKita POS',
      tagline: 'Melayani Ritel & Pesanan Cepat',
      address: '',
      phone: '',
      footer: 'Terima kasih sudah berbelanja!',
      logo: '',
      paperSize: '58',
      taxPercent: 0,
      invoicePrefix: 'INV',
      requirePin: false,
      defaultOrderStatus: 'Diambil'
    };
  }

  function resetEmpty(opts = {}) {
    const clearSales = opts.clearSales !== false;
    const clearFinance = opts.clearFinance !== false;
    const clearProducts = opts.clearProducts !== false;
    const clearContacts = opts.clearContacts !== false;
    const resetSettings = Boolean(opts.resetSettings);

    const prev = state;
    const defaultCustomer = { id: 'c_umum', name: 'Pelanggan Umum', phone: '', address: '', note: 'Default kasir cepat' };
    const defaultUsers = [
      { id: 'u_owner', name: 'Owner', role: 'owner', pin: '1234', active: true }
    ];

    state = {
      version: 1,
      settings: resetSettings ? defaultSettings() : { ...prev.settings },
      users: resetSettings ? defaultUsers : (Array.isArray(prev.users) && prev.users.length ? prev.users : defaultUsers),
      categories: clearProducts ? [] : prev.categories,
      products: clearProducts ? [] : prev.products,
      materials: clearProducts ? [] : prev.materials,
      stockLogs: (clearProducts || clearSales) ? [] : prev.stockLogs,
      customers: clearContacts
        ? [defaultCustomer]
        : (prev.customers.some((c) => c.id === 'c_umum') ? prev.customers : [defaultCustomer, ...prev.customers]),
      suppliers: clearContacts ? [] : prev.suppliers,
      sales: clearSales ? [] : prev.sales,
      purchases: clearFinance ? [] : prev.purchases,
      expenses: clearFinance ? [] : prev.expenses,
      cashManual: clearFinance ? [] : prev.cashManual
    };
    emit(true);
  }

  window.Store = {
    init,
    get,
    getActiveStoreId,
    isServerMode,
    isOnlineMode,
    setOnlineMode,
    syncWithCloud,
    getSyncQueue,
    subscribe,
    mutate,
    nextInvoiceNumber,
    addSale,
    addSalePayment,
    updateSaleStatus,
    deleteSale,
    addPurchase,
    addPurchasePayment,
    adjustStock,
    computeCashFlow,
    replaceAll,
    resetDemo,
    resetEmpty
  };
})();