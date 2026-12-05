import React, { useState } from 'react';
import { Clipboard, Check, Trash2, Sparkles } from 'lucide-react';
import { ClipboardItem } from '../types';

interface ClipboardViewProps {
  items: ClipboardItem[];
  onCopy: (text: string) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onAskJarvis: (text: string) => void;
}

export const ClipboardView: React.FC<ClipboardViewProps> = ({
  items,
  onCopy,
  onRemove,
  onClear,
  onAskJarvis,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (item: ClipboardItem) => {
    onCopy(item.text);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1300);
  };

  return (
    <div className="px-3 py-1.5">
      <div className="rounded-2xl instrument-bay border border-white/[0.07] p-3 flex flex-col h-[220px]">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/[0.06]">
          <div className="flex items-center gap-2">
            <Clipboard className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-xs font-semibold text-zinc-200">
              Clipboard History ({items.length})
            </span>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="text-[11px] text-zinc-500 hover:text-zinc-300"
            >
              Clear all
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-1 text-zinc-500">
              <Clipboard className="w-5 h-5 text-zinc-600" />
              <span className="text-xs text-zinc-400">Copy any text anywhere on Windows</span>
              <span className="text-[10.5px]">
                Jarvis silently keeps your last 18 snippets ready here
              </span>
            </div>
          ) : (
            items.map((item) => {
              const isCopied = copiedId === item.id;
              return (
                <div
                  key={item.id}
                  className="group flex items-center justify-between gap-2 p-2 rounded-xl bg-zinc-900/85 border border-white/[0.06] hover:border-white/15 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    className="flex-1 min-w-0 text-left"
                    title="Click to copy back to clipboard"
                  >
                    <p className="text-xs text-zinc-200 font-mono truncate">
                      {item.text.replace(/\s+/g, ' ').trim()}
                    </p>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-semibold flex items-center gap-1 transition-colors ${
                        isCopied
                          ? 'bg-emerald-500/25 text-emerald-200'
                          : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
                      }`}
                    >
                      {isCopied ? <Check className="w-3 h-3" /> : <Clipboard className="w-3 h-3" />}
                      {isCopied ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onAskJarvis(`Explain or help with this snippet:\n${item.text.slice(0, 600)}`)}
                      title="Send to Jarvis Chat"
                      className="p-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/30 text-sky-300"
                    >
                      <Sparkles className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(item.id)}
                      title="Remove snippet"
                      className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
