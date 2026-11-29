// Reads the game's data (items, recipes, prices) from the game's Godot pack: embedded in Melvor2.exe (a PE section
// named "pck"), in the Linux program (an ELF section, or appended to the end), or a .pck file beside it.
// Inside the pack, Data/Packages/MelvorBase.json holds the content.
const fs = require('fs');
const crypto = require('crypto');
const { findGameExe } = require('./paths');

// Finds the game's pack in the file and lists its files.
function openPack(exe) {
  const fd = fs.openSync(exe, 'r');
  const size = fs.fstatSync(fd).size;
  const read = (off, len) => {
    if (off < 0 || len < 0 || off + len > size) throw new Error('Read outside ' + exe);
    const b = Buffer.alloc(len); fs.readSync(fd, b, 0, len, off); return b;
  };
  try {
    const [packStart, packEnd] = findPack(read, size);
    if (packStart < 0) throw new Error('No game pack found in ' + exe);
    const h = read(packStart, 40);
    if (h.toString('ascii', 0, 4) !== 'GDPC') throw new Error('Unknown pack format');
    const packVersion = h.readUInt32LE(4);
    const flags = h.readUInt32LE(20);
    if (flags & 1) throw new Error('Pack directory is encrypted');
    const dataStart = packStart + Number(h.readBigUInt64LE(24));
    const dirStart = packStart + Number(h.readBigUInt64LE(32));
    const dir = read(dirStart, packEnd - dirStart);
    const count = dir.readUInt32LE(0);
    let c = 4;
    const entries = [];
    for (let i = 0; i < count; i++) {
      const nameLen = dir.readUInt32LE(c); c += 4;
      const name = dir.toString('utf8', c, c + nameLen).replace(/\0+$/, '').replace(/^res:\/\//, ''); c += nameLen;
      const off = Number(dir.readBigUInt64LE(c));
      const len = Number(dir.readBigUInt64LE(c + 8));
      const md5 = dir.subarray(c + 16, c + 32);
      const fileFlags = dir.readUInt32LE(c + 32);
      c += 36;
      entries.push({ name, off: dataStart + off, len, md5, encrypted: !!(fileFlags & 1) });
    }
    return { packVersion, entries, read: e => read(e.off, e.len), close: () => fs.closeSync(fd) };
  } catch (e) { fs.closeSync(fd); throw e; }
}

function readPackFile(exe, wanted) {
  const pack = openPack(exe);
  try {
    const e = pack.entries.find(x => x.name === wanted);
    if (!e) { const err = new Error(`${wanted} not found in pack (${pack.entries.length} files)`); err.names = pack.entries.map(x => x.name); throw err; }
    if (e.encrypted) throw new Error(`${wanted} is encrypted`);
    const bytes = pack.read(e);
    return { bytes, checksumOk: crypto.createHash('md5').update(bytes).digest().equals(e.md5), packVersion: pack.packVersion };
  } finally { pack.close(); }
}

function loadGameData(exe = findGameExe()) {
  if (!exe) throw new Error('Could not find the game. Launch it once, or set MI2_GAME_DIR to the game folder.');
  const { bytes, checksumOk } = readPackFile(exe, 'Data/Packages/MelvorBase.json');
  const data = JSON.parse(bytes.toString('utf8'));
  return { exe, checksumOk, data, mtime: fs.statSync(exe).mtimeMs };
}

// Where the pack is: [start, end], or [-1, -1].
function findPack(read, size) {
  const head = read(0, Math.min(64, size));
  // A .pck file on its own.
  if (head.toString('ascii', 0, 4) === 'GDPC') return [0, size];
  // Windows: a PE section named "pck".
  if (head.toString('ascii', 0, 2) === 'MZ') {
    const pe = head.readUInt32LE(60);
    const coff = read(pe, 24);
    const nSections = coff.readUInt16LE(6);
    const sections = read(pe + 24 + coff.readUInt16LE(20), nSections * 40);
    for (let i = 0; i < sections.length; i += 40)
      if (sections.toString('ascii', i, i + 8).replace(/\0+$/, '') === 'pck') {
        const start = sections.readUInt32LE(i + 20);
        return [start, start + sections.readUInt32LE(i + 16)];
      }
  }
  // Linux: an ELF section named "pck" (64-bit, little-endian).
  if (head.readUInt32BE(0) === 0x7f454c46 && head[4] === 2 && head[5] === 1) {
    const shoff = Number(head.readBigUInt64LE(0x28));
    const shentsize = head.readUInt16LE(0x3a), shnum = head.readUInt16LE(0x3c), shstrndx = head.readUInt16LE(0x3e);
    if (shoff > 0 && shnum > 0 && shentsize >= 64) {
      const sh = read(shoff, shnum * shentsize);
      const strOff = Number(sh.readBigUInt64LE(shstrndx * shentsize + 0x18));
      const strSize = Number(sh.readBigUInt64LE(shstrndx * shentsize + 0x20));
      const names = read(strOff, strSize);
      for (let i = 0; i < shnum; i++) {
        const e = i * shentsize;
        const nameAt = sh.readUInt32LE(e);
        const name = names.toString('ascii', nameAt, names.indexOf(0, nameAt));
        if (name === 'pck') {
          const start = Number(sh.readBigUInt64LE(e + 0x18));
          return [start, start + Number(sh.readBigUInt64LE(e + 0x20))];
        }
      }
    }
  }
  // Any program: Godot also marks an embedded pack at the very end ([u64 pack size]["GDPC"]).
  if (size > 12) {
    const tail = read(size - 12, 12);
    if (tail.toString('ascii', 8, 12) === 'GDPC') {
      const len = Number(tail.readBigUInt64LE(0));
      const start = size - 12 - len;
      if (start >= 0 && read(start, 4).toString('ascii') === 'GDPC') return [start, size - 12];
    }
  }
  return [-1, -1];
}

module.exports = { findGameExe, openPack, readPackFile, loadGameData };
