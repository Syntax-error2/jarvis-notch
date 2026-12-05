import { clipboard } from 'electron';
import { ClipboardItem } from '../types';

export class ClipboardWatcher {
  private items: ClipboardItem[] = [];
  private lastText = '';
  private timer: NodeJS.Timeout | null = null;
  private onChange: (items: ClipboardItem[]) => void;

  constructor(onChange: (items: ClipboardItem[]) => void) {
    this.onChange = onChange;
  }

  start(): void {
    try {
      this.lastText = clipboard.readText() || '';
      if (this.lastText.trim()) {
        this.push(this.lastText);
      }
    } catch {
      // ignore
    }

    this.timer = setInterval(() => {
      try {
        const current = clipboard.readText() || '';
        if (current && current !== this.lastText && current.trim().length > 0) {
          this.lastText = current;
          this.push(current);
        }
      } catch {
        // ignore
      }
    }, 1200);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  getItems(): ClipboardItem[] {
    return [...this.items];
  }

  clear(): ClipboardItem[] {
    this.items = [];
    this.onChange([]);
    return [];
  }

  remove(id: string): ClipboardItem[] {
    this.items = this.items.filter((i) => i.id !== id);
    this.onChange(this.getItems());
    return this.getItems();
  }

  copyBack(text: string): void {
    this.lastText = text;
    clipboard.writeText(text);
  }

  private push(text: string): void {
    const trimmed = text.slice(0, 4000);
    const filtered = this.items.filter((i) => i.text !== trimmed);
    this.items = [
      {
        id: `clip_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text: trimmed,
        copiedAt: Date.now(),
      },
      ...filtered,
    ].slice(0, 18);
    this.onChange(this.getItems());
  }
}
