'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');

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

function createSecret(file, value) {
  try {
    fs.writeFileSync(file, value, { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
}

async function initializeDatabase() {
  createSecret(path.join(__dirname, '.mysql-root-password'), randomBytes(24).toString('hex') + '\n');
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
}

module.exports = { createSecret, initializeDatabase, sql };
