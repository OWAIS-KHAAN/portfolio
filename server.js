const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { URL } = require('url');
const crypto = require('crypto');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 3000);
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || crypto.randomBytes(24).toString('hex');
const SUPABASE_URL = process.env.SUPABASE_URL ? process.env.SUPABASE_URL.replace(/\/+$/, '') : '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'messages.json');

if (Boolean(SUPABASE_URL) !== Boolean(SUPABASE_SERVICE_ROLE_KEY)) {
  throw new Error('Set both SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
}
if (process.env.NODE_ENV === 'production' && !SUPABASE_URL) {
  throw new Error('Supabase configuration is required in production.');
}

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

async function supabaseRequest(endpoint, options = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}`, {
    ...options,
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`Supabase request failed (${response.status}): ${body.slice(0, 300)}`);
  }
  return body ? JSON.parse(body) : null;
}

async function listMessages() {
  if (!SUPABASE_URL) return readMessages();
  const rows = await supabaseRequest('messages?select=*&order=created_at.desc');
  return rows.map(row => ({
    id: row.id,
    name: row.name,
    email: row.email,
    subject: row.subject,
    message: row.message,
    read: row.read,
    createdAt: row.created_at
  }));
}

async function insertMessage(entry) {
  if (!SUPABASE_URL) {
    const messages = readMessages();
    messages.unshift(entry);
    writeMessages(messages);
    return;
  }
  await supabaseRequest('messages', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({
      id: entry.id,
      name: entry.name,
      email: entry.email,
      subject: entry.subject,
      message: entry.message,
      read: entry.read,
      created_at: entry.createdAt
    })
  });
}

async function setMessageRead(id, read) {
  if (!SUPABASE_URL) {
    const messages = readMessages();
    const entry = messages.find(item => item.id === id);
    if (!entry) return null;
    entry.read = read;
    writeMessages(messages);
    return entry;
  }
  const rows = await supabaseRequest(`messages?id=eq.${encodeURIComponent(id)}&select=*`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ read })
  });
  if (!rows.length) return null;
  return {
    id: rows[0].id,
    name: rows[0].name,
    email: rows[0].email,
    subject: rows[0].subject,
    message: rows[0].message,
    read: rows[0].read,
    createdAt: rows[0].created_at
  };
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

  if (request.method === 'GET' && url.pathname === '/health') {
    sendJson(response, 200, { status: 'ok' });
    return;
  }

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

      const entry = {
        id: Date.now().toString(36),
        name: name.slice(0, 100),
        email: email.slice(0, 160),
        subject: subject.slice(0, 160),
        message: message.slice(0, 5000),
        read: false,
        createdAt: new Date().toISOString()
      };
      await insertMessage(entry);
      showWindowsNotification(entry.name, entry.subject);
      sendJson(response, 201, { success: true, id: entry.id });
    } catch (error) {
      console.error('Could not save contact message:', error);
      const status = error instanceof SyntaxError ? 400 : error.message === 'Request too large' ? 413 : 500;
      sendJson(response, status, {
        error: status === 400 ? 'Invalid message data.' : 'Could not save your message. Please try again later.'
      });
    }
    return;
  }

  if (url.pathname === '/api/messages') {
    if (!authorized(request)) {
      sendJson(response, 401, { error: 'Unauthorized' });
      return;
    }
    if (request.method === 'GET') {
      try {
        sendJson(response, 200, await listMessages());
      } catch (error) {
        console.error('Could not load contact messages:', error);
        sendJson(response, 500, { error: 'Could not load messages.' });
      }
      return;
    }
    if (request.method === 'PATCH') {
      try {
        const body = await readBody(request);
        const data = JSON.parse(body || '{}');
        const entry = await setMessageRead(String(data.id || ''), Boolean(data.read));
        if (!entry) {
          sendJson(response, 404, { error: 'Message not found.' });
          return;
        }
        sendJson(response, 200, entry);
      } catch (error) {
        console.error('Could not update contact message:', error);
        sendJson(response, 500, { error: 'Could not update message.' });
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
  console.log(SUPABASE_URL ? 'Contact messages are stored in Supabase.' : 'Contact messages are stored in the local data file.');
});
