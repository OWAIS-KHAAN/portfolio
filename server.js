const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { URL } = require('url');
const crypto = require('crypto');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 3000);
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || crypto.randomBytes(24).toString('hex');
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'messages.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, '[]');

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.ico': 'image/x-icon'
};

function readMessages() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeMessages(messages) {
  fs.writeFileSync(DB_FILE, JSON.stringify(messages, null, 2));
}

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  response.end(JSON.stringify(payload));
}

function showWindowsNotification(name, subject) {
  if (process.platform !== 'win32') return;
  const script = `
Add-Type -AssemblyName System.Windows.Forms
$notify = New-Object System.Windows.Forms.NotifyIcon
$notify.Icon = [System.Drawing.SystemIcons]::Information
$notify.Visible = $true
$notify.BalloonTipTitle = 'New portfolio message'
$notify.BalloonTipText = '${String(name).replace(/'/g, "''")} - ${String(subject).replace(/'/g, "''")}'
$notify.ShowBalloonTip(8000)
Start-Sleep -Seconds 9
$notify.Dispose()
`;
  execFile('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', script], () => {});
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.on('data', chunk => {
      body += chunk;
      if (body.length > 100000) {
        request.destroy();
        reject(new Error('Request too large'));
      }
    });
    request.on('end', () => resolve(body));
    request.on('error', reject);
  });
}

function authorized(request) {
  const url = new URL(request.url, 'http://localhost');
  const token = url.searchParams.get('token') || request.headers['x-admin-token'];
  return token === ADMIN_TOKEN;
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');

  if (request.method === 'POST' && url.pathname === '/api/messages') {
    try {
      const body = await readBody(request);
      const data = JSON.parse(body || '{}');
      const name = String(data.name || '').trim();
      const email = String(data.email || '').trim();
      const subject = String(data.subject || '').trim();
      const message = String(data.message || '').trim();

      if (!name || !email || !subject || !message) {
        sendJson(response, 400, { error: 'All fields are required.' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        sendJson(response, 400, { error: 'Enter a valid email address.' });
        return;
      }

      const messages = readMessages();
      const entry = {
        id: Date.now().toString(36),
        name: name.slice(0, 100),
        email: email.slice(0, 160),
        subject: subject.slice(0, 160),
        message: message.slice(0, 5000),
        read: false,
        createdAt: new Date().toISOString()
      };
      messages.unshift(entry);
      writeMessages(messages);
      showWindowsNotification(entry.name, entry.subject);
      sendJson(response, 201, { success: true, id: entry.id });
    } catch (error) {
      sendJson(response, 400, { error: error.message || 'Could not save message.' });
    }
    return;
  }

  if (url.pathname === '/api/messages') {
    if (!authorized(request)) {
      sendJson(response, 401, { error: 'Unauthorized' });
      return;
    }
    if (request.method === 'GET') {
      sendJson(response, 200, readMessages());
      return;
    }
    if (request.method === 'PATCH') {
      try {
        const body = await readBody(request);
        const data = JSON.parse(body || '{}');
        const messages = readMessages();
        const entry = messages.find(item => item.id === data.id);
        if (!entry) {
          sendJson(response, 404, { error: 'Message not found.' });
          return;
        }
        entry.read = Boolean(data.read);
        writeMessages(messages);
        sendJson(response, 200, entry);
      } catch (error) {
        sendJson(response, 400, { error: error.message });
      }
      return;
    }
  }

  let requestPath = decodeURIComponent(url.pathname);
  if (requestPath === '/') requestPath = '/index.html';
  const filePath = path.resolve(ROOT, `.${requestPath}`);
  if (!filePath.startsWith(ROOT)) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(error.code === 'ENOENT' ? 404 : 500);
      response.end(error.code === 'ENOENT' ? 'Not found' : 'Server error');
      return;
    }
    response.writeHead(200, { 'Content-Type': mimeTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
    response.end(content);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Portfolio running at http://localhost:${PORT}`);
  console.log(`Admin dashboard: http://localhost:${PORT}/admin.html?token=${ADMIN_TOKEN}`);
});
