// Casca de computador (.exe / Steam). O jogo em si é o mesmo build da web, em dist/.
const { app, BrowserWindow, ipcMain, net, protocol, session } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const RAIZ = path.join(__dirname, '..', 'dist');
// Protocolo próprio em vez de file://: módulos JS funcionam e o save fica numa origem estável.
protocol.registerSchemesAsPrivileged([{ scheme: 'sapinhos', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
// Deixa a sobreposição da Steam (Shift+Tab) desenhar por cima do jogo.
app.commandLine.appendSwitch('in-process-gpu');
app.commandLine.appendSwitch('disable-direct-composition');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

let win = null;
function abrir() {
  win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 640, minHeight: 360, useContentSize: true, show: false, autoHideMenuBar: true,
    backgroundColor: '#05070f', title: 'Sapinhos Sapecas', icon: path.join(__dirname, 'recursos', 'icon.png'), fullscreen: !process.argv.includes('--janela'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false },
  });
  win.removeMenu();
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && (k.key === 'F11' || (k.key === 'Enter' && k.alt))) { e.preventDefault(); telaCheia(); } });
  win.on('closed', () => { win = null; });
  void win.loadURL('sapinhos://jogo/index.html');
}
const telaCheia = () => { if (win) win.setFullScreen(!win.isFullScreen()); };

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  void app.whenReady().then(() => {
    protocol.handle('sapinhos', (req) => {
      const arq = path.normalize(path.join(RAIZ, decodeURIComponent(new URL(req.url).pathname)));
      if (arq !== RAIZ && !arq.startsWith(RAIZ + path.sep)) return new Response('não', { status: 403 });
      return net.fetch(pathToFileURL(arq).toString());
    });
    session.defaultSession.setPermissionRequestHandler((_w, p, ok) => ok(p === 'fullscreen' || p === 'pointerLock'));
    ipcMain.on('sair', () => app.quit());
    ipcMain.on('tela-cheia', telaCheia);
    ipcMain.on('esta-cheia', (e) => { e.returnValue = !!win?.isFullScreen(); });
    abrir();
  });
  app.on('window-all-closed', () => app.quit());
}
