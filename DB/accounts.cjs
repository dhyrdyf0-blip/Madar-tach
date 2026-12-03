'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { randomBytes, scrypt, scryptSync, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');

const roles = ['admin', 'editor'];
const credentials = path.join(__dirname, '.accounts.json');

function compose(args, input = '') {
  return new Promise((resolve, reject) => {
    const child = spawn('docker', ['compose', ...args], { cwd: __dirname });
    let output = '';
    let errors = '';
    child.stdout.setEncoding('utf8').on('data', chunk => { output += chunk; });
    child.stderr.setEncoding('utf8').on('data', chunk => { errors += chunk; });
    child.stdin.on('error', reject);
    child.on('error', reject);
    child.on('close', code => code === 0 ? resolve(output.trim()) : reject(new Error(errors.trim())));
    child.stdin.end(input);
  });
}

function sql(query) {
  return compose(['exec', '-T', 'mysql', 'sh', '-c',
    'MYSQL_PWD="$(cat /run/secrets/mysql_root_password)" mysql --protocol=TCP -h 127.0.0.1 -u root -NB --default-character-set=utf8mb4'], query);
}

function createSecret(name, value) {
  try {
    fs.writeFileSync(path.join(__dirname, name), value, { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
}

async function initialize() {
  createSecret('.mysql-root-password', randomBytes(24).toString('hex') + '\n');
  await compose(['up', '-d']);
  for (let attempt = 0; ; attempt++) {
    try {
      await sql('SELECT 1;');
      break;
    } catch (error) {
      if (attempt === 29) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  await sql(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  const existing = (await sql('SELECT username FROM madar_tech.users;')).split('\n');
  const missing = roles.filter(role => !existing.includes(role));
  if (!missing.length) return;
  createSecret('.accounts.json', JSON.stringify(Object.fromEntries(
    roles.map(role => [role, randomBytes(24).toString('base64url')]),
  ), null, 2) + '\n');
  const passwords = JSON.parse(fs.readFileSync(credentials, 'utf8'));
  for (const role of missing) {
    const salt = randomBytes(16).toString('hex');
    const digest = scryptSync(passwords[role], salt, 64).toString('hex');
    await sql(`INSERT INTO madar_tech.users VALUES ('${role}', '${salt}:${digest}', '${role}')
      ON DUPLICATE KEY UPDATE username = username;`);
  }
}

async function authenticate(username, password) {
  if (!roles.includes(username) || !password || Buffer.byteLength(password) > 256) return null;
  const row = await sql(`SELECT password_hash, role FROM madar_tech.users WHERE username = '${username}';`);
  const [stored, role] = row.split('\t');
  if (!roles.includes(role) || !/^[a-f0-9]{32}:[a-f0-9]{128}$/.test(stored)) return null;
  const [salt, digest] = stored.split(':');
  const hash = await promisify(scrypt)(password, salt, 64);
  return timingSafeEqual(hash, Buffer.from(digest, 'hex')) ? role : null;
}

module.exports = { initialize, authenticate };
