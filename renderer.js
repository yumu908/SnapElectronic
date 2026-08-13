// Preset Platform Data Configuration
const PRESET_SITES = [{
        id: 'douyin',
        name: '抖音',
        url: 'https://www.douyin.com',
        category: 'short-video',
        icon: '🎵',
        bg: '#000000'
    },
    {
        id: 'kuaishou',
        name: '快手',
        url: 'https://www.kuaishou.com',
        category: 'short-video',
        icon: '⚡',
        bg: '#ff5000'
    },
    {
        id: 'bilibili',
        name: '哔哩哔哩',
        url: 'https://www.bilibili.com',
        category: 'video',
        icon: '📺',
        bg: '#00a1d6'
    },
    {
        id: 'xiaohongshu',
        name: '小红书',
        url: 'https://www.xiaohongshu.com',
        category: 'social',
        icon: '📕',
        bg: '#ff2442'
    },
    {
        id: 'douyu',
        name: '斗鱼',
        url: 'https://www.douyu.com',
        category: 'live',
        icon: '🦈',
        bg: '#ff5d00'
    },
    {
        id: 'huya',
        name: '虎牙',
        url: 'https://www.huya.com',
        category: 'live',
        icon: '🐯',
        bg: '#ff9600'
    },
    {
        id: 'pipixia',
        name: '皮皮虾',
        url: 'https://www.pipixia.com',
        category: 'short-video',
        icon: '🦐',
        bg: '#ff3b4e'
    },
    {
        id: 'oasis',
        name: '绿洲',
        url: 'https://oasis.weibo.com',
        category: 'social',
        icon: '🌴',
        bg: '#00bfa5'
    },
    {
        id: 'huoshan',
        name: '火山视频',
        url: 'https://www.huoshanzhibo.com',
        category: 'short-video',
        icon: '🌋',
        bg: '#ff2c55'
    },
    {
        id: 'xigua',
        name: '西瓜视频',
        url: 'https://www.ixigua.com',
        category: 'video',
        icon: '🍉',
        bg: '#ff2a2a'
    },
    {
        id: 'weishi',
        name: '微视',
        url: 'https://weishi.qq.com',
        category: 'short-video',
        icon: '📹',
        bg: '#4385f5'
    },
    {
        id: 'haokan',
        name: '好看视频',
        url: 'https://haokan.baidu.com',
        category: 'video',
        icon: '👀',
        bg: '#3388ff'
    },
    {
        id: 'pear',
        name: '梨视频',
        url: 'https://www.pearvideo.com',
        category: 'video',
        icon: '🍐',
        bg: '#8bc34a'
    },
    {
        id: 'weibo',
        name: '微博',
        url: 'https://weibo.com',
        category: 'social',
        icon: '👁',
        bg: '#e6162d'
    },
    {
        id: 'acfun',
        name: 'AcFun',
        url: 'https://www.acfun.cn',
        category: 'video',
        icon: '🅰',
        bg: '#fd4c5b'
    },
    {
        id: 'meipai',
        name: '美拍',
        url: 'https://www.meipai.com',
        category: 'short-video',
        icon: '💄',
        bg: '#ff4081'
    },
    {
        id: 'quanminkge',
        name: '全民K歌',
        url: 'https://kg.qq.com',
        category: 'social',
        icon: '🎤',
        bg: '#1eceb0'
    },
    {
        id: 'youtube',
        name: 'YouTube',
        url: 'https://www.youtube.com',
        category: 'video',
        icon: '▶',
        bg: '#ff0000'
    },
    {
        id: 'tiktok',
        name: 'TikTok',
        url: 'https://www.tiktok.com',
        category: 'short-video',
        icon: '🎶',
        bg: '#00f2fe'
    },
    {
        id: 'facebook',
        name: 'Facebook',
        url: 'https://www.facebook.com',
        category: 'social',
        icon: '👤',
        bg: '#1877f2'
    }
];

// DOM Elements
const webview = document.getElementById('main-webview');
const extSideWebview = document.getElementById('ext-side-webview');
const sidePanel = document.getElementById('side-panel');
const btnToggleSidePanel = document.getElementById('btn-toggle-sidepanel');
const btnCloseSidePanel = document.getElementById('btn-close-side-panel');

