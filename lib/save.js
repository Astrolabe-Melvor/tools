// Melvor Idle 2 save reader for the local tools: finds and decompresses the save, then parses it with
// lib/savecore.js (which the public wiki also runs in the browser).
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { gameUserDirs } = require('./paths');
const { parseSave, XP_TABLE, levelFor, Reader, readHeader, readComponents } = require('./savecore');

function decompress(file) {
  // The stream isn't formally closed, so flush instead of finishing.
  return zlib.brotliDecompressSync(fs.readFileSync(file), {
    finishFlush: zlib.constants.BROTLI_OPERATION_FLUSH,
  });
}

function readSave(file) {
  return { file, modified: fs.statSync(file).mtimeMs, ...parseSave(decompress(file)) };
}

// Finds the newest .sav under <user folder>/steam/<id>/saves: %APPDATA%\Games By Malcs\Melvor Idle 2 on Windows,
// ~/.local/share/Games By Malcs/Melvor Idle 2 on Linux, or the same inside a Proton prefix. Pass a folder to look only there.
function findSave(root) {
  const roots = root ? [root] : gameUserDirs().map(u => path.join(u, 'steam'));
  let best = null;
  for (const r of roots) {
    if (!fs.existsSync(r)) continue;
    for (const id of fs.readdirSync(r)) {
      const dir = path.join(r, id, 'saves');
      if (!fs.existsSync(dir)) continue;
      for (const f of fs.readdirSync(dir)) {
        if (!f.endsWith('.sav')) continue;
        const full = path.join(dir, f);
        const m = fs.statSync(full).mtimeMs;
        if (!best || m > best.m) best = { full, m };
      }
    }
  }
  return best && best.full;
}

module.exports = { readSave, findSave, XP_TABLE, levelFor, decompress, Reader, readHeader, readComponents };
