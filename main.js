const {
    app,
    BrowserWindow,
    session,
    ipcMain,
    webContents
} = require('electron');
const path = require('path');
const fs = require('fs');
const {
    exec
} = require('child_process');

let mainWindow = null;
const DEFAULT_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

async function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1560,
        height: 960,
        minWidth: 1100,
        minHeight: 750,
        title: '媒体下载浏览器',
        icon: path.join(__dirname, 'icons', 'icon-128x128.png'),
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            webviewTag: true,
            nodeIntegration: false,
            contextIsolation: true,
            webSecurity: false // Allow extension cross-origin requests
        },
        autoHideMenuBar: true
    });

    mainWindow.loadFile('index.html');

    mainWindow.webContents.setWindowOpenHandler(({
        url
    }) => {
        if (url.startsWith('http://') || url.startsWith('https://')) {
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send('navigate-webview', url);
            }
        }
        return {
            action: 'deny'
        };
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

// Intercept non-HTTP/HTTPS custom OS protocols (e.g. bitbrowser://, intent://) to avoid Windows Store popup
app.on('web-contents-created', (event, contents) => {
    contents.on('will-navigate', (e, navigationUrl) => {
        if (!/^https?:\/\//i.test(navigationUrl) && !navigationUrl.startsWith('about:') && !navigationUrl.startsWith('file:')) {
            console.log('[Blocked Custom OS Protocol Launch]:', navigationUrl);
            e.preventDefault();
        }
    });
});

let sniffedMediaList = [];

function setupMediaSniffer() {
    const strictMediaExt = /\.(mp4|m3u8|flv|f4v|webm|m4s|ts|mp3|aac|m4a|ogg|flac|wav|mov|avi|wmv|mkv)($|\?)/i;
    const ignoreExtRegex = /\.(js|css|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot|html|htm|json|xml|map|txt|php|asp|jsp|wasm|proto|manifest)($|\?)/i;
    const knownMediaCdns = /(douyinvod\.com|bilivideo\.com|kwcdn\.com|yximgs\.com|sns-video|xhscdn\.com|googlevideo\.com\/videoplayback|pull-[a-z0-9]+\.douyincdn\.com)/i;

    session.defaultSession.webRequest.onHeadersReceived({
        urls: ['<all_urls>']
    }, (details, callback) => {
        try {
            const url = details.url;
            if (!/^https?:\/\//i.test(url)) {
                return callback({
                    responseHeaders: details.responseHeaders
                });
            }

            // 1. Immediately drop static asset extensions & APIs
            if (ignoreExtRegex.test(url)) {
                return callback({
                    responseHeaders: details.responseHeaders
                });
            }

            const responseHeaders = details.responseHeaders || {};
            let contentType = '';
            let contentLength = 0;

            for (const key of Object.keys(responseHeaders)) {
                const lowerKey = key.toLowerCase();
                if (lowerKey === 'content-type') {
                    contentType = (responseHeaders[key][0] || '').toLowerCase();
                }
                if (lowerKey === 'content-length') {
                    contentLength = parseInt(responseHeaders[key][0] || '0', 10);
                }
            }

            // Immediately drop non-media MIME types (JSON, HTML, CSS, Javascript, Images)
            if (contentType.includes('json') || contentType.includes('html') || contentType.includes('javascript') || contentType.includes('image/') || contentType.includes('text/css')) {
                return callback({
                    responseHeaders: details.responseHeaders
                });
            }

            const isVideoMime = /^video\/|application\/x-mpegurl|application\/vnd\.apple\.mpegurl|video\/mp2t|video\/x-flv|video\/flv/i.test(contentType);
            const isAudioMime = /^audio\//i.test(contentType);
            const isDocMime = /application\/pdf|application\/zip/i.test(contentType);

            const hasMediaExt = strictMediaExt.test(url);
            const isCdnMedia = knownMediaCdns.test(url) && (url.includes('video') || url.includes('audio') || url.includes('stream') || url.includes('.m4s') || url.includes('.flv'));
            const isLiveStream = /pull-[a-z0-9]+\.douyincdn\.com\/third\/stream|\.flv($|\?)|\/live\/|\/stream\//i.test(url) || contentType.includes('flv');
            const isM3U8 = url.includes('.m3u8') || contentType.includes('mpegurl');

            // Strict validation: must be explicit Video/Audio MIME, or Media Extension, or Verified Media CDN stream
            const isTrueMedia = isVideoMime || isAudioMime || isDocMime || hasMediaExt || isCdnMedia || isLiveStream;

            if (isTrueMedia) {
                // Smart filter: Drop tiny range fragments (< 50KB) unless it's M3U8, FLV live stream, or audio
                if (!isLiveStream && !isM3U8 && contentLength > 0 && contentLength < 51200 && !isAudioMime && !url.includes('.m4s')) {
                    return callback({
                        responseHeaders: details.responseHeaders
                    });
                }

                let type = 'video';
                let ext = 'MP4';

                if (isLiveStream) {
                    type = 'live';
                    if (url.includes('.flv') || contentType.includes('flv')) ext = 'FLV';
                    else if (isM3U8) ext = 'M3U8';
                    else ext = 'LIVE';
                } else if (isM3U8) {
                    ext = 'M3U8';
                    type = 'video';
                } else if (url.includes('.m4s') || contentType.includes('m4s')) {
                    ext = 'M4S';
                    type = 'video';
                } else if (url.includes('.flv') || contentType.includes('x-flv')) {
                    ext = 'FLV';
                    type = 'video';
                } else if (url.includes('.webm') || contentType.includes('webm')) {
                    ext = 'WEBM';
                    type = 'video';
                } else if (url.includes('.ts') || contentType.includes('mp2t')) {
                    ext = 'TS';
                    type = 'video';
                } else if (isAudioMime || /\.(mp3|aac|m4a|ogg|flac|wav)($|\?)/i.test(url)) {
                    type = 'audio';
                    if (url.includes('.mp3') || contentType.includes('mpeg')) ext = 'MP3';
                    else if (url.includes('.aac') || contentType.includes('aac')) ext = 'AAC';
                    else if (url.includes('.m4a')) ext = 'M4A';
                    else if (url.includes('.ogg')) ext = 'OGG';
                    else ext = 'AUDIO';
                }

                // Deduplicate
                const existsIndex = sniffedMediaList.findIndex(m => m.url === url);
                const nowStr = new Date().toLocaleTimeString('zh-CN');

                if (existsIndex === -1) {
                    const item = {
                        id: 'm_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
                        url: url,
                        ext: ext,
                        type: type,
                        contentType: contentType || 'unknown',
                        size: contentLength,
                        timestamp: nowStr,
                        referer: details.referrer || ''
                    };

                    sniffedMediaList.unshift(item);
                    if (sniffedMediaList.length > 200) sniffedMediaList.pop();

                    if (mainWindow && !mainWindow.isDestroyed()) {
                        mainWindow.webContents.send('media-detected', item);
                    }
                } else if (contentLength > (sniffedMediaList[existsIndex].size || 0)) {
                    sniffedMediaList[existsIndex].size = contentLength;
                    sniffedMediaList[existsIndex].timestamp = nowStr;
                    if (mainWindow && !mainWindow.isDestroyed()) {
                        mainWindow.webContents.send('media-detected', sniffedMediaList[existsIndex]);
                    }
                }
            }
        } catch (e) {
            console.error('[Media Sniffer Error]', e);
        }
        callback({
            responseHeaders: details.responseHeaders
        });
    });
}

app.whenReady().then(async () => {
    // Set User-Agent to Chrome desktop
    session.defaultSession.setUserAgent(DEFAULT_USER_AGENT);

    // Auto-grant media and autoplay permissions
    session.defaultSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
        if (permission === 'autoplay' || permission === 'media' || permission === 'mediaKeySystem') {
            return callback(true);
        }
        callback(true);
    });

    // Enable Media Sniffer Engine
    setupMediaSniffer();

    // Listen to Download Events & Generate Random GUID Filename
    session.defaultSession.on('will-download', (event, item) => {
        const originalUrl = item.getURL();
        const extMatch = originalUrl.match(/\.(mp4|m3u8|flv|webm|m4s|ts|mp3|aac|m4a|ogg|wav|pdf|zip)($|\?)/i);
        const ext = extMatch ? extMatch[1].toLowerCase() : 'mp4';

        // Generate Random GUID filename
        const guid = 'snap_' + Math.random().toString(36).substring(2, 10) + '_' + Date.now().toString(36);
        const randomFilename = `${guid}.${ext}`;
        const downloadsPath = app.getPath('downloads');
        const targetFullPath = path.normalize(path.join(downloadsPath, randomFilename));

        item.setSavePath(targetFullPath);
        console.log('[will-download] Created save target:', targetFullPath, 'for URL:', originalUrl);

        const totalBytes = item.getTotalBytes();

        item.on('updated', (event, state) => {
            if (state === 'progressing') {
                const receivedBytes = item.getReceivedBytes();
                const percent = totalBytes > 0 ? Math.round((receivedBytes / totalBytes) * 100) : 0;
                const currentPath = item.getSavePath() || targetFullPath;
                if (mainWindow && !mainWindow.isDestroyed()) {
                    mainWindow.webContents.send('download-progress', {
                        url: originalUrl,
                        receivedBytes,
                        totalBytes,
                        percent,
                        filename: randomFilename,
                        fullPath: path.normalize(currentPath),
                        state: 'progressing'
                    });
                }
            }
        });

        item.once('done', (event, state) => {
            const finalPath = path.normalize(item.getSavePath() || targetFullPath);
            console.log(`[will-download done] State: ${state}, Final Save Path:`, finalPath);
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send('download-progress', {
                    url: originalUrl,
                    percent: state === 'completed' ? 100 : 0,
                    filename: randomFilename,
                    fullPath: finalPath,
                    state: state === 'completed' ? 'completed' : 'failed'
                });
            }
        });
    });

    // Handle IPC calls
    ipcMain.handle('show-item-in-folder', async (event, fullPath) => {
        try {
            console.log('[IPC show-item-in-folder received]:', fullPath);
            if (!fullPath) {
                console.warn('[show-item-in-folder] No fullPath provided, opening Downloads directory.');
                exec(`explorer.exe "${app.getPath('downloads')}"`);
                return false;
            }

            let normalized = path.normalize(fullPath);
            if (normalized.endsWith('.crdownload')) {
                normalized = normalized.replace(/\.crdownload$/i, '');
            }

            console.log('[IPC show-item-in-folder normalized]:', normalized);

            if (fs.existsSync(normalized)) {
                console.log('[IPC show-item-in-folder CMD launching]: explorer.exe /select,"' + normalized + '"');
                exec(`explorer.exe /select,"${normalized}"`);
                return true;
            } else {
                console.warn('[IPC show-item-in-folder] File does not exist at:', normalized);
                const dir = path.dirname(normalized);
                if (fs.existsSync(dir)) {
                    console.log('[IPC show-item-in-folder] Fallback opening parent dir:', dir);
                    exec(`explorer.exe "${dir}"`);
                } else {
                    console.log('[IPC show-item-in-folder] Fallback opening Downloads dir');
                    exec(`explorer.exe "${app.getPath('downloads')}"`);
                }
                return false;
            }
        } catch (e) {
            console.error('[IPC show-item-in-folder Exception]', e);
            exec(`explorer.exe "${app.getPath('downloads')}"`);
            return false;
        }
    });

    ipcMain.handle('get-sniffed-media', () => {
        return sniffedMediaList;
    });

    ipcMain.handle('clear-sniffed-media', () => {
        sniffedMediaList = [];
        if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('media-list-cleared');
        }
        return true;
    });

  ipcMain.handle('download-media-file', (event, mediaUrl) => {
    console.log('[IPC download-media-file triggered]:', mediaUrl);
    if (!mediaUrl) return;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.downloadURL(mediaUrl);
    }
  });

    ipcMain.on('open-extension-popup', () => {
        if (!loadedExtension) return;
        const popupUrl = `chrome-extension://${loadedExtension.id}/www/index.html`;

        let popupWindow = new BrowserWindow({
            width: 480,
            height: 720,
            resizable: true,
            title: '插件控制台',
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true,
                webSecurity: false
            }
        });

        popupWindow.loadURL(popupUrl);
    });

    await createWindow();

    // Prevent any sub-frame / webview from spawning new windows
    // Also inject SnapWC content-script into the main browsing webview
    const contentScriptPath = path.join(EXTENSION_PATH, 'content-script.js');
    let contentScriptCode = null;
    try {
        const fs = require('fs');
        if (fs.existsSync(contentScriptPath)) {
            contentScriptCode = fs.readFileSync(contentScriptPath, 'utf8');
            console.log('[SnapWC] content-script.js loaded from disk, size:', contentScriptCode.length);
        }
    } catch (e) {
        console.error('[SnapWC] Failed to load content-script.js:', e);
    }

    app.on('web-contents-created', (event, contents) => {
        try {
            console.log('[WebContents Created]', contents.getType(), contents.getURL());
            contents.on('console-message', (event, level, message, line, sourceId) => {
                console.log(`[Console ${contents.getType()}] ${message} (${sourceId}:${line})`);
            });

            if (contents.getType && contents.getType() === 'webview') {
                // Block new window spawning — redirect all window.open() back into main webview
                contents.setWindowOpenHandler(({
                    url
                }) => {
                    if (mainWindow && !mainWindow.isDestroyed()) {
                        mainWindow.webContents.send('navigate-webview', url);
                    }
                    return {
                        action: 'deny'
                    };
                });

                // Inject SnapWC content-script.js on every page load inside the main webview.
                // Electron does NOT auto-inject extension content_scripts into <webview> elements,
                // so we manually inject here from the main process.
                // CRITICAL: Must pre-inject chrome.runtime.id using the real extension ID,
                // otherwise content-script.js throws "not in a browser extension" and exits immediately.
                if (contentScriptCode && loadedExtension) {
                    const extId = loadedExtension.id;
                    const setupScript = `
(function() {
  try {
    if (typeof window.chrome === 'undefined') window.chrome = {};
    if (!window.chrome.runtime) window.chrome.runtime = {};
    if (!window.chrome.runtime.id) window.chrome.runtime.id = '${extId}';
  } catch(e) { console.warn('[SnapWC Setup]', e); }
})();
`;
                    contents.on('dom-ready', () => {
                        // Only inject into actual websites, not into the extension's own popup page
                        const currentUrl = contents.getURL() || '';
                        if (currentUrl.startsWith('http://') || currentUrl.startsWith('https://')) {
                            // Step 1: inject chrome.runtime.id setup so content-script passes context check
                            contents.executeJavaScript(setupScript).then(() => {
                                // Step 2: inject the actual content-script.js
                                return contents.executeJavaScript(contentScriptCode);
                            }).then(() => {
                                console.log('[SnapWC] content-script.js injected successfully into:', currentUrl.substring(0, 60));
                            }).catch(err => {
                                console.warn('[SnapWC] content-script injection failed:', err.message);
                            });
                        }
                    });
                }
            }
        } catch (e) {
            console.warn('[main] web-contents-created hook error:', e);
        }
    });

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});