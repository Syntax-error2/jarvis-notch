import path from 'path';
import fs from 'fs';
import zlib from 'zlib';
import {
  app,
  BrowserWindow,
  dialog,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  screen,
  shell,
  Tray,
} from 'electron';
import { exec } from 'child_process';
import { LocalStore } from './services/store';
import { getNowPlaying, sendMediaControl } from './services/media';
import { ShellRunner } from './services/shell';
import { getSystemMetrics } from './services/system';
import { pollConnectors } from './services/connectors';
import {
  copyTextToClipboard,
  inspectDroppedFile,
  openFilePath,
  revealInExplorer,
} from './services/files';
import { askJarvis } from './services/ai';
import { ClipboardWatcher } from './services/clipboard';
import { ActiveTimer, ConnectorStatus, MediaInfo, PeekNotification, SystemMetrics } from './types';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let store: LocalStore;
let shellRunner: ShellRunner;
let clipboardWatcher: ClipboardWatcher;
let activeTimer: ActiveTimer | null = null;
let activeTimerTimeout: NodeJS.Timeout | null = null;

let cachedMedia: MediaInfo = {
  hasMedia: false,
  isPlaying: false,
  title: '',
  artist: '',
  appName: '',
};
let cachedMetrics: SystemMetrics = {
  cpuPercent: 0,
  memoryPercent: 0,
  batteryPercent: null,
  isCharging: false,
  activeTools: [],
  hostname: 'localhost',
};
let cachedConnectors: ConnectorStatus[] = [];

const WINDOW_WIDTH = 720;
const WINDOW_HEIGHT = 490;

function sendToRenderer(channel: string, payload?: unknown) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

function sendPeek(title: string, body: string, mood: PeekNotification['mood'] = 'alert') {
  sendToRenderer('notch:peek', {
    id: `peek_${Date.now()}`,
    title,
    body,
    mood,
    timestamp: Date.now(),
  });
}

function createWindow() {
  const primary = screen.getPrimaryDisplay();
  const { width: screenWidth, x: workX, y: workY } = primary.bounds;
  const x = Math.round(workX + (screenWidth - WINDOW_WIDTH) / 2);
  const y = workY;

  mainWindow = new BrowserWindow({
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
    x,
    y,
    show: true,
    backgroundColor: '#00000000',
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    focusable: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.setAlwaysOnTop(true, 'screen-saver');
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  mainWindow.setIgnoreMouseEvents(false);

  const debugLog = (msg: string) => {
    try {
      fs.appendFileSync(
        path.join(__dirname, '..', 'jarvis-debug.log'),
        `[${new Date().toISOString()}] ${msg}\n`
      );
    } catch {
      // ignore
    }
  };

  debugLog(`Window created at x=${x}, y=${y}, w=${WINDOW_WIDTH}, h=${WINDOW_HEIGHT}, primary=${JSON.stringify(primary.bounds)}`);

  mainWindow.webContents.on('did-fail-load', (_e, code, desc, url) => {
    debugLog(`did-fail-load: ${code} ${desc} ${url}`);
  });
  mainWindow.webContents.on('console-message', (_e, level, msg) => {
    debugLog(`console[${level}]: ${msg}`);
  });
  mainWindow.webContents.on('did-finish-load', () => {
    debugLog(`did-finish-load visible=${mainWindow?.isVisible()} bounds=${JSON.stringify(mainWindow?.getBounds())}`);
    // Force a second Win32 ShowWindow call to bypass parent STARTUPINFO SW_HIDE
    mainWindow?.hide();
    setTimeout(() => {
      mainWindow?.show();
      mainWindow?.setAlwaysOnTop(true, 'screen-saver');
      mainWindow?.moveTop();
      mainWindow?.focus();
    }, 150);
  });

  const isDev = !app.isPackaged && Boolean(process.env.VITE_DEV_SERVER_URL || process.argv.includes('--dev'));
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function makeOrbPngBuffer(size = 16): Buffer {
  // Minimal valid RGBA PNG generator for a glowing cyan/white Jarvis orb tray icon
  const raw = Buffer.alloc(size * (size * 4 + 1));
  const cx = (size - 1) / 2;
  const cy = (size - 1) / 2;
  const rMax = size / 2 - 0.8;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter type 0
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.sqrt(dx * dx + dy * dy);
      const px = rowStart + 1 + x * 4;
      if (d <= rMax) {
        const isLeftEye = x >= 5 && x <= 6 && y >= 6 && y <= 9;
        const isRightEye = x >= 9 && x <= 10 && y >= 6 && y <= 9;
        if (isLeftEye || isRightEye) {
          raw[px] = 12;
          raw[px + 1] = 14;
          raw[px + 2] = 20;
          raw[px + 3] = 255;
        } else {
          const t = d / rMax;
          raw[px] = Math.round(255 - t * 140);
          raw[px + 1] = Math.round(255 - t * 45);
          raw[px + 2] = 255;
          raw[px + 3] = 255;
        }
      } else {
        raw[px] = 0;
        raw[px + 1] = 0;
        raw[px + 2] = 0;
        raw[px + 3] = 0;
      }
    }
  }

  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf: Buffer) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, 'ascii');
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crc]);
  };

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function createTray() {
  const icon = nativeImage.createFromBuffer(makeOrbPngBuffer(16));

  tray = new Tray(icon);
  tray.setToolTip('Jarvis Notch (Alt+Space)');
  const toggleNotchWindow = () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (!mainWindow.isVisible()) {
      mainWindow.show();
      mainWindow.setAlwaysOnTop(true, 'screen-saver');
      mainWindow.moveTop();
      mainWindow.focus();
      sendToRenderer('notch:toggle');
      return;
    }
    sendToRenderer('notch:toggle');
  };

  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: 'Show / Toggle Jarvis Notch (Alt+Space)',
        click: toggleNotchWindow,
      },
      {
        label: 'Hide to Tray',
        click: () => mainWindow?.hide(),
      },
      { type: 'separator' },
      {
        label: 'Quit Jarvis Notch',
        click: () => app.quit(),
      },
    ])
  );
  tray.on('click', toggleNotchWindow);
}

function startNotchTimer(seconds: number, label?: string): ActiveTimer {
  if (activeTimerTimeout) {
    clearTimeout(activeTimerTimeout);
    activeTimerTimeout = null;
  }
  const safeSeconds = Math.max(1, Math.min(86400, Math.round(seconds)));
  const timer: ActiveTimer = {
    id: `tmr_${Date.now()}`,
    label: label || `${Math.round(safeSeconds / 60) || safeSeconds}${safeSeconds >= 60 ? 'm' : 's'} focus`,
    endsAt: Date.now() + safeSeconds * 1000,
    totalSeconds: safeSeconds,
  };
  activeTimer = timer;
  sendToRenderer('timer:update', activeTimer);

  activeTimerTimeout = setTimeout(() => {
    const finishedLabel = activeTimer?.label || 'Timer';
    activeTimer = null;
    activeTimerTimeout = null;
    sendToRenderer('timer:update', null);
    sendPeek('Timer Complete', `${finishedLabel} is done!`, 'alert');
  }, safeSeconds * 1000);

  return timer;
}

function cancelNotchTimer(): null {
  if (activeTimerTimeout) {
    clearTimeout(activeTimerTimeout);
    activeTimerTimeout = null;
  }
  activeTimer = null;
  sendToRenderer('timer:update', null);
  return null;
}

function syncStartupShortcut(enabled: boolean) {
  try {
    const appData = process.env.APPDATA;
    if (!appData) return;
    const startupVbs = path.join(
      appData,
      'Microsoft',
      'Windows',
      'Start Menu',
      'Programs',
      'Startup',
      'JarvisNotch.vbs'
    );
    if (enabled) {
      if (app.isPackaged) {
        const exePath = process.execPath;
        const vbsContent = `Set WshShell = CreateObject("WScript.Shell")\r\nWshShell.Run """${exePath}""", 1, False\r\n`;
        fs.writeFileSync(startupVbs, vbsContent, 'utf-8');
      } else {
        const projectRoot = path.resolve(__dirname, '..');
        const electronExe = path.join(projectRoot, 'node_modules', 'electron', 'dist', 'electron.exe');
        const vbsContent = `Set WshShell = CreateObject("WScript.Shell")\r\nWshShell.CurrentDirectory = "${projectRoot}"\r\nWshShell.Run """${electronExe}"" .", 1, False\r\n`;
        fs.writeFileSync(startupVbs, vbsContent, 'utf-8');
      }
    } else if (fs.existsSync(startupVbs)) {
      fs.unlinkSync(startupVbs);
    }
  } catch {
    // ignore startup shortcut errors
  }
}

function registerIpc() {
  ipcMain.on('notch:set-ignore-mouse', (_event, ignore: boolean) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (ignore) {
      mainWindow.setIgnoreMouseEvents(true, { forward: true });
    } else {
      mainWindow.setIgnoreMouseEvents(false);
    }
  });

  ipcMain.on('app:hide-to-tray', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.hide();
    }
  });

  ipcMain.on('app:quit', () => app.quit());

  // Media
  ipcMain.handle('media:get', async () => {
    cachedMedia = await getNowPlaying();
    return cachedMedia;
  });
  ipcMain.handle('media:control', async (_e, action: 'playPause' | 'next' | 'prev') => {
    const ok = await sendMediaControl(action);
    setTimeout(async () => {
      cachedMedia = await getNowPlaying();
      sendToRenderer('media:update', cachedMedia);
    }, 350);
    return ok;
  });

  // System & Connectors
  ipcMain.handle('system:metrics', async () => {
    cachedMetrics = await getSystemMetrics();
    return cachedMetrics;
  });
  ipcMain.handle('connectors:get', async () => {
    if (!cachedConnectors.length) {
      cachedConnectors = await pollConnectors(store.getSettings(), cachedMetrics);
    }
    return cachedConnectors;
  });
  ipcMain.handle('connectors:refresh', async () => {
    cachedMetrics = await getSystemMetrics();
    cachedConnectors = await pollConnectors(store.getSettings(), cachedMetrics);
    sendToRenderer('connectors:update', cachedConnectors);
    return cachedConnectors;
  });

  ipcMain.handle('app:open-external', async (_e, url: string) => {
    if (/^https?:\/\//i.test(url)) {
      await shell.openExternal(url);
    }
  });
  ipcMain.handle('app:launch', async (_e, target: string) => {
    return new Promise<boolean>((resolve) => {
      exec(`start "" "${target}"`, { windowsHide: true }, (err) => resolve(!err));
    });
  });

  // Shell
  ipcMain.handle('shell:state', () => shellRunner.getState());
  ipcMain.handle('shell:run', (_e, command: string) => shellRunner.run(command));
  ipcMain.handle('shell:kill', () => shellRunner.kill());

  // Files
  ipcMain.handle('files:list', () => store.getFiles());
  ipcMain.handle('files:add', (_e, paths: string[]) => {
    let files = store.getFiles();
    for (const p of paths) {
      const item = inspectDroppedFile(p);
      if (item) files = store.addFile(item);
    }
    return files;
  });
  ipcMain.handle('files:pick', async () => {
    if (!mainWindow) return store.getFiles();
    mainWindow.setIgnoreMouseEvents(false);
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile', 'multiSelections'],
    });
    if (result.canceled) return store.getFiles();
    let files = store.getFiles();
    for (const p of result.filePaths) {
      const item = inspectDroppedFile(p);
      if (item) files = store.addFile(item);
    }
    return files;
  });
  ipcMain.handle('files:remove', (_e, id: string) => store.removeFile(id));
  ipcMain.handle('files:clear', () => store.clearFiles());
  ipcMain.handle('files:open', (_e, filePath: string) => openFilePath(filePath));
  ipcMain.handle('files:reveal', (_e, filePath: string) => revealInExplorer(filePath));
  ipcMain.handle('files:copy', (_e, text: string) => copyTextToClipboard(text));

  // Chat
  ipcMain.handle('chat:history', () => store.getChatHistory());
  ipcMain.handle('chat:clear', () => store.clearChat());
  ipcMain.handle('chat:send', async (_e, prompt: string) => {
    const userMsg = {
      id: `u_${Date.now()}`,
      role: 'user' as const,
      content: prompt,
      timestamp: Date.now(),
    };
    store.appendChat(userMsg);

    const aiRes = await askJarvis(
      prompt,
      store.getSettings(),
      store.getChatHistory(),
      store.getFiles(),
      cachedMetrics
    );

    if (aiRes.action?.type === 'timer') {
      startNotchTimer(aiRes.action.seconds, aiRes.action.label);
    } else if (aiRes.action?.type === 'open_app') {
      exec(`start "" "${aiRes.action.target}"`, { windowsHide: true });
    }

    const botMsg = {
      id: `a_${Date.now()}`,
      role: 'assistant' as const,
      content: aiRes.reply,
      timestamp: Date.now(),
      suggestedCommand: aiRes.suggestedCommand,
      providerUsed: aiRes.providerUsed,
    };
    const history = store.appendChat(botMsg);
    return { history, reply: botMsg };
  });

  // Clipboard
  ipcMain.handle('clipboard:list', () => clipboardWatcher.getItems());
  ipcMain.handle('clipboard:copy', (_e, text: string) => clipboardWatcher.copyBack(text));
  ipcMain.handle('clipboard:remove', (_e, id: string) => clipboardWatcher.remove(id));
  ipcMain.handle('clipboard:clear', () => clipboardWatcher.clear());

  // Live Timer
  ipcMain.handle('timer:get', () => activeTimer);
  ipcMain.handle('timer:start', (_e, seconds: number, label?: string) =>
    startNotchTimer(seconds, label)
  );
  ipcMain.handle('timer:cancel', () => cancelNotchTimer());

  // Quick Windows Snipping Tool
  ipcMain.handle('app:screenshot', () => {
    exec('start "" "ms-screenclip:"', { windowsHide: true });
  });

  // Settings
  ipcMain.handle('settings:get', () => store.getSettings());
  ipcMain.handle('settings:update', async (_e, partial) => {
    const updated = store.updateSettings(partial);
    if (typeof partial.launchAtStartup === 'boolean') {
      syncStartupShortcut(partial.launchAtStartup);
    }
    cachedConnectors = await pollConnectors(updated, cachedMetrics);
    sendToRenderer('connectors:update', cachedConnectors);
    return updated;
  });
}

function startPolling() {
  const pollFast = async () => {
    try {
      cachedMedia = await getNowPlaying();
      sendToRenderer('media:update', cachedMedia);
    } catch {
      // ignore
    }
  };

  const pollMedium = async () => {
    try {
      cachedMetrics = await getSystemMetrics();
      sendToRenderer('system:update', cachedMetrics);
    } catch {
      // ignore
    }
  };

  const pollSlow = async () => {
    try {
      cachedConnectors = await pollConnectors(store.getSettings(), cachedMetrics);
      sendToRenderer('connectors:update', cachedConnectors);
    } catch {
      // ignore
    }
  };

  setTimeout(() => {
    pollFast();
    pollMedium();
    pollSlow();
  }, 800);

  setInterval(pollFast, 3500);
  setInterval(pollMedium, 5000);
  setInterval(pollSlow, 30000);
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
      mainWindow.setAlwaysOnTop(true, 'screen-saver');
      mainWindow.moveTop();
      mainWindow.focus();
      sendToRenderer('notch:toggle');
    }
  });

  app.whenReady().then(() => {
    store = new LocalStore();
    if (store.getSettings().launchAtStartup) {
      syncStartupShortcut(true);
    }
    clipboardWatcher = new ClipboardWatcher((items) => {
      sendToRenderer('clipboard:update', items);
    });
    clipboardWatcher.start();
    shellRunner = new ShellRunner((current, history) => {
      sendToRenderer('shell:update', { current, history });
      if (current.status === 'completed' || current.status === 'failed') {
        sendPeek(
          current.status === 'completed' ? 'Command Finished' : 'Command Failed',
          current.command.slice(0, 48),
          current.status === 'completed' ? 'success' : 'alert'
        );
      }
    });

    registerIpc();
    createWindow();
    createTray();
    startPolling();

    globalShortcut.register('Alt+Space', () => {
      if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) {
        mainWindow.show();
        mainWindow.setAlwaysOnTop(true, 'screen-saver');
        mainWindow.moveTop();
        mainWindow.focus();
      }
      sendToRenderer('notch:toggle');
    });

    screen.on('display-metrics-changed', () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      const primary = screen.getPrimaryDisplay();
      const x = Math.round(primary.bounds.x + (primary.bounds.width - WINDOW_WIDTH) / 2);
      mainWindow.setPosition(x, primary.bounds.y);
    });
  });
}

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  clipboardWatcher?.stop();
});

app.on('window-all-closed', () => {
  // Keep alive as background tray worker until explicit Quit
});
