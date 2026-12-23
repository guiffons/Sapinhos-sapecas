const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('sapinhos', {
  quit: () => ipcRenderer.send('sair'),
  fullscreen: () => ipcRenderer.send('tela-cheia'),
  isFull: () => ipcRenderer.sendSync('esta-cheia'),
});