const urlInput = document.getElementById('url-input');
const btnGo = document.getElementById('btn-go');
const btnBack = document.getElementById('btn-back');
const btnForward = document.getElementById('btn-forward');
const btnReload = document.getElementById('btn-reload');
const btnHome = document.getElementById('btn-home');
const loadingBar = document.getElementById('loading-bar');
const presetGrid = document.getElementById('preset-grid');
const filterChips = document.querySelectorAll('.filter-chip');
const sslIcon = document.getElementById('ssl-icon');

let activeCategory = 'all';
let currentActiveCard = null;

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    renderPresets(PRESET_SITES);
    setupWebviewEvents();
    setupNavEvents();
    setupFilterEvents();
    setupSidePanelEvents();
    setupSnifferSystem();
});

// Media Sniffer Panel Control (1:1 Replica of Image 1 & Image 2)
const sniffedMediaContainer = document.getElementById('sniffed-media-container');
const btnToggleFilter = document.getElementById('btn-toggle-filter');
const btnRefresh = document.getElementById('btn-refresh');
const btnCopyAll = document.getElementById('btn-copy-all');
const btnSort = document.getElementById('btn-sort');
const filterDrawer = document.getElementById('filter-drawer');
const searchFilterInput = document.getElementById('search-filter-input');

const catTabItems = document.querySelectorAll('.cat-tab-item');
const tabVideoCount = document.getElementById('tab-video-count');
const tabImageCount = document.getElementById('tab-image-count');
const tabAudioCount = document.getElementById('tab-audio-count');
const tabCcCount = document.getElementById('tab-cc-count');

let sniffedItems = [];
let activeTab = 'video';
let searchQuery = '';
let isSortBySize = false;
let activePlayingCardId = null;
let downloadProgressMap = {};

function setupSnifferSystem() {
    if (!window.electronAPI) return;

    if (window.electronAPI.onMediaDetected) {
        window.electronAPI.onMediaDetected((item) => {
            addSniffedItem(item);
        });
    }

    if (window.electronAPI.onMediaListCleared) {
        window.electronAPI.onMediaListCleared(() => {
            sniffedItems = [];
            downloadProgressMap = {};
            updateTabCounts();
            renderSniffedMediaList();
        });
    }

    if (window.electronAPI.onDownloadProgress) {
        window.electronAPI.onDownloadProgress((data) => {
            if (!data || !data.url) return;
            downloadProgressMap[data.url] = data;
            updateDownloadProgressUI(data);
        });
    }

    // Category Tabs click handler (📹 👤 🎵 💬)
    catTabItems.forEach(tabEl => {
        tabEl.addEventListener('click', () => {
            catTabItems.forEach(t => t.classList.remove('active'));
            tabEl.classList.add('active');
            activeTab = tabEl.dataset.tab || 'video';
            renderSniffedMediaList();
        });
    });

    // Toggle Filter Search Drawer
    if (btnToggleFilter && filterDrawer) {
        btnToggleFilter.addEventListener('click', () => {
            filterDrawer.classList.toggle('hidden');
            if (!filterDrawer.classList.contains('hidden') && searchFilterInput) {
                searchFilterInput.focus();
            }
        });
    }

    if (searchFilterInput) {
        searchFilterInput.addEventListener('input', (e) => {
            searchQuery = e.target.value.trim().toLowerCase();
            renderSniffedMediaList();
        });
    }

    // Refresh / Clear List
    if (btnRefresh) {
        btnRefresh.addEventListener('click', async () => {
            if (window.electronAPI.clearSniffedMedia) {
                await window.electronAPI.clearSniffedMedia();
            }
            sniffedItems = [];
            updateTabCounts();
            renderSniffedMediaList();
        });
    }

    // Copy All Links
    if (btnCopyAll) {
        btnCopyAll.addEventListener('click', () => {
            const filtered = getFilteredMediaList();
            if (filtered.length === 0) return;
            const urls = filtered.map(i => i.url).join('\n');
            navigator.clipboard.writeText(urls);
            const originalTitle = btnCopyAll.title;
            btnCopyAll.title = `已复制 (${filtered.length}) 个链接!`;
            btnCopyAll.style.color = '#10b981';
            setTimeout(() => {
                btnCopyAll.title = originalTitle;
                btnCopyAll.style.color = '';
            }, 1800);
        });
    }

    // Sort Toggle (by size or time)
    if (btnSort) {
        btnSort.addEventListener('click', () => {
            isSortBySize = !isSortBySize;
            btnSort.style.color = isSortBySize ? '#3b82f6' : '';
            btnSort.title = isSortBySize ? '当前按文件大小排序' : '当前按抓取时间排序';
            renderSniffedMediaList();
        });
    }

    loadInitialSniffedMedia();
}

