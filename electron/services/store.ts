import fs from 'fs';
import path from 'path';
import { app } from 'electron';
import { JarvisSettings, DroppedFileItem, ChatMessage } from '../types';

export const DEFAULT_SETTINGS: JarvisSettings = {
  aiProvider: 'auto',
  ollamaUrl: 'http://127.0.0.1:11434',
  ollamaModel: 'llama3.2',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: 'gemini-2.5-flash',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: 'gpt-4o-mini',
  githubToken: process.env.GITHUB_TOKEN || '',
  githubUsername: '',
  vercelToken: process.env.VERCEL_TOKEN || '',
  voiceEnabled: true,
  autoCollapse: true,
  startMinimized: false,
  launchAtStartup: true,
  theme: 'mint',
  mascot: 'aegis',
  hotkey: 'Alt+Space',
};

interface PersistedData {
  settings: JarvisSettings;
  files: DroppedFileItem[];
  chatHistory: ChatMessage[];
}

export class LocalStore {
  private filePath: string;
  private data: PersistedData;

  constructor(customDir?: string) {
    const dir = customDir || app.getPath('userData');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    this.filePath = path.join(dir, 'jarvis-notch-data.json');
    this.data = this.load();
  }

  private load(): PersistedData {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        return {
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
          files: Array.isArray(parsed.files) ? parsed.files : [],
          chatHistory: Array.isArray(parsed.chatHistory) ? parsed.chatHistory.slice(-40) : [],
        };
      }
    } catch {
      // Fallback to defaults on corrupt JSON
    }
    return {
      settings: { ...DEFAULT_SETTINGS },
      files: [],
      chatHistory: [],
    };
  }

  private save(): void {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch {
      // Ignore write errors
    }
  }

  getSettings(): JarvisSettings {
    return { ...this.data.settings };
  }

  updateSettings(partial: Partial<JarvisSettings>): JarvisSettings {
    this.data.settings = { ...this.data.settings, ...partial };
    this.save();
    return this.getSettings();
  }

  getFiles(): DroppedFileItem[] {
    return [...this.data.files];
  }

  addFile(item: DroppedFileItem): DroppedFileItem[] {
    const filtered = this.data.files.filter((f) => f.path !== item.path);
    this.data.files = [item, ...filtered].slice(0, 20);
    this.save();
    return this.getFiles();
  }

  removeFile(id: string): DroppedFileItem[] {
    this.data.files = this.data.files.filter((f) => f.id !== id);
    this.save();
    return this.getFiles();
  }

  clearFiles(): DroppedFileItem[] {
    this.data.files = [];
    this.save();
    return [];
  }

  getChatHistory(): ChatMessage[] {
    return [...this.data.chatHistory];
  }

  appendChat(msg: ChatMessage): ChatMessage[] {
    this.data.chatHistory = [...this.data.chatHistory, msg].slice(-40);
    this.save();
    return this.getChatHistory();
  }

  clearChat(): ChatMessage[] {
    this.data.chatHistory = [];
    this.save();
    return [];
  }
}
