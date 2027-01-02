(function () {
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  function rupiah(val, withPrefix = true) {
    const n = Math.round(Number(val) || 0);
    const neg = n < 0;
    const str = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '-' : '') + (withPrefix ? 'Rp ' : '') + str;
  }

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function dateOffsetISO(daysAgo) {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function isoDateOnly(iso) {
    if (!iso) return todayISO();
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatDate(iso, withTime = false) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    const base = `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    if (!withTime) return base;
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${base} ${hh}:${mm}`;
  }

  function formatDateLong(d = new Date()) {
    return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  }

  function formatShortDate(dateStr) {
    const parts = String(dateStr).split('-');
    if (parts.length !== 3) return dateStr;
    return `${Number(parts[2])} ${MONTHS[Number(parts[1]) - 1] || ''}`;
  }

  function normalizePhoneWA(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('0')) return '62' + digits.slice(1);
    if (digits.startsWith('62')) return digits;
    return '62' + digits;
  }

  function toast(msg, type = 'info') {
    const box = document.getElementById('toast-container');
    if (!box) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-6px)';
      el.style.transition = 'all 0.2s';
      setTimeout(() => el.remove(), 220);
    }, 2800);
  }

  function isNativeApp() {
    return !!(
      (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) ||
      window.KasirKitaPrint
    );
  }

  function utf8ToBase64(str) {
    try {
      return btoa(unescape(encodeURIComponent(str)));
    } catch (e) {
      return btoa(str);
    }
  }

  async function saveTextFileNative(filename, content, mimeType) {
    const cap = window.Capacitor;
    const Plugins = cap && cap.Plugins ? cap.Plugins : {};

    if (Plugins.Filesystem) {
      try {
        const res = await Plugins.Filesystem.writeFile({
          path: filename,
          data: content,
          directory: 'DOCUMENTS',
          encoding: 'utf8'
        });
        if (Plugins.Share) {
          await Plugins.Share.share({
            title: filename,
            url: res.uri,
            dialogTitle: 'Simpan atau Bagikan File'
          });
        } else {
          toast(`Disimpan di Dokumen: ${filename}`, 'success');
        }
        return true;
      } catch (err) {
        console.error('Filesystem write error:', err);
        toast('Gagal menyimpan file di perangkat: ' + (err.message || err), 'error');
        return false;
      }
    }

    if (window.KasirKitaPrint && typeof window.KasirKitaPrint.saveFile === 'function') {
      try {
        window.KasirKitaPrint.saveFile(filename, content, mimeType);
        return true;
      } catch (err) {
        console.error('Bridge save error:', err);
      }
    }

    return false;
  }

  async function saveBinaryFileNative(filename, base64Data, mimeType) {
    const cap = window.Capacitor;
    const Plugins = cap && cap.Plugins ? cap.Plugins : {};

    if (Plugins.Filesystem) {
      try {
        const res = await Plugins.Filesystem.writeFile({
          path: filename,
          data: base64Data,
          directory: 'DOCUMENTS'
        });
        if (Plugins.Share) {
          await Plugins.Share.share({
            title: filename,
            url: res.uri,
            dialogTitle: 'Simpan atau Bagikan File Excel'
          });
        } else {
          toast(`Disimpan di Dokumen: ${filename}`, 'success');
        }
        return true;
      } catch (err) {
        console.error('Filesystem binary write error:', err);
        toast('Gagal menyimpan file Excel: ' + (err.message || err), 'error');
        return false;
      }
    }

    return false;
  }

  function printDocument(html, opts = {}) {
    const jobName = opts.jobName || 'Dokumen-KasirKita';
    const css = opts.css || '';
    const bodyClass = opts.bodyClass || '';

    if (window.KasirKitaPrint && typeof window.KasirKitaPrint.printHtml === 'function') {
      const fullHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(jobName)}</title><style>${css}</style></head><body class="${esc(bodyClass)}">${html}</body></html>`;
      window.KasirKitaPrint.printHtml(fullHtml, jobName);
      return;
    }

    if (isNativeApp()) {
      toast('Gunakan tombol Cetak BT atau salin teks untuk cetak di mode APK.', 'info');
      return;
    }

    const area = document.getElementById('print-area');
    if (area) {
      area.innerHTML = html;
      if (bodyClass) bodyClass.split(/\s+/).forEach((c) => c && document.body.classList.add(c));
      window.print();
      setTimeout(() => {
        if (bodyClass) bodyClass.split(/\s+/).forEach((c) => c && document.body.classList.remove(c));
        area.innerHTML = '';
      }, 300);
    } else {
      window.print();
    }
  }

  async function exportCSV(filename, headers, rows) {
    const escapeCell = (v) => {
      const s = String(v ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };
    const lines = [headers.map(escapeCell).join(',')];
    rows.forEach((r) => lines.push(r.map(escapeCell).join(',')));
    const csvContent = '\uFEFF' + lines.join('\r\n');

    if (isNativeApp()) {
      const saved = await saveTextFileNative(filename, csvContent, 'text/csv');
      if (saved) return;
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function applyNumberFormats(ws, numCols, fmt = '#,##0') {
    if (!ws || !ws['!ref']) return;
    const range = XLSX.utils.decode_range(ws['!ref']);
    for (let r = range.s.r + 1; r <= range.e.r; r++) {
      numCols.forEach((c) => {
        const addr = XLSX.utils.encode_cell({ r, c });
        const cell = ws[addr];
        if (cell && typeof cell.v === 'number') {
          cell.t = 'n';
          cell.z = fmt;
        }
      });
    }
  }

  async function exportExcel(filename, sheets) {
    if (typeof XLSX === 'undefined') {
      toast('Library Excel (XLSX) belum termuat. Periksa koneksi atau index.html.', 'error');
      return;
    }
    const wb = XLSX.utils.book_new();
    sheets.forEach((sh) => {
      const ws = XLSX.utils.aoa_to_sheet(sh.data);
      if (Array.isArray(sh.cols)) ws['!cols'] = sh.cols.map((wch) => ({ wch }));
      if (Array.isArray(sh.merges)) ws['!merges'] = sh.merges;
      if (Array.isArray(sh.numCols)) applyNumberFormats(ws, sh.numCols, sh.numFmt || '#,##0');
      if (typeof sh.decorate === 'function') sh.decorate(ws, XLSX);
      XLSX.utils.book_append_sheet(wb, ws, sh.name.slice(0, 31));
    });

    if (isNativeApp()) {
      const b64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
      const saved = await saveBinaryFileNative(
        filename,
        b64,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      if (saved) return;
    }

    XLSX.writeFile(wb, filename);
  }

  async function downloadJSON(filename, obj) {
    const jsonContent = JSON.stringify(obj, null, 2);

    if (isNativeApp()) {
      const saved = await saveTextFileNative(filename, jsonContent, 'application/json');
      if (saved) return;
    }

    const blob = new Blob([jsonContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  function statusBadge(status) {
    const map = {
      Antri: 'badge-antri',
      Proses: 'badge-proses',
      Selesai: 'badge-selesai',
      Diambil: 'badge-diambil'
    };
    return `<span class="badge ${map[status] || 'badge-diambil'}">${esc(status)}</span>`;
  }

  function paymentBadge(status) {
    const map = {
      Lunas: 'badge-lunas',
      DP: 'badge-dp',
      Belum: 'badge-belum'
    };
    const label = status === 'Belum' ? 'Belum Lunas' : status;
    return `<span class="badge ${map[status] || 'badge-belum'}">${esc(label)}</span>`;
  }

  function initials(name) {
    const parts = String(name || 'KK').trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return String(name || 'KK').slice(0, 2).toUpperCase();
  }

  function svgBarChart(data, opts = {}) {
    const w = opts.width || 560;
    const h = opts.height || 220;
    const padL = 52;
    const padR = 16;
    const padT = 18;
    const padB = 34;
    const chartW = w - padL - padR;
    const chartH = h - padT - padB;
    const maxVal = Math.max(...data.map((d) => d.value), 1000);
    const barGap = 10;
    const barW = Math.max(12, (chartW - barGap * (data.length - 1)) / Math.max(data.length, 1));

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const y = padT + chartH - (chartH * i) / 4;
      const val = Math.round((maxVal * i) / 4);
      const shortVal = val >= 1000000 ? `${(val / 1000000).toFixed(1)}jt` : val >= 1000 ? `${Math.round(val / 1000)}rb` : val;
      grid += `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 3"/>`;
      grid += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="#64748b">${shortVal}</text>`;
    }

    let bars = '';
    data.forEach((d, idx) => {
      const x = padL + idx * (barW + barGap);
      const bh = Math.max(2, (d.value / maxVal) * chartH);
      const y = padT + chartH - bh;
      const fill = d.color || '#0f766e';
      bars += `<g>
        <rect x="${x}" y="${y}" width="${barW}" height="${bh}" rx="5" fill="${fill}">
          <title>${esc(d.label)}: ${rupiah(d.value)}</title>
        </rect>
        <text x="${x + barW / 2}" y="${h - 12}" text-anchor="middle" font-size="10.5" fill="#475569">${esc(d.label)}</text>
      </g>`;
    });

    return `<svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img">${grid}${bars}</svg>`;
  }

  window.Utils = {
    rupiah,
    esc,
    uid,
    todayISO,
    dateOffsetISO,
    isoDateOnly,
    formatDate,
    formatDateLong,
    formatShortDate,
    normalizePhoneWA,
    toast,
    isNativeApp,
    utf8ToBase64,
    printDocument,
    exportCSV,
    exportExcel,
    downloadJSON,
    copyText,
    statusBadge,
    paymentBadge,
    initials,
    svgBarChart
  };
})();