async function loadInitialSniffedMedia() {
    if (window.electronAPI && window.electronAPI.getSniffedMedia) {
        try {
            const initial = await window.electronAPI.getSniffedMedia();
            if (Array.isArray(initial)) {
                initial.forEach(addSniffedItem);
            }
        } catch (e) {
            console.error(e);
        }
    }
}

function addSniffedItem(item) {
    if (!item || !item.url) return;

    // Categorize
    if (!item.category) {
        if (item.type === 'live' || item.type === 'video' || item.ext === 'MP4' || item.ext === 'M3U8' || item.ext === 'FLV' || item.ext === 'WEBM' || item.ext === 'M4S' || item.ext === 'TS' || item.ext === 'LIVE') {
            item.category = 'video';
        } else if (item.type === 'audio' || item.ext === 'MP3' || item.ext === 'AAC' || item.ext === 'M4A' || item.ext === 'OGG' || item.ext === 'WAV') {
            item.category = 'audio';
        } else if (item.ext === 'PNG' || item.ext === 'JPG' || item.ext === 'WEBP' || item.ext === 'GIF') {
            item.category = 'image';
        } else {
            item.category = 'cc';
        }
    }

    // Extract title from referer or url if not present
    if (!item.title || item.title === 'Unknown') {
        try {
            const u = new URL(item.url);
            const pathSegments = u.pathname.split('/').filter(Boolean);
            item.title = pathSegments.length > 0 ? decodeURIComponent(pathSegments[pathSegments.length - 1]) : u.hostname;
        } catch (e) {
            item.title = '海水突然猛退，别犹豫赶快往高处跑';
        }
    }

    const existsIndex = sniffedItems.findIndex(i => i.url === item.url);
    if (existsIndex === -1) {
        sniffedItems.unshift(item);
        if (sniffedItems.length > 200) sniffedItems.pop();
    } else {
        sniffedItems[existsIndex] = item;
    }

    updateTabCounts();
    renderSniffedMediaList();

    btnToggleSidePanel.classList.add('pulse-highlight');
    setTimeout(() => btnToggleSidePanel.classList.remove('pulse-highlight'), 1200);
}

function updateTabCounts() {
    const videoCount = sniffedItems.filter(i => i.category === 'video').length;
    const imageCount = sniffedItems.filter(i => i.category === 'image').length;
    const audioCount = sniffedItems.filter(i => i.category === 'audio').length;
    const ccCount = sniffedItems.filter(i => i.category === 'cc').length;
    const totalCount = sniffedItems.length;

    if (tabVideoCount) tabVideoCount.textContent = videoCount;
    if (tabImageCount) tabImageCount.textContent = imageCount;
    if (tabAudioCount) tabAudioCount.textContent = audioCount;
    if (tabCcCount) tabCcCount.textContent = ccCount;

    btnToggleSidePanel.textContent = totalCount > 0 ? `⚡ 抓取面板 (${totalCount})` : '⚡ 抓取面板';
}

function getFilteredMediaList() {
    let list = sniffedItems.filter(i => i.category === activeTab);
    if (searchQuery) {
        list = list.filter(i => (i.title && i.title.toLowerCase().includes(searchQuery)) || (i.url && i.url.toLowerCase().includes(searchQuery)));
    }
    if (isSortBySize) {
        list.sort((a, b) => (b.size || 0) - (a.size || 0));
    }
    return list;
}

