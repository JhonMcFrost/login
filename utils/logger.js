const fs = require('fs');
const path = require('path');

const logFile = path.join(__dirname, '../login.log');

function log(message) {
  const entry = `[${new Date().toISOString()}] ${message}\n`;
  fs.appendFile(logFile, entry, err => {
    if (err) console.error('Failed to write log:', err);
  });
}

module.exports = { log };