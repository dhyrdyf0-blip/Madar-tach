'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { randomBytes, scrypt, scryptSync, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const { createSecret, sql } = require('../../DB/mysql.cjs');

const roles = ['admin', 'editor'];
const credentials = path.resolve(__dirname, '../../DB/.accounts.json');

async function initializeAccounts() {
  const existing = (await sql('SELECT username FROM madar_tech.users;')).split('\n');
  const missing = roles.filter(role => !existing.includes(role));
  if (!missing.length) return;
  createSecret(credentials, JSON.stringify(Object.fromEntries(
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

module.exports = { initializeAccounts, authenticate };