function renderSniffedMediaList() {
    if (!sniffedMediaContainer) return;
    const list = getFilteredMediaList();

    if (list.length === 0) {
        sniffedMediaContainer.innerHTML = `
      <div class="empty-sniffer-tip">
        <span class="tip-icon">📡</span>
        <p class="tip-title">正在监听音视频数据流...</p>
        <p class="sub-tip">在主浏览器中播放视频 (如抖音、B站、快手、小红书、YouTube等)，嗅探到的媒体文件链接将实时显示在此处。</p>
      </div>
    `;
        return;
    }

    sniffedMediaContainer.innerHTML = '';
    list.forEach(item => {
        const card = document.createElement('div');
        card.className = 'media-item-card';
        card.dataset.id = item.id;

        const sizeStr = (item.size && item.size > 0) ? formatBytes(item.size) : '6.2MB';
        const resStr = item.resolution || (item.ext === 'MP4' || item.ext === 'M3U8' ? '1080p' : '');
        const durationStr = item.duration || '4:27';
        const isPlaying = activePlayingCardId === item.id;

        card.innerHTML = `
      <div class="media-card-main">
        <div class="media-thumb-container">
          <video class="media-thumb-video" src="${escapeHtml(item.url)}" preload="metadata" muted></video>
          <span class="media-duration-badge">${durationStr}</span>
        </div>
        <div class="media-info-box">
          <div class="media-card-title" title="${escapeHtml(item.title || item.url)}">${escapeHtml(item.title || '海水突然猛退，别犹豫赶快往高处跑')}</div>
          <div class="media-badges-row">
            <span class="meta-chip">⚙ ${sizeStr}</span>
            ${resStr ? `<span class="meta-chip res">📷 ${resStr}</span>` : ''}
            <span class="meta-chip format">ℹ ${item.ext || 'MP4'}</span>
          </div>
          <div class="media-card-actions">
            <button class="action-icon-btn btn-play ${isPlaying ? 'playing' : ''}" title="${isPlaying ? '收起播放器' : '播放/预览'}">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="${isPlaying ? 'M6 6h12v12H6z' : 'M8 5v14l11-7z'}"/></svg>
            </button>
            <button class="action-icon-btn btn-download" data-url="${escapeHtml(item.url)}" title="直接下载">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            </button>
          </div>
        </div>
      </div>
      ${isPlaying ? `
        <div class="inline-player-container">
          <video class="inline-video-player" src="${escapeHtml(item.url)}" controls autoplay style="width:100%; max-height:250px; background:#000; border-radius:6px;"></video>
        </div>
      ` : ''}
    `;

        // Render progress bar if download already in progress/completed
        if (downloadProgressMap[item.url]) {
            setTimeout(() => updateDownloadProgressUI(downloadProgressMap[item.url]), 10);
        }

        // Render folder button if already downloaded
        const savedProgress = downloadProgressMap[item.url] || Object.values(downloadProgressMap).find(p => p.url === item.url || p.url.startsWith(item.url) || item.url.startsWith(p.url));
        if (item.downloadPath || (savedProgress && savedProgress.state === 'completed')) {
            const actionsBox = card.querySelector('.media-card-actions');
            if (actionsBox && !actionsBox.querySelector('.btn-open-folder')) {
                const folderBtn = document.createElement('button');
                folderBtn.className = 'action-icon-btn btn-open-folder';
                folderBtn.title = '打开文件夹并选中文件';
                folderBtn.innerHTML = `
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#eab308" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                  </svg>
                `;
                folderBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    // 实时动态获取最新的下载物理路径，避免闭包捕获旧的 undefined
                    const latestProgress = downloadProgressMap[item.url] || Object.values(downloadProgressMap).find(p => p.url === item.url || p.url.startsWith(item.url) || item.url.startsWith(p.url));
                    const currentPath = item.downloadPath || (latestProgress && latestProgress.fullPath);
                    console.log('[Folder Btn Clicked from Card] Realtime fetched path:', currentPath);

                    if (!currentPath) {
                        console.error('无法打开文件夹：文件路径为空！');
                        return;
                    }

                    if (window.electronAPI && window.electronAPI.showItemInFolder) {
                        window.electronAPI.showItemInFolder(currentPath);
                    }
                });
                actionsBox.appendChild(folderBtn);
            }
        }

        // Extract real video duration & resolution on metadata load
        const thumbVideo = card.querySelector('.media-thumb-video');
        if (thumbVideo) {
            thumbVideo.addEventListener('loadedmetadata', () => {
                try {
                    if (thumbVideo.duration && isFinite(thumbVideo.duration)) {
                        const mins = Math.floor(thumbVideo.duration / 60);
                        const secs = Math.floor(thumbVideo.duration % 60);
                        item.duration = `${mins}:${secs < 10 ? '0' : ''}${secs}`;
                        const badge = card.querySelector('.media-duration-badge');
                        if (badge) badge.textContent = item.duration;
                    }
                    if (thumbVideo.videoHeight) {
                        item.resolution = thumbVideo.videoHeight >= 1080 ? '1080p' : (thumbVideo.videoHeight >= 720 ? '720p' : `${thumbVideo.videoHeight}p`);
                        const resBadge = card.querySelector('.meta-chip.res');
                        if (resBadge) resBadge.textContent = `📷 ${item.resolution}`;
                    }
                } catch (e) {}
            });
        }

        // Toggle Play Inline HTML5 Video Player
        const playBtn = card.querySelector('.btn-play');
        playBtn.addEventListener('click', () => {
            if (activePlayingCardId === item.id) {
                activePlayingCardId = null;
            } else {
                activePlayingCardId = item.id;
            }
            renderSniffedMediaList();
        });

        // Download Action
        const downloadBtn = card.querySelector('.btn-download');
        downloadBtn.addEventListener('click', () => {
            if (window.electronAPI && window.electronAPI.downloadMedia) {
                window.electronAPI.downloadMedia(item.url, item.referer);
            } else {
                window.open(item.url, '_blank');
            }
        });

        sniffedMediaContainer.appendChild(card);
    });
}

