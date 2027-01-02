(function () {
  let range = '30'; // today | 7 | 30 | all | custom
  let dateFrom = Utils.dateOffsetISO(29);
  let dateTo = Utils.todayISO();

  function getBounds() {
    const today = Utils.todayISO();
    if (range === 'today') return { from: today, to: today };
    if (range === '7') return { from: Utils.dateOffsetISO(6), to: today };
    if (range === '30') return { from: Utils.dateOffsetISO(29), to: today };
    if (range === 'all') return { from: '2000-01-01', to: '2999-12-31' };
    return { from: dateFrom, to: dateTo };
  }

  function render(container) {
    const db = Store.get();
    const { from, to } = getBounds();
    const inRange = (iso) => {
      const d = Utils.isoDateOnly(iso);
      return d >= from && d <= to;
    };

    const sales = db.sales.filter((s) => inRange(s.date));
    const expenses = db.expenses.filter((e) => inRange(e.date));
    const omzet = sales.reduce((s, x) => s + Number(x.total || 0), 0);
    const hpp = sales.reduce((s, x) => s + Number(x.totalCost || 0), 0);
    const grossProfit = omzet - hpp;
    const totalExp = expenses.reduce((s, x) => s + Number(x.amount || 0), 0);
    const netProfit = grossProfit - totalExp;
    const piutang = sales.reduce((s, x) => s + Number(x.remainingAmount || 0), 0);
    const uangMasuk = sales.reduce((s, x) => {
      const paid = (x.payments || []).reduce((pSum, p) => pSum + Number(p.amount || 0), 0);
      return s + (paid > 0 ? paid : Number(x.paidAmount || 0));
    }, 0);
    const saldoUang = uangMasuk - totalExp;

    const physicalProducts = db.products.filter((p) => p.type !== 'jasa');
    const totalStockQty = physicalProducts.reduce((s, p) => s + Number(p.stock || 0), 0);
    const stockAsset = physicalProducts.reduce(
      (s, p) => s + Number(p.stock || 0) * Number(p.cost || 0),
      0
    );
    const stockSellValue = physicalProducts.reduce(
      (s, p) => s + Number(p.stock || 0) * Number(p.price || 0),
      0
    );

    // Top Products
    const prodStats = {};
    sales.forEach((s) => {
      s.items.forEach((it) => {
        if (!prodStats[it.name]) prodStats[it.name] = { name: it.name, qty: 0, revenue: 0 };
        prodStats[it.name].qty += Number(it.qty || 0);
        prodStats[it.name].revenue += Number(it.price || 0) * Number(it.qty || 0);
      });
    });
    const topProducts = Object.values(prodStats).sort((a, b) => b.revenue - a.revenue).slice(0, 6);
    const maxRev = Math.max(...topProducts.map((p) => p.revenue), 1);

    // Top Customers
    const custStats = {};
    sales.forEach((s) => {
      const k = s.customerName || 'Pelanggan Umum';
      if (!custStats[k]) custStats[k] = { name: k, count: 0, total: 0 };
      custStats[k].count += 1;
      custStats[k].total += Number(s.total || 0);
    });
    const topCustomers = Object.values(custStats).sort((a, b) => b.total - a.total).slice(0, 6);

    // Payment Breakdown
    const payBreak = {};
    sales.forEach((s) => {
      const m = s.paymentMethod || 'Tunai';
      payBreak[m] = (payBreak[m] || 0) + Number(s.total || 0);
    });
    const payData = Object.entries(payBreak).map(([label, value], i) => ({
      label,
      value,
      color: ['#0f766e', '#0284c7', '#d97706', '#7c3aed', '#dc2626'][i % 5]
    }));

    container.innerHTML = `
      <div class="toolbar">
        <div class="tabs">
          <button class="tab-btn ${range === 'today' ? 'active' : ''}" data-rng="today">Hari Ini</button>
          <button class="tab-btn ${range === '7' ? 'active' : ''}" data-rng="7">7 Hari</button>
          <button class="tab-btn ${range === '30' ? 'active' : ''}" data-rng="30">30 Hari</button>
          <button class="tab-btn ${range === 'all' ? 'active' : ''}" data-rng="all">Semua</button>
          <button class="tab-btn ${range === 'custom' ? 'active' : ''}" data-rng="custom">Kustom</button>
        </div>
        <div class="toolbar-group">
          ${range === 'custom' ? `
            <input type="date" id="rp-from" class="form-control" style="width:auto;" value="${dateFrom}" />
            <span class="muted">s/d</span>
            <input type="date" id="rp-to" class="form-control" style="width:auto;" value="${dateTo}" />
          ` : ''}
          <button class="btn btn-outline btn-sm" id="rp-excel-btn">${icon('download')} Export Excel (.xlsx)</button>
          <button class="btn btn-primary btn-sm" id="rp-print-btn">${icon('printer')} Cetak Laporan</button>
        </div>
      </div>

      <div class="kpi-grid mb-3">
        <div class="kpi-card">
          <div><div class="kpi-label">Omzet Penjualan</div><div class="kpi-value">${Utils.rupiah(omzet)}</div><div class="kpi-sub">${sales.length} transaksi</div></div>
          <div class="kpi-icon teal">${icon('cash')}</div>
        </div>
        <div class="kpi-card">
          <div><div class="kpi-label">Laba Kotor</div><div class="kpi-value text-primary">${Utils.rupiah(grossProfit)}</div><div class="kpi-sub">HPP: ${Utils.rupiah(hpp)}</div></div>
          <div class="kpi-icon blue">${icon('trending')}</div>
        </div>
        <div class="kpi-card">
          <div><div class="kpi-label">Laba Bersih</div><div class="kpi-value ${netProfit >= 0 ? 'text-success' : 'text-danger'}">${Utils.rupiah(netProfit)}</div><div class="kpi-sub">Beban ops: ${Utils.rupiah(totalExp)}</div></div>
          <div class="kpi-icon green">${icon('chart')}</div>
        </div>
        <div class="kpi-card">
          <div><div class="kpi-label">Nilai Aset Stok</div><div class="kpi-value">${Utils.rupiah(stockAsset)}</div><div class="kpi-sub">${totalStockQty} unit &bull; Piutang: ${Utils.rupiah(piutang)}</div></div>
          <div class="kpi-icon amber">${icon('products')}</div>
        </div>
      </div>

      <div class="two-col mb-3">
        <div class="card">
          <div class="card-header"><h3 class="card-title">Produk & Jasa Terlaris</h3></div>
          <div class="card-body">
            ${topProducts.length === 0 ? `<p class="muted">Belum ada data penjualan.</p>` : topProducts.map((p) => `
              <div style="margin-bottom:12px;">
                <div class="flex justify-between" style="font-size:13px;margin-bottom:4px;">
                  <span class="fw-600">${Utils.esc(p.name)} <span class="muted">(${p.qty}x)</span></span>
                  <span class="fw-700">${Utils.rupiah(p.revenue)}</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${Math.max(4, Math.round((p.revenue / maxRev) * 100))}%;"></div></div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3 class="card-title">Komposisi Metode Pembayaran</h3></div>
          <div class="card-body">
            ${payData.length === 0 ? `<p class="muted">Belum ada data.</p>` : Utils.svgBarChart(payData, { height: 210 })}
          </div>
        </div>
      </div>

      <div class="two-col">
        <div class="card">
          <div class="card-header"><h3 class="card-title">Pelanggan Teratas</h3></div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Pelanggan</th><th class="text-center">Nota</th><th class="text-right">Total Belanja</th></tr></thead>
              <tbody>
                ${topCustomers.length === 0 ? `<tr><td colspan="3" class="text-center muted">Belum ada data.</td></tr>` : topCustomers.map((c) => `
                  <tr><td class="fw-600">${Utils.esc(c.name)}</td><td class="text-center">${c.count}x</td><td class="text-right fw-700">${Utils.rupiah(c.total)}</td></tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3 class="card-title">Ringkasan Laba Rugi</h3></div>
          <div class="card-body">
            <div class="list-item"><span>Pendapatan Penjualan (Omzet)</span><strong class="text-primary">${Utils.rupiah(omzet)}</strong></div>
            <div class="list-item"><span>Harga Pokok Penjualan (Modal)</span><strong class="text-danger">-${Utils.rupiah(hpp)}</strong></div>
            <div class="list-item"><strong>Laba Kotor</strong><strong>${Utils.rupiah(grossProfit)}</strong></div>
            <div class="list-item"><span>Beban Pengeluaran Operasional</span><strong class="text-danger">-${Utils.rupiah(totalExp)}</strong></div>
            <div class="list-item" style="font-size:15px;"><strong>Laba Bersih</strong><strong class="${netProfit >= 0 ? 'text-success' : 'text-danger'}">${Utils.rupiah(netProfit)}</strong></div>
            <div class="list-item"><span>Uang Masuk (Terbayar)</span><strong class="text-success">${Utils.rupiah(uangMasuk)}</strong></div>
            <div class="list-item"><span>Saldo Uang (Masuk - Beban)</span><strong>${Utils.rupiah(saldoUang)}</strong></div>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-rng]').forEach((b) => { b.onclick = () => { range = b.dataset.rng; render(container); }; });
    const rf = container.querySelector('#rp-from');
    const rt = container.querySelector('#rp-to');
    if (rf) rf.onchange = () => { dateFrom = rf.value; render(container); };
    if (rt) rt.onchange = () => { dateTo = rt.value; render(container); };

    container.querySelector('#rp-excel-btn').onclick = () => {
      const sheetPenjualan = [
        ['No Nota', 'Tanggal', 'Pelanggan', 'Kasir', 'Subtotal', 'Diskon', 'Pajak', 'Total', 'Modal (HPP)', 'Laba Kotor', 'Status Bayar', 'Metode', 'Sisa Piutang', 'Progres'],
        ...sales.map((s) => [
          s.invoice, Utils.formatDate(s.date, true), s.customerName, s.cashier,
          Number(s.subtotal || 0), Number(s.discount || 0), Number(s.tax || 0),
          Number(s.total || 0), Number(s.totalCost || 0),
          Number(s.total || 0) - Number(s.totalCost || 0),
          s.paymentStatus, s.paymentMethod, Number(s.remainingAmount || 0), s.orderStatus
        ])
      ];

      const sheetKeuangan = [
        ['Komponen', 'Nilai', 'Keterangan'],
        ['Periode', `${from} s/d ${to}`, ''],
        ['', '', ''],
        ['Jumlah Stok (Total Unit)', totalStockQty, `${physicalProducts.length} jenis produk fisik`],
        ['Nominal di Stok (Harga Modal)', stockAsset, 'Total stok x harga modal'],
        ['Nominal di Stok (Harga Jual)', stockSellValue, 'Total stok x harga jual'],
        ['', '', ''],
        ['Omzet Penjualan', omzet, `${sales.length} transaksi`],
        ['Nominal Uang Masuk (Terbayar)', uangMasuk, 'Pembayaran masuk pada periode'],
        ['Beban Pengeluaran Operasional', totalExp, `${expenses.length} catatan pengeluaran`],
        ['Saldo Uang Bersih', saldoUang, 'Uang Masuk - Beban Operasional'],
        ['Sisa Piutang (Belum Lunas)', piutang, 'Tagihan belum dibayar'],
        ['Total Modal Terjual (HPP)', hpp, ''],
        ['Laba Kotor', grossProfit, 'Omzet - HPP'],
        ['Laba Bersih', netProfit, 'Laba Kotor - Beban Operasional']
      ];

      const uangCash = Math.max(0, saldoUang);
      const totalNilaiBuku = stockAsset;
      const grandTotalAkhir = uangCash + totalNilaiBuku;

      const sheetStokData = [
        ['No.', 'Uraian', 'Jumlah Ex.', 'Harga satuan Rp.', 'Jumlah', 'Total', 'Keterangan'],
        ['', 'Jumlah uang di akhir Tahun', '', '', '', grandTotalAkhir, ''],
        ['', 'a. Uang Cash', '', '', uangCash, '', ''],
        ['', 'b. Uang pada Buku :', '', '', '', '', ''],
        ...physicalProducts.map((p, idx) => {
          const qty = Number(p.stock || 0);
          const cost = Number(p.cost || 0);
          return [idx + 1, p.name, qty, cost, qty * cost, '', p.unit || ''];
        }),
        ['', 'JUMLAH', '', '', totalNilaiBuku, '', ''],
        ['', 'JUMLAH TOTAL Rp.', '', '', '', grandTotalAkhir, '']
      ];

      const rowJumlahBuku = sheetStokData.length - 2;
      const rowTotalAkhir = sheetStokData.length - 1;

      Utils.exportExcel(`laporan-kasirkita-${from}-${to}.xlsx`, [
        {
          name: 'Penjualan',
          data: sheetPenjualan,
          cols: [18, 18, 22, 14, 14, 12, 12, 14, 14, 14, 14, 14, 14, 14],
          numCols: [4, 5, 6, 7, 8, 9, 12]
        },
        {
          name: 'Keuangan',
          data: sheetKeuangan,
          cols: [36, 18, 36],
          numCols: [1]
        },
        {
          name: 'Stok Produk',
          data: sheetStokData,
          cols: [7, 34, 13, 17, 17, 18, 16],
          numCols: [2, 3, 4, 5],
          merges: [
            { s: { r: 1, c: 1 }, e: { r: 1, c: 4 } },
            { s: { r: 2, c: 1 }, e: { r: 2, c: 3 } },
            { s: { r: 3, c: 1 }, e: { r: 3, c: 6 } },
            { s: { r: rowJumlahBuku, c: 1 }, e: { r: rowJumlahBuku, c: 3 } },
            { s: { r: rowTotalAkhir, c: 1 }, e: { r: rowTotalAkhir, c: 4 } }
          ]
        }
      ]);
      Utils.toast('Laporan Excel (.xlsx) berhasil dibuat!', 'success');
    };

    container.querySelector('#rp-print-btn').onclick = () => {
      const area = document.getElementById('print-area');
      area.innerHTML = `
        <h2 style="margin:0;">${Utils.esc(db.settings.storeName)}</h2>
        <div style="color:#475569;margin-bottom:10px;">Laporan Penjualan & Laba Rugi (${from} s/d ${to})</div>
        <div style="display:flex;gap:18px;margin-bottom:12px;">
          <div><strong>Omzet:</strong> ${Utils.rupiah(omzet)}</div>
          <div><strong>Laba Kotor:</strong> ${Utils.rupiah(grossProfit)}</div>
          <div><strong>Beban Ops:</strong> ${Utils.rupiah(totalExp)}</div>
          <div><strong>Laba Bersih:</strong> ${Utils.rupiah(netProfit)}</div>
        </div>
        <table class="report-print-table">
          <thead><tr><th>Nota</th><th>Tanggal</th><th>Pelanggan</th><th>Total</th><th>Status</th><th>Metode</th></tr></thead>
          <tbody>
            ${sales.map((s) => `<tr><td>${Utils.esc(s.invoice)}</td><td>${Utils.formatDate(s.date, true)}</td><td>${Utils.esc(s.customerName)}</td><td>${Utils.rupiah(s.total)}</td><td>${Utils.esc(s.paymentStatus)}</td><td>${Utils.esc(s.paymentMethod)}</td></tr>`).join('')}
          </tbody>
        </table>
      `;
      document.body.classList.add('printing-report');
      window.print();
      setTimeout(() => {
        document.body.classList.remove('printing-report');
        area.innerHTML = '';
      }, 300);
    };
  }

  window.Views = window.Views || {};
  window.Views.reports = { render };
})();
