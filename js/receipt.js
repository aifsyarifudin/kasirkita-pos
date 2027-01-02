(function () {
  const BT_KEY = 'kk_bt_printer';

  function getSavedPrinter() {
    try {
      const raw = localStorage.getItem(BT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function savePrinter(printer) {
    try {
      if (printer) localStorage.setItem(BT_KEY, JSON.stringify(printer));
      else localStorage.removeItem(BT_KEY);
    } catch (e) {}
  }

  function hasDirectBT() {
    return !!(
      window.KasirKitaPrint &&
      typeof window.KasirKitaPrint.listBluetoothPrinters === 'function' &&
      typeof window.KasirKitaPrint.printBluetooth === 'function'
    );
  }

  function buildPlainText(sale) {
    const db = Store.get();
    const st = db.settings;
    const paidSum = (sale.payments || []).reduce((s, p) => s + Number(p.amount || 0), 0);
    const lines = [];
    lines.push(`*${st.storeName}*`);
    if (st.address) lines.push(st.address);
    if (st.phone) lines.push(`Telp/WA: ${st.phone}`);
    lines.push('------------------------');
    lines.push(`No Nota : ${sale.invoice}`);
    lines.push(`Tanggal : ${Utils.formatDate(sale.date, true)}`);
    lines.push(`Kasir   : ${sale.cashier}`);
    lines.push(`Pelanggan: ${sale.customerName}`);
    lines.push(`Status  : ${sale.orderStatus} | ${sale.paymentStatus === 'Belum' ? 'Belum Lunas' : sale.paymentStatus}`);
    lines.push('------------------------');
    sale.items.forEach((it) => {
      lines.push(`${it.name}`);
      lines.push(`  ${it.qty} ${it.unit || 'pcs'} x ${Utils.rupiah(it.price, false)} = ${Utils.rupiah(it.price * it.qty, false)}`);
      if (it.note) lines.push(`  Catatan: ${it.note}`);
    });
    lines.push('------------------------');
    lines.push(`Subtotal : ${Utils.rupiah(sale.subtotal)}`);
    if (sale.discount > 0) lines.push(`Diskon   : -${Utils.rupiah(sale.discount)}`);
    if (sale.tax > 0) lines.push(`Pajak    : ${Utils.rupiah(sale.tax)}`);
    lines.push(`*TOTAL   : ${Utils.rupiah(sale.total)}*`);
    lines.push(`Bayar (${sale.paymentMethod}): ${Utils.rupiah(paidSum || sale.paidAmount)}`);
    if (sale.remainingAmount > 0) {
      lines.push(`*SISA TAGIHAN: ${Utils.rupiah(sale.remainingAmount)}*`);
      if (sale.dueDate) lines.push(`Jatuh Tempo: ${sale.dueDate}`);
    } else if (sale.changeAmount > 0) {
      lines.push(`Kembali  : ${Utils.rupiah(sale.changeAmount)}`);
    }
    if (sale.note) {
      lines.push('------------------------');
      lines.push(`Catatan: ${sale.note}`);
    }
    if (st.footer) {
      lines.push('------------------------');
      lines.push(st.footer);
    }
    return lines.join('\n');
  }

  function buildHTML(sale) {
    const db = Store.get();
    const st = db.settings;
    const is80 = st.paperSize === '80';
    const paidSum = (sale.payments || []).reduce((s, p) => s + Number(p.amount || 0), 0);

    return `
      <div class="thermal-paper ${is80 ? 'w80' : ''}">
        <div class="thermal-center">
          ${st.logo ? `<img src="${st.logo}" class="thermal-logo" alt="Logo" />` : ''}
          <div class="thermal-store">${Utils.esc(st.storeName)}</div>
          ${st.tagline ? `<div>${Utils.esc(st.tagline)}</div>` : ''}
          ${st.address ? `<div>${Utils.esc(st.address)}</div>` : ''}
          ${st.phone ? `<div>Telp: ${Utils.esc(st.phone)}</div>` : ''}
        </div>
        <hr class="thermal-sep" />
        <div class="thermal-row"><span>No</span><span>${Utils.esc(sale.invoice)}</span></div>
        <div class="thermal-row"><span>Tgl</span><span>${Utils.formatDate(sale.date, true)}</span></div>
        <div class="thermal-row"><span>Kasir</span><span>${Utils.esc(sale.cashier)}</span></div>
        <div class="thermal-row"><span>Cust</span><span>${Utils.esc(sale.customerName)}</span></div>
        <div class="thermal-row"><span>Status</span><span>${Utils.esc(sale.orderStatus)}</span></div>
        <hr class="thermal-sep" />
        ${sale.items.map((it) => `
          <div style="margin-bottom:5px;">
            <div class="thermal-bold">${Utils.esc(it.name)}</div>
            <div class="thermal-row">
              <span>${it.qty} ${Utils.esc(it.unit || 'pcs')} x ${Utils.rupiah(it.price, false)}</span>
              <span>${Utils.rupiah(it.price * it.qty, false)}</span>
            </div>
            ${it.note ? `<div style="font-size:10.5px;color:#444;">* ${Utils.esc(it.note)}</div>` : ''}
          </div>
        `).join('')}
        <hr class="thermal-sep" />
        <div class="thermal-row"><span>Subtotal</span><span>${Utils.rupiah(sale.subtotal)}</span></div>
        ${sale.discount > 0 ? `<div class="thermal-row"><span>Diskon</span><span>-${Utils.rupiah(sale.discount)}</span></div>` : ''}
        ${sale.tax > 0 ? `<div class="thermal-row"><span>Pajak</span><span>${Utils.rupiah(sale.tax)}</span></div>` : ''}
        <div class="thermal-row thermal-bold" style="font-size:13.5px;margin-top:3px;">
          <span>TOTAL</span><span>${Utils.rupiah(sale.total)}</span>
        </div>
        <div class="thermal-row" style="margin-top:3px;">
          <span>Bayar (${Utils.esc(sale.paymentMethod)})</span>
          <span>${Utils.rupiah(paidSum || sale.paidAmount)}</span>
        </div>
        ${sale.remainingAmount > 0 ? `
          <div class="thermal-row thermal-bold" style="color:#b91c1c;">
            <span>SISA TAGIHAN</span><span>${Utils.rupiah(sale.remainingAmount)}</span>
          </div>
          ${sale.dueDate ? `<div class="thermal-row"><span>Jatuh Tempo</span><span>${Utils.esc(sale.dueDate)}</span></div>` : ''}
        ` : (sale.changeAmount > 0 ? `
          <div class="thermal-row"><span>Kembali</span><span>${Utils.rupiah(sale.changeAmount)}</span></div>
        ` : '')}
        <div class="thermal-row" style="margin-top:2px;">
          <span>Status Bayar</span>
          <span class="thermal-bold">${sale.paymentStatus === 'Belum' ? 'BELUM LUNAS' : sale.paymentStatus.toUpperCase()}</span>
        </div>
        ${sale.note ? `<hr class="thermal-sep" /><div>Catatan: ${Utils.esc(sale.note)}</div>` : ''}
        ${st.footer ? `<hr class="thermal-sep" /><div class="thermal-center" style="white-space:pre-line;">${Utils.esc(st.footer)}</div>` : ''}
      </div>
    `;
  }

  function printReceipt(sale) {
    const db = Store.get();
    const is80 = db.settings.paperSize === '80';
    const html = buildHTML(sale);
    const receiptCSS = `
      @page { margin: 2mm; }
      body { margin: 0; padding: 4px; background: #fff; color: #000; font-family: 'Courier New', Consolas, monospace; font-size: ${is80 ? '12px' : '11px'}; line-height: 1.38; }
      .thermal-paper { width: 100%; max-width: ${is80 ? '78mm' : '58mm'}; margin: 0 auto; padding: 2mm; color: #000; }
      .thermal-center { text-align: center; }
      .thermal-logo { max-width: 56px; max-height: 56px; margin: 0 auto 6px; display: block; object-fit: contain; }
      .thermal-store { font-weight: 700; font-size: 14px; }
      .thermal-sep { border: none; border-top: 1px dashed #333; margin: 7px 0; }
      .thermal-row { display: flex; justify-content: space-between; gap: 8px; }
      .thermal-bold { font-weight: 700; }
    `;

    if (Utils && typeof Utils.printDocument === 'function') {
      Utils.printDocument(html, {
        jobName: `Struk-${sale.invoice}`,
        css: receiptCSS,
        bodyClass: is80 ? 'printing-receipt paper-80mm' : 'printing-receipt'
      });
      return;
    }

    const area = document.getElementById('print-area');
    area.innerHTML = html;
    document.body.classList.add('printing-receipt');
    if (is80) document.body.classList.add('paper-80mm');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('printing-receipt', 'paper-80mm');
      area.innerHTML = '';
    }, 300);
  }

  function sendToRawBT(sale) {
    const plain = buildPlainText(sale).replace(/\*/g, '') + '\n\n\n';
    const b64 = Utils.utf8ToBase64(plain);
    if (window.KasirKitaPrint && typeof window.KasirKitaPrint.openRawBT === 'function') {
      window.KasirKitaPrint.openRawBT(b64);
      return;
    }
    window.location.href = `rawbt:base64,${b64}`;
  }

  function openBluetoothPicker(onPicked) {
    if (!hasDirectBT()) {
      Utils.toast('Fitur cetak Bluetooth langsung hanya tersedia di aplikasi APK.', 'info');
      return;
    }
    let printers = [];
    try {
      printers = JSON.parse(window.KasirKitaPrint.listBluetoothPrinters() || '[]');
    } catch (e) {
      printers = [];
    }

    if (!printers.length) {
      Utils.toast('Printer belum ditemukan. Pastikan Bluetooth aktif & printer sudah di-pair di Pengaturan HP.', 'info');
      return;
    }

    const saved = getSavedPrinter();
    const listHtml = printers.map((p, idx) => {
      const isSelected = saved && saved.address === p.address;
      return `
        <button type="button" class="btn ${isSelected ? 'btn-primary' : 'btn-outline'} btn-sm bt-pick-btn" data-idx="${idx}" style="width:100%;justify-content:space-between;margin-bottom:8px;">
          <span>${Utils.esc(p.name)}</span>
          <span style="font-size:11px;opacity:.75;">${Utils.esc(p.address)}${isSelected ? ' ✓' : ''}</span>
        </button>
      `;
    }).join('');

    App.openModal({
      title: 'Pilih Printer Bluetooth',
      size: 'sm',
      body: `
        <p class="muted" style="font-size:12px;margin-top:0;">Pilih printer thermal yang sudah di-pair di pengaturan Bluetooth HP:</p>
        <div>${listHtml}</div>
      `,
      footer: `<button class="btn btn-outline btn-sm" id="bt-cancel-btn">Tutup</button>`
    });

    document.getElementById('bt-cancel-btn').onclick = () => {
      if (typeof onPicked === 'function') onPicked(null);
    };

    document.querySelectorAll('.bt-pick-btn').forEach((btn) => {
      btn.onclick = () => {
        const p = printers[Number(btn.dataset.idx)];
        savePrinter(p);
        Utils.toast(`Printer dipilih: ${p.name}`, 'success');
        if (typeof onPicked === 'function') onPicked(p);
      };
    });
  }

  function printDirectBT(sale, forcePick = false) {
    if (!hasDirectBT()) {
      Utils.toast('Fitur cetak Bluetooth langsung hanya tersedia di aplikasi APK.', 'info');
      return;
    }
    const saved = getSavedPrinter();
    if (!saved || !saved.address || forcePick) {
      openBluetoothPicker((picked) => {
        if (picked && picked.address) {
          const plain = buildPlainText(sale).replace(/\*/g, '') + '\n';
          window.KasirKitaPrint.printBluetooth(picked.address, Utils.utf8ToBase64(plain));
        }
        show(sale.id);
      });
      return;
    }
    const plain = buildPlainText(sale).replace(/\*/g, '') + '\n';
    Utils.toast(`Mencetak ke ${saved.name}...`, 'info');
    window.KasirKitaPrint.printBluetooth(saved.address, Utils.utf8ToBase64(plain));
  }

  function show(saleId) {
    const db = Store.get();
    const sale = db.sales.find((s) => s.id === saleId);
    if (!sale) return;
    const customer = db.customers.find((c) => c.id === sale.customerId);
    const waPhone = Utils.normalizePhoneWA(customer ? customer.phone : '');
    const html = buildHTML(sale);
    const canDirectBT = hasDirectBT();
    const savedPrinter = getSavedPrinter();
    const hasBridgeRawBT = !!(window.KasirKitaPrint && typeof window.KasirKitaPrint.openRawBT === 'function');
    const showRawBT = hasBridgeRawBT || (Utils && typeof Utils.isNativeApp === 'function' && Utils.isNativeApp());

    App.openModal({
      title: `Struk ${sale.invoice}`,
      size: 'sm',
      body: `
        <div style="background:#f1f5f9;padding:12px;border-radius:10px;">
          ${html}
        </div>
        <p class="muted text-center mt-2" style="font-size:11.5px;margin-bottom:0;">
          Format thermal ${db.settings.paperSize === '80' ? '80mm' : '58mm'}
          ${canDirectBT && savedPrinter ? ` &bull; Printer: <b>${Utils.esc(savedPrinter.name)}</b> (<a href="#" id="rcp-change-bt">Ganti</a>)` : ''}
        </p>
      `,
      footer: `
        <button class="btn btn-outline btn-sm" id="rcp-copy-btn">${icon('copy')} Salin Teks</button>
        <button class="btn btn-whatsapp btn-sm" id="rcp-wa-btn">${icon('whatsapp')} Kirim WA</button>
        ${showRawBT ? `<button class="btn btn-soft btn-sm" id="rcp-rawbt-btn">${icon('printer')} RawBT</button>` : ''}
        ${canDirectBT ? `<button class="btn btn-primary btn-sm" id="rcp-bt-btn">${icon('printer')} Cetak BT</button>` : ''}
        <button class="btn btn-primary btn-sm" id="rcp-print-btn">${icon('printer')} Cetak / PDF</button>
      `
    });

    document.getElementById('rcp-print-btn').onclick = () => printReceipt(sale);
    const btBtn = document.getElementById('rcp-bt-btn');
    if (btBtn) {
      btBtn.onclick = () => printDirectBT(sale, false);
    }
    const changeBtLink = document.getElementById('rcp-change-bt');
    if (changeBtLink) {
      changeBtLink.onclick = (e) => {
        e.preventDefault();
        openBluetoothPicker(() => show(sale.id));
      };
    }
    const rawbtBtn = document.getElementById('rcp-rawbt-btn');
    if (rawbtBtn) {
      rawbtBtn.onclick = () => sendToRawBT(sale);
    }
    document.getElementById('rcp-copy-btn').onclick = () => {
      Utils.copyText(buildPlainText(sale)).then((ok) => {
        Utils.toast(ok ? 'Teks nota disalin ke clipboard!' : 'Gagal menyalin teks', ok ? 'success' : 'error');
      });
    };
    document.getElementById('rcp-wa-btn').onclick = () => {
      const text = encodeURIComponent(buildPlainText(sale));
      const url = waPhone ? `https://wa.me/${waPhone}?text=${text}` : `https://wa.me/?text=${text}`;
      window.open(url, '_blank');
    };
  }

  window.Receipt = { show, printReceipt, printDirectBT, buildPlainText };
})();
