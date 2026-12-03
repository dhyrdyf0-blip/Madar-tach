'use strict';

const http = require('node:http');
const { initializeDatabase } = require('../DB/mysql.cjs');
const { initializeAccounts } = require('./auth/accounts.cjs');
const { handle } = require('./request-handler.cjs');

initializeDatabase().then(initializeAccounts).then(() => {
  const server = http.createServer((request, response) => {
    handle(request, response).catch(error => {
      console.error(error.message);
      if (!response.headersSent) response.writeHead(500);
      response.end();
    });
  });
  server.on('error', error => { console.error(error.message); process.exitCode = 1; });
  server.listen(Number(process.env.PORT || 8000), process.env.HOST || '127.0.0.1', () => {
    console.log(`Madar Tech listening on port ${server.address().port}`);
  });
}).catch(error => {
  console.error('Could not initialize MySQL:', error.message);
  process.exitCode = 1;
});
