(function () {
  function render(container) {
    const db = Store.get();
    const today = Utils.todayISO();
    const todaySales = db.sales.filter((s) => Utils.isoDateOnly(s.date) === today);
    const todayOmzet = todaySales.reduce((sum, s) => sum + Number(s.total || 0), 0);
    const todayGross = todaySales.reduce((sum, s) => sum + (Number(s.total || 0) - Number(s.totalCost || 0)), 0);
    const todayExp = db.expenses
      .filter((e) => Utils.isoDateOnly(e.date) === today)
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const totalPiutang = db.sales.reduce((sum, s) => sum + Number(s.remainingAmount || 0), 0);
    const piutangCount = db.sales.filter((s) => Number(s.remainingAmount || 0) > 0).length;

    const activeOrders = db.sales.filter((s) => s.orderStatus === 'Antri' || s.orderStatus === 'Proses' || s.orderStatus === 'Selesai');
    const lowStockProducts = db.products.filter((p) => p.type !== 'jasa' && Number(p.stock) <= Number(p.minStock || 0));
    const lowStockMaterials = db.materials.filter((m) => Number(m.stock) <= Number(m.minStock || 0));

    // 7 days chart
    const chartData = [];
    for (let i = 6; i >= 0; i--) {
      const d = Utils.dateOffsetISO(i);
      const sum = db.sales
        .filter((s) => Utils.isoDateOnly(s.date) === d)
        .reduce((acc, s) => acc + Number(s.total || 0), 0);
      chartData.push({
        label: Utils.formatShortDate(d),
        value: sum,
        color: i === 0 ? '#0f766e' : '#5eead4'
      });
    }

    const isOwner = App.isOwner();

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div>
            <div class="kpi-label">Penjualan Hari Ini</div>
            <div class="kpi-value">${Utils.rupiah(todayOmzet)}</div>
            <div class="kpi-sub">${todaySales.length} transaksi tercatat</div>
          </div>
          <div class="kpi-icon teal">${icon('cash')}</div>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-label">${isOwner ? 'Estimasi Laba Bersih' : 'Transaksi Hari Ini'}</div>
            <div class="kpi-value ${isOwner && (todayGross - todayExp) < 0 ? 'text-danger' : 'text-success'}">
              ${isOwner ? Utils.rupiah(todayGross - todayExp) : `${todaySales.length} Nota`}
            </div>
            <div class="kpi-sub">${isOwner ? `Biaya ops: ${Utils.rupiah(todayExp)}` : 'Tetap semangat melayani!'}</div>
          </div>
          <div class="kpi-icon green">${icon('trending')}</div>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-label">Pesanan Aktif</div>
            <div class="kpi-value">${activeOrders.length}</div>
            <div class="kpi-sub">Antri / Proses / Siap Diambil</div>
          </div>
          <div class="kpi-icon blue">${icon('orders')}</div>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-label">Piutang Belum Lunas</div>
            <div class="kpi-value text-danger">${Utils.rupiah(totalPiutang)}</div>
            <div class="kpi-sub">${piutangCount} nota DP / kasbon</div>
          </div>
          <div class="kpi-icon red">${icon('alert')}</div>
        </div>
      </div>

      <div class="dash-grid">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Tren Penjualan 7 Hari Terakhir</h3>
            <button class="btn btn-outline btn-sm" id="dash-go-report">Lihat Laporan</button>
          </div>
          <div class="card-body">
            ${Utils.svgBarChart(chartData)}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Pesanan Dalam Proses</h3>
            <button class="btn btn-outline btn-sm" id="dash-go-orders">Semua</button>
          </div>
          <div class="card-body">
            ${activeOrders.length === 0
              ? `<div class="empty-state" style="padding:18px 0;"><p class="muted">Tidak ada antrian pesanan saat ini.</p></div>`
              : activeOrders.slice(0, 5).map((o) => `
                <div class="list-item">
                  <div style="min-width:0;">
                    <div class="fw-600">${Utils.esc(o.customerName)}</div>
                    <div class="muted" style="font-size:12px;">${Utils.esc(o.invoice)} &bull; ${Utils.rupiah(o.total)}</div>
                  </div>
                  <div class="flex items-center gap-1">
                    ${Utils.statusBadge(o.orderStatus)}
                    <button class="btn btn-ghost btn-sm" data-open-receipt="${o.id}" title="Lihat Nota">${icon('receipt')}</button>
                  </div>
                </div>
              `).join('')}
          </div>
        </div>
      </div>

      <div class="dash-grid">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Transaksi Terbaru</h3>
            <button class="btn btn-primary btn-sm" id="dash-go-pos">${icon('plus')} Transaksi Baru</button>
          </div>
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>Nota</th>
                  <th>Pelanggan</th>
                  <th>Total</th>
                  <th>Bayar</th>
                  <th>Progres</th>
                </tr>
              </thead>
              <tbody>
                ${db.sales.slice(0, 6).map((s) => `
                  <tr style="cursor:pointer;" data-open-receipt="${s.id}">
                    <td>
                      <div class="fw-600">${Utils.esc(s.invoice)}</div>
                      <div class="muted" style="font-size:11.5px;">${Utils.formatDate(s.date, true)}</div>
                    </td>
                    <td>${Utils.esc(s.customerName)}</td>
                    <td class="fw-700">${Utils.rupiah(s.total)}</td>
                    <td>${Utils.paymentBadge(s.paymentStatus)}</td>
                    <td>${Utils.statusBadge(s.orderStatus)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Peringatan Stok Menipis</h3>
            <button class="btn btn-outline btn-sm" id="dash-go-products">Kelola Stok</button>
          </div>
          <div class="card-body">
            ${(lowStockProducts.length + lowStockMaterials.length) === 0
              ? `<div class="alert alert-success">${icon('check')} Semua stok produk & bahan baku dalam kondisi aman.</div>`
              : [
                  ...lowStockProducts.map((p) => ({ kind: 'Produk', name: p.name, stock: p.stock, min: p.minStock, unit: p.unit })),
                  ...lowStockMaterials.map((m) => ({ kind: 'Bahan', name: m.name, stock: m.stock, min: m.minStock, unit: m.unit }))
                ].slice(0, 6).map((it) => `
                  <div class="list-item">
                    <div>
                      <div class="fw-600">${Utils.esc(it.name)}</div>
                      <div class="muted" style="font-size:11.5px;">${it.kind} &bull; Minimum ${it.min} ${Utils.esc(it.unit)}</div>
                    </div>
                    <span class="badge badge-belum">Sisa ${it.stock} ${Utils.esc(it.unit)}</span>
                  </div>
                `).join('')}
          </div>
        </div>
      </div>
    `;

    container.querySelector('#dash-go-report').onclick = () => App.navigate('reports');
    container.querySelector('#dash-go-orders').onclick = () => App.navigate('orders');
    container.querySelector('#dash-go-pos').onclick = () => App.navigate('pos');
    container.querySelector('#dash-go-products').onclick = () => App.navigate('products');
    container.querySelectorAll('[data-open-receipt]').forEach((el) => {
      el.onclick = () => Receipt.show(el.dataset.openReceipt);
    });
  }

  window.Views = window.Views || {};
  window.Views.dashboard = { render };
})();
