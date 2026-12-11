// Ponte segura entre o app web e a casca do Windows (mesmos nomes do Desktop atual, para o app web
// detectar a casca: sem esses objetos, ele está num navegador comum e usa os caminhos da web).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lottoUpdater', {
  onEvent: cb => ipcRenderer.on('auto-update-event', (_e, payload) => cb(payload)),
  instalarAgora: () => ipcRenderer.send('auto-update-instalar-agora')
});
contextBridge.exposeInMainWorld('lottoFS', {
  mostrarNaPasta: caminho => ipcRenderer.send('mostrar-arquivo-na-pasta', caminho)
});
contextBridge.exposeInMainWorld('lottoApp', {
  getVersion: () => ipcRenderer.invoke('get-app-version')
});
contextBridge.exposeInMainWorld('lottoPrint', {
  imprimirHtml: (titulo, html) => ipcRenderer.invoke('imprimir-html', { titulo, html })
});
contextBridge.exposeInMainWorld('lottoCred', {
  ler: () => ipcRenderer.invoke('cred-ler'),
  salvar: (email, senha, lembrar) => ipcRenderer.invoke('cred-salvar', { email, senha, lembrar }),
  disponivel: () => ipcRenderer.invoke('cred-disponivel')
});