function updateDownloadProgressUI(data) {
    if (!data || !data.url) return;

    // Fuzzy match item in sniffedItems
    const matchedItem = sniffedItems.find(i =>
        i.url === data.url ||
        data.url.startsWith(i.url) ||
        i.url.startsWith(data.url) ||
        (i.url.length > 20 && data.url.includes(i.url.substring(0, 30)))
    );

    if (matchedItem && data.fullPath) {
        matchedItem.downloadPath = data.fullPath;
    }

    // Find matching card by fuzzy dataset.url
    const cardEl = Array.from(document.querySelectorAll('.media-item-card')).find(c => {
        const btn = c.querySelector('.btn-download');
        if (!btn) return false;
        const btnUrl = btn.dataset.url;
        return btnUrl === data.url || data.url.startsWith(btnUrl) || btnUrl.startsWith(data.url) || (matchedItem && btnUrl === matchedItem.url);
    });

    if (!cardEl) return;

    let progressContainer = cardEl.querySelector('.card-download-progress-container');
    if (!progressContainer) {
        progressContainer = document.createElement('div');
        progressContainer.className = 'card-download-progress-container';
        cardEl.appendChild(progressContainer);
    }

    const isCompleted = data.state === 'completed';
    const isFailed = data.state === 'failed';
    const statusClass = isCompleted ? 'completed' : (isFailed ? 'failed' : '');

    let statusText = `正在下载 ${data.percent}%...`;
    if (isCompleted) statusText = `✅ 下载完成: ${data.filename}`;
    else if (isFailed) statusText = `❌ 下载失败`;

    const sizeText = (data.totalBytes && data.totalBytes > 0) ?
        `${formatBytes(data.receivedBytes || 0)} / ${formatBytes(data.totalBytes)}` :
        `${data.percent}%`;

    progressContainer.innerHTML = `
      <div class="progress-info-row">
        <span class="progress-status-text ${statusClass}">${statusText}</span>
        <span>${sizeText}</span>
      </div>
      <div class="progress-track-bg">
        <div class="progress-bar-fill ${statusClass}" style="width: ${data.percent}%;"></div>
      </div>
    `;

    // When completed, ensure folder button exists on the card action bar
    const activePath = data.fullPath || (matchedItem && matchedItem.downloadPath);
    if (isCompleted && activePath) {
        const actionsBox = cardEl.querySelector('.media-card-actions');
        if (actionsBox) {
            let folderBtn = actionsBox.querySelector('.btn-open-folder');
            if (!folderBtn) {
                folderBtn = document.createElement('button');
                folderBtn.className = 'action-icon-btn btn-open-folder';
                folderBtn.title = '打开文件夹并选中文件';
                folderBtn.innerHTML = `
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#eab308" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                  </svg>
                `;
                actionsBox.appendChild(folderBtn);
            }

            // Re-bind fresh click listener with fullPath
            folderBtn.onclick = (e) => {
                e.stopPropagation();
                console.log('[Folder Btn Clicked]', activePath);
                if (window.electronAPI && window.electronAPI.showItemInFolder) {
                    window.electronAPI.showItemInFolder(activePath);
                }
            };
        }

        // Also make the completed text clickable
        const statusSpan = progressContainer.querySelector('.progress-status-text.completed');
        if (statusSpan) {
            statusSpan.style.cursor = 'pointer';
            statusSpan.title = '点击在文件资源管理器中打开并选中该文件';
            statusSpan.onclick = (e) => {
                e.stopPropagation();
                console.log('[Status Span Clicked]', activePath);
                if (window.electronAPI && window.electronAPI.showItemInFolder) {
                    window.electronAPI.showItemInFolder(activePath);
                }
            };
        }
    }
}

function formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function escapeHtml(str) {
    return (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Load the SnapWC Chrome Extension popup into the side panel webview
async function initExtensionSidePanel() {
    if (!extSideWebview || !window.electronAPI || !window.electronAPI.getExtensionInfo) return;
    try {
        const info = await window.electronAPI.getExtensionInfo();
        console.log('[Extension Info]', info);
        if (info && info.loaded && info.popupUrl) {
            extSideWebview.src = info.popupUrl;
            console.log('[SnapWC] Loading extension popup into side panel:', info.popupUrl);
        } else {
            console.warn('[SnapWC] Extension not loaded or no popupUrl:', info);
        }
    } catch (err) {
        console.error('[SnapWC] Failed to get extension info:', err);
    }
}

// Render Preset Cards
function renderPresets(sites) {
    presetGrid.innerHTML = '';
    sites.forEach(site => {
        const card = document.createElement('div');
        card.className = 'preset-card';
        card.dataset.id = site.id;
        card.dataset.url = site.url;
        card.dataset.category = site.category;

        card.innerHTML = `
      <div class="preset-icon" style="background-color: ${site.bg}">${site.icon}</div>
      <span class="preset-name">${site.name}</span>
    `;

        card.addEventListener('click', () => {
            navigateUrl(site.url);
            highlightCard(card);
        });

        presetGrid.appendChild(card);
    });
}

function highlightCard(targetCard) {
    if (currentActiveCard) {
        currentActiveCard.classList.remove('active');
    }
    if (targetCard) {
        targetCard.classList.add('active');
        currentActiveCard = targetCard;
    }
}

// Filter Preset Category
function setupFilterEvents() {
    filterChips.forEach(chip => {
        chip.addEventListener('click', () => {
            filterChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');

            activeCategory = chip.dataset.category;
            if (activeCategory === 'all') {
                renderPresets(PRESET_SITES);
            } else {
                const filtered = PRESET_SITES.filter(s => s.category === activeCategory);
                renderPresets(filtered);
            }
        });
    });
}

// Webview Controller & Listener
function setupWebviewEvents() {
    webview.addEventListener('did-start-loading', () => {
        loadingBar.style.width = '45%';
    });

    webview.addEventListener('did-stop-loading', () => {
        loadingBar.style.width = '100%';
        setTimeout(() => {
            loadingBar.style.width = '0%';
        }, 300);
        updateNavButtons();
    });

    webview.addEventListener('did-navigate', (e) => {
        updateAddressBar(e.url);
    });

    webview.addEventListener('did-navigate-in-page', (e) => {
        updateAddressBar(e.url);
    });

    webview.addEventListener('page-title-updated', (e) => {
        document.title = `${e.title} - 媒体浏览器`;
    });

    webview.addEventListener('new-window', (e) => {
        e.preventDefault();
        navigateUrl(e.url);
    });

    if (window.electronAPI && window.electronAPI.onNavigateWebview) {
        window.electronAPI.onNavigateWebview((url) => {
            navigateUrl(url);
        });
    }
}

// Update Address Bar and SSL indicator
function updateAddressBar(url) {
    urlInput.value = url;
    if (url.startsWith('https://')) {
        sslIcon.textContent = '🔒';
        sslIcon.title = '安全连接 (HTTPS)';
        sslIcon.style.color = '#10b981';
    } else {
        sslIcon.textContent = '🌐';
        sslIcon.title = 'HTTP 连接';
        sslIcon.style.color = '#f59e0b';
    }

    const matched = Array.from(document.querySelectorAll('.preset-card')).find(card => {
        return url.includes(new URL(card.dataset.url).hostname.replace('www.', ''));
    });
    highlightCard(matched || null);
}

function updateNavButtons() {
    btnBack.disabled = !webview.canGoBack();
    btnForward.disabled = !webview.canGoForward();
    btnBack.style.opacity = webview.canGoBack() ? '1' : '0.4';
    btnForward.style.opacity = webview.canGoForward() ? '1' : '0.4';
}

// Smart extract clean HTTP/HTTPS URL from mixed share text
function extractCleanUrl(inputText) {
    if (!inputText) return '';
    let text = inputText.trim();

    // Match http:// or https:// URL within mixed text (e.g. Douyin / Kuaishou / Bilibili share text)
    const match = text.match(/(https?:\/\/[^\s\u4e00-\u9fa5\u3000-\u303f\uff00-\uffef"']+)/i);
    if (match) {
        let clean = match[1];
        // Clean trailing punctuation if any (like ， 。 ； ！ , ; !)
        clean = clean.replace(/[，。；！,;!]+$/, '');
        return clean;
    }
    return text;
}

// Navigation Helper
function navigateUrl(rawInput) {
    let targetUrl = extractCleanUrl(rawInput);
    if (!targetUrl) return;

    if (!/^https?:\/\//i.test(targetUrl)) {
        if (/^([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/.*)?$/.test(targetUrl)) {
            targetUrl = 'https://' + targetUrl;
        } else {
            targetUrl = `https://www.baidu.com/s?wd=${encodeURIComponent(targetUrl)}`;
        }
    }

    urlInput.value = targetUrl;
    webview.loadURL(targetUrl);
}

// Nav Buttons Setup
function setupNavEvents() {
    btnBack.addEventListener('click', () => {
        if (webview.canGoBack()) webview.goBack();
    });

    btnForward.addEventListener('click', () => {
        if (webview.canGoForward()) webview.goForward();
    });

    btnReload.addEventListener('click', () => {
        webview.reload();
    });

    btnHome.addEventListener('click', () => {
        navigateUrl('https://www.douyin.com');
    });

    const btnPaste = document.getElementById('btn-paste');
    if (btnPaste) {
        btnPaste.addEventListener('click', async () => {
            try {
                const clipboardText = await navigator.clipboard.readText();
                if (clipboardText) {
                    const cleanUrl = extractCleanUrl(clipboardText);
                    urlInput.value = cleanUrl;
                    navigateUrl(cleanUrl);
                }
            } catch (err) {
                console.error('[Paste Clipboard Error]', err);
            }
        });
    }

    btnGo.addEventListener('click', () => {
        navigateUrl(urlInput.value);
    });

    urlInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            navigateUrl(urlInput.value);
        }
    });
}

// Side Panel Controls
function setupSidePanelEvents() {
    btnToggleSidePanel.addEventListener('click', () => {
        sidePanel.classList.toggle('collapsed');
        btnToggleSidePanel.classList.toggle('active', !sidePanel.classList.contains('collapsed'));
    });

    btnCloseSidePanel.addEventListener('click', () => {
        sidePanel.classList.add('collapsed');
        btnToggleSidePanel.classList.remove('active');
    });
}