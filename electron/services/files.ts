import fs from 'fs';
import path from 'path';
import { shell, clipboard } from 'electron';
import { DroppedFileItem } from '../types';

const TEXT_EXTENSIONS = new Set([
  '.txt', '.md', '.json', '.ts', '.tsx', '.js', '.jsx', '.py', '.ps1', '.sh',
  '.yaml', '.yml', '.toml', '.csv', '.html', '.css', '.sql', '.log', '.env',
  '.xml', '.rs', '.go', '.java', '.c', '.cpp', '.h', '.cs',
]);

export function inspectDroppedFile(filePath: string): DroppedFileItem | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const stat = fs.statSync(filePath);
    const name = path.basename(filePath);
    const ext = path.extname(filePath).toLowerCase();
    let preview = '';

    if (stat.isDirectory()) {
      const entries = fs.readdirSync(filePath).slice(0, 15);
      preview = `Folder (${entries.length}+ items): ${entries.join(', ')}`;
    } else if (TEXT_EXTENSIONS.has(ext) && stat.size < 2 * 1024 * 1024) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      preview = raw.slice(0, 3000);
    } else {
      preview = `Binary / media file (${formatBytes(stat.size)})`;
    }

    return {
      id: `file_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name,
      path: filePath,
      size: stat.isDirectory() ? 0 : stat.size,
      ext: stat.isDirectory() ? 'folder' : ext || 'file',
      preview,
      addedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function openFilePath(filePath: string): Promise<string> {
  return shell.openPath(filePath);
}

export function revealInExplorer(filePath: string): void {
  shell.showItemInFolder(filePath);
}

export function copyTextToClipboard(text: string): void {
  clipboard.writeText(text);
}
