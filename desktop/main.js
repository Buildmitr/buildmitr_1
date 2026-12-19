// BuildMitr for Windows: opens the BuildMitr web app in its own window (always the latest version),
// and — when the company admin switches it on — records work time in AutoCAD, SketchUp, Revit and other programs.
const { app, BrowserWindow, shell, session, Tray, Menu, nativeImage, ipcMain, powerMonitor, Notification } = require('electron');
const path = require('path');
const APP_URL = 'https://buildmitr.github.io/buildmitr_1/';
const ORIGIN = new URL(APP_URL).origin;
const HIDDEN = process.argv.includes('--hidden');   // started with Windows: stay in the tray
let win = null, tray = null, tracker = null, quitting = false, who = { user: '', org: '' };
let logPass = false, logAsking = false, sessionEnd = false, logDue = false;   // daily log book: closing and evening shutdown wait until it is filled (logDue is kept up to date by the page)

if (!app.requestSingleInstanceLock()) { app.quit(); }
// links from BuildMitr emails / WhatsApp (buildmitr://open/…) open the right page in this app
const linkOf = argv => {
  const a = (argv || []).find(x => /^buildmitr:\/\/open\//i.test(String(x)));
  if (!a) return '';
  try {
    const rest = decodeURIComponent(String(a).replace(/^buildmitr:\/\/open\//i, '').replace(/\/$/, ''));
    if (!/^[?#]/.test(rest)) return '';
    const u = new URL(APP_URL + rest); u.searchParams.set('src', 'win');
    return inApp(u.href) ? u.href : '';
  } catch (_) { return ''; }
};
let linkUsed = false;
app.on('second-instance', (_e, argv) => {
  const l = linkOf(argv); showWin(); if (!l || !win) return;
  // already open on BuildMitr: just go to that page (an open form is kept); otherwise load it
  const cur = win.webContents.getURL();
  if (inApp(cur)) win.webContents.executeJavaScript('location.hash=' + JSON.stringify(new URL(l).hash)).catch(() => win.loadURL(l));
  else win.loadURL(l);
});
try { if (process.defaultApp) { if (process.argv.length >= 2) app.setAsDefaultProtocolClient('buildmitr', process.execPath, [path.resolve(process.argv[1])]); } else app.setAsDefaultProtocolClient('buildmitr'); } catch (_) {}
app.setAppUserModelId('com.buildmitr.app');

const inApp = u => { try { const x = new URL(u); return x.origin === ORIGIN && (x.pathname === '/buildmitr_1' || x.pathname.startsWith('/buildmitr_1/')); } catch (_) { return false; } };
const openOutside = u => { if (/^(https?:|mailto:|tel:|whatsapp:)/i.test(u)) shell.openExternal(u); };
const icon = () => nativeImage.createFromPath(path.join(__dirname, 'build', 'icon.png'));
function logOpen() { showWin(); if (win && !win.isDestroyed()) win.webContents.executeJavaScript('typeof window.bmLogBlock==="function"&&window.bmLogBlock()', true).catch(() => {}); }
function showWin() { if (!win) return createWindow(true); if (win.isMinimized()) win.restore(); win.show(); win.focus(); }

function createWindow(show) {
  win = new BrowserWindow({
    width: 1366, height: 860, minWidth: 360, minHeight: 500,
    title: 'BuildMitr', icon: icon(),
    backgroundColor: '#f4f6f5', autoHideMenuBar: true, show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, spellcheck: true, preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false }
  });
  if (show) { win.maximize(); win.once('ready-to-show', () => win.show()); }
  // WhatsApp, email, Drive files, maps… open in the normal browser / app; BuildMitr pages stay here
  win.webContents.setWindowOpenHandler(({ url }) => { if (inApp(url)) { win.loadURL(url); } else openOutside(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!inApp(url) && !/^file:/.test(url)) { e.preventDefault(); openOutside(url); } });
  // no internet on the very first start: show a retry page (after one visit the app also works offline)
  win.webContents.on('did-fail-load', (e, code, desc, url, isMain) => { if (isMain && code !== -3) win.loadFile(path.join(__dirname, 'offline.html')); });
  // closing for the day: if the company asks for the daily log book and it is not filled, the log book opens instead
  // (the page decides; no answer within 3 seconds, an error, or Windows shutting down → closing goes ahead)
  win.on('close', e => {
    const toTray = !quitting && !sessionEnd && tracker && tracker.on;   // only hides to the tray
    if (toTray && logDue && !logPass) { e.preventDefault(); logOpen(); return; }   // evening: the log book opens instead of hiding
    if (!logPass && !sessionEnd && !toTray) {
      e.preventDefault(); if (logAsking) return; logAsking = true;
      const w = win, q = quitting;
      Promise.race([w.webContents.executeJavaScript('typeof window.bmLogBlock==="function"?!!window.bmLogBlock():false', true).catch(() => false), new Promise(ok => setTimeout(() => ok(false), 3000))])
        .then(block => {
          logAsking = false; if (!win || win.isDestroyed()) return;
          if (block) { quitting = false; if (win.isMinimized()) win.restore(); win.show(); win.focus(); return; }
          logPass = true; if (q) app.quit(); else win.close();
        });
      return;
    }
    logPass = false;
    // while work time is recorded, closing the window keeps BuildMitr running in the tray
    if (!quitting && !sessionEnd && tracker && tracker.on) { e.preventDefault(); win.hide(); }
  });
  // Windows is shutting down / restarting / signing out: in the evening, with the log book not filled, the shutdown is held,
  // BuildMitr comes to the front with the log book (Windows shows "BuildMitr is preventing shutdown": Cancel, fill, shut down again)
  win.on('query-session-end', e => {
    const why = (e && e.reasons) || [];
    if (logDue && !logPass && !why.includes('critical') && !why.includes('close-app')) {   // never an installer / Windows Update asking apps to close, never a critical shutdown
      e.preventDefault(); logOpen();
      try { new Notification({ title: 'Fill your daily log book', body: 'Press Cancel on the shutdown screen, fill the BuildMitr log book, then shut down again.', icon: icon() }).show(); } catch (_) {}
    }
  });
  win.on('session-end', () => { sessionEnd = true; });
  win.on('closed', () => { win = null; });
  win.webContents.on('did-navigate', () => { logDue = false; });   // a new page tells again once it has loaded
  win.webContents.on('render-process-gone', () => { logDue = false; });   // a crashed or frozen page never holds a shutdown
  win.on('unresponsive', () => { logDue = false; });
  win.loadURL((!linkUsed && linkOf(process.argv)) || APP_URL + '?src=win'); linkUsed = true;
}

function trayMenu() {
  if (!tracker || !tracker.on) { if (tray) { tray.destroy(); tray = null; } return; }
  if (!tray) { tray = new Tray(icon().resize({ width: 16, height: 16 })); tray.on('click', showWin); }
  tray.setToolTip(`BuildMitr — work time is being recorded${who.user ? ' for ' + who.user : ''}`);
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open BuildMitr', click: showWin },
    { label: `Work time recorded for ${who.user || 'this user'}${who.org ? ' (' + who.org + ')' : ''}`, enabled: false },
    { label: 'Programs and drawing file names only — no screenshots', enabled: false },
    { type: 'separator' },
    { label: 'Quit BuildMitr', click: () => { quitting = true; app.quit(); } }
  ]));
}

// the page says whether this company records work time and who is signed in
ipcMain.on('bm-track', (_e, info) => {
  who = { user: info.user, org: info.org };
  if (info.on) {
    tracker.start();
    try { app.setLoginItemSettings({ openAtLogin: true, args: ['--hidden'] }); } catch (_) {}
  } else if (tracker.on) {
    tracker.stop();
    try { app.setLoginItemSettings({ openAtLogin: false }); } catch (_) {}
  }
  trayMenu(); send();
});
ipcMain.on('bm-ack', (_e, seq) => tracker.ack(seq));
ipcMain.on('bm-logdue', (e, v) => { if (e && e.senderFrame && !inApp(e.senderFrame.url)) return; logDue = !!v; });
// PC or laptop: a laptop has a battery
let devKind = null;
ipcMain.handle('bm-device', () => devKind || new Promise(ok => {
  if (process.platform !== 'win32') return ok('PC / Laptop');
  require('child_process').execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', '(Get-CimInstance Win32_Battery | Measure-Object).Count'], { windowsHide: true, timeout: 15000 },
    (err, out) => { devKind = err ? 'PC / Laptop' : (parseInt(String(out).trim(), 10) > 0 ? 'Laptop' : 'PC'); ok(devKind); });
}));
function send() { if (win && tracker && tracker.on) { const b = tracker.take(); if (b.length) win.webContents.send('bm-work', b); } }

