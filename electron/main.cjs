// Casca do Windows (Electron) do LottoAnalytics v7: carrega o MESMO app web compilado (dist/index.html).
// Espelha o main.js do Desktop atual (6.2.1): atualização automática pelo GitHub Releases, impressão em PDF,
// "mostrar na pasta", links externos no navegador, lembrar o monitor da janela e uma instância só.
// Mesmo appId e mesmo repositório de releases do Desktop atual: na troca (7.0.0) quem tem o 6.x instalado
// recebe a versão nova pela atualização automática de sempre.
const { app, BrowserWindow, Menu, shell, ipcMain, screen } = require('electron');

// Localização (29/12/2026): sem isto o Electron pede a posição a um serviço do Google que exige chave paga e sempre falha,
// e "Lotéricas próximas" nunca abria na posição da pessoa. Com isto usa a localização do próprio Windows.
app.commandLine.appendSwitch('enable-features', 'WinrtGeolocationImplementation');

// Login lembrado (pedido do usuário, 10/12/2026): o app do Windows não tem o gerenciador de senhas do navegador.
// Guarda o último e-mail e, se a pessoa marcar "Lembrar senha neste computador", a senha CRIPTOGRAFADA pelo próprio
// Windows (safeStorage/DPAPI: só abre na mesma conta do Windows). Arquivo em %APPDATA%/LottoAnalytics/login-lembrado.json.
const { safeStorage } = require('electron');
const _fsCred = require('fs'), _pathCred = require('path');
const arqCred = () => _pathCred.join(app.getPath('userData'), 'login-lembrado.json');
ipcMain.handle('cred-ler', () => {
  try {
    const d = JSON.parse(_fsCred.readFileSync(arqCred(), 'utf8'));
    let senha = '';
    if (d.senha && safeStorage.isEncryptionAvailable()) { try { senha = safeStorage.decryptString(Buffer.from(d.senha, 'base64')); } catch (e) { senha = ''; } }
    return { email: d.email || '', senha, lembrar: !!senha };
  } catch (e) { return { email: '', senha: '', lembrar: false }; }
});
ipcMain.handle('cred-salvar', (_e, { email, senha, lembrar }) => {
  try {
    const d = { email: String(email || '') };
    if (lembrar && senha && safeStorage.isEncryptionAvailable()) d.senha = safeStorage.encryptString(String(senha)).toString('base64');
    _fsCred.writeFileSync(arqCred(), JSON.stringify(d));
    return true;
  } catch (e) { return false; }
});
ipcMain.handle('cred-disponivel', () => { try { return safeStorage.isEncryptionAvailable(); } catch (e) { return false; } });
const path = require('path');
const fs = require('fs');

let autoUpdater = null;
try { ({ autoUpdater } = require('electron-updater')); } catch (e) { /* em desenvolvimento pode não estar instalado */ }

const RAIZ = path.join(__dirname, '..');

ipcMain.on('auto-update-instalar-agora', () => { if (autoUpdater) autoUpdater.quitAndInstall(false, true); });
ipcMain.on('mostrar-arquivo-na-pasta', (_e, caminho) => { if (caminho) shell.showItemInFolder(caminho); });
ipcMain.handle('get-app-version', () => app.getVersion());

// Impressão via PDF real: grava o HTML num temporário, espera as imagens, gera o PDF e abre no leitor padrão.
ipcMain.handle('imprimir-html', async (_e, dados) => {
  const titulo = (dados && dados.titulo) || 'documento';
  const html = (dados && dados.html) || '';
  let janela = null, temp = null;
  try {
    janela = new BrowserWindow({ show: false, webPreferences: { sandbox: true } });
    temp = path.join(app.getPath('temp'), 'lottoanalytics-print-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.html');
    fs.writeFileSync(temp, html, 'utf8');
    await janela.loadFile(temp);
    await janela.webContents.executeJavaScript(
      'Promise.race([Promise.all([...document.images].map(function(img){return img.complete?(img.decode?img.decode().catch(function(){}):Promise.resolve()):' +
      'new Promise(function(res){img.addEventListener("load",res,{once:true});img.addEventListener("error",res,{once:true});});})),' +
      'new Promise(function(res){setTimeout(res,4000);})])');
    const pdf = await janela.webContents.printToPDF({ printBackground: true, preferCSSPageSize: true, margins: { marginType: 'none' } });
    const nome = String(titulo).replace(/[\\/:*?"<>|]+/g, '-').trim();
    let arquivo = path.join(app.getPath('temp'), nome + '.pdf');
    // Se o PDF anterior com o mesmo nome ainda estiver aberto no visualizador, o Windows não deixa sobrescrever
    // (EBUSY/EPERM): grava com a hora no nome em vez de falhar.
    try { fs.writeFileSync(arquivo, pdf); }
    catch (e) {
      if (!e || !/EBUSY|EPERM|EACCES/.test(e.code || e.message)) throw e;
      arquivo = path.join(app.getPath('temp'), nome + ' ' + new Date().toTimeString().slice(0, 8).replace(/:/g, '-') + '.pdf');
      fs.writeFileSync(arquivo, pdf);
    }
    const erro = await shell.openPath(arquivo);
    return erro ? { ok: false, erro } : { ok: true };
  } catch (e) {
    return { ok: false, erro: e && e.message ? e.message : String(e) };
  } finally {
    if (janela && !janela.isDestroyed()) janela.destroy();
    if (temp) { try { fs.unlinkSync(temp); } catch (e) {} }
  }
});

if (!app.requestSingleInstanceLock()) app.setPath('userData', app.getPath('userData') + '-instancia-' + process.pid);

const ehHttp = url => !!url && /^https?:\/\//i.test(url);
function linksExternos(win) {
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (ehHttp(url)) { shell.openExternal(url); return { action: 'deny' }; }
    return { action: 'allow' };
  });
  win.webContents.on('will-navigate', (ev, url) => { if (ehHttp(url)) { ev.preventDefault(); shell.openExternal(url); } });
}

