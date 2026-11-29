// Where Melvor Idle 2 keeps its files, on Windows and Linux (native, Flatpak Steam, or Proton).
// The game's folder holds the program and its pack; its user folder holds saves and logs.
const fs = require('fs');
const os = require('os');
const path = require('path');

const SUB = ['Games By Malcs', 'Melvor Idle 2'];
const list = dir => { try { return fs.readdirSync(dir); } catch { return []; } };

// Steam's own folders on Linux: the usual install, the older ~/.steam link, and the Flatpak one (Fedora's default).
function steamRoots() {
  const h = os.homedir();
  if (process.platform === 'win32') return [path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Steam')];
  return [
    path.join(h, '.local', 'share', 'Steam'),
    path.join(h, '.steam', 'steam'),
    path.join(h, '.var', 'app', 'com.valvesoftware.Steam', '.local', 'share', 'Steam'),
    path.join(h, '.var', 'app', 'com.valvesoftware.Steam', 'data', 'Steam'),
  ];
}

// Every Steam library: the main one plus those listed in libraryfolders.vdf.
function steamLibraries() {
  const libs = [];
  for (const root of steamRoots()) {
    if (!fs.existsSync(root)) continue;
    libs.push(root);
    try {
      const vdf = fs.readFileSync(path.join(root, 'steamapps', 'libraryfolders.vdf'), 'utf8');
      for (const m of vdf.matchAll(/"path"\s+"([^"]+)"/g)) libs.push(m[1].replace(/\\\\/g, '\\'));
    } catch {}
  }
  return [...new Set(libs.map(p => path.resolve(p)))];
}

/** The game's user folders that exist (saves, logs): Windows AppData, Linux's data folder, Flatpak, Proton prefixes. */
function gameUserDirs() {
  const out = [];
  if (process.env.MI2_USER_DIR) out.push(process.env.MI2_USER_DIR);
  if (process.platform === 'win32') {
    if (process.env.APPDATA) out.push(path.join(process.env.APPDATA, ...SUB));
  } else {
    const h = os.homedir();
    out.push(path.join(process.env.XDG_DATA_HOME || path.join(h, '.local', 'share'), ...SUB));
    out.push(path.join(h, '.var', 'app', 'com.valvesoftware.Steam', '.local', 'share', ...SUB));
    // Proton: the Windows version keeps its AppData inside the game's prefix.
    for (const lib of steamLibraries()) {
      const cd = path.join(lib, 'steamapps', 'compatdata');
      for (const id of list(cd)) out.push(path.join(cd, id, 'pfx', 'drive_c', 'users', 'steamuser', 'AppData', 'Roaming', ...SUB));
    }
  }
  return [...new Set(out)].filter(d => fs.existsSync(d));
}

// The file that holds the game's pack: Melvor2.exe on Windows (and under Proton), the Linux program, or a .pck beside it.
const EXE_NAMES = process.platform === 'win32'
  ? ['Melvor2.exe']
  : ['Melvor2.x86_64', 'Melvor2', 'Melvor2.pck', 'Melvor2.exe'];

function gameExeIn(dir) {
  if (!dir || !fs.existsSync(dir)) return null;
  for (const n of EXE_NAMES) if (fs.existsSync(path.join(dir, n))) return path.join(dir, n);
  // A Linux build named otherwise: the program next to the game's data folder.
  if (process.platform !== 'win32' && list(dir).some(f => f.startsWith('data_GamesByMalcs.Melvor2_'))) {
    const pck = list(dir).find(f => f.endsWith('.pck'));
    if (pck) return path.join(dir, pck);
    const bin = list(dir).find(f => /\.x86_64$/.test(f));
    if (bin) return path.join(dir, bin);
  }
  return null;
}

// Proton logs show Windows paths (Z:\home\...): turn them back into Linux ones.
function fromLogPath(p) {
  if (process.platform !== 'win32' && /^[A-Za-z]:\\/.test(p)) return /^[Zz]:/.test(p) ? p.slice(2).replace(/\\/g, '/') : null;
  return path.normalize(p);
}

/** The file holding the game's pack: MI2_GAME_DIR, the game's own log of where it ran from, or the Steam libraries. */
function findGameExe() {
  const fromEnv = gameExeIn(process.env.MI2_GAME_DIR);
  if (fromEnv) return fromEnv;
  // The game writes its own path to logs/godot*.log on every launch.
  const logs = [];
  for (const u of gameUserDirs()) {
    const dir = path.join(u, 'logs');
    for (const f of list(dir)) if (f.endsWith('.log')) logs.push(path.join(dir, f));
  }
  logs.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  for (const log of logs) {
    let head = '';
    try { head = fs.readFileSync(log, 'utf8').slice(0, 4000); } catch { continue; }
    const m = head.match(/Executable Path: "([^"]+)"/);
    const p = m && fromLogPath(m[1]);
    if (p && fs.existsSync(p)) return gameExeIn(path.dirname(p)) || p;
  }
  for (const lib of steamLibraries()) {
    const exe = gameExeIn(path.join(lib, 'steamapps', 'common', 'Melvor Idle 2'));
    if (exe) return exe;
  }
  return null;
}

/** Where the saves are, said the way the person would look for them. */
const SAVE_HINT = process.platform === 'win32'
  ? '%APPDATA%\\Games By Malcs\\Melvor Idle 2\\steam'
  : '~/.local/share/Games By Malcs/Melvor Idle 2/steam (or, under Proton, the same inside the game\'s compatdata prefix)';

module.exports = { gameUserDirs, gameExeIn, findGameExe, steamLibraries, SAVE_HINT };
