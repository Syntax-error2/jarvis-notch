import React from 'react';
import {
  FileText,
  FolderOpen,
  Copy,
  ExternalLink,
  Trash2,
  Sparkles,
  Upload,
} from 'lucide-react';
import { DroppedFileItem } from '../types';

interface FilesViewProps {
  files: DroppedFileItem[];
  onPickFiles: () => void;
  onRemoveFile: (id: string) => void;
  onClearFiles: () => void;
  onOpenFile: (path: string) => void;
  onRevealFile: (path: string) => void;
  onCopyPath: (path: string) => void;
  onAskAboutFile: (file: DroppedFileItem) => void;
}

function formatSize(bytes: number): string {
  if (!bytes) return 'Folder';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const FilesView: React.FC<FilesViewProps> = ({
  files,
  onPickFiles,
  onRemoveFile,
  onClearFiles,
  onOpenFile,
  onRevealFile,
  onCopyPath,
  onAskAboutFile,
}) => {
  return (
    <div className="px-3 py-1.5">
      <div className="rounded-2xl instrument-bay border border-white/[0.07] p-3 flex flex-col h-[220px]">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/[0.06]">
          <span className="text-xs font-semibold text-zinc-200">
            Notch File Shelf ({files.length})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPickFiles}
              className="text-[11px] text-sky-400 hover:text-sky-300 flex items-center gap-1"
            >
              <Upload className="w-3 h-3" />
              Add files
            </button>
            {files.length > 0 && (
              <button
                type="button"
                onClick={onClearFiles}
                className="text-[11px] text-zinc-500 hover:text-zinc-300"
              >
                Clear all
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
          {files.length === 0 ? (
            <button
              type="button"
              onClick={onPickFiles}
              className="w-full h-full rounded-xl border border-dashed border-white/15 hover:border-sky-400/50 hover:bg-sky-500/5 flex flex-col items-center justify-center gap-1.5 transition-colors"
            >
              <Upload className="w-5 h-5 text-zinc-400" />
              <span className="text-xs text-zinc-300 font-medium">
                Drag files to the top notch or click to add
              </span>
              <span className="text-[10.5px] text-zinc-500">
                Hold files between windows, copy paths, or ask Jarvis to inspect them
              </span>
            </button>
          ) : (
            files.map((f) => (
              <div
                key={f.id}
                className="group flex items-center justify-between gap-2 p-2 rounded-xl bg-zinc-900/80 border border-white/[0.06] hover:border-white/15 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-white/10 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4 text-sky-400" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-zinc-100 truncate">{f.name}</div>
                    <div className="text-[10px] text-zinc-500 truncate">
                      {formatSize(f.size)} · {f.path}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onAskAboutFile(f)}
                    title="Ask Jarvis about this file"
                    className="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 text-[10px] font-semibold flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    Ask
                  </button>
                  <button
                    type="button"
                    onClick={() => onCopyPath(f.path)}
                    title="Copy full path"
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/10"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenFile(f.path)}
                    title="Open file"
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/10"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRevealFile(f.path)}
                    title="Reveal in Explorer"
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/10"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveFile(f.id)}
                    title="Remove from shelf"
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
