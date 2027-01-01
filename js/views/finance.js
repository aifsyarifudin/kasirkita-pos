(function () {
  let tab = 'aruskas'; // aruskas | pengeluaran | pembelian | piutang | utang

  function openExpenseModal() {
    App.openModal({
      title: 'Catat Pengeluaran Operasional',
      size: 'sm',
      body: `
        <div class="form-group mb-2">
          <label class="form-label">Tanggal</label>
          <input type="date" id="ex-date" class="form-control" value="${Utils.todayISO()}" />
        </div>
        <div class="form-group mb-2">
          <label class="form-label">Kategori Pengeluaran</label>
          <select id="ex-cat" class="form-control">
            <option>Operasional</option>
            <option>Listrik & Air</option>
            <option>Gaji Karyawan</option>
            <option>Sewa Tempat</option>
            <option>Kemasan & Plastik</option>
            <option>Transport & Bensin</option>
            <option>Lain-lain</option>
          </select>
        </div>
        <div class="form-group mb-2">
          <label class="form-label">Nominal (Rp) *</label>
          <input type="number" id="ex-amt" class="form-control" min="1" placeholder="50000" />
        </div>
        <div class="form-group mb-2">
          <label class="form-label">Metode Bayar</label>
          <select id="ex-method" class="form-control">
            <option>Tunai</option>
            <option>Transfer</option>
            <option>E-Wallet</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Keterangan</label>
          <input id="ex-note" class="form-control" placeholder="Contoh: Beli token listrik" />
        </div>
      `,
      footer: `
        <button class="btn btn-outline" onclick="App.closeModal()">Batal</button>
        <button class="btn btn-primary" id="ex-save">Simpan</button>
      `
    });
    document.getElementById('ex-save').onclick = () => {
      const amount = Number(document.getElementById('ex-amt').value) || 0;
      if (amount <= 0) return Utils.toast('Nominal harus lebih dari 0', 'warning');
      const d = document.getElementById('ex-date').value || Utils.todayISO();
      Store.mutate((db) => {
        db.expenses.unshift({
          id: Utils.uid('exp'),
          date: `${d}T${new Date().toTimeString().slice(0, 8)}`,
          category: document.getElementById('ex-cat').value,
          amount,
          method: document.getElementById('ex-method').value,
          note: document.getElementById('ex-note').value.trim()
        });
      });
      App.closeModal();
      Utils.toast('Pengeluaran tercatat!', 'success');
      render(document.getElementById('view-container'));
    };
  }

  function openManualCashModal() {
    App.openModal({
      title: 'Tambah / Tarik Kas Manual',
      size: 'sm',
      body: `
        <div class="form-group mb-2">
          <label class="form-label">Jenis Arus Kas</label>
          <select id="cm-type" class="form-control">
            <option value="in">Kas Masuk (Tambah Modal)</option>
            <option value="out">Kas Keluar (Tarik Prive / Setor Bank)</option>
          </select>
        </div>
        <div class="form-group mb-2">
          <label class="form-label">Nominal (Rp) *</label>
          <input type="number" id="cm-amt" class="form-control" min="1" />
        </div>
        <div class="form-group">
          <label class="form-label">Keterangan</label>
          <input id="cm-note" class="form-control" placeholder="Contoh: Tambah uang kembalian di laci" />
        </div>
      `,
      footer: `
        <button class="btn btn-outline" onclick="App.closeModal()">Batal</button>
        <button class="btn btn-primary" id="cm-save">Simpan</button>
      `
    });
    document.getElementById('cm-save').onclick = () => {
      const amount = Number(document.getElementById('cm-amt').value) || 0;
      if (amount <= 0) return Utils.toast('Nominal harus lebih dari 0', 'warning');
      const type = document.getElementById('cm-type').value;
      Store.mutate((db) => {
        db.cashManual.unshift({
          id: Utils.uid('cm'),
          date: new Date().toISOString(),
          type,
          category: type === 'in' ? 'Tambah Modal' : 'Tarik Kas',
          amount,
          note: document.getElementById('cm-note').value.trim()
        });
      });
      App.closeModal();
      Utils.toast('Arus kas manual dicatat!', 'success');
      render(document.getElementById('view-container'));
    };
  }

  function openPurchaseModal() {
    const db = Store.get();
    App.openModal({
      title: 'Catat Pembelian Stok / Supplier',
      body: `
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Tanggal</label>
            <input type="date" id="pu-date" class="form-control" value="${Utils.todayISO()}" />
          </div>
          <div class="form-group">
            <label class="form-label">Supplier</label>
            <select id="pu-sup" class="form-control">
              <option value="">Supplier Umum</option>
              ${db.suppliers.map((s) => `<option value="${s.id}">${Utils.esc(s.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group full">
            <label class="form-label">Ringkasan Barang yang Dibeli *</label>
            <input id="pu-summary" class="form-control" placeholder="Contoh: Minyak goreng 12 pouch / Biji kopi 2kg" />
          </div>
          <div class="form-group">
            <label class="form-label">Auto-Tambah Stok Produk (Opsional)</label>
            <select id="pu-prod" class="form-control">
              <option value="">-- Tidak tambah otomatis --</option>
              ${db.products.filter((p) => p.type !== 'jasa').map((p) => `<option value="${p.id}">${Utils.esc(p.name)} (Stok: ${p.stock})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Jumlah Tambah Stok</label>
            <input type="number" id="pu-qty" class="form-control" value="0" min="0" />
          </div>
          <div class="form-group">
            <label class="form-label">Total Harga Beli (Rp) *</label>
            <input type="number" id="pu-total" class="form-control" min="1" placeholder="200000" />
          </div>
          <div class="form-group">
            <label class="form-label">Sudah Dibayar / DP (Rp)</label>
            <input type="number" id="pu-paid" class="form-control" min="0" placeholder="Kosong = Lunas sesuai total" />
          </div>
          <div class="form-group">
            <label class="form-label">Metode Pembayaran</label>
            <select id="pu-method" class="form-control">
              <option>Tunai</option>
              <option>Transfer</option>
              <option>Tempo</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Jatuh Tempo (jika utang)</label>
            <input type="date" id="pu-due" class="form-control" />
          </div>
          <div class="form-group full">
            <label class="form-label">Catatan</label>
            <input id="pu-note" class="form-control" placeholder="Nomor nota supplier, dll." />
          </div>
        </div>
      `,
      footer: `
        <button class="btn btn-outline" onclick="App.closeModal()">Batal</button>
        <button class="btn btn-primary" id="pu-save">Simpan Pembelian</button>
      `
    });
    document.getElementById('pu-save').onclick = () => {
      const total = Number(document.getElementById('pu-total').value) || 0;
      const summary = document.getElementById('pu-summary').value.trim();
      if (!summary || total <= 0) return Utils.toast('Lengkapi ringkasan dan total pembelian', 'warning');
      const supId = document.getElementById('pu-sup').value;
      const sup = db.suppliers.find((s) => s.id === supId);
      const paidRaw = document.getElementById('pu-paid').value;
      const method = document.getElementById('pu-method').value;
      const paidAmount = paidRaw === '' ? (method === 'Tempo' ? 0 : total) : Number(paidRaw);
      Store.addPurchase({
        date: document.getElementById('pu-date').value,
        supplierId: supId,
        supplierName: sup ? sup.name : 'Supplier Umum',
        itemSummary: summary,
        productId: document.getElementById('pu-prod').value,
        qty: Number(document.getElementById('pu-qty').value) || 0,
        total,
        paidAmount,
        paymentMethod: method,
        dueDate: document.getElementById('pu-due').value,
        note: document.getElementById('pu-note').value.trim()
      });
      App.closeModal();
      Utils.toast('Pembelian stok tercatat!', 'success');
      render(document.getElementById('view-container'));
    };
  }

  function openPaySupplierModal(purId) {
    const db = Store.get();
    const pur = db.purchases.find((p) => p.id === purId);
    if (!pur) return;
    App.openModal({
      title: 'Bayar Utang Supplier',
      size: 'sm',
      body: `
        <div class="alert alert-warning mb-2">
          <div><strong>${Utils.esc(pur.supplierName)}</strong> (${Utils.esc(pur.ref)})<br>Sisa utang: <strong>${Utils.rupiah(pur.remainingAmount)}</strong></div>
        </div>
        <div class="form-group mb-2">
          <label class="form-label">Nominal Pembayaran (Rp)</label>
          <input type="number" id="ps-amt" class="form-control" value="${pur.remainingAmount}" max="${pur.remainingAmount}" min="1" />
        </div>
        <div class="form-group mb-2">
          <label class="form-label">Metode</label>
          <select id="ps-method" class="form-control">
            <option>Tunai</option>
            <option>Transfer</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Catatan</label>
          <input id="ps-note" class="form-control" placeholder="Pelunasan utang" />
        </div>
      `,
      footer: `
        <button class="btn btn-outline" onclick="App.closeModal()">Batal</button>
        <button class="btn btn-success" id="ps-save">Simpan Pembayaran</button>
      `
    });
    document.getElementById('ps-save').onclick = () => {
      const amt = Number(document.getElementById('ps-amt').value) || 0;
      if (amt <= 0) return Utils.toast('Nominal tidak valid', 'warning');
      Store.addPurchasePayment(purId, amt, document.getElementById('ps-method').value, document.getElementById('ps-note').value.trim());
      App.closeModal();
      Utils.toast('Pembayaran utang disimpan!', 'success');
      render(document.getElementById('view-container'));
    };
  }

  function openPayPiutangModal(saleId) {
    const db = Store.get();
    const sale = db.sales.find((s) => s.id === saleId);
    if (!sale) return;
    App.openModal({
      title: 'Terima Cicilan / Pelunasan Piutang',
      size: 'sm',
      body: `
        <div class="alert alert-info mb-2">
          <div><strong>${Utils.esc(sale.customerName)}</strong> (${Utils.esc(sale.invoice)})<br>Sisa piutang: <strong>${Utils.rupiah(sale.remainingAmount)}</strong></div>
        </div>
        <div class="form-group mb-2">
          <label class="form-label">Nominal Diterima (Rp)</label>
          <input type="number" id="pp-amt" class="form-control" value="${sale.remainingAmount}" max="${sale.remainingAmount}" min="1" />
        </div>
        <div class="form-group mb-2">
          <label class="form-label">Metode</label>
          <select id="pp-method" class="form-control">
            <option>Tunai</option>
            <option>Transfer</option>
            <option>QRIS</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Catatan</label>
          <input id="pp-note" class="form-control" placeholder="Pelunasan piutang" />
        </div>
      `,
      footer: `
        <button class="btn btn-outline" onclick="App.closeModal()">Batal</button>
        <button class="btn btn-success" id="pp-save">Simpan</button>
      `
    });
    document.getElementById('pp-save').onclick = () => {
      const amt = Number(document.getElementById('pp-amt').value) || 0;
      if (amt <= 0) return Utils.toast('Nominal tidak valid', 'warning');
      Store.addSalePayment(saleId, amt, document.getElementById('pp-method').value, document.getElementById('pp-note').value.trim());
      App.closeModal();
      Utils.toast('Pembayaran piutang dicatat!', 'success');
      render(document.getElementById('view-container'));
      App.refreshChrome();
    };
  }

  function render(container) {
    const db = Store.get();
    const cashFlow = Store.computeCashFlow();
    const totalIn = cashFlow.filter((c) => c.type === 'in').reduce((s, c) => s + c.amount, 0);
    const totalOut = cashFlow.filter((c) => c.type === 'out').reduce((s, c) => s + c.amount, 0);
    const balance = totalIn - totalOut;

    const piutangList = db.sales.filter((s) => s.remainingAmount > 0);
    const totalPiutang = piutangList.reduce((s, x) => s + Number(x.remainingAmount || 0), 0);

    const utangList = db.purchases.filter((p) => p.remainingAmount > 0);
    const totalUtang = utangList.reduce((s, x) => s + Number(x.remainingAmount || 0), 0);

    let bodyHTML = '';
    if (tab === 'aruskas') {
      bodyHTML = `
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Kategori</th>
                <th>Ref</th>
                <th>Keterangan</th>
                <th>Metode</th>
                <th class="text-right">Nominal</th>
              </tr>
            </thead>
            <tbody>
              ${cashFlow.map((c) => `
                <tr>
                  <td style="font-size:12px;">${Utils.formatDate(c.date, true)}</td>
                  <td><span class="badge ${c.type === 'in' ? 'badge-lunas' : 'badge-belum'}">${Utils.esc(c.category)}</span></td>
                  <td class="muted">${Utils.esc(c.ref)}</td>
                  <td>${Utils.esc(c.note)}</td>
                  <td>${Utils.esc(c.method)}</td>
                  <td class="text-right fw-700 ${c.type === 'in' ? 'text-success' : 'text-danger'}">
                    ${c.type === 'in' ? '+' : '-'}${Utils.rupiah(c.amount)}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (tab === 'pengeluaran') {
      bodyHTML = `
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Kategori</th>
                <th>Keterangan</th>
                <th>Metode</th>
                <th class="text-right">Nominal</th>
                <th class="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${db.expenses.length === 0
                ? `<tr><td colspan="6" class="text-center muted" style="padding:24px;">Belum ada catatan pengeluaran.</td></tr>`
                : db.expenses.map((ex) => `
                  <tr>
                    <td style="font-size:12px;">${Utils.formatDate(ex.date, true)}</td>
                    <td><span class="badge badge-bahan">${Utils.esc(ex.category)}</span></td>
                    <td>${Utils.esc(ex.note || '-')}</td>
                    <td>${Utils.esc(ex.method)}</td>
                    <td class="text-right fw-700 text-danger">${Utils.rupiah(ex.amount)}</td>
                    <td class="text-right"><button class="btn btn-ghost btn-sm text-danger" data-del-exp="${ex.id}">${icon('trash')}</button></td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (tab === 'pembelian') {
      bodyHTML = `
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Ref & Tanggal</th>
                <th>Supplier</th>
                <th>Barang</th>
                <th>Total</th>
                <th>Sisa Utang</th>
                <th>Status</th>
                <th class="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${db.purchases.length === 0
                ? `<tr><td colspan="7" class="text-center muted" style="padding:24px;">Belum ada catatan pembelian stok.</td></tr>`
                : db.purchases.map((p) => `
                  <tr>
                    <td><div class="fw-600">${Utils.esc(p.ref)}</div><div class="muted" style="font-size:11.5px;">${Utils.formatDate(p.date)}</div></td>
                    <td>${Utils.esc(p.supplierName)}</td>
                    <td>${Utils.esc(p.itemSummary)}</td>
                    <td class="fw-700">${Utils.rupiah(p.total)}</td>
                    <td class="${p.remainingAmount > 0 ? 'text-danger fw-600' : 'muted'}">${Utils.rupiah(p.remainingAmount)}</td>
                    <td>${Utils.paymentBadge(p.paymentStatus)}</td>
                    <td class="text-right" style="white-space:nowrap;">
                      ${p.remainingAmount > 0 ? `<button class="btn btn-soft btn-sm" data-pay-pur="${p.id}">Bayar</button>` : ''}
                      <button class="btn btn-ghost btn-sm text-danger" data-del-pur="${p.id}">${icon('trash')}</button>
                    </td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (tab === 'piutang') {
      bodyHTML = `
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Nota</th>
                <th>Pelanggan</th>
                <th>Total Tagihan</th>
                <th>Sudah Dibayar</th>
                <th>Sisa Piutang</th>
                <th>Jatuh Tempo</th>
                <th class="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${piutangList.length === 0
                ? `<tr><td colspan="7" class="text-center muted" style="padding:24px;">Tidak ada piutang pelanggan yang belum lunas.</td></tr>`
                : piutangList.map((s) => `
                  <tr>
                    <td><div class="fw-600">${Utils.esc(s.invoice)}</div><div class="muted" style="font-size:11.5px;">${Utils.formatDate(s.date)}</div></td>
                    <td class="fw-600">${Utils.esc(s.customerName)}</td>
                    <td>${Utils.rupiah(s.total)}</td>
                    <td class="text-success">${Utils.rupiah(s.total - s.remainingAmount)}</td>
                    <td class="text-danger fw-700">${Utils.rupiah(s.remainingAmount)}</td>
                    <td>${Utils.esc(s.dueDate || '-')}</td>
                    <td class="text-right" style="white-space:nowrap;">
                      <button class="btn btn-success btn-sm" data-pay-piu="${s.id}">Terima Bayar</button>
                      <button class="btn btn-outline btn-sm" data-rcp-piu="${s.id}">${icon('whatsapp')}</button>
                    </td>
                  </tr>
                `).join('')}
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
                <th>Ref</th>
                <th>Supplier</th>
                <th>Keterangan</th>
                <th>Total</th>
                <th>Sisa Utang</th>
                <th>Jatuh Tempo</th>
                <th class="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${utangList.length === 0
                ? `<tr><td colspan="7" class="text-center muted" style="padding:24px;">Tidak ada utang supplier saat ini.</td></tr>`
                : utangList.map((p) => `
                  <tr>
                    <td><div class="fw-600">${Utils.esc(p.ref)}</div><div class="muted" style="font-size:11.5px;">${Utils.formatDate(p.date)}</div></td>
                    <td class="fw-600">${Utils.esc(p.supplierName)}</td>
                    <td>${Utils.esc(p.itemSummary)}</td>
                    <td>${Utils.rupiah(p.total)}</td>
                    <td class="text-danger fw-700">${Utils.rupiah(p.remainingAmount)}</td>
                    <td>${Utils.esc(p.dueDate || '-')}</td>
                    <td class="text-right"><button class="btn btn-success btn-sm" data-pay-pur="${p.id}">Bayar Utang</button></td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="kpi-grid mb-3">
        <div class="kpi-card">
          <div><div class="kpi-label">Total Kas Masuk</div><div class="kpi-value text-success">${Utils.rupiah(totalIn)}</div></div>
          <div class="kpi-icon green">${icon('trending')}</div>
        </div>
        <div class="kpi-card">
          <div><div class="kpi-label">Total Kas Keluar</div><div class="kpi-value text-danger">${Utils.rupiah(totalOut)}</div></div>
          <div class="kpi-icon red">${icon('wallet')}</div>
        </div>
        <div class="kpi-card">
          <div><div class="kpi-label">Saldo Kas Bersih</div><div class="kpi-value">${Utils.rupiah(balance)}</div></div>
          <div class="kpi-icon teal">${icon('cash')}</div>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-label">Piutang / Utang</div>
            <div class="kpi-value" style="font-size:16px;">
              <span class="text-primary">${Utils.rupiah(totalPiutang)}</span>
            </div>
            <div class="kpi-sub">Utang supplier: ${Utils.rupiah(totalUtang)}</div>
          </div>
          <div class="kpi-icon amber">${icon('alert')}</div>
        </div>
      </div>

      <div class="toolbar">
        <div class="tabs">
          <button class="tab-btn ${tab === 'aruskas' ? 'active' : ''}" data-ftab="aruskas">Arus Kas</button>
          <button class="tab-btn ${tab === 'pengeluaran' ? 'active' : ''}" data-ftab="pengeluaran">Pengeluaran</button>
          <button class="tab-btn ${tab === 'pembelian' ? 'active' : ''}" data-ftab="pembelian">Pembelian Stok</button>
          <button class="tab-btn ${tab === 'piutang' ? 'active' : ''}" data-ftab="piutang">Piutang (${piutangList.length})</button>
          <button class="tab-btn ${tab === 'utang' ? 'active' : ''}" data-ftab="utang">Utang (${utangList.length})</button>
        </div>
        <div class="toolbar-group">
          <button class="btn btn-outline btn-sm" id="fin-cash-btn">${icon('plus')} Kas Manual</button>
          <button class="btn btn-outline btn-sm" id="fin-pur-btn">${icon('truck')} Pembelian</button>
          <button class="btn btn-primary btn-sm" id="fin-exp-btn">${icon('plus')} Pengeluaran</button>
        </div>
      </div>

      <div class="card">${bodyHTML}</div>
    `;

    container.querySelectorAll('[data-ftab]').forEach((b) => { b.onclick = () => { tab = b.dataset.ftab; render(container); }; });
    container.querySelector('#fin-exp-btn').onclick = openExpenseModal;
    container.querySelector('#fin-cash-btn').onclick = openManualCashModal;
    container.querySelector('#fin-pur-btn').onclick = openPurchaseModal;

    container.querySelectorAll('[data-del-exp]').forEach((b) => {
      b.onclick = () => {
        if (!confirm('Hapus pengeluaran ini?')) return;
        Store.mutate((s) => { s.expenses = s.expenses.filter((e) => e.id !== b.dataset.delExp); });
        render(container);
      };
    });
    container.querySelectorAll('[data-del-pur]').forEach((b) => {
      b.onclick = () => {
        if (!confirm('Hapus catatan pembelian ini?')) return;
        Store.mutate((s) => { s.purchases = s.purchases.filter((p) => p.id !== b.dataset.delPur); });
        render(container);
      };
    });
    container.querySelectorAll('[data-pay-pur]').forEach((b) => { b.onclick = () => openPaySupplierModal(b.dataset.payPur); });
    container.querySelectorAll('[data-pay-piu]').forEach((b) => { b.onclick = () => openPayPiutangModal(b.dataset.payPiu); });
    container.querySelectorAll('[data-rcp-piu]').forEach((b) => { b.onclick = () => Receipt.show(b.dataset.rcpPiu); });
  }

  window.Views = window.Views || {};
  window.Views.finance = { render };
})();
