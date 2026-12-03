'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { authenticate } = require('./auth/accounts.cjs');

const publicDirectory = path.resolve(__dirname, '../public');
const viewsDirectory = path.join(__dirname, 'views');
const sessions = new Map();
const attempts = new Map();
const sessionLifetime = 8 * 60 * 60 * 1000;
const secure = process.env.MADAR_SECURE_COOKIE === '1' ? '; Secure' : '';
const dashboard = '/dashboard/dashboard.html';
const login = '/dashboard/login';
const publicAssets = [
  'styles/site/homepage.css',
  'scripts/site/homepage.js',
  'styles/shared/brand.css',
  'scripts/shared/site-data.js',
  'styles/dashboard/dashboard.css',
  'scripts/dashboard/dashboard.js',
  'scripts/dashboard/language.js',
  'styles/login/login.css',
  'scripts/login/login.js',
  'shared/images/img.png',
];

const staticFiles = new Map([
  ...publicAssets.map(file => [`/${file}`, file]),
  ['/', 'site/index.html'],
  ['/index.html', 'site/index.html'],
  // Keep previously published asset URLs working.
  ['/site/homepage.css', 'styles/site/homepage.css'],
  ['/site/homepage.js', 'scripts/site/homepage.js'],
  ['/shared/brand.css', 'styles/shared/brand.css'],
  ['/shared/site-data.js', 'scripts/shared/site-data.js'],
  ['/dashboard/dashboard.css', 'styles/dashboard/dashboard.css'],
  ['/dashboard/dashboard.js', 'scripts/dashboard/dashboard.js'],
  ['/dashboard/language.js', 'scripts/dashboard/language.js'],
  ['/login/login.css', 'styles/login/login.css'],
  ['/login/login.js', 'scripts/login/login.js'],
  ['/style.css', 'styles/site/homepage.css'],
  ['/script.js', 'scripts/site/homepage.js'],
  ['/brand.css', 'styles/shared/brand.css'],
  ['/site-data.js', 'scripts/shared/site-data.js'],
  ['/img.png', 'shared/images/img.png'],
  ['/login.css', 'styles/login/login.css'],
  ['/login.js', 'scripts/login/login.js'],
]);
const pages = ['dashboard', 'programs', 'content', 'identity', 'contact', 'backup'];
const editorPages = ['dashboard', 'programs', 'content'];
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png' };

function cookie(token, seconds) {
  return `madar_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${secure}`;
}

function redirect(response, location, sessionCookie) {
  if (sessionCookie) response.setHeader('Set-Cookie', sessionCookie);
  response.writeHead(303, { Location: location }).end();
}

function send(response, status, file, data) {
  const type = types[path.extname(file)] || 'text/plain';
  response.writeHead(status, { 'Content-Type': type + (type === 'image/png' ? '' : '; charset=utf-8') }).end(data);
}

async function loginPage(response, status = 200, message = '') {
  const template = await fs.readFile(path.join(viewsDirectory, 'login.html'), 'utf8');
  send(response, status, 'login.html', template.replace('<!-- login-status -->',
    message ? `<p role="alert">${message}</p>` : ''));
}

async function readForm(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (Buffer.byteLength(body) > 4096) return null;
  }
  return new URLSearchParams(body);
}

async function handle(request, response) {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Cache-Control', 'no-store');
  const { pathname } = new URL(request.url, 'http://localhost');
  const token = /(?:^|;\s*)madar_session=([a-f0-9]{64})(?:;|$)/.exec(request.headers.cookie || '')?.[1];
  const now = Date.now();
  for (const [key, session] of sessions) {
    if (session.expires <= now) sessions.delete(key);
  }
  for (const [key, attempt] of attempts) {
    if (attempt.until <= now) attempts.delete(key);
  }
  const session = sessions.get(token);

  if (request.method === 'POST' && [login, '/dashboard/logout'].includes(pathname)) {
    const origin = request.headers.origin;
    if (origin && (!URL.canParse(origin) || new URL(origin).host !== request.headers.host)) {
      response.writeHead(403).end();
      return;
    }
    if (pathname.endsWith('/logout')) {
      sessions.delete(token);
      redirect(response, login, cookie('', 0));
      return;
    }
    const address = request.socket.remoteAddress;
    const attempt = attempts.get(address) || { count: 0, until: now + 60_000 };
    if (attempt.count >= 10) {
      await loginPage(response, 429, 'محاولات كثيرة. أعد المحاولة بعد دقيقة.');
      return;
    }
    attempt.count++;
    attempts.set(address, attempt);
    const form = await readForm(request);
    const role = form && await authenticate(form.get('username'), form.get('password'));
    if (!role) {
      await loginPage(response, 401, 'اسم المستخدم أو كلمة المرور غير صحيحة.');
      return;
    }
    attempts.delete(address);
    sessions.delete(token);
    const nextToken = randomBytes(32).toString('hex');
    sessions.set(nextToken, { role, expires: now + sessionLifetime });
    redirect(response, dashboard, cookie(nextToken, sessionLifetime / 1000));
    return;
  }
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405).end();
    return;
  }
  if (pathname === login) {
    if (session) redirect(response, dashboard);
    else await loginPage(response);
    return;
  }
  const page = /^\/dashboard\/(?:DASHBORAD\.HTML\/)?([a-z]+)\.html$/.exec(pathname)?.[1];
  if (pages.includes(page) || pathname === '/dashboard/') {
    if (!session) {
      redirect(response, login);
      return;
    }
    if (pathname === '/dashboard/' || pathname.includes('/DASHBORAD.HTML/')) {
      redirect(response, page ? `/dashboard/${page}.html` : dashboard);
      return;
    }
    if (session.role === 'editor' && !editorPages.includes(page)) {
      send(response, 403, '.txt', 'يتطلب فتح هذه الصفحة حساب الأدمن.');
      return;
    }
    let html = await fs.readFile(path.join(viewsDirectory, 'dashboard', page + '.html'), 'utf8');
    html = html.replace('<body ', `<body data-role="${session.role}" `);
    if (session.role === 'editor') {
      html = html.replace(/<a\b[^>]*href="(?:identity|contact|backup)\.html"[^>]*>[\s\S]*?<\/a>/g, '');
    }
    html = html.replace('</nav>', '</nav><form method="post" action="/dashboard/logout"><button class="small-button" type="submit">تسجيل الخروج</button></form>');
    send(response, 200, pathname, html);
    return;
  }
  const file = staticFiles.get(pathname);
  if (file) {
    send(response, 200, file, await fs.readFile(path.join(publicDirectory, file)));
    return;
  }
  response.writeHead(404).end();
}

module.exports = { handle };
