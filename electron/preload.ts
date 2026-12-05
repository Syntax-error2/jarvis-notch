import { contextBridge, ipcRenderer, webUtils } from 'electron';
import {
  ActiveTimer,
  ChatMessage,
  ClipboardItem,
  ConnectorStatus,
  DroppedFileItem,
  JarvisSettings,
  MediaInfo,
  PeekNotification,
  ShellActivity,
  SystemMetrics,
} from './types';

const api = {
  // Window & Notch interaction
  setIgnoreMouseEvents: (ignore: boolean) =>
    ipcRenderer.send('notch:set-ignore-mouse', ignore),
  onToggleNotch: (cb: () => void) => {
    const listener = () => cb();
    ipcRenderer.on('notch:toggle', listener);
    return () => ipcRenderer.removeListener('notch:toggle', listener);
  },
  onPeekNotification: (cb: (note: PeekNotification) => void) => {
    const listener = (_: unknown, note: PeekNotification) => cb(note);
    ipcRenderer.on('notch:peek', listener);
    return () => ipcRenderer.removeListener('notch:peek', listener);
  },

  // Media ("Now playing")
  getMedia: (): Promise<MediaInfo> => ipcRenderer.invoke('media:get'),
  controlMedia: (action: 'playPause' | 'next' | 'prev'): Promise<boolean> =>
    ipcRenderer.invoke('media:control', action),
  onMediaUpdate: (cb: (info: MediaInfo) => void) => {
    const listener = (_: unknown, info: MediaInfo) => cb(info);
    ipcRenderer.on('media:update', listener);
    return () => ipcRenderer.removeListener('media:update', listener);
  },

  // System & Connectors
  getSystemMetrics: (): Promise<SystemMetrics> => ipcRenderer.invoke('system:metrics'),
  onSystemUpdate: (cb: (m: SystemMetrics) => void) => {
    const listener = (_: unknown, m: SystemMetrics) => cb(m);
    ipcRenderer.on('system:update', listener);
    return () => ipcRenderer.removeListener('system:update', listener);
  },
  getConnectors: (): Promise<ConnectorStatus[]> => ipcRenderer.invoke('connectors:get'),
  refreshConnectors: (): Promise<ConnectorStatus[]> => ipcRenderer.invoke('connectors:refresh'),
  onConnectorsUpdate: (cb: (c: ConnectorStatus[]) => void) => {
    const listener = (_: unknown, c: ConnectorStatus[]) => cb(c);
    ipcRenderer.on('connectors:update', listener);
    return () => ipcRenderer.removeListener('connectors:update', listener);
  },
  openExternal: (url: string): Promise<void> => ipcRenderer.invoke('app:open-external', url),
  launchApp: (target: string): Promise<boolean> => ipcRenderer.invoke('app:launch', target),

  // Shell Runner
  getShellState: (): Promise<{ current: ShellActivity | null; history: ShellActivity[] }> =>
    ipcRenderer.invoke('shell:state'),
  runCommand: (command: string): Promise<ShellActivity> => ipcRenderer.invoke('shell:run', command),
  killCommand: (): Promise<boolean> => ipcRenderer.invoke('shell:kill'),
  onShellUpdate: (cb: (payload: { current: ShellActivity; history: ShellActivity[] }) => void) => {
    const listener = (_: unknown, payload: { current: ShellActivity; history: ShellActivity[] }) =>
      cb(payload);
    ipcRenderer.on('shell:update', listener);
    return () => ipcRenderer.removeListener('shell:update', listener);
  },

  // Files Shelf
  getPathForFile: (file: File): string => {
    try {
      return webUtils.getPathForFile(file);
    } catch {
      return (file as unknown as { path?: string }).path || '';
    }
  },
  getFiles: (): Promise<DroppedFileItem[]> => ipcRenderer.invoke('files:list'),
  addFiles: (paths: string[]): Promise<DroppedFileItem[]> => ipcRenderer.invoke('files:add', paths),
  pickFiles: (): Promise<DroppedFileItem[]> => ipcRenderer.invoke('files:pick'),
  removeFile: (id: string): Promise<DroppedFileItem[]> => ipcRenderer.invoke('files:remove', id),
  clearFiles: (): Promise<DroppedFileItem[]> => ipcRenderer.invoke('files:clear'),
  openFile: (filePath: string): Promise<string> => ipcRenderer.invoke('files:open', filePath),
  revealFile: (filePath: string): Promise<void> => ipcRenderer.invoke('files:reveal', filePath),
  copyText: (text: string): Promise<void> => ipcRenderer.invoke('files:copy', text),

  // AI Chat
  getChatHistory: (): Promise<ChatMessage[]> => ipcRenderer.invoke('chat:history'),
  sendChat: (prompt: string): Promise<{ history: ChatMessage[]; reply: ChatMessage }> =>
    ipcRenderer.invoke('chat:send', prompt),
  clearChat: (): Promise<ChatMessage[]> => ipcRenderer.invoke('chat:clear'),

  // Clipboard History
  getClipboard: (): Promise<ClipboardItem[]> => ipcRenderer.invoke('clipboard:list'),
  copyClipboardItem: (text: string): Promise<void> => ipcRenderer.invoke('clipboard:copy', text),
  removeClipboardItem: (id: string): Promise<ClipboardItem[]> => ipcRenderer.invoke('clipboard:remove', id),
  clearClipboard: (): Promise<ClipboardItem[]> => ipcRenderer.invoke('clipboard:clear'),
  onClipboardUpdate: (cb: (items: ClipboardItem[]) => void) => {
    const listener = (_: unknown, items: ClipboardItem[]) => cb(items);
    ipcRenderer.on('clipboard:update', listener);
    return () => ipcRenderer.removeListener('clipboard:update', listener);
  },

  // Live Notch Timer
  getTimer: (): Promise<ActiveTimer | null> => ipcRenderer.invoke('timer:get'),
  startTimer: (seconds: number, label?: string): Promise<ActiveTimer> =>
    ipcRenderer.invoke('timer:start', seconds, label),
  cancelTimer: (): Promise<null> => ipcRenderer.invoke('timer:cancel'),
  onTimerUpdate: (cb: (timer: ActiveTimer | null) => void) => {
    const listener = (_: unknown, timer: ActiveTimer | null) => cb(timer);
    ipcRenderer.on('timer:update', listener);
    return () => ipcRenderer.removeListener('timer:update', listener);
  },

  // Quick OS actions
  takeScreenshot: (): Promise<void> => ipcRenderer.invoke('app:screenshot'),

  // Settings
  getSettings: (): Promise<JarvisSettings> => ipcRenderer.invoke('settings:get'),
  updateSettings: (partial: Partial<JarvisSettings>): Promise<JarvisSettings> =>
    ipcRenderer.invoke('settings:update', partial),
  hideToTray: (): void => ipcRenderer.send('app:hide-to-tray'),
  quitApp: (): void => ipcRenderer.send('app:quit'),
};

contextBridge.exposeInMainWorld('jarvis', api);

export type JarvisAPI = typeof api;
