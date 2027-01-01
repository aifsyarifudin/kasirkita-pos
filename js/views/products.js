(function () {
  let tab = 'produk'; // produk | bahan | mutasi
  let search = '';

  function openProductModal(prodId) {
    const db = Store.get();
    const existing = prodId ? db.products.find((p) => p.id === prodId) : null;
    const p = existing || {
      name: '', sku: '', categoryId: db.categories[0]?.id || '', type: 'barang',
      emoji: '📦', cost: 0, price: 0, stock: 0, minStock: 5, unit: 'pcs'
    };

    App.openModal({
      title: existing ? 'Edit Produk / Jasa' : 'Tambah Produk / Jasa',
      body: `
        <div class="form-grid">
          <div class="form-group full">
            <label class="form-label">Nama Produk / Jasa *</label>
            <input id="pr-name" class="form-control" value="${Utils.esc(p.name)}" placeholder="Contoh: Kopi Susu / Cuci Setrika" />
          </div>
          <div class="form-group">
            <label class="form-label">Jenis Item</label>
            <select id="pr-type" class="form-control">
              <option value="barang" ${p.type === 'barang' ? 'selected' : ''}>Barang (Ada Stok)</option>
              <option value="jasa" ${p.type === 'jasa' ? 'selected' : ''}>Jasa / Pesanan (Tanpa Stok)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Kategori</label>
            <select id="pr-cat" class="form-control">
              ${db.categories.map((c) => `<option value="${c.id}" ${c.id === p.categoryId ? 'selected' : ''}>${Utils.esc(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Kode / SKU</label>
            <input id="pr-sku" class="form-control" value="${Utils.esc(p.sku)}" placeholder="Contoh: BRG01" />
          </div>
          <div class="form-group">
            <label class="form-label">Ikon Emoji & Satuan</label>
            <div class="flex gap-1">
              <input id="pr-emoji" class="form-control" style="width:62px;text-align:center;" value="${Utils.esc(p.emoji || '📦')}" />
              <input id="pr-unit" class="form-control" value="${Utils.esc(p.unit || 'pcs')}" placeholder="pcs/kg/cup" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Harga Modal / HPP (Rp)</label>
            <input type="number" id="pr-cost" class="form-control" value="${p.cost}" min="0" />
          </div>
          <div class="form-group">
            <label class="form-label">Harga Jual (Rp) *</label>
            <input type="number" id="pr-price" class="form-control" value="${p.price}" min="0" />
          </div>
          <div class="form-group" id="pr-stock-wrap">
            <label class="form-label">Stok Saat Ini</label>
            <input type="number" id="pr-stock" class="form-control" value="${p.stock}" min="0" />
          </div>
          <div class="form-group" id="pr-min-wrap">
            <label class="form-label">Batas Stok Minimum</label>
            <input type="number" id="pr-min" class="form-control" value="${p.minStock}" min="0" />
          </div>
        </div>
      `,
      footer: `
        <button class="btn btn-outline" onclick="App.closeModal()">Batal</button>
        <button class="btn btn-primary" id="pr-save">${icon('check')} Simpan</button>
      `
    });

    const toggleStock = () => {
      const isJasa = document.getElementById('pr-type').value === 'jasa';
      document.getElementById('pr-stock-wrap').style.display = isJasa ? 'none' : '';
      document.getElementById('pr-min-wrap').style.display = isJasa ? 'none' : '';
    };
    document.getElementById('pr-type').onchange = toggleStock;
    toggleStock();

    document.getElementById('pr-save').onclick = () => {
      const name = document.getElementById('pr-name').value.trim();
      const price = Number(document.getElementById('pr-price').value) || 0;
      if (!name) return Utils.toast('Nama produk wajib diisi', 'warning');
      const data = {
        id: existing ? existing.id : Utils.uid('p'),
        name,
        type: document.getElementById('pr-type').value,
        categoryId: document.getElementById('pr-cat').value,
        sku: document.getElementById('pr-sku').value.trim().toUpperCase(),
        emoji: document.getElementById('pr-emoji').value.trim() || '📦',
        unit: document.getElementById('pr-unit').value.trim() || 'pcs',
        cost: Number(document.getElementById('pr-cost').value) || 0,
        price,
        stock: Number(document.getElementById('pr-stock').value) || 0,
        minStock: Number(document.getElementById('pr-min').value) || 0,
        active: true
      };
      Store.mutate((s) => {
        if (existing) {
          const i = s.products.findIndex((x) => x.id === existing.id);
          if (i >= 0) s.products[i] = data;
        } else {
          s.products.unshift(data);
        }
      });
      App.closeModal();
      Utils.toast(existing ? 'Produk diperbarui' : 'Produk ditambahkan', 'success');
      render(document.getElementById('view-container'));
    };
  }

  function openMaterialModal(matId) {
    const db = Store.get();
    const existing = matId ? db.materials.find((m) => m.id === matId) : null;
    const m = existing || { name: '', stock: 0, minStock: 1, unit: 'kg', costPerUnit: 0, note: '' };
    App.openModal({
      title: existing ? 'Edit Bahan Baku' : 'Tambah Bahan Baku',
      size: 'sm',
      body: `
        <div class="form-group mb-2">
          <label class="form-label">Nama Bahan Baku *</label>
          <input id="mat-name" class="form-control" value="${Utils.esc(m.name)}" />
        </div>
        <div class="form-grid mb-2">
          <div class="form-group">
            <label class="form-label">Stok</label>
            <input type="number" step="0.1" id="mat-stock" class="form-control" value="${m.stock}" />
          </div>
          <div class="form-group">
            <label class="form-label">Satuan</label>
            <input id="mat-unit" class="form-control" value="${Utils.esc(m.unit)}" />
          </div>
          <div class="form-group">
            <label class="form-label">Stok Minimum</label>
            <input type="number" step="0.1" id="mat-min" class="form-control" value="${m.minStock}" />
          </div>
          <div class="form-group">
            <label class="form-label">Harga / Satuan</label>
            <input type="number" id="mat-cost" class="form-control" value="${m.costPerUnit}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Catatan</label>
          <input id="mat-note" class="form-control" value="${Utils.esc(m.note)}" />
        </div>
      `,
      footer: `
        <button class="btn btn-outline" onclick="App.closeModal()">Batal</button>
        <button class="btn btn-primary" id="mat-save">Simpan</button>
      `
    });
    document.getElementById('mat-save').onclick = () => {
      const name = document.getElementById('mat-name').value.trim();
      if (!name) return Utils.toast('Nama bahan wajib diisi', 'warning');
      const data = {
        id: existing ? existing.id : Utils.uid('mat'),
        name,
        stock: Number(document.getElementById('mat-stock').value) || 0,
        minStock: Number(document.getElementById('mat-min').value) || 0,
        unit: document.getElementById('mat-unit').value.trim() || 'pcs',
        costPerUnit: Number(document.getElementById('mat-cost').value) || 0,
        note: document.getElementById('mat-note').value.trim()
      };
      Store.mutate((s) => {
        if (existing) {
          const i = s.materials.findIndex((x) => x.id === existing.id);
          if (i >= 0) s.materials[i] = data;
        } else {
          s.materials.unshift(data);
        }
      });
      App.closeModal();
      Utils.toast('Bahan baku disimpan', 'success');
      render(document.getElementById('view-container'));
    };
  }

  function openOpnameModal(targetType, targetId) {
    const db = Store.get();
    const list = targetType === 'bahan' ? db.materials : db.products;
    const item = list.find((x) => x.id === targetId);
    if (!item) return;

    App.openModal({
      title: `Stok Opname / Penyesuaian`,
      size: 'sm',
      body: `
        <p class="mb-2"><strong>${Utils.esc(item.name)}</strong><br><span class="muted">Stok saat ini: ${item.stock} ${Utils.esc(item.unit)}</span></p>
        <div class="form-group mb-2">
          <label class="form-label">Jenis Penyesuaian</label>
          <select id="op-mode" class="form-control">
            <option value="add">Tambah Stok (+)</option>
            <option value="sub">Kurangi / Rusak (-)</option>
            <option value="set">Atur Stok Fisik (Hasil Opname)</option>
          </select>
        </div>
        <div class="form-group mb-2">
          <label class="form-label">Jumlah (${Utils.esc(item.unit)})</label>
          <input type="number" step="0.1" id="op-qty" class="form-control" value="1" min="0" />
        </div>
        <div class="form-group">
          <label class="form-label">Keterangan</label>
          <input id="op-note" class="form-control" placeholder="Contoh: Restock / Opname bulanan" />
        </div>
      `,
      footer: `
        <button class="btn btn-outline" onclick="App.closeModal()">Batal</button>
        <button class="btn btn-primary" id="op-save">Simpan</button>
      `
    });
    document.getElementById('op-save').onclick = () => {
      const mode = document.getElementById('op-mode').value;
      const qty = Number(document.getElementById('op-qty').value) || 0;
      const note = document.getElementById('op-note').value.trim() || 'Stok opname';
      let delta = qty;
      if (mode === 'sub') delta = -qty;
      if (mode === 'set') delta = qty - Number(item.stock || 0);
      Store.adjustStock(targetType, targetId, delta, note);
      App.closeModal();
      Utils.toast('Stok berhasil disesuaikan!', 'success');
      render(document.getElementById('view-container'));
    };
  }

  function openCategoryModal() {
    const renderCats = () => {
      const db = Store.get();
      document.getElementById('modal-body').innerHTML = `
        <div class="flex gap-2 mb-3">
          <input id="new-cat-name" class="form-control" placeholder="Nama kategori baru..." />
          <button class="btn btn-primary" id="add-cat-btn">Tambah</button>
        </div>
        ${db.categories.map((c) => `
          <div class="list-item">
            <span class="fw-600">${Utils.esc(c.name)}</span>
            <button class="btn btn-ghost btn-sm text-danger" data-del-cat="${c.id}">${icon('trash')}</button>
          </div>
        `).join('')}
      `;
      document.getElementById('add-cat-btn').onclick = () => {
        const name = document.getElementById('new-cat-name').value.trim();
        if (!name) return;
        Store.mutate((s) => s.categories.push({ id: Utils.uid('cat'), name }));
        renderCats();
        render(document.getElementById('view-container'));
      };
      document.querySelectorAll('[data-del-cat]').forEach((b) => {
        b.onclick = () => {
          Store.mutate((s) => { s.categories = s.categories.filter((c) => c.id !== b.dataset.delCat); });
          renderCats();
          render(document.getElementById('view-container'));
        };
      });
    };
    App.openModal({
      title: 'Kelola Kategori',
      size: 'sm',
      body: '',
      footer: `<button class="btn btn-outline" onclick="App.closeModal()">Selesai</button>`
    });
    renderCats();
  }

  function render(container) {
    const db = Store.get();
    const catMap = Object.fromEntries(db.categories.map((c) => [c.id, c.name]));
    const q = search.toLowerCase().trim();

    let bodyHTML = '';
    if (tab === 'produk') {
      const list = db.products.filter((p) => !q || (`${p.name} ${p.sku}`).toLowerCase().includes(q));
      bodyHTML = `
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Produk / Jasa</th>
                <th>Kategori</th>
                <th>Modal</th>
                <th>Harga Jual</th>
                <th>Margin</th>
                <th>Stok</th>
                <th class="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${list.map((p) => {
                const margin = Number(p.price) - Number(p.cost);
                const low = p.type !== 'jasa' && Number(p.stock) <= Number(p.minStock || 0);
                return `
                  <tr>
                    <td>
                      <div class="flex items-center gap-2">
                        <span style="font-size:20px;">${p.emoji || '📦'}</span>
                        <div>
                          <div class="fw-600">${Utils.esc(p.name)}</div>
                          <div class="muted" style="font-size:11.5px;">${Utils.esc(p.sku || '-')} &bull; <span class="badge ${p.type === 'jasa' ? 'badge-jasa' : 'badge-barang'}">${p.type === 'jasa' ? 'Jasa' : 'Barang'}</span></div>
                        </div>
                      </div>
                    </td>
                    <td>${Utils.esc(catMap[p.categoryId] || '-')}</td>
                    <td>${Utils.rupiah(p.cost)}</td>
                    <td class="fw-700">${Utils.rupiah(p.price)}</td>
                    <td class="text-success fw-600">${Utils.rupiah(margin)}</td>
                    <td>
                      ${p.type === 'jasa'
                        ? '<span class="muted">Tanpa stok</span>'
                        : `<span class="badge ${low ? 'badge-belum' : 'badge-lunas'}">${p.stock} ${Utils.esc(p.unit)}</span>`}
                    </td>
                    <td class="text-right" style="white-space:nowrap;">
                      ${p.type !== 'jasa' ? `<button class="btn btn-soft btn-sm" data-op-prod="${p.id}">Opname</button>` : ''}
                      <button class="btn btn-outline btn-sm" data-edit-prod="${p.id}">${icon('edit')}</button>
                      <button class="btn btn-ghost btn-sm text-danger" data-del-prod="${p.id}">${icon('trash')}</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (tab === 'bahan') {
      const list = db.materials.filter((m) => !q || m.name.toLowerCase().includes(q));
      bodyHTML = `
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Bahan Baku</th>
                <th>Stok</th>
                <th>Minimum</th>
                <th>Harga / Satuan</th>
                <th>Nilai Stok</th>
                <th class="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${list.map((m) => {
                const low = Number(m.stock) <= Number(m.minStock || 0);
                return `
                  <tr>
                    <td>
                      <div class="fw-600">${Utils.esc(m.name)}</div>
                      <div class="muted" style="font-size:11.5px;">${Utils.esc(m.note || '')}</div>
                    </td>
                    <td><span class="badge ${low ? 'badge-belum' : 'badge-lunas'}">${m.stock} ${Utils.esc(m.unit)}</span></td>
                    <td>${m.minStock} ${Utils.esc(m.unit)}</td>
                    <td>${Utils.rupiah(m.costPerUnit)}</td>
                    <td class="fw-600">${Utils.rupiah(m.stock * m.costPerUnit)}</td>
                    <td class="text-right" style="white-space:nowrap;">
                      <button class="btn btn-soft btn-sm" data-op-mat="${m.id}">Opname</button>
                      <button class="btn btn-outline btn-sm" data-edit-mat="${m.id}">${icon('edit')}</button>
                      <button class="btn btn-ghost btn-sm text-danger" data-del-mat="${m.id}">${icon('trash')}</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else {
      bodyHTML = `
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Jenis</th>
                <th>Item</th>
                <th>Perubahan</th>
                <th>Stok Akhir</th>
                <th>Keterangan</th>
              </tr>
            </thead>
            <tbody>
              ${db.stockLogs.slice(0, 60).map((l) => `
                <tr>
                  <td style="font-size:12px;">${Utils.formatDate(l.date, true)}</td>
                  <td><span class="badge ${l.targetType === 'bahan' ? 'badge-bahan' : 'badge-barang'}">${l.targetType === 'bahan' ? 'Bahan' : 'Produk'}</span></td>
                  <td class="fw-600">${Utils.esc(l.targetName)}</td>
                  <td class="fw-700 ${l.change >= 0 ? 'text-success' : 'text-danger'}">${l.change >= 0 ? `+${l.change}` : l.change}</td>
                  <td>${l.after}</td>
                  <td class="muted">${Utils.esc(l.note)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="toolbar">
        <div class="tabs">
          <button class="tab-btn ${tab === 'produk' ? 'active' : ''}" data-tab="produk">Produk & Jasa (${db.products.length})</button>
          <button class="tab-btn ${tab === 'bahan' ? 'active' : ''}" data-tab="bahan">Bahan Baku (${db.materials.length})</button>
          <button class="tab-btn ${tab === 'mutasi' ? 'active' : ''}" data-tab="mutasi">Riwayat Mutasi</button>
        </div>
        <div class="toolbar-group">
          ${tab === 'produk' ? `<button class="btn btn-outline btn-sm" id="cat-btn">Kategori</button>` : ''}
          ${tab === 'produk' ? `<button class="btn btn-primary btn-sm" id="add-prod-btn">${icon('plus')} Tambah Produk</button>` : ''}
          ${tab === 'bahan' ? `<button class="btn btn-primary btn-sm" id="add-mat-btn">${icon('plus')} Tambah Bahan</button>` : ''}
        </div>
      </div>

      <div class="card">
        ${tab !== 'mutasi' ? `
          <div class="card-header">
            <div class="search-box" style="max-width:340px;">
              ${icon('search')}
              <input id="prod-search" class="form-control" placeholder="Cari..." value="${Utils.esc(search)}" />
            </div>
          </div>
        ` : ''}
        ${bodyHTML}
      </div>
    `;

    container.querySelectorAll('[data-tab]').forEach((b) => {
      b.onclick = () => { tab = b.dataset.tab; render(container); };
    });
    const se = container.querySelector('#prod-search');
    if (se) {
      se.oninput = () => {
        search = se.value;
        const pos = se.selectionStart;
        render(container);
        const n = container.querySelector('#prod-search');
        if (n) { n.focus(); n.setSelectionRange(pos, pos); }
      };
    }
    const catBtn = container.querySelector('#cat-btn');
    if (catBtn) catBtn.onclick = openCategoryModal;
    const addProd = container.querySelector('#add-prod-btn');
    if (addProd) addProd.onclick = () => openProductModal(null);
    const addMat = container.querySelector('#add-mat-btn');
    if (addMat) addMat.onclick = () => openMaterialModal(null);

    container.querySelectorAll('[data-edit-prod]').forEach((b) => { b.onclick = () => openProductModal(b.dataset.editProd); });
    container.querySelectorAll('[data-op-prod]').forEach((b) => { b.onclick = () => openOpnameModal('produk', b.dataset.opProd); });
    container.querySelectorAll('[data-del-prod]').forEach((b) => {
      b.onclick = () => {
        if (!confirm('Hapus produk ini?')) return;
        Store.mutate((s) => { s.products = s.products.filter((p) => p.id !== b.dataset.delProd); });
        Utils.toast('Produk dihapus', 'info');
        render(container);
      };
    });

    container.querySelectorAll('[data-edit-mat]').forEach((b) => { b.onclick = () => openMaterialModal(b.dataset.editMat); });
    container.querySelectorAll('[data-op-mat]').forEach((b) => { b.onclick = () => openOpnameModal('bahan', b.dataset.opMat); });
    container.querySelectorAll('[data-del-mat]').forEach((b) => {
      b.onclick = () => {
        if (!confirm('Hapus bahan baku ini?')) return;
        Store.mutate((s) => { s.materials = s.materials.filter((m) => m.id !== b.dataset.delMat); });
        Utils.toast('Bahan dihapus', 'info');
        render(container);
      };
    });
  }

  window.Views = window.Views || {};
  window.Views.products = { render };
})();
