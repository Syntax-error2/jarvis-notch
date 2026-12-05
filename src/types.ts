export type AIProvider = 'auto' | 'ollama' | 'gemini' | 'openai' | 'local';

export type NotchTheme = 'mint' | 'amber' | 'crimson' | 'frost';

export type MascotId = 'aegis' | 'nyx' | 'arc' | 'orb';

export type OrbMood = 'idle' | 'thinking' | 'working' | 'listening' | 'speaking' | 'alert' | 'success';

export type ConnectorId = 'vercel' | 'github' | 'cursor' | 'gemini';

export type TabId = 'home' | 'chat' | 'files' | 'clipboard';

export interface ConnectorStatus {
  id: ConnectorId;
  name: string;
  connected: boolean;
  statusText: string;
  detail?: string;
  url?: string;
  color: 'purple' | 'red' | 'cyan' | 'emerald';
  lastUpdated: number;
}

export interface MediaInfo {
  isPlaying: boolean;
  title: string;
  artist: string;
  appName: string;
  hasMedia: boolean;
  thumbnail?: string;
}

export interface SystemMetrics {
  cpuPercent: number;
  memoryPercent: number;
  batteryPercent: number | null;
  isCharging: boolean;
  activeTools: string[];
  hostname: string;
}

export interface ShellActivity {
  id: string;
  command: string;
  status: 'running' | 'completed' | 'failed' | 'killed';
  output: string;
  startedAt: number;
  endedAt?: number;
  exitCode?: number | null;
}

export interface DroppedFileItem {
  id: string;
  name: string;
  path: string;
  size: number;
  ext: string;
  preview: string;
  addedAt: number;
}

export interface ClipboardItem {
  id: string;
  text: string;
  copiedAt: number;
}

export interface ActiveTimer {
  id: string;
  label: string;
  endsAt: number;
  totalSeconds: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  suggestedCommand?: string;
  providerUsed?: string;
}

export interface JarvisSettings {
  aiProvider: AIProvider;
  ollamaUrl: string;
  ollamaModel: string;
  geminiApiKey: string;
  geminiModel: string;
  openaiApiKey: string;
  openaiModel: string;
  githubToken: string;
  githubUsername: string;
  vercelToken: string;
  voiceEnabled: boolean;
  autoCollapse: boolean;
  startMinimized: boolean;
  launchAtStartup: boolean;
  theme: NotchTheme;
  mascot: MascotId;
  hotkey: string;
}

export interface PeekNotification {
  id: string;
  title: string;
  body: string;
  mood: OrbMood;
  timestamp: number;
}

export interface JarvisBridge {
  setIgnoreMouseEvents: (ignore: boolean) => void;
  onToggleNotch: (cb: () => void) => () => void;
  onPeekNotification: (cb: (note: PeekNotification) => void) => () => void;
  getMedia: () => Promise<MediaInfo>;
  controlMedia: (action: 'playPause' | 'next' | 'prev') => Promise<boolean>;
  onMediaUpdate: (cb: (info: MediaInfo) => void) => () => void;
  getSystemMetrics: () => Promise<SystemMetrics>;
  onSystemUpdate: (cb: (m: SystemMetrics) => void) => () => void;
  getConnectors: () => Promise<ConnectorStatus[]>;
  refreshConnectors: () => Promise<ConnectorStatus[]>;
  onConnectorsUpdate: (cb: (c: ConnectorStatus[]) => void) => () => void;
  openExternal: (url: string) => Promise<void>;
  launchApp: (target: string) => Promise<boolean>;
  getShellState: () => Promise<{ current: ShellActivity | null; history: ShellActivity[] }>;
  runCommand: (command: string) => Promise<ShellActivity>;
  killCommand: () => Promise<boolean>;
  onShellUpdate: (cb: (payload: { current: ShellActivity; history: ShellActivity[] }) => void) => () => void;
  getPathForFile: (file: File) => string;
  getFiles: () => Promise<DroppedFileItem[]>;
  addFiles: (paths: string[]) => Promise<DroppedFileItem[]>;
  pickFiles: () => Promise<DroppedFileItem[]>;
  removeFile: (id: string) => Promise<DroppedFileItem[]>;
  clearFiles: () => Promise<DroppedFileItem[]>;
  openFile: (filePath: string) => Promise<string>;
  revealFile: (filePath: string) => Promise<void>;
  copyText: (text: string) => Promise<void>;
  getChatHistory: () => Promise<ChatMessage[]>;
  sendChat: (prompt: string) => Promise<{ history: ChatMessage[]; reply: ChatMessage }>;
  clearChat: () => Promise<ChatMessage[]>;
  getClipboard: () => Promise<ClipboardItem[]>;
  copyClipboardItem: (text: string) => Promise<void>;
  removeClipboardItem: (id: string) => Promise<ClipboardItem[]>;
  clearClipboard: () => Promise<ClipboardItem[]>;
  onClipboardUpdate: (cb: (items: ClipboardItem[]) => void) => () => void;
  getTimer: () => Promise<ActiveTimer | null>;
  startTimer: (seconds: number, label?: string) => Promise<ActiveTimer>;
  cancelTimer: () => Promise<null>;
  onTimerUpdate: (cb: (timer: ActiveTimer | null) => void) => () => void;
  takeScreenshot: () => Promise<void>;
  getSettings: () => Promise<JarvisSettings>;
  updateSettings: (partial: Partial<JarvisSettings>) => Promise<JarvisSettings>;
  hideToTray: () => void;
  quitApp: () => void;
}

declare global {
  interface Window {
    jarvis: JarvisBridge;
  }
}