// newer rules for reading file names from window titles come from the BuildMitr website (no reinstall needed)
function rulesLoad(setRules) {
  const fs = require('fs'), f = path.join(app.getPath('userData'), 'track-rules.json');
  try { setRules(JSON.parse(fs.readFileSync(f, 'utf8'))); } catch (_) {}
  try {
    require('electron').net.fetch(APP_URL + 'track-rules.json?t=' + Date.now()).then(r => r.ok ? r.json() : null)
      .then(j => { if (j && setRules(j)) fs.writeFileSync(f, JSON.stringify(j)); }).catch(() => {});
  } catch (_) {}
}
// the app updates itself from the "windows-latest" release: downloads quietly, installs when BuildMitr is closed
function autoUpdate() {
  if (!app.isPackaged) return;
  try {
    const { autoUpdater } = require('electron-updater');
    autoUpdater.autoDownload = true; autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.on('error', () => {});
    const go = () => autoUpdater.checkForUpdates().catch(() => {});
    setTimeout(go, 60 * 1000); setInterval(go, 6 * 3600 * 1000);
  } catch (_) {}
}

app.whenReady().then(() => {
  const { Tracker, setRules } = require('./tracker');
  tracker = new Tracker(app, powerMonitor);
  rulesLoad(setRules); setInterval(() => rulesLoad(setRules), 6 * 3600 * 1000);
  autoUpdate();
  setInterval(send, 2 * 60 * 1000);
  // camera (site photos, QR scanning), notifications, clipboard and file saving are allowed for BuildMitr only
  const ok = ['media', 'notifications', 'clipboard-read', 'clipboard-sanitized-write', 'fullscreen', 'geolocation'];
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb, d) => cb(ok.includes(perm) && (!d || !d.requestingUrl || inApp(d.requestingUrl) || /^file:/.test(d.requestingUrl))));
  createWindow(!HIDDEN);
  app.on('activate', () => showWin());
  powerMonitor.on('shutdown', () => { sessionEnd = true; });
});
app.on('before-quit', () => { quitting = true; try { send(); } catch (_) {} });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
