(function () {
  let cart = [];
  let selectedCat = 'all';
  let searchQuery = '';
  let customerId = 'c_umum';
  let discount = 0;
  let orderStatus = 'Diambil';
  let orderNote = '';
  let initialized = false;

  function calcTotals() {
    const db = Store.get();
    const subtotal = cart.reduce((s, it) => s + Number(it.price) * Number(it.qty), 0);
    const totalCost = cart.reduce((s, it) => s + Number(it.cost || 0) * Number(it.qty), 0);
    const disc = Math.min(Math.max(0, Number(discount) || 0), subtotal);
    const afterDisc = subtotal - disc;
    const taxPct = Number(db.settings.taxPercent || 0);
    const tax = taxPct > 0 ? Math.round((afterDisc * taxPct) / 100) : 0;
    const total = afterDisc + tax;
    return { subtotal, totalCost, disc, taxPct, tax, total };
  }

  function addToCart(productId) {
    const db = Store.get();
    const prod = db.products.find((p) => p.id === productId);
    if (!prod) return;
    if (prod.type !== 'jasa' && Number(prod.stock) <= 0) {
      Utils.toast(`Stok "${prod.name}" habis!`, 'warning');
      return;
    }
    const existing = cart.find((c) => c.productId === prod.id);
    if (existing) {
      if (prod.type !== 'jasa' && existing.qty >= prod.stock) {
        Utils.toast(`Stok maksimal "${prod.name}" hanya ${prod.stock}`, 'warning');
        return;
      }
      existing.qty += 1;
    } else {
      cart.push({
        productId: prod.id,
        name: prod.name,
        type: prod.type,
        unit: prod.unit || 'pcs',
        cost: Number(prod.cost || 0),
        price: Number(prod.price || 0),
        qty: 1,
        note: ''
      });
      if (prod.type === 'jasa' && orderStatus === 'Diambil') {
        orderStatus = 'Antri';
      }
    }
    render(document.getElementById('view-container'));
  }

  function openCheckoutModal() {
    if (cart.length === 0) {
      Utils.toast('Keranjang masih kosong!', 'warning');
      return;
    }
    const db = Store.get();
    const { subtotal, totalCost, disc, tax, total } = calcTotals();
    const customer = db.customers.find((c) => c.id === customerId) || db.customers[0];

    let payMode = 'lunas'; // lunas | nontunai | dp
    let method = 'Tunai';
    let cashInput = total;
    let dueDate = Utils.dateOffsetISO(-7);

    const renderModalBody = () => {
      const paidVal = Number(cashInput) || 0;
      const change = payMode === 'lunas' ? Math.max(0, paidVal - total) : 0;
      const remaining = payMode === 'dp' ? Math.max(0, total - paidVal) : 0;
      const quickAmounts = [total, 20000, 50000, 100000, 200000].filter((v, idx, arr) => v >= total * 0.25 && arr.indexOf(v) === idx);

      return `
        <div class="card" style="background:var(--primary-soft);border-color:#99f6e4;margin-bottom:14px;">
          <div class="card-body" style="padding:12px 15px;display:flex;justify-content:space-between;align-items:center;">
            <div>
              <div class="muted" style="font-size:12px;">Total Tagihan (${cart.reduce((s, i) => s + i.qty, 0)} item)</div>
              <div style="font-size:24px;font-weight:800;color:var(--primary);">${Utils.rupiah(total)}</div>
            </div>
            <div class="text-right" style="font-size:12px;">
              <div class="fw-600">${Utils.esc(customer ? customer.name : 'Pelanggan Umum')}</div>
              <div class="muted">Progres: ${Utils.esc(orderStatus)}</div>
            </div>
          </div>
        </div>

        <label class="form-label mb-1" style="display:block;">Skema Pembayaran</label>
        <div class="pay-mode-grid mb-2">
          <button type="button" class="pay-mode-btn ${payMode === 'lunas' ? 'active' : ''}" data-mode="lunas">Tunai (Lunas)</button>
          <button type="button" class="pay-mode-btn ${payMode === 'nontunai' ? 'active' : ''}" data-mode="nontunai">Non-Tunai</button>
          <button type="button" class="pay-mode-btn ${payMode === 'dp' ? 'active' : ''}" data-mode="dp">DP / Cicilan</button>
        </div>

        ${payMode === 'nontunai' ? `
          <div class="form-group mb-2">
            <label class="form-label">Metode Non-Tunai</label>
            <select id="co-method" class="form-control">
              <option value="QRIS" ${method === 'QRIS' ? 'selected' : ''}>QRIS</option>
              <option value="Transfer" ${method === 'Transfer' ? 'selected' : ''}>Transfer Bank</option>
              <option value="E-Wallet" ${method === 'E-Wallet' ? 'selected' : ''}>E-Wallet (GoPay/OVO/DANA)</option>
              <option value="Debit" ${method === 'Debit' ? 'selected' : ''}>Kartu Debit</option>
            </select>
          </div>
        ` : ''}

        ${payMode === 'lunas' ? `
          <div class="form-group mb-2">
            <label class="form-label">Uang Diterima (Rp)</label>
            <input type="number" id="co-cash" class="form-control" style="font-size:18px;font-weight:700;" value="${cashInput}" min="0" />
            <div class="quick-cash-row">
              ${quickAmounts.map((a) => `<button type="button" class="quick-cash-btn" data-cash="${a}">${a === total ? 'Uang Pas' : Utils.rupiah(a, false)}</button>`).join('')}
            </div>
          </div>
          <div class="alert ${paidVal >= total ? 'alert-success' : 'alert-warning'}" id="co-feedback">
            <strong>Kembalian: ${Utils.rupiah(change)}</strong>
            ${paidVal < total ? ` — Kurang ${Utils.rupiah(total - paidVal)} (gunakan mode DP / Cicilan jika belum lunas)` : ''}
          </div>
        ` : ''}

        ${payMode === 'dp' ? `
          <div class="form-grid mb-2">
            <div class="form-group">
              <label class="form-label">Uang Muka / DP (Rp)</label>
              <input type="number" id="co-cash" class="form-control" value="${cashInput}" min="0" max="${total}" />
            </div>
            <div class="form-group">
              <label class="form-label">Metode DP</label>
              <select id="co-method" class="form-control">
                <option value="Tunai" ${method === 'Tunai' ? 'selected' : ''}>Tunai</option>
                <option value="Transfer" ${method === 'Transfer' ? 'selected' : ''}>Transfer</option>
                <option value="QRIS" ${method === 'QRIS' ? 'selected' : ''}>QRIS</option>
                <option value="Tempo" ${method === 'Tempo' ? 'selected' : ''}>Kasbon / Tanpa DP</option>
              </select>
            </div>
            <div class="form-group full">
              <label class="form-label">Jatuh Tempo Pelunasan</label>
              <input type="date" id="co-due" class="form-control" value="${dueDate}" />
            </div>
          </div>
          <div class="alert alert-warning" id="co-feedback">
            <strong>Sisa Piutang Pelanggan: ${Utils.rupiah(remaining)}</strong>
            ${customerId === 'c_umum' ? '<br><small>Disarankan pilih nama pelanggan di keranjang agar mudah ditagih.</small>' : ''}
          </div>
        ` : ''}

        <div class="form-group mt-2">
          <label class="form-label">Status Progres Pesanan</label>
          <select id="co-status" class="form-control">
            <option value="Diambil" ${orderStatus === 'Diambil' ? 'selected' : ''}>Diambil (Selesai / Ritel Langsung)</option>
            <option value="Antri" ${orderStatus === 'Antri' ? 'selected' : ''}>Antri</option>
            <option value="Proses" ${orderStatus === 'Proses' ? 'selected' : ''}>Proses</option>
            <option value="Selesai" ${orderStatus === 'Selesai' ? 'selected' : ''}>Selesai (Siap Diambil)</option>
          </select>
        </div>
      `;
    };

    const bindModal = () => {
      const bodyEl = document.getElementById('modal-body');
      bodyEl.innerHTML = renderModalBody();

      bodyEl.querySelectorAll('[data-mode]').forEach((btn) => {
        btn.onclick = () => {
          payMode = btn.dataset.mode;
          if (payMode === 'lunas') { method = 'Tunai'; cashInput = total; }
          if (payMode === 'nontunai') { method = 'QRIS'; cashInput = total; }
          if (payMode === 'dp') { method = 'Tunai'; cashInput = Math.round(total / 2); }
          bindModal();
        };
      });

      const methodEl = bodyEl.querySelector('#co-method');
      if (methodEl) {
        methodEl.onchange = () => {
          method = methodEl.value;
          if (method === 'Tempo') {
            cashInput = 0;
            bindModal();
          }
        };
      }

      const cashEl = bodyEl.querySelector('#co-cash');
      if (cashEl) {
        cashEl.oninput = () => {
          cashInput = Number(cashEl.value) || 0;
          const fb = bodyEl.querySelector('#co-feedback');
          if (fb && payMode === 'lunas') {
            const ch = Math.max(0, cashInput - total);
            fb.className = `alert ${cashInput >= total ? 'alert-success' : 'alert-warning'}`;
            fb.innerHTML = `<strong>Kembalian: ${Utils.rupiah(ch)}</strong>${cashInput < total ? ` — Kurang ${Utils.rupiah(total - cashInput)}` : ''}`;
          }
          if (fb && payMode === 'dp') {
            const rem = Math.max(0, total - cashInput);
            fb.innerHTML = `<strong>Sisa Piutang Pelanggan: ${Utils.rupiah(rem)}</strong>`;
          }
        };
      }

      bodyEl.querySelectorAll('[data-cash]').forEach((btn) => {
        btn.onclick = () => {
          cashInput = Number(btn.dataset.cash);
          bindModal();
        };
      });

      const dueEl = bodyEl.querySelector('#co-due');
      if (dueEl) dueEl.onchange = () => { dueDate = dueEl.value; };

      const stEl = bodyEl.querySelector('#co-status');
      if (stEl) stEl.onchange = () => { orderStatus = stEl.value; };
    };

    App.openModal({
      title: 'Pembayaran & Simpan Transaksi',
      body: '',
      footer: `
        <button class="btn btn-outline" onclick="App.closeModal()">Batal</button>
        <button class="btn btn-primary" id="co-submit-btn">${icon('check')} Simpan & Lihat Struk</button>
      `
    });
    bindModal();

    document.getElementById('co-submit-btn').onclick = () => {
      const paidVal = Number(cashInput) || 0;
      if (payMode === 'lunas' && paidVal < total) {
        Utils.toast('Uang tunai kurang! Pilih DP / Cicilan untuk bayar sebagian.', 'warning');
        return;
      }
      if (payMode === 'dp' && paidVal >= total) {
        payMode = 'lunas';
      }

      const finalMethod = payMode === 'lunas' ? 'Tunai' : method;
      const changeAmount = payMode === 'lunas' ? Math.max(0, paidVal - total) : 0;
      const remainingAmount = payMode === 'dp' ? Math.max(0, total - paidVal) : 0;
      const paymentStatus = remainingAmount <= 0 ? 'Lunas' : paidVal > 0 ? 'DP' : 'Belum';

      const sale = Store.addSale({
        customerId,
        customerName: customer ? customer.name : 'Pelanggan Umum',
        cashier: App.currentUser().name,
        items: cart.map((c) => ({ ...c })),
        subtotal,
        discount: disc,
        tax,
        total,
        totalCost,
        paidAmount: payMode === 'nontunai' ? total : paidVal,
        changeAmount,
        remainingAmount,
        paymentMethod: finalMethod,
        paymentStatus,
        orderStatus,
        dueDate: remainingAmount > 0 ? dueDate : '',
        note: orderNote
      });

      cart = [];
      discount = 0;
      orderNote = '';
      orderStatus = db.settings.defaultOrderStatus || 'Diambil';
      customerId = 'c_umum';

      App.closeModal();
      Utils.toast(`Transaksi ${sale.invoice} berhasil disimpan!`, 'success');
      render(document.getElementById('view-container'));
      App.refreshChrome();
      Receipt.show(sale.id);
    };
  }

  function quickAddCustomer() {
    App.openModal({
      title: 'Tambah Pelanggan Cepat',
      size: 'sm',
      body: `
        <div class="form-group mb-2">
          <label class="form-label">Nama Pelanggan *</label>
          <input id="qc-name" class="form-control" placeholder="Contoh: Ibu Ani" />
        </div>
        <div class="form-group mb-2">
          <label class="form-label">No. HP / WhatsApp</label>
          <input id="qc-phone" class="form-control" placeholder="0812xxxxxxxx" />
        </div>
        <div class="form-group">
          <label class="form-label">Alamat</label>
          <input id="qc-addr" class="form-control" placeholder="Opsional" />
        </div>
      `,
      footer: `
        <button class="btn btn-outline" onclick="App.closeModal()">Batal</button>
        <button class="btn btn-primary" id="qc-save">Simpan</button>
      `
    });
    document.getElementById('qc-save').onclick = () => {
      const name = document.getElementById('qc-name').value.trim();
      if (!name) return Utils.toast('Nama pelanggan wajib diisi', 'warning');
      const id = Utils.uid('c');
      Store.mutate((db) => {
        db.customers.push({
          id,
          name,
          phone: document.getElementById('qc-phone').value.trim(),
          address: document.getElementById('qc-addr').value.trim(),
          note: ''
        });
      });
      customerId = id;
      App.closeModal();
      Utils.toast(`Pelanggan "${name}" ditambahkan`, 'success');
      render(document.getElementById('view-container'));
    };
  }

  function render(container) {
    const db = Store.get();
    if (!initialized) {
      orderStatus = db.settings.defaultOrderStatus || 'Diambil';
      initialized = true;
    }
    const { subtotal, disc, taxPct, tax, total } = calcTotals();
    const q = searchQuery.toLowerCase().trim();
    const filteredProducts = db.products.filter((p) => {
      if (p.active === false) return false;
      if (selectedCat !== 'all' && p.categoryId !== selectedCat) return false;
      if (q && !(`${p.name} ${p.sku || ''}`).toLowerCase().includes(q)) return false;
      return true;
    });

    container.innerHTML = `
      <div class="pos-layout">
        <!-- Left Catalog -->
        <div class="pos-catalog">
          <div class="card" style="padding:12px;">
            <div class="flex gap-2 items-center flex-wrap">
              <div class="search-box">
                ${icon('search')}
                <input id="pos-search" class="form-control" placeholder="Cari nama produk, jasa, atau kode/SKU (Enter untuk tambah)..." value="${Utils.esc(searchQuery)}" />
              </div>
              <button class="btn btn-outline btn-sm" id="pos-clear-search">Reset</button>
            </div>
            <div class="chip-row mt-2">
              <button class="chip ${selectedCat === 'all' ? 'active' : ''}" data-cat="all">Semua (${db.products.length})</button>
              ${db.categories.map((c) => `
                <button class="chip ${selectedCat === c.id ? 'active' : ''}" data-cat="${c.id}">${Utils.esc(c.name)}</button>
              `).join('')}
            </div>
          </div>

          ${filteredProducts.length === 0
            ? `<div class="card"><div class="empty-state"><div class="empty-icon">📦</div><p>Produk/jasa tidak ditemukan.</p></div></div>`
            : `<div class="product-grid">
                ${filteredProducts.map((p) => {
                  const inCart = cart.find((c) => c.productId === p.id);
                  const out = p.type !== 'jasa' && Number(p.stock) <= 0;
                  return `
                    <button type="button" class="product-tile ${out ? 'out-of-stock' : ''}" data-add-prod="${p.id}">
                      ${inCart ? `<span class="tile-qty-badge">${inCart.qty}</span>` : ''}
                      <div class="product-emoji">${p.emoji || (p.type === 'jasa' ? '🛠️' : '📦')}</div>
                      <div class="product-tile-title">${Utils.esc(p.name)}</div>
                      <div class="product-tile-price">${Utils.rupiah(p.price)}</div>
                      <div class="product-tile-meta">
                        <span>${Utils.esc(p.sku || '')}</span>
                        <span class="${out ? 'text-danger fw-600' : ''}">
                          ${p.type === 'jasa' ? 'Jasa' : out ? 'Habis' : `Stok ${p.stock}`}
                        </span>
                      </div>
                    </button>
                  `;
                }).join('')}
              </div>`}
        </div>

        <!-- Right Cart -->
        <aside class="pos-cart">
          <div class="cart-header">
            <h3>${icon('cart')} Keranjang (${cart.reduce((s, i) => s + i.qty, 0)})</h3>
            ${cart.length ? `<button class="btn btn-ghost btn-sm text-danger" id="cart-clear-btn">Kosongkan</button>` : ''}
          </div>

          <div class="cart-customer">
            <div class="flex gap-1 items-center">
              <select id="cart-customer" class="form-control" style="padding:7px 10px;font-size:13px;">
                ${db.customers.map((c) => `<option value="${c.id}" ${c.id === customerId ? 'selected' : ''}>${Utils.esc(c.name)}${c.phone ? ` (${c.phone})` : ''}</option>`).join('')}
              </select>
              <button class="btn btn-soft btn-sm" id="cart-add-cust" title="Tambah Pelanggan Baru">${icon('plus')}</button>
            </div>
          </div>

          <div class="cart-items">
            ${cart.length === 0
              ? `<div class="cart-empty">
                  <div style="font-size:32px;margin-bottom:6px;">🛒</div>
                  Klik produk atau jasa di sebelah kiri untuk menambah ke keranjang.
                </div>`
              : cart.map((it, idx) => `
                <div class="cart-item">
                  <div class="cart-item-top">
                    <div>
                      <div class="cart-item-name">${Utils.esc(it.name)}</div>
                      <div class="cart-item-price">${Utils.rupiah(it.price)} / ${Utils.esc(it.unit)}</div>
                    </div>
                    <button class="icon-btn" style="width:26px;height:26px;font-size:16px;" data-rem-idx="${idx}" title="Hapus">&times;</button>
                  </div>
                  <div class="cart-item-bottom">
                    <div class="qty-stepper">
                      <button type="button" data-dec-idx="${idx}">-</button>
                      <input type="number" min="1" value="${it.qty}" data-qty-idx="${idx}" />
                      <button type="button" data-inc-idx="${idx}">+</button>
                    </div>
                    <div class="fw-700">${Utils.rupiah(it.price * it.qty)}</div>
                  </div>
                  <input type="text" class="form-control" style="padding:5px 8px;font-size:11.5px;" placeholder="Catatan item (opsional)" value="${Utils.esc(it.note)}" data-note-idx="${idx}" />
                </div>
              `).join('')}
          </div>

          <div class="cart-summary">
            <div class="summary-row">
              <span class="muted">Subtotal</span>
              <span class="fw-600">${Utils.rupiah(subtotal)}</span>
            </div>
            <div class="summary-row">
              <span class="muted">Diskon (Rp)</span>
              <input type="number" id="cart-discount" class="form-control text-right" style="width:120px;padding:4px 8px;font-size:12.5px;" value="${discount || ''}" placeholder="0" min="0" />
            </div>
            ${taxPct > 0 ? `
              <div class="summary-row">
                <span class="muted">Pajak (${taxPct}%)</span>
                <span>${Utils.rupiah(tax)}</span>
              </div>
            ` : ''}
            <div class="summary-total">
              <span>TOTAL</span>
              <span>${Utils.rupiah(total)}</span>
            </div>

            <div class="cart-quick-opts">
              <select id="cart-status" class="form-control" style="padding:6px 8px;font-size:12px;" title="Status progres pesanan">
                <option value="Diambil" ${orderStatus === 'Diambil' ? 'selected' : ''}>Langsung / Diambil</option>
                <option value="Antri" ${orderStatus === 'Antri' ? 'selected' : ''}>Progres: Antri</option>
                <option value="Proses" ${orderStatus === 'Proses' ? 'selected' : ''}>Progres: Proses</option>
                <option value="Selesai" ${orderStatus === 'Selesai' ? 'selected' : ''}>Progres: Selesai</option>
              </select>
              <input type="text" id="cart-note" class="form-control" style="padding:6px 8px;font-size:12px;" placeholder="Catatan nota..." value="${Utils.esc(orderNote)}" />
            </div>

            <button class="btn btn-primary btn-lg btn-block mt-2" id="cart-pay-btn" ${cart.length === 0 ? 'disabled' : ''}>
              ${icon('cash')} Bayar &bull; ${Utils.rupiah(total)}
            </button>
          </div>
        </aside>
      </div>
    `;

    // Events
    const searchEl = container.querySelector('#pos-search');
    searchEl.oninput = () => {
      searchQuery = searchEl.value;
      const pos = searchEl.selectionStart;
      render(container);
      const next = container.querySelector('#pos-search');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    };
    searchEl.onkeydown = (e) => {
      if (e.key === 'Enter' && searchQuery.trim()) {
        const exact = db.products.find((p) => (p.sku || '').toLowerCase() === searchQuery.trim().toLowerCase());
        const target = exact || filteredProducts[0];
        if (target) {
          addToCart(target.id);
          searchQuery = '';
        }
      }
    };

    container.querySelector('#pos-clear-search').onclick = () => {
      searchQuery = '';
      selectedCat = 'all';
      render(container);
    };

    container.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.onclick = () => { selectedCat = btn.dataset.cat; render(container); };
    });

    container.querySelectorAll('[data-add-prod]').forEach((btn) => {
      btn.onclick = () => addToCart(btn.dataset.addProd);
    });

    const clearBtn = container.querySelector('#cart-clear-btn');
    if (clearBtn) clearBtn.onclick = () => { cart = []; discount = 0; render(container); };

    container.querySelector('#cart-customer').onchange = (e) => { customerId = e.target.value; };
    container.querySelector('#cart-add-cust').onclick = quickAddCustomer;
    container.querySelector('#cart-status').onchange = (e) => { orderStatus = e.target.value; };
    container.querySelector('#cart-note').oninput = (e) => { orderNote = e.target.value; };
    container.querySelector('#cart-discount').oninput = (e) => {
      discount = Math.max(0, Number(e.target.value) || 0);
      const t = calcTotals();
      container.querySelector('.summary-total span:last-child').textContent = Utils.rupiah(t.total);
      container.querySelector('#cart-pay-btn').innerHTML = `${icon('cash')} Bayar &bull; ${Utils.rupiah(t.total)}`;
    };

    container.querySelectorAll('[data-rem-idx]').forEach((btn) => {
      btn.onclick = () => { cart.splice(Number(btn.dataset.remIdx), 1); render(container); };
    });
    container.querySelectorAll('[data-dec-idx]').forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.decIdx);
        if (cart[idx].qty <= 1) cart.splice(idx, 1);
        else cart[idx].qty -= 1;
        render(container);
      };
    });
    container.querySelectorAll('[data-inc-idx]').forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.incIdx);
        const prod = db.products.find((p) => p.id === cart[idx].productId);
        if (prod && prod.type !== 'jasa' && cart[idx].qty >= prod.stock) {
          return Utils.toast(`Stok tersisa ${prod.stock}`, 'warning');
        }
        cart[idx].qty += 1;
        render(container);
      };
    });
    container.querySelectorAll('[data-qty-idx]').forEach((inp) => {
      inp.onchange = () => {
        const idx = Number(inp.dataset.qtyIdx);
        const val = Math.max(1, Number(inp.value) || 1);
        const prod = db.products.find((p) => p.id === cart[idx].productId);
        cart[idx].qty = prod && prod.type !== 'jasa' ? Math.min(val, prod.stock) : val;
        render(container);
      };
    });
    container.querySelectorAll('[data-note-idx]').forEach((inp) => {
      inp.oninput = () => { cart[Number(inp.dataset.noteIdx)].note = inp.value; };
    });

    container.querySelector('#cart-pay-btn').onclick = openCheckoutModal;
  }

  function clearCart() {
    cart = [];
    selectedCat = 'all';
    searchQuery = '';
    customerId = 'c_umum';
    discount = 0;
    orderNote = '';
  }

  window.Views = window.Views || {};
  window.Views.pos = { render, clearCart };
})();
