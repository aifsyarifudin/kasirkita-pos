(function () {
  let statusFilter = 'all';
  let payFilter = 'all';
  let search = '';

  function openPayModal(saleId) {
    const db = Store.get();
    const sale = db.sales.find((s) => s.id === saleId);
    if (!sale) return;

    App.openModal({
      title: `Bayar Cicilan / Pelunasan`,
      size: 'sm',
      body: `
        <div class="alert alert-info mb-2">
          <div>
            <strong>${Utils.esc(sale.invoice)}</strong> &bull; ${Utils.esc(sale.customerName)}<br>
            Total: ${Utils.rupiah(sale.total)} &bull; Sisa: <strong>${Utils.rupiah(sale.remainingAmount)}</strong>
          </div>
        </div>
        <div class="form-group mb-2">
          <label class="form-label">Nominal Pembayaran (Rp)</label>
          <input type="number" id="pm-amt" class="form-control" value="${sale.remainingAmount}" max="${sale.remainingAmount}" min="1" />
        </div>
        <div class="form-group mb-2">
          <label class="form-label">Metode Pembayaran</label>
          <select id="pm-method" class="form-control">
            <option value="Tunai">Tunai</option>
            <option value="Transfer">Transfer Bank</option>
            <option value="QRIS">QRIS</option>
            <option value="E-Wallet">E-Wallet</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Catatan</label>
          <input id="pm-note" class="form-control" placeholder="Pelunasan sisa tagihan" />
        </div>
        ${(sale.payments || []).length > 0 ? `
          <div class="mt-3">
            <div class="form-label mb-1">Riwayat Pembayaran:</div>
            ${sale.payments.map((p) => `
              <div class="flex justify-between muted" style="font-size:12px;padding:3px 0;border-bottom:1px dashed var(--border);">
                <span>${Utils.formatDate(p.date, true)} (${Utils.esc(p.method)})</span>
                <span class="fw-600">${Utils.rupiah(p.amount)}</span>
              </div>
            `).join('')}
          </div>
        ` : ''}
      `,
      footer: `
        <button class="btn btn-outline" onclick="App.closeModal()">Batal</button>
        <button class="btn btn-success" id="pm-save-btn">${icon('check')} Simpan Pembayaran</button>
      `
    });

    document.getElementById('pm-save-btn').onclick = () => {
      const amt = Number(document.getElementById('pm-amt').value) || 0;
      if (amt <= 0) return Utils.toast('Nominal harus lebih dari 0', 'warning');
      Store.addSalePayment(saleId, amt, document.getElementById('pm-method').value, document.getElementById('pm-note').value.trim());
      App.closeModal();
      Utils.toast('Pembayaran berhasil dicatat!', 'success');
      render(document.getElementById('view-container'));
      App.refreshChrome();
    };
  }

  function render(container) {
    const db = Store.get();
    const counts = {
      all: db.sales.length,
      Antri: db.sales.filter((s) => s.orderStatus === 'Antri').length,
      Proses: db.sales.filter((s) => s.orderStatus === 'Proses').length,
      Selesai: db.sales.filter((s) => s.orderStatus === 'Selesai').length,
      Diambil: db.sales.filter((s) => s.orderStatus === 'Diambil').length
    };

    const q = search.toLowerCase().trim();
    const list = db.sales.filter((s) => {
      if (statusFilter !== 'all' && s.orderStatus !== statusFilter) return false;
      if (payFilter === 'unpaid' && s.remainingAmount <= 0) return false;
      if (payFilter === 'paid' && s.remainingAmount > 0) return false;
      if (q && !(`${s.invoice} ${s.customerName} ${s.items.map((i) => i.name).join(' ')}`).toLowerCase().includes(q)) return false;
      return true;
    });

    container.innerHTML = `
      <div class="chip-row mb-2">
        ${['all', 'Antri', 'Proses', 'Selesai', 'Diambil'].map((st) => `
          <button class="chip ${statusFilter === st ? 'active' : ''}" data-st="${st}">
            ${st === 'all' ? 'Semua' : st} (${counts[st]})
          </button>
        `).join('')}
      </div>

      <div class="card">
        <div class="card-header">
          <div class="search-box" style="max-width:340px;">
            ${icon('search')}
            <input id="ord-search" class="form-control" placeholder="Cari nota, pelanggan, atau produk..." value="${Utils.esc(search)}" />
          </div>
          <div class="toolbar-group">
            <select id="ord-pay-filter" class="form-control" style="width:auto;">
              <option value="all" ${payFilter === 'all' ? 'selected' : ''}>Semua Pembayaran</option>
              <option value="unpaid" ${payFilter === 'unpaid' ? 'selected' : ''}>Belum Lunas / DP</option>
              <option value="paid" ${payFilter === 'paid' ? 'selected' : ''}>Lunas</option>
            </select>
            <button class="btn btn-primary btn-sm" id="ord-new-btn">${icon('plus')} Transaksi</button>
          </div>
        </div>

        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>No. Nota & Tanggal</th>
                <th>Pelanggan</th>
                <th>Item</th>
                <th>Total / Sisa</th>
                <th>Pembayaran</th>
                <th>Status Progres</th>
                <th class="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${list.length === 0
                ? `<tr><td colspan="7" class="text-center muted" style="padding:28px;">Belum ada transaksi sesuai filter.</td></tr>`
                : list.map((s) => `
                  <tr>
                    <td>
                      <div class="fw-700">${Utils.esc(s.invoice)}</div>
                      <div class="muted" style="font-size:11.5px;">${Utils.formatDate(s.date, true)}</div>
                    </td>
                    <td>
                      <div class="fw-600">${Utils.esc(s.customerName)}</div>
                      <div class="muted" style="font-size:11.5px;">Kasir: ${Utils.esc(s.cashier)}</div>
                    </td>
                    <td style="max-width:220px;">
                      <div style="font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                        ${s.items.map((i) => `${i.name} (${i.qty})`).join(', ')}
                      </div>
                      ${s.note ? `<div class="muted" style="font-size:11px;">* ${Utils.esc(s.note)}</div>` : ''}
                    </td>
                    <td>
                      <div class="fw-700">${Utils.rupiah(s.total)}</div>
                      ${s.remainingAmount > 0 ? `<div class="text-danger fw-600" style="font-size:11.5px;">Sisa: ${Utils.rupiah(s.remainingAmount)}</div>` : ''}
                    </td>
                    <td>
                      ${Utils.paymentBadge(s.paymentStatus)}
                      <div class="muted" style="font-size:11px;margin-top:2px;">${Utils.esc(s.paymentMethod)}</div>
                    </td>
                    <td>
                      <select class="form-control" style="padding:5px 8px;font-size:12px;width:118px;" data-status-id="${s.id}">
                        ${['Antri', 'Proses', 'Selesai', 'Diambil'].map((opt) => `<option value="${opt}" ${s.orderStatus === opt ? 'selected' : ''}>${opt}</option>`).join('')}
                      </select>
                    </td>
                    <td class="text-right" style="white-space:nowrap;">
                      ${s.remainingAmount > 0 ? `<button class="btn btn-soft btn-sm" data-pay-id="${s.id}">Bayar</button>` : ''}
                      <button class="btn btn-outline btn-sm" data-rcp-id="${s.id}" title="Lihat / Cetak Struk">${icon('printer')}</button>
                      ${App.isOwner() ? `<button class="btn btn-ghost btn-sm text-danger" data-del-id="${s.id}" title="Hapus Nota">${icon('trash')}</button>` : ''}
                    </td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-st]').forEach((btn) => {
      btn.onclick = () => { statusFilter = btn.dataset.st; render(container); };
    });
    const searchEl = container.querySelector('#ord-search');
    searchEl.oninput = () => {
      search = searchEl.value;
      const p = searchEl.selectionStart;
      render(container);
      const n = container.querySelector('#ord-search');
      if (n) { n.focus(); n.setSelectionRange(p, p); }
    };
    container.querySelector('#ord-pay-filter').onchange = (e) => { payFilter = e.target.value; render(container); };
    container.querySelector('#ord-new-btn').onclick = () => App.navigate('pos');

    container.querySelectorAll('[data-status-id]').forEach((sel) => {
      sel.onchange = () => {
        Store.updateSaleStatus(sel.dataset.statusId, sel.value);
        Utils.toast(`Status progres diubah menjadi "${sel.value}"`, 'success');
        App.refreshChrome();
        render(container);
      };
    });
    container.querySelectorAll('[data-rcp-id]').forEach((btn) => {
      btn.onclick = () => Receipt.show(btn.dataset.rcpId);
    });
    container.querySelectorAll('[data-pay-id]').forEach((btn) => {
      btn.onclick = () => openPayModal(btn.dataset.payId);
    });
    container.querySelectorAll('[data-del-id]').forEach((btn) => {
      btn.onclick = () => {
        if (!confirm('Hapus transaksi ini? Stok barang fisik akan dikembalikan otomatis.')) return;
        Store.deleteSale(btn.dataset.delId, true);
        Utils.toast('Transaksi dihapus & stok dikembalikan', 'info');
        render(container);
        App.refreshChrome();
      };
    });
  }

  window.Views = window.Views || {};
  window.Views.orders = { render };
})();
