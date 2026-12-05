export type AIProvider = 'auto' | 'ollama' | 'gemini' | 'openai' | 'local';

export type NotchTheme = 'mint' | 'amber' | 'crimson' | 'frost';

export type MascotId = 'aegis' | 'nyx' | 'arc' | 'orb';

export type OrbMood = 'idle' | 'thinking' | 'working' | 'listening' | 'speaking' | 'alert' | 'success';

export type ConnectorId = 'vercel' | 'github' | 'cursor' | 'gemini';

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
