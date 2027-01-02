(function () {
  function getCurrentRole(db) {
    if (typeof Store.getCurrentUser === 'function') {
      const u = Store.getCurrentUser();
      if (u && u.role) return u.role;
    }
    if (typeof Store.getSession === 'function') {
      const s = Store.getSession();
      if (s && s.role) return s.role;
    }
    if (db && db.currentUser && db.currentUser.role) return db.currentUser.role;
    return 'owner';
  }

  function normalizeStoreId(val) {
    if (window.KasirSync && typeof window.KasirSync.normalizeStoreId === 'function') {
      return window.KasirSync.normalizeStoreId(val);
    }
    return String(val || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  function openUserModal(userId) {
    const db = Store.get();
    if (getCurrentRole(db) !== 'owner') {
      return Utils.toast('Hanya Owner / Admin yang dapat mengelola pengguna.', 'warning');
    }
    const existing = userId ? db.users.find((u) => u.id === userId) : null;
    const u = existing || { name: '', role: 'kasir', pin: '' };
    App.openModal({
      title: existing ? 'Edit Pengguna' : 'Tambah Pengguna',
      size: 'sm',
      body: `
        <div class="form-group mb-2">
          <label class="form-label">Nama *</label>
          <input id="usr-name" class="form-control" value="${Utils.esc(u.name)}" />
        </div>
        <div class="form-group mb-2">
          <label class="form-label">Hak Akses</label>
          <select id="usr-role" class="form-control">
            <option value="owner" ${u.role === 'owner' ? 'selected' : ''}>Owner / Admin (Akses Penuh)</option>
            <option value="kasir" ${u.role === 'kasir' ? 'selected' : ''}>Kasir (Transaksi & Pelanggan)</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">PIN 4 Digit *</label>
          <input id="usr-pin" class="form-control" maxlength="4" pattern="[0-9]*" value="${Utils.esc(u.pin)}" placeholder="1234" />
        </div>
      `,
      footer: `
        <button class="btn btn-outline" onclick="App.closeModal()">Batal</button>
        <button class="btn btn-primary" id="usr-save">Simpan</button>
      `
    });
    document.getElementById('usr-save').onclick = () => {
      const name = document.getElementById('usr-name').value.trim();
      const pin = document.getElementById('usr-pin').value.replace(/\D/g, '').slice(0, 4);
      if (!name || pin.length !== 4) return Utils.toast('Nama wajib diisi & PIN harus 4 angka', 'warning');
      const data = { id: existing ? existing.id : Utils.uid('u'), name, role: document.getElementById('usr-role').value, pin, active: true };
      Store.mutate((s) => {
        if (existing) {
          const i = s.users.findIndex((x) => x.id === existing.id);
          if (i >= 0) s.users[i] = data;
        } else {
          s.users.push(data);
        }
      });
      App.closeModal();
      Utils.toast('Pengguna disimpan!', 'success');
      const target = document.getElementById('view-container');
      if (target && target.isConnected) render(target);
    };
  }

  function render(container) {
    const db = Store.get();
    const st = db.settings;
    const isOwner = getCurrentRole(db) === 'owner';
    const isOnlineMode = typeof Store.isOnlineMode === 'function' ? Store.isOnlineMode() : false;
    const syncQueueLen = typeof Store.getSyncQueue === 'function' ? Store.getSyncQueue().length : 0;
    const syncCfg = window.KasirSync && typeof window.KasirSync.getConfig === 'function'
      ? window.KasirSync.getConfig()
      : { url: '', anonKey: '', storeId: 'koperasi-madrasah-01' };

    container.innerHTML = `
      <div class="two-col">
        <div class="card">
          <div class="card-header"><h3 class="card-title">Profil Toko & Struk Thermal</h3></div>
          <div class="card-body">
            <div class="form-grid">
              <div class="form-group full">
                <label class="form-label">Nama Toko / Usaha</label>
                <input id="st-name" class="form-control" value="${Utils.esc(st.storeName)}" />
              </div>
              <div class="form-group full">
                <label class="form-label">Tagline / Subjudul</label>
                <input id="st-tag" class="form-control" value="${Utils.esc(st.tagline)}" />
              </div>
              <div class="form-group full">
                <label class="form-label">Alamat Toko</label>
                <input id="st-addr" class="form-control" value="${Utils.esc(st.address)}" />
              </div>
              <div class="form-group">
                <label class="form-label">No. Telp / WhatsApp</label>
                <input id="st-phone" class="form-control" value="${Utils.esc(st.phone)}" />
              </div>
              <div class="form-group">
                <label class="form-label">Awalan No. Nota</label>
                <input id="st-prefix" class="form-control" value="${Utils.esc(st.invoicePrefix || 'INV')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Ukuran Kertas Thermal</label>
                <select id="st-paper" class="form-control">
                  <option value="58" ${st.paperSize === '58' ? 'selected' : ''}>58mm (Mini Printer Bluetooth)</option>
                  <option value="80" ${st.paperSize === '80' ? 'selected' : ''}>80mm (Printer Kasir Standar)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Pajak / PPN (%)</label>
                <input type="number" id="st-tax" class="form-control" value="${st.taxPercent || 0}" min="0" max="50" step="0.5" />
              </div>
              <div class="form-group">
                <label class="form-label">Status Pesanan Default Kasir</label>
                <select id="st-def-status" class="form-control">
                  <option value="Diambil" ${st.defaultOrderStatus === 'Diambil' ? 'selected' : ''}>Diambil (Cocok untuk Ritel)</option>
                  <option value="Antri" ${st.defaultOrderStatus === 'Antri' ? 'selected' : ''}>Antri (Cocok untuk Jasa/Laundry)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Kunci PIN saat Buka App</label>
                <select id="st-pin-req" class="form-control">
                  <option value="0" ${!st.requirePin ? 'selected' : ''}>Nonaktif (Langsung Masuk)</option>
                  <option value="1" ${st.requirePin ? 'selected' : ''}>Aktif (Wajib Masukkan PIN)</option>
                </select>
              </div>
              <div class="form-group full">
                <label class="form-label">Logo Toko (tampil di sidebar & struk)</label>
                <div class="flex items-center gap-2">
                  <input type="file" id="st-logo-file" accept="image/*" class="form-control" />
                  ${st.logo ? `<button class="btn btn-outline btn-sm" id="st-logo-clear">Hapus</button>` : ''}
                </div>
              </div>
              <div class="form-group full">
                <label class="form-label">Catatan Footer Struk</label>
                <textarea id="st-footer" class="form-control">${Utils.esc(st.footer || '')}</textarea>
              </div>
            </div>
            <button class="btn btn-primary mt-3" id="st-save-btn">${icon('check')} Simpan Pengaturan</button>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Mode Online & Sync Supabase</h3>
            </div>
            <div class="card-body">
              <div class="alert ${isOnlineMode ? 'alert-info' : 'alert-warning'} mb-3" style="font-size:12px;">
                <div>
                  <strong>Mode Saat Ini:</strong> ${isOnlineMode ? 'Online (Auto-Sync Supabase)' : 'Offline (Lokal Saja)'}<br>
                  <strong>Koneksi:</strong> ${navigator.onLine ? 'Terhubung Internet' : 'Tidak Ada Internet'}
                  &bull; <strong>Antrian Sync:</strong> ${syncQueueLen}
                </div>
              </div>
              <div class="form-group mb-2">
                <label class="form-label">Pilih Mode Penyimpanan</label>
                <select id="sync-mode-select" class="form-control" ${!isOwner ? 'disabled' : ''}>
                  <option value="0" ${!isOnlineMode ? 'selected' : ''}>Offline (Simpan Lokal Saja)</option>
                  <option value="1" ${isOnlineMode ? 'selected' : ''}>Online (Lokal + Auto-Sync Supabase)</option>
                </select>
              </div>
              <div class="form-group mb-2">
                <label class="form-label">Store ID (Unik per Toko / Cabang)</label>
                <input id="sync-store-id" class="form-control" value="${Utils.esc(syncCfg.storeId || '')}" placeholder="koperasi-madrasah-01" ${!isOwner ? 'disabled' : ''} />
              </div>
              <div class="form-group mb-2">
                <label class="form-label">Supabase Project URL</label>
                <input id="sync-url" class="form-control" value="${Utils.esc(syncCfg.url || '')}" placeholder="https://xxxx.supabase.co" ${!isOwner ? 'disabled' : ''} />
              </div>
              <div class="form-group mb-3">
                <label class="form-label">Publishable / Anon Key</label>
                <input id="sync-key" class="form-control" value="${Utils.esc(syncCfg.anonKey || '')}" placeholder="sb_publishable_..." ${!isOwner ? 'disabled' : ''} />
              </div>
              <div class="flex gap-2 flex-wrap">
                ${isOwner ? `<button class="btn btn-outline btn-sm" id="sync-save-btn">${icon('check')} Simpan Config Sync</button>` : ''}
                <button class="btn btn-primary btn-sm" id="sync-now-btn">${icon('refresh') || icon('upload')} Sync Sekarang</button>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Multi-User & Hak Akses</h3>
              ${isOwner ? `<button class="btn btn-primary btn-sm" id="usr-add-btn">${icon('plus')} Tambah</button>` : ''}
            </div>
            <div class="card-body">
              ${db.users.map((u) => `
                <div class="list-item">
                  <div>
                    <div class="fw-600">${Utils.esc(u.name)}</div>
                    <div class="muted" style="font-size:11.5px;">${u.role === 'owner' ? 'Owner / Admin' : 'Kasir'} &bull; PIN: ${'•'.repeat(4)}</div>
                  </div>
                  <div class="flex gap-1">
                    ${isOwner ? `<button class="btn btn-outline btn-sm" data-edit-usr="${u.id}">${icon('edit')}</button>` : ''}
                    ${isOwner && db.users.length > 1 ? `<button class="btn btn-ghost btn-sm text-danger" data-del-usr="${u.id}">${icon('trash')}</button>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="card">
            <div class="card-header"><h3 class="card-title">Backup, Restore & Data Offline</h3></div>
            <div class="card-body">
              <div class="alert alert-info mb-3">
                <div>
                  <strong>Status Penyimpanan:</strong> ${Store.isServerMode() ? 'Server Lokal (file JSON + localStorage)' : 'Offline Penuh (localStorage Browser)'}<br>
                  Simpan file backup JSON secara berkala ke Flashdisk atau Google Drive Anda.
                </div>
              </div>
              <div class="flex gap-2 flex-wrap">
                <button class="btn btn-primary" id="bk-export-btn">${icon('download')} Backup JSON</button>
                ${isOwner ? `
                  <label class="btn btn-outline" style="cursor:pointer;">
                    ${icon('upload')} Restore JSON
                    <input type="file" id="bk-import-file" accept=".json,application/json,text/plain,*/*" style="display:none;" />
                  </label>
                ` : ''}
              </div>
              ${isOwner ? `
                <hr style="border:none;border-top:1px dashed var(--border);margin:14px 0;" />
                <div class="muted mb-2" style="font-size:12px;">
                  Siap pakai untuk toko sungguhan? Kosongkan data contoh agar pembukuan dimulai dari nol.
                </div>
                <div class="flex gap-2 flex-wrap">
                  <button class="btn btn-danger" id="bk-empty-btn">${icon('trash')} Kosongkan Data (Mulai Awal)</button>
                  <button class="btn btn-outline" id="bk-reset-btn">Muat Ulang Data Contoh</button>
                </div>
              ` : ''}
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#st-save-btn').onclick = () => {
      Store.mutate((s) => {
        s.settings.storeName = document.getElementById('st-name').value.trim() || 'KasirKita';
        s.settings.tagline = document.getElementById('st-tag').value.trim();
        s.settings.address = document.getElementById('st-addr').value.trim();
        s.settings.phone = document.getElementById('st-phone').value.trim();
        s.settings.invoicePrefix = document.getElementById('st-prefix').value.trim().toUpperCase() || 'INV';
        s.settings.paperSize = document.getElementById('st-paper').value;
        s.settings.taxPercent = Math.max(0, Number(document.getElementById('st-tax').value) || 0);
        s.settings.defaultOrderStatus = document.getElementById('st-def-status').value;
        s.settings.requirePin = document.getElementById('st-pin-req').value === '1';
        s.settings.footer = document.getElementById('st-footer').value;
      });
      App.refreshChrome();
      Utils.toast('Pengaturan toko disimpan!', 'success');
    };

    const saveSyncBtn = container.querySelector('#sync-save-btn');
    if (saveSyncBtn) {
      saveSyncBtn.onclick = () => {
        const enabled = document.getElementById('sync-mode-select').value === '1';
        const storeId = normalizeStoreId(document.getElementById('sync-store-id').value);
        const url = document.getElementById('sync-url').value.trim().replace(/\/+$/, '');
        const anonKey = document.getElementById('sync-key').value.trim();

        if (!storeId) {
          return Utils.toast('Store ID wajib diisi.', 'warning');
        }

        const prevStoreId = normalizeStoreId(syncCfg.storeId || '');
        if (prevStoreId && prevStoreId !== storeId) {
          const ok = confirm(
            `Ganti Store ID ti "${prevStoreId}" ka "${storeId}"?\nPastikeun data lokal/antrean toko saméméhna teu paaduk.`
          );
          if (!ok) return;
        }

        if (window.KasirSync && typeof window.KasirSync.saveConfig === 'function') {
          window.KasirSync.saveConfig({ storeId, url, anonKey });
        }
        if (typeof Store.setOnlineMode === 'function') {
          Store.setOnlineMode(enabled, false);
        }
        Utils.toast(enabled ? 'Mode Online diaktifkan & config disimpan!' : 'Mode Offline disimpan!', 'success');

        if (enabled && typeof Store.syncWithCloud === 'function') {
          Store.syncWithCloud(true).then(() => {
            if (container.isConnected) render(container);
          });
        } else if (container.isConnected) {
          render(container);
        }
      };
    }

    const syncNowBtn = container.querySelector('#sync-now-btn');
    if (syncNowBtn) {
      syncNowBtn.onclick = async () => {
        if (!window.KasirSync || !window.KasirSync.isConfigured()) {
          return Utils.toast('Lengkapi URL, Key, dan Store ID Supabase dulu.', 'warning');
        }
        syncNowBtn.disabled = true;
        try {
          if (typeof Store.syncWithCloud === 'function') {
            await Store.syncWithCloud(true);
          }
        } finally {
          syncNowBtn.disabled = false;
          if (container.isConnected) render(container);
        }
      };
    }

    container.querySelector('#st-logo-file').onchange = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 500 * 1024) return Utils.toast('Ukuran logo maksimal 500KB', 'warning');
      const reader = new FileReader();
      reader.onload = () => {
        Store.mutate((s) => { s.settings.logo = reader.result; });
        App.refreshChrome();
        Utils.toast('Logo toko diperbarui!', 'success');
        if (container.isConnected) render(container);
      };
      reader.readAsDataURL(file);
    };

    const clrLogo = container.querySelector('#st-logo-clear');
    if (clrLogo) clrLogo.onclick = () => {
      Store.mutate((s) => { s.settings.logo = ''; });
      App.refreshChrome();
      if (container.isConnected) render(container);
    };

    const addUsrBtn = container.querySelector('#usr-add-btn');
    if (addUsrBtn) addUsrBtn.onclick = () => openUserModal(null);
    container.querySelectorAll('[data-edit-usr]').forEach((b) => { b.onclick = () => openUserModal(b.dataset.editUsr); });
    container.querySelectorAll('[data-del-usr]').forEach((b) => {
      b.onclick = () => {
        if (!isOwner) return;
        if (!confirm('Hapus pengguna ini?')) return;
        Store.mutate((s) => { s.users = s.users.filter((u) => u.id !== b.dataset.delUsr); });
        if (container.isConnected) render(container);
      };
    });

    container.querySelector('#bk-export-btn').onclick = async () => {
      try {
        const res = await Utils.downloadJSON(`backup-kasirkita-${Utils.todayISO()}.json`, Store.get());
        if (res && res.ok) {
          Utils.toast(
            Utils.isNativeApp()
              ? `Backup siap! Tersimpan di ${res.path}`
              : 'File backup JSON berhasil diunduh!',
            'success'
          );
        }
      } catch (err) {
        Utils.toast('Gagal menyimpan backup: ' + (err.message || err), 'error');
      }
    };

    const importInput = container.querySelector('#bk-import-file');
    if (importInput) {
      importInput.onchange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(reader.result);
            Store.replaceAll(parsed);
            App.refreshChrome();
            Utils.toast('Backup berhasil dipulihkan!', 'success');
            if (container.isConnected) render(container);
          } catch (err) {
            Utils.toast('File backup tidak valid!', 'error');
          }
        };
        reader.readAsText(file);
      };
    }

    const emptyBtn = container.querySelector('#bk-empty-btn');
    if (emptyBtn) emptyBtn.onclick = () => openEmptyResetModal(container);

    const resetBtn = container.querySelector('#bk-reset-btn');
    if (resetBtn) {
      resetBtn.onclick = () => {
        if (!confirm('Semua data saat ini akan diganti dengan data contoh awal. Lanjutkan?')) return;
        Store.resetDemo();
        if (window.Views.pos && window.Views.pos.clearCart) window.Views.pos.clearCart();
        App.refreshChrome();
        Utils.toast('Data contoh berhasil dimuat ulang', 'info');
        if (container.isConnected) render(container);
      };
    }
  }

  function openEmptyResetModal(container) {
    if (getCurrentRole(Store.get()) !== 'owner') {
      return Utils.toast('Hanya Owner / Admin yang dapat mengosongkan data.', 'warning');
    }
    App.openModal({
      title: 'Kosongkan Data untuk Penggunaan Awal',
      body: `
        <div class="alert alert-warning mb-3">
          <div>
            <strong>Perhatian:</strong> Data yang dipilih akan dihapus permanen dari browser dan database lokal. Disarankan unduh backup JSON terlebih dahulu.
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:9px;">
          <label class="flex items-center gap-2" style="cursor:pointer;">
            <input type="checkbox" id="rs-sales" checked />
            <span>Hapus semua <strong>Transaksi Penjualan, Piutang & Status Pesanan</strong></span>
          </label>
          <label class="flex items-center gap-2" style="cursor:pointer;">
            <input type="checkbox" id="rs-finance" checked />
            <span>Hapus semua <strong>Pembelian Stok, Utang, Pengeluaran & Kas Manual</strong></span>
          </label>
          <label class="flex items-center gap-2" style="cursor:pointer;">
            <input type="checkbox" id="rs-products" checked />
            <span>Hapus semua <strong>Produk, Jasa, Kategori, Bahan Baku & Mutasi Stok</strong></span>
          </label>
          <label class="flex items-center gap-2" style="cursor:pointer;">
            <input type="checkbox" id="rs-contacts" checked />
            <span>Hapus semua <strong>Pelanggan & Supplier</strong> <span class="muted">(kecuali Pelanggan Umum)</span></span>
          </label>
          <label class="flex items-center gap-2" style="cursor:pointer;">
            <input type="checkbox" id="rs-settings" />
            <span>Reset juga <strong>Profil Toko, Logo & Daftar Pengguna</strong> ke default</span>
          </label>
        </div>
        <div class="form-group mt-3">
          <label class="form-label">Ketik <code>HAPUS</code> untuk konfirmasi</label>
          <input id="rs-confirm-text" class="form-control" placeholder="HAPUS" autocomplete="off" />
        </div>
      `,
      footer: `
        <button class="btn btn-outline btn-sm" id="rs-backup-btn">${icon('download')} Backup Dulu</button>
        <button class="btn btn-outline" onclick="App.closeModal()">Batal</button>
        <button class="btn btn-danger" id="rs-execute-btn" disabled>${icon('trash')} Kosongkan Sekarang</button>
      `
    });

    const confirmInput = document.getElementById('rs-confirm-text');
    const execBtn = document.getElementById('rs-execute-btn');

    confirmInput.oninput = () => {
      execBtn.disabled = confirmInput.value.trim().toUpperCase() !== 'HAPUS';
    };

    document.getElementById('rs-backup-btn').onclick = async () => {
      try {
        const res = await Utils.downloadJSON(`backup-kasirkita-${Utils.todayISO()}.json`, Store.get());
        if (res && res.ok) {
          Utils.toast(
            Utils.isNativeApp()
              ? `Backup siap! Tersimpan di ${res.path}`
              : 'Backup JSON berhasil diunduh!',
            'success'
          );
        }
      } catch (err) {
        Utils.toast('Gagal menyimpan backup: ' + (err.message || err), 'error');
      }
    };

    execBtn.onclick = () => {
      const opts = {
        clearSales: document.getElementById('rs-sales').checked,
        clearFinance: document.getElementById('rs-finance').checked,
        clearProducts: document.getElementById('rs-products').checked,
        clearContacts: document.getElementById('rs-contacts').checked,
        resetSettings: document.getElementById('rs-settings').checked
      };
      if (!opts.clearSales && !opts.clearFinance && !opts.clearProducts && !opts.clearContacts && !opts.resetSettings) {
        return Utils.toast('Pilih minimal satu jenis data yang ingin dikosongkan.', 'warning');
      }
      Store.resetEmpty(opts);
      if (window.Views.pos && window.Views.pos.clearCart) window.Views.pos.clearCart();
      App.closeModal();
      App.refreshChrome();
      Utils.toast('Data berhasil dikosongkan! Aplikasi siap digunakan dari awal.', 'success');
      if (container.isConnected) render(container);
    };
  }

  window.Views = window.Views || {};
  window.Views.settings = { render };
})();