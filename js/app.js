(function () {
  const ROUTE_META = {
    dashboard: { title: 'Dashboard', sub: 'Ringkasan usaha, omzet & pesanan aktif', icon: 'dashboard', ownerOnly: false },
    pos: { title: 'Kasir', sub: 'Transaksi penjualan cepat, jasa & pesanan', icon: 'pos', ownerOnly: false },
    orders: { title: 'Transaksi & Progres', sub: 'Riwayat nota, pelunasan & status kerja (Antri → Diambil)', icon: 'orders', ownerOnly: false },
    products: { title: 'Produk & Stok', sub: 'Kelola barang, jasa, bahan baku & stok opname', icon: 'products', ownerOnly: true },
    finance: { title: 'Keuangan', sub: 'Arus kas, pengeluaran, pembelian & utang-piutang', icon: 'wallet', ownerOnly: true },
    contacts: { title: 'Pelanggan & Supplier', sub: 'Buku kontak, riwayat belanja & saldo piutang/utang', icon: 'users', ownerOnly: false },
    reports: { title: 'Laporan', sub: 'Rekap penjualan, laba bersih, terlaris & export CSV', icon: 'chart', ownerOnly: true },
    settings: { title: 'Pengaturan', sub: 'Profil toko, struk thermal, multi-user & backup JSON', icon: 'settings', ownerOnly: true }
  };

  let activeRoute = 'pos';
  let activeUser = null;
  let pinBuffer = '';
  let pinTargetUserId = null;

  function currentUser() {
    if (activeUser) return activeUser;
    const db = Store.get();
    return db.users[0] || { id: 'u_owner', name: 'Owner', role: 'owner' };
  }

  function isOwner() {
    return currentUser().role === 'owner';
  }

  function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-backdrop').classList.remove('open');
  }

  function openSidebar() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebar-backdrop').classList.add('open');
  }

  function refreshChrome() {
    const db = Store.get();
    const st = db.settings;
    const user = currentUser();

    // Brand
    const logoHTML = st.logo ? `<img src="${st.logo}" alt="Logo" />` : Utils.initials(st.storeName);
    document.getElementById('sidebar-logo').innerHTML = logoHTML;
    document.getElementById('pin-logo').innerHTML = logoHTML;
    document.getElementById('sidebar-store-name').textContent = st.storeName;
    document.getElementById('pin-store-name').textContent = st.storeName;
    document.title = `${st.storeName} — Kasir Offline`;

    // User card
    document.getElementById('sidebar-user-avatar').textContent = Utils.initials(user.name).slice(0, 1);
    document.getElementById('sidebar-user-name').textContent = user.name;
    document.getElementById('sidebar-user-role').textContent = user.role === 'owner' ? 'Owner / Admin' : 'Kasir';
    document.getElementById('sidebar-user-icon').innerHTML = icon('switchUser');

    // Storage badge
    const sp = document.getElementById('storage-indicator');
    const sl = document.getElementById('storage-label');
    if (Store.isServerMode()) {
      sp.classList.remove('local');
      sl.textContent = 'Offline • Server Lokal';
    } else {
      sp.classList.add('local');
      sl.textContent = 'Offline • Lokal Browser';
    }

    // Active orders & piutang badges
    const activeOrdersCount = db.sales.filter((s) => s.orderStatus === 'Antri' || s.orderStatus === 'Proses' || s.orderStatus === 'Selesai').length;
    const piutangCount = db.sales.filter((s) => Number(s.remainingAmount || 0) > 0).length;

    const navSections = [
      { label: 'Operasional', items: ['dashboard', 'pos', 'orders', 'contacts'] },
      { label: 'Manajemen', items: ['products', 'finance', 'reports', 'settings'] }
    ];

    const navEl = document.getElementById('sidebar-nav');
    navEl.innerHTML = navSections.map((sec) => {
      const visible = sec.items.filter((k) => !ROUTE_META[k].ownerOnly || isOwner());
      if (!visible.length) return '';
      return `
        <div class="nav-section-label">${sec.label}</div>
        ${visible.map((k) => {
          const m = ROUTE_META[k];
          let badge = '';
          if (k === 'orders' && activeOrdersCount > 0) badge = `<span class="nav-badge">${activeOrdersCount}</span>`;
          if (k === 'finance' && piutangCount > 0) badge = `<span class="nav-badge" style="background:#f59e0b;">${piutangCount}</span>`;
          return `
            <button type="button" class="nav-item ${activeRoute === k ? 'active' : ''}" data-route="${k}">
              ${icon(m.icon)}
              <span>${m.title}</span>
              ${badge}
            </button>
          `;
        }).join('')}
      `;
    }).join('');

    navEl.querySelectorAll('[data-route]').forEach((btn) => {
      btn.onclick = () => {
        navigate(btn.dataset.route);
        closeSidebar();
      };
    });

    // Bottom mobile nav
    const bItems = isOwner()
      ? ['dashboard', 'pos', 'orders', 'products', 'finance']
      : ['dashboard', 'pos', 'orders', 'contacts'];
    const bnav = document.getElementById('bottom-nav');
    bnav.innerHTML = bItems.map((k) => {
      const short = { dashboard: 'Home', pos: 'Kasir', orders: 'Pesanan', products: 'Stok', finance: 'Kas', contacts: 'Kontak' }[k];
      return `
        <button type="button" class="bnav-item ${activeRoute === k ? 'active' : ''}" data-route="${k}">
          ${icon(ROUTE_META[k].icon)}
          <span>${short}</span>
        </button>
      `;
    }).join('');
    bnav.querySelectorAll('[data-route]').forEach((btn) => {
      btn.onclick = () => navigate(btn.dataset.route);
    });

    // Topbar date
    document.getElementById('topbar-date').textContent = Utils.formatDateLong();
  }

  function navigate(route) {
    if (!ROUTE_META[route]) route = 'pos';
    if (ROUTE_META[route].ownerOnly && !isOwner()) {
      Utils.toast('Menu ini khusus Owner / Admin.', 'warning');
      return;
    }
    activeRoute = route;
    const meta = ROUTE_META[route];
    document.getElementById('page-title').textContent = meta.title;
    document.getElementById('page-subtitle').textContent = meta.sub;

    refreshChrome();
    const container = document.getElementById('view-container');
    const view = window.Views && window.Views[route];
    if (view && typeof view.render === 'function') {
      view.render(container);
    }
    window.scrollTo({ top: 0 });
  }

  function openModal({ title, body, footer, size }) {
    const root = document.getElementById('modal-root');
    const dlg = document.getElementById('modal-dialog');
    dlg.className = `modal-dialog ${size ? 'modal-' + size : ''}`;
    document.getElementById('modal-title').textContent = title || '';
    document.getElementById('modal-body').innerHTML = body || '';
    document.getElementById('modal-footer').innerHTML = footer || '';
    root.classList.remove('hidden');
  }

  function closeModal() {
    document.getElementById('modal-root').classList.add('hidden');
  }

  // PIN Lock Screen
  function showPinScreen() {
    const db = Store.get();
    if (!pinTargetUserId || !db.users.some((u) => u.id === pinTargetUserId)) {
      pinTargetUserId = db.users[0]?.id;
    }
    pinBuffer = '';
    const screen = document.getElementById('pin-screen');
    screen.classList.remove('hidden');
    screen.setAttribute('aria-hidden', 'false');
    renderPinUI();
  }

  function hidePinScreen() {
    const screen = document.getElementById('pin-screen');
    screen.classList.add('hidden');
    screen.setAttribute('aria-hidden', 'true');
  }

  function renderPinUI() {
    const db = Store.get();
    const list = document.getElementById('pin-user-list');
    list.innerHTML = db.users.map((u) => `
      <button type="button" class="pin-user-btn ${u.id === pinTargetUserId ? 'active' : ''}" data-pin-user="${u.id}">
        ${Utils.esc(u.name)} (${u.role === 'owner' ? 'Owner' : 'Kasir'})
      </button>
    `).join('');
    list.querySelectorAll('[data-pin-user]').forEach((b) => {
      b.onclick = () => {
        pinTargetUserId = b.dataset.pinUser;
        pinBuffer = '';
        document.getElementById('pin-error').textContent = '';
        renderPinUI();
      };
    });

    const dots = document.querySelectorAll('#pin-dots span');
    dots.forEach((d, i) => d.classList.toggle('filled', i < pinBuffer.length));
  }

  function handlePinKey(key) {
    const db = Store.get();
    const err = document.getElementById('pin-error');
    err.textContent = '';
    if (key === 'clear') { pinBuffer = ''; renderPinUI(); return; }
    if (key === 'back') { pinBuffer = pinBuffer.slice(0, -1); renderPinUI(); return; }
    if (pinBuffer.length >= 4) return;
    pinBuffer += key;
    renderPinUI();
    if (pinBuffer.length === 4) {
      const target = db.users.find((u) => u.id === pinTargetUserId);
      if (target && target.pin === pinBuffer) {
        activeUser = target;
        hidePinScreen();
        Utils.toast(`Selamat datang, ${target.name}!`, 'success');
        if (ROUTE_META[activeRoute].ownerOnly && !isOwner()) activeRoute = 'pos';
        navigate(activeRoute);
      } else {
        err.textContent = 'PIN salah, silakan coba lagi.';
        setTimeout(() => { pinBuffer = ''; renderPinUI(); }, 320);
      }
    }
  }

  async function boot() {
    document.getElementById('menu-toggle-btn').innerHTML = icon('menu');
    document.getElementById('sidebar-close-btn').innerHTML = icon('close');
    document.getElementById('quick-sale-icon').innerHTML = icon('pos');

    document.getElementById('menu-toggle-btn').onclick = openSidebar;
    document.getElementById('sidebar-close-btn').onclick = closeSidebar;
    document.getElementById('sidebar-backdrop').onclick = closeSidebar;
    document.getElementById('quick-new-sale-btn').onclick = () => navigate('pos');
    document.getElementById('modal-close-btn').onclick = closeModal;
    document.getElementById('modal-root').onclick = (e) => {
      if (e.target.id === 'modal-root') closeModal();
    };
    document.getElementById('switch-user-btn').onclick = showPinScreen;
    document.querySelectorAll('[data-pin]').forEach((btn) => {
      btn.onclick = () => handlePinKey(btn.dataset.pin);
    });

    await Store.init();
    const db = Store.get();
    activeUser = db.users[0] || null;
    refreshChrome();
    navigate('dashboard');

    if (db.settings.requirePin) {
      showPinScreen();
    }

    // Avoid stale Service Worker cache on local Node.js server (127.0.0.1 / localhost)
    if ('serviceWorker' in navigator && (location.protocol === 'http:' || location.protocol === 'https:')) {
      const isLocalServer = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
      if (isLocalServer) {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((r) => r.unregister());
        }).catch(() => {});
        if (window.caches && caches.keys) {
          caches.keys().then((keys) => keys.forEach((k) => caches.delete(k))).catch(() => {});
        }
      } else {
        navigator.serviceWorker.register('sw.js').then((reg) => reg.update()).catch(() => {});
      }
    }
  }

  window.App = {
    navigate,
    refreshChrome,
    openModal,
    closeModal,
    currentUser,
    isOwner
  };

  document.addEventListener('DOMContentLoaded', boot);
})();
