const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3035;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function sendJSON(res, code, data) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);

  if (urlPath === '/api/health' && req.method === 'GET') {
    return sendJSON(res, 200, { ok: true, app: 'kasirkita' });
  }

  if (urlPath === '/api/db' && req.method === 'GET') {
    if (!fs.existsSync(DB_FILE)) {
      return sendJSON(res, 200, null);
    }
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(raw);
    } catch (err) {
      sendJSON(res, 500, { error: 'Gagal membaca database' });
    }
    return;
  }

  if (urlPath === '/api/db' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 20 * 1024 * 1024) {
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body);
        if (!parsed || !parsed.settings || !Array.isArray(parsed.products)) {
          return sendJSON(res, 400, { error: 'Format data tidak valid' });
        }
        fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), 'utf8');
        sendJSON(res, 200, { ok: true, savedAt: new Date().toISOString() });
      } catch (err) {
        sendJSON(res, 400, { error: 'JSON tidak valid' });
      }
    });
    return;
  }

  // Static files
  let relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  if (relPath.startsWith('data/') || relPath === 'server.js' || relPath.endsWith('.bat') || relPath.endsWith('.vbs') || relPath.endsWith('.ps1')) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  const filePath = path.join(ROOT, relPath);
  if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-cache, must-revalidate'
  });
  fs.createReadStream(filePath).pipe(res);
});

const { exec } = require('child_process');

server.on('error', (err) => {
  console.error('Server error:', err.message);
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} sudah dipakai. Tutup instance KasirKita sebelumnya atau jalankan stop-server.bat.`);
  }
  process.exit(1);
});

server.listen(PORT, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${PORT}`;
  console.log('');
  console.log('===============================================');
  console.log('  KasirKita - Aplikasi Kasir Offline (POS)');
  console.log(`  Buka browser: ${url}`);
  console.log(`  Database JSON: ${DB_FILE}`);
  console.log('===============================================');
  console.log('  Tekan Ctrl+C untuk menghentikan server.');
  console.log('');
  if (process.env.AUTO_OPEN === 'true' && process.platform === 'win32') {
    exec(`start "" "${url}"`);
  }
});
