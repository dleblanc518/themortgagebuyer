const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SITE = path.join(ROOT, '_site');

function existsExactCase(relative) {
  let dir = SITE;
  const parts = path.posix.normalize(relative).split('/');
  if (parts[0] === '..') return false;
  for (const part of parts) {
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return false;
    if (!fs.readdirSync(dir).includes(part)) return false;
    dir = path.join(dir, part);
  }
  return fs.statSync(dir).isFile();
}

module.exports = { ROOT, SITE, existsExactCase };
