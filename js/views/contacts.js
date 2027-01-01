(function () {
  let tab = 'customers'; // customers | suppliers
  let search = '';

  function openContactModal(kind, id) {
    const db = Store.get();
    const list = kind === 'customers' ? db.customers : db.suppliers;
    const existing = id ? list.find((x) => x.id === id) : null;
    const item = existing || { name: '', phone: '', address: '', note: '' };
    const label = kind === 'customers' ? 'Pelanggan' : 'Supplier';

    App.openModal({
      title: existing ? `Edit ${label}` : `Tambah ${label}`,
      size: 'sm',
      body: `
        <div class="form-group mb-2">
          <label class="form-label">Nama ${label} *</label>
          <input id="ct-name" class="form-control" value="${Utils.esc(item.name)}" />
        </div>
        <div class="form-group mb-2">
          <label class="form-label">No. HP / WhatsApp</label>
          <input id="ct-phone" class="form-control" value="${Utils.esc(item.phone)}" placeholder="08xxxxxxxxxx" />
        </div>
        <div class="form-group mb-2">
          <label class="form-label">Alamat</label>
          <input id="ct-addr" class="form-control" value="${Utils.esc(item.address)}" />
        </div>
        <div class="form-group">
          <label class="form-label">Catatan</label>
          <input id="ct-note" class="form-control" value="${Utils.esc(item.note)}" />
        </div>
      `,
      footer: `
        <button class="btn btn-outline" onclick="App.closeModal()">Batal</button>
        <button class="btn btn-primary" id="ct-save">Simpan</button>
      `
    });

    document.getElementById('ct-save').onclick = () => {
      const name = document.getElementById('ct-name').value.trim();
      if (!name) return Utils.toast('Nama wajib diisi', 'warning');
      const data = {
        id: existing ? existing.id : Utils.uid(kind === 'customers' ? 'c' : 's'),
        name,
        phone: document.getElementById('ct-phone').value.trim(),
        address: document.getElementById('ct-addr').value.trim(),
        note: document.getElementById('ct-note').value.trim()
      };
      Store.mutate((s) => {
        const arr = s[kind];
        if (existing) {
          const i = arr.findIndex((x) => x.id === existing.id);
          if (i >= 0) arr[i] = data;
        } else {
          arr.push(data);
        }
      });
      App.closeModal();
      Utils.toast(`${label} disimpan!`, 'success');
      render(document.getElementById('view-container'));
    };
  }

  function render(container) {
    const db = Store.get();
    const q = search.toLowerCase().trim();

    let rowsHTML = '';
    if (tab === 'customers') {
      const list = db.customers.filter((c) => !q || (`${c.name} ${c.phone} ${c.address}`).toLowerCase().includes(q));
      rowsHTML = `
        <table class="table">
          <thead>
            <tr>
              <th>Nama Pelanggan</th>
              <th>WhatsApp / HP</th>
              <th>Total Belanja</th>
              <th>Piutang</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${list.map((c) => {
              const tx = db.sales.filter((s) => s.customerId === c.id);
              const totalSpent = tx.reduce((s, x) => s + Number(x.total || 0), 0);
              const debt = tx.reduce((s, x) => s + Number(x.remainingAmount || 0), 0);
              const wa = Utils.normalizePhoneWA(c.phone);
              return `
                <tr>
                  <td>
                    <div class="fw-600">${Utils.esc(c.name)}</div>
                    <div class="muted" style="font-size:11.5px;">${Utils.esc(c.address || c.note || '-')}</div>
                  </td>
                  <td>${Utils.esc(c.phone || '-')}</td>
                  <td>
                    <div class="fw-600">${Utils.rupiah(totalSpent)}</div>
                    <div class="muted" style="font-size:11px;">${tx.length} transaksi</div>
                  </td>
                  <td>${debt > 0 ? `<span class="badge badge-belum">${Utils.rupiah(debt)}</span>` : '<span class="muted">Lunas</span>'}</td>
                  <td class="text-right" style="white-space:nowrap;">
                    ${wa ? `<a class="btn btn-whatsapp btn-sm" target="_blank" href="https://wa.me/${wa}">${icon('whatsapp')}</a>` : ''}
                    <button class="btn btn-outline btn-sm" data-edit-ct="${c.id}">${icon('edit')}</button>
                    ${c.id !== 'c_umum' ? `<button class="btn btn-ghost btn-sm text-danger" data-del-ct="${c.id}">${icon('trash')}</button>` : ''}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;
    } else {
      const list = db.suppliers.filter((s) => !q || (`${s.name} ${s.phone} ${s.address}`).toLowerCase().includes(q));
      rowsHTML = `
        <table class="table">
          <thead>
            <tr>
              <th>Nama Supplier</th>
              <th>WhatsApp / HP</th>
              <th>Total Pembelian</th>
              <th>Sisa Utang</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${list.length === 0
              ? `<tr><td colspan="5" class="text-center muted" style="padding:24px;">Belum ada supplier.</td></tr>`
              : list.map((sup) => {
                const purs = db.purchases.filter((p) => p.supplierId === sup.id);
                const totalPur = purs.reduce((s, x) => s + Number(x.total || 0), 0);
                const debt = purs.reduce((s, x) => s + Number(x.remainingAmount || 0), 0);
                const wa = Utils.normalizePhoneWA(sup.phone);
                return `
                  <tr>
                    <td>
                      <div class="fw-600">${Utils.esc(sup.name)}</div>
                      <div class="muted" style="font-size:11.5px;">${Utils.esc(sup.address || sup.note || '-')}</div>
                    </td>
                    <td>${Utils.esc(sup.phone || '-')}</td>
                    <td><div class="fw-600">${Utils.rupiah(totalPur)}</div><div class="muted" style="font-size:11px;">${purs.length} nota</div></td>
                    <td>${debt > 0 ? `<span class="badge badge-belum">${Utils.rupiah(debt)}</span>` : '<span class="muted">Lunas</span>'}</td>
                    <td class="text-right" style="white-space:nowrap;">
                      ${wa ? `<a class="btn btn-whatsapp btn-sm" target="_blank" href="https://wa.me/${wa}">${icon('whatsapp')}</a>` : ''}
                      <button class="btn btn-outline btn-sm" data-edit-ct="${sup.id}">${icon('edit')}</button>
                      <button class="btn btn-ghost btn-sm text-danger" data-del-ct="${sup.id}">${icon('trash')}</button>
                    </td>
                  </tr>
                `;
              }).join('')}
          </tbody>
        </table>
      `;
    }

    container.innerHTML = `
      <div class="toolbar">
        <div class="tabs">
          <button class="tab-btn ${tab === 'customers' ? 'active' : ''}" data-ctab="customers">Pelanggan (${db.customers.length})</button>
          <button class="tab-btn ${tab === 'suppliers' ? 'active' : ''}" data-ctab="suppliers">Supplier (${db.suppliers.length})</button>
        </div>
        <button class="btn btn-primary btn-sm" id="ct-add-btn">${icon('plus')} Tambah ${tab === 'customers' ? 'Pelanggan' : 'Supplier'}</button>
      </div>
      <div class="card">
        <div class="card-header">
          <div class="search-box" style="max-width:340px;">
            ${icon('search')}
            <input id="ct-search" class="form-control" placeholder="Cari nama atau nomor HP..." value="${Utils.esc(search)}" />
          </div>
        </div>
        <div class="table-wrap">${rowsHTML}</div>
      </div>
    `;

    container.querySelectorAll('[data-ctab]').forEach((b) => { b.onclick = () => { tab = b.dataset.ctab; render(container); }; });
    container.querySelector('#ct-add-btn').onclick = () => openContactModal(tab, null);
    const se = container.querySelector('#ct-search');
    se.oninput = () => {
      search = se.value;
      const pos = se.selectionStart;
      render(container);
      const n = container.querySelector('#ct-search');
      if (n) { n.focus(); n.setSelectionRange(pos, pos); }
    };
    container.querySelectorAll('[data-edit-ct]').forEach((b) => { b.onclick = () => openContactModal(tab, b.dataset.editCt); });
    container.querySelectorAll('[data-del-ct]').forEach((b) => {
      b.onclick = () => {
        if (!confirm('Hapus data ini?')) return;
        Store.mutate((s) => { s[tab] = s[tab].filter((x) => x.id !== b.dataset.delCt); });
        render(container);
      };
    });
  }

  window.Views = window.Views || {};
  window.Views.contacts = { render };
})();