const arqMonitor = () => path.join(app.getPath('userData'), 'window-display.json');
const lerMonitor = () => { try { return JSON.parse(fs.readFileSync(arqMonitor(), 'utf8')); } catch (e) { return null; } };
function salvarMonitor(win) {
  try { const d = screen.getDisplayMatching(win.getBounds()); fs.writeFileSync(arqMonitor(), JSON.stringify({ x: d.workArea.x, y: d.workArea.y })); } catch (e) {}
}

const logUpdate = linha => { try { fs.appendFileSync(path.join(app.getPath('userData'), 'autoupdate.log'), '[' + new Date().toISOString() + '] ' + linha + '\n'); } catch (e) {} };

function avisarSeAtualizou(win) {
  if (!app.isPackaged) return;
  const arq = path.join(app.getPath('userData'), 'last-version.txt');
  const atual = app.getVersion();
  let anterior = null;
  try { anterior = fs.readFileSync(arq, 'utf8').trim(); } catch (e) {}
  if (anterior && anterior !== atual) win.webContents.send('auto-update-event', { type: 'updated', version: atual });
  try { fs.writeFileSync(arq, atual); } catch (e) {}
}

function autoUpdate(win) {
  if (!app.isPackaged || !autoUpdater) return;
  const enviar = p => win.webContents.send('auto-update-event', p);
  logUpdate('boot: versão instalada = ' + app.getVersion());
  autoUpdater.on('update-available', i => { logUpdate('update-available: ' + i.version); enviar({ type: 'available', version: i.version }); });
  autoUpdater.on('update-not-available', i => logUpdate('update-not-available: ' + i.version));
  autoUpdater.on('download-progress', p => logUpdate('download-progress: ' + Math.round(p.percent) + '%'));
  autoUpdater.on('update-downloaded', i => { logUpdate('update-downloaded: ' + i.version); enviar({ type: 'downloaded', version: i.version }); });
  autoUpdater.on('error', err => { logUpdate('ERROR: ' + (err && err.stack || err)); enviar({ type: 'error', message: err && err.message || String(err) }); });
  const checar = () => autoUpdater.checkForUpdates().catch(e => { logUpdate('ERROR: ' + e.message); enviar({ type: 'error', message: e.message }); });
  checar();
  setInterval(checar, 30 * 60 * 1000);
}

function criarJanela() {
  const salvo = lerMonitor();
  const monitor = salvo && screen.getAllDisplays().find(d => d.workArea.x === salvo.x && d.workArea.y === salvo.y);
  const win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 1000, minHeight: 700,
    ...(monitor ? { x: monitor.workArea.x + 20, y: monitor.workArea.y + 20 } : {}),
    icon: path.join(RAIZ, 'build', process.platform === 'win32' ? 'icon.ico' : 'icon.png'),
    title: 'LottoAnalytics',
    backgroundColor: '#16130b',
    webPreferences: { nodeIntegration: false, contextIsolation: true, webSecurity: true, preload: path.join(__dirname, 'preload.cjs') },
    autoHideMenuBar: true,
    show: false
  });
  win.on('close', () => salvarMonitor(win));
  // A tela vem de um arquivo local (sem "Referer"), e o player do YouTube recusa (erro 153): identifica-se com o domínio do app.
  win.webContents.session.webRequest.onBeforeSendHeaders(
    { urls: ['https://www.youtube-nocookie.com/*', 'https://www.youtube.com/*'] },
    (det, segue) => segue({ requestHeaders: { ...det.requestHeaders, Referer: 'https://lottoanalytics.com.br/' } }));
  win.loadFile(path.join(RAIZ, 'dist', 'index.html'));
  win.setMenuBarVisibility(false);
  linksExternos(win);
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  let jaRodou = false;
  win.webContents.on('did-finish-load', () => {
    if (jaRodou) return; jaRodou = true;
    avisarSeAtualizou(win);
    autoUpdate(win);
  });
  return win;
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  criarJanela();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) criarJanela(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
