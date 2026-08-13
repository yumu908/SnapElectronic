const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getExtensionInfo: () => ipcRenderer.invoke('get-extension-info'),
  openExtensionPopup: () => ipcRenderer.send('open-extension-popup'),
  getSniffedMedia: () => ipcRenderer.invoke('get-sniffed-media'),
  clearSniffedMedia: () => ipcRenderer.invoke('clear-sniffed-media'),
  downloadMedia: (url) => ipcRenderer.invoke('download-media-file', url),
  onMediaDetected: (callback) => {
    ipcRenderer.on('media-detected', (event, item) => callback(item));
  },
  onMediaListCleared: (callback) => {
    ipcRenderer.on('media-list-cleared', () => callback());
  },
  onDownloadProgress: (callback) => {
    ipcRenderer.on('download-progress', (event, data) => callback(data));
  },
  showItemInFolder: (fullPath) => ipcRenderer.invoke('show-item-in-folder', fullPath),
  onNavigateWebview: (callback) => {
    ipcRenderer.on('navigate-webview', (event, url) => callback(url));
  }
});
