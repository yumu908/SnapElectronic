# SnapElectronic 快捷媒体下载浏览器

SnapElectronic 是一款基于 Electron 构建的高性能桌面媒体抓取与下载浏览器。项目深度重构并 1:1 对齐了“猫抓 (Cats Catch)”插件的核心音视频与直播流拦截算法，内置沉浸式深色模式界面、内嵌视频预览播放器、随机 GUID 文件保存与 Windows 资源管理器一键高亮选中功能。

---

## 目录
- [项目特性](#项目特性)
- [工程架构](#工程架构)
- [核心逻辑与流程](#核心逻辑与流程)
- [工程目录结构](#工程目录结构)
- [关键注意事项与避坑指南](#关键注意事项与避坑指南)
- [运行与打包指南](#运行与打包指南)

---

## 项目特性

1. **猫抓 1:1 原生媒体嗅探算法**：
   - 监听全局网络请求 Header，自动分类 📹 **视频**、🎵 **音频**、📡 **直播流**。
   - 一票否决静态资源 (`.js`, `.css`, `.png`, `.jpg`, `.json` API 等)，保持媒体列表极其干净。
   - 优先处理 `HTTP-FLV` 与 `HLS` 直播流，解除 Chunked 切片大小限制。

2. **智能地址栏与口令提取**：
   - 地址栏及 📋 粘贴按钮支持智能正则识别。自动剥离抖音、快手、小红书、哔哩哔哩等平台复杂分享文案中的干扰文字与口令，仅提取标准的 `https://` 超链接并跳转。

3. **物理文件落盘与精准定位选中**：
   - 下载文件采用随机 GUID 命名 (`snap_xxxxxxxx_xxxx.mp4`)，防止重名覆盖。
   - 使用 Windows CMD 原生指令 `explorer.exe /select,"C:\Path\To\File.mp4"`，解决 Electron `shell.showItemInFolder` 在部分 Windows 环境下由于 COM 线程限制导致的静默无响应问题。

4. **静默协议防护**：
   - 全局拦截非 `http(s)://` 自定义外部唤起协议（如 `bitbrowser://`），防止网页弹出 Windows 商店查找应用提示框。

---

## 工程架构

项目采用 Electron 经典的双进程分层架构：

```
+-----------------------------------------------------------------------+
|                            主进程 Main Process                         |
|                             (main.js)                                 |
|  - webRequest.onHeadersReceived (媒体嗅探拦截)                          |
|  - session.on('will-download') (随机 GUID 物理落盘与进度推送)             |
|  - show-item-in-folder IPC (调用 explorer.exe /select 高亮选中)        |
|  - app.on('web-contents-created') (拦截 bitbrowser:// 等自定义协议)     |
+-----------------------------------------------------------------------+
                                    |
                        preload.js (contextBridge)
                                    |
+-----------------------------------------------------------------------+
|                           渲染进程 Renderer Process                   |
|                      (index.html / renderer.js / styles.css)          |
|  - 沉浸式暗色系统主题与单列卡片 UI                                        |
|  - 实时下载进度条渲染 & HTML5 视频内嵌预览                              |
|  - extractCleanUrl 智能口令超链接提取                                    |
+-----------------------------------------------------------------------+
```

---

## 工程目录结构

```
SnapElectronic/
├── main.js             # Electron 主进程 (嗅探、下载、协议拦截、CMD 调起)
├── preload.js          # 安全预加载脚本 (contextBridge 安全通信 API)
├── renderer.js         # 渲染进程 UI 逻辑 (卡片渲染、进度更新、口令提取)
├── index.html          # 主界面 HTML 结构 (深色浏览器 + 侧边抓取面板)
├── styles.css           # 样式表 (暗色系统主题、单列卡片、下载进度条)
├── icons/              # 应用图标目录 (icon-256x256.png)
├── run.bat             # 一键启动开发环境批处理脚本
├── build.bat           # 一键打包生成 EXE 可执行文件脚本 (NSIS 安装包 & Portable)
├── package.json        # 项目配置与 electron-builder 构建规则
└── README.md           # 本说明文档
```

---

## 关键注意事项与避坑指南

### 1. 闭包变量与路径实时获取
- **陷阱**：在渲染卡片绑定 Click 事件时，切勿在外部定义变量捕获初始的 `fullPath`（初次渲染时可能为 `undefined`）。
- **正确做法**：在 `folderBtn.addEventListener('click')` 触发内部**实时检索** `item.downloadPath` 与 `downloadProgressMap` 中的最新 `fullPath`，避免闭包保存旧的空变量。

### 2. Windows 文件定位与 CMD 原生指令
- **陷阱**：Electron 的 `shell.showItemInFolder(fullPath)` 在 Windows 系统中依赖 COM `SHOpenFolderAndSelectItems` 接口，特定权限或窗口焦点下可能静默失效。
- **正确做法**：使用 `path.normalize(fullPath)` 格式化标准反斜杠并去除 `.crdownload` 后缀，使用 Node.js 的 `child_process.exec` 执行：
  ```cmd
  explorer.exe /select,"C:\Users\...\Downloads\snap_xxx.mp4"
  ```
  即可 100% 原生唤起 Windows 资源管理器并高亮选中目标文件。

### 3. Windows CMD 批处理脚本语法 (`build.bat`)
- **陷阱**：
  1. `.bat` 文件若包含 UTF-8 中文字符，在 ANSI 终端下会被误解析为 `'濊禆' 不是内部或外部命令`。
  2. 在 CMD 的 `if (...)` 多行代码块中，内部若包含括号 `(` `)` 或 `...` 符号，会导致 CMD 解释器语法报错 `此时不应有 ...。`。
- **正确做法**：`build.bat` 请保持标准的 ASCII 编码，且在 `if` 条件判断中避免使用多行嵌套括号及 `...` 符号。

### 4. 图标尺寸要求 (`256x256`)
- `electron-builder` 在构建 Windows `.exe` 安装包与生成 `.ico` 图标时，强制要求源 PNG 图标尺寸**必须至少为 256x256 像素**（保存在 `./icons/icon-256x256.png`）。

### 5. `snapwc-latest` 依赖完全解耦
- 项目已将应用图标独立抽取至 `./icons/icon-256x256.png`，并移除了 `loadExtension` 硬编码，原 `snapwc-latest` 目录已完全解耦且可以安全删除。

---

## 运行与打包指南

### 开发运行
在根目录下直接双击运行 **`run.bat`** 或在终端执行：
```bash
npm start
```

### 一键打包导出 `.exe`
在根目录下直接双击运行 **`build.bat`**。打包工具将全自动完成依赖检测并在 **`dist/`** 目录中生成：
1. **安装版**：`SnapElectronic Setup 1.0.0.exe` (NSIS)
2. **绿色免安装版**：`SnapElectronic 1.0.0.exe` (Portable)
