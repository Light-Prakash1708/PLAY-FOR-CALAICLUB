// Sky Strike desktop wrapper (Electron) for the future Steam build.
// Loads the single-file game build; saves stay in the app's own storage.
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');
function create() {
  const win = new BrowserWindow({ width: 1280, height: 760, minWidth: 900, minHeight: 600, backgroundColor: '#8fcdf0', title: 'Sky Strike', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false } });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'game', 'sky-strike.html'));
  win.webContents.on('before-input-event', (e, input) => { if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  // links (e.g. the friend-room share) open in the system browser, never inside the game window
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
}
app.whenReady().then(create);
app.on('window-all-closed', () => app.quit());
