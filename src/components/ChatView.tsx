import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Terminal, Trash2, Paperclip, Sparkles } from 'lucide-react';
import { ChatMessage, DroppedFileItem } from '../types';

interface ChatViewProps {
  messages: ChatMessage[];
  files: DroppedFileItem[];
  isThinking: boolean;
  isListening: boolean;
  onSend: (prompt: string) => void;
  onToggleVoiceInput: () => void;
  onRunCommand: (cmd: string) => void;
  onClearChat: () => void;
}

const QUICK_PROMPTS = [
  'system status',
  'timer 5m',
  'open terminal',
  '/run git status',
];

export const ChatView: React.FC<ChatViewProps> = ({
  messages,
  files,
  isThinking,
  isListening,
  onSend,
  onToggleVoiceInput,
  onRunCommand,
  onClearChat,
}) => {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isThinking) return;
    onSend(input.trim());
    setInput('');
  };

  return (
    <div className="px-3 py-1.5 flex flex-col gap-2">
      <div className="rounded-2xl instrument-bay border border-white/[0.07] p-3 flex flex-col h-[220px]">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 mb-1.5 border-b border-white/[0.06]">
          <div className="flex items-center gap-2 text-xs text-zinc-300">
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span className="font-semibold">Jarvis Assistant</span>
            {files.length > 0 && (
              <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 text-[10px]">
                <Paperclip className="w-2.5 h-2.5" />
                {files.length} file{files.length > 1 ? 's' : ''} in context
              </span>
            )}
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              className="text-[10px] text-zinc-500 hover:text-zinc-300 flex items-center gap-1"
              title="Clear chat history"
            >
              <Trash2 className="w-3 h-3" />
              Clear
            </button>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-2">
              <p className="text-xs text-zinc-400">
                Ask Jarvis anything, speak with the mic, or run local commands.
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onSend(q)}
                    className="px-2.5 py-1 rounded-full bg-zinc-800/80 hover:bg-zinc-700/80 border border-white/[0.07] text-[11px] text-zinc-300 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap break-words ${
                    m.role === 'user'
                      ? 'bg-sky-500/20 border border-sky-400/30 text-sky-50'
                      : 'bg-zinc-900/90 border border-white/[0.07] text-zinc-200'
                  }`}
                >
                  {m.content}

                  {m.suggestedCommand && (
                    <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                      <code className="text-[11px] font-mono text-sky-300 truncate">
                        {m.suggestedCommand}
                      </code>
                      <button
                        type="button"
                        onClick={() => onRunCommand(m.suggestedCommand!)}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-500/25 hover:bg-sky-500/40 text-sky-100 text-[10px] font-semibold shrink-0 transition-colors"
                      >
                        <Terminal className="w-3 h-3" />
                        Run
                      </button>
                    </div>
                  )}
                </div>
                {m.providerUsed && m.role === 'assistant' && (
                  <span className="text-[9.5px] text-zinc-600 mt-0.5 pl-1">{m.providerUsed}</span>
                )}
              </div>
            ))
          )}

          {isThinking && (
            <div className="flex items-center gap-1.5 text-xs text-sky-400 pl-1">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-bounce [animation-delay:120ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-bounce [animation-delay:240ms]" />
              <span className="text-[11px] text-zinc-400 ml-1">Jarvis is thinking...</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input bar */}
        <form onSubmit={handleSubmit} className="flex items-center gap-1.5 pt-2 mt-1 border-t border-white/[0.06]">
          <button
            type="button"
            onClick={onToggleVoiceInput}
            title={isListening ? 'Stop listening' : 'Voice command (Speech-to-Text)'}
            className={`p-2 rounded-xl border transition-all ${
              isListening
                ? 'bg-red-500/25 border-red-400/50 text-red-200 animate-pulse'
                : 'bg-zinc-900 border-white/[0.08] text-zinc-400 hover:text-zinc-100 hover:border-white/20'
            }`}
          >
            {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isListening
                ? 'Listening... speak now'
                : 'Ask Jarvis, type "timer 5m", or "/run <cmd>"...'
            }
            className="flex-1 bg-zinc-900/90 border border-white/[0.08] focus:border-sky-500/50 rounded-xl px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />

          <button
            type="submit"
            disabled={!input.trim() || isThinking}
            className="p-2 rounded-xl bg-sky-500/25 hover:bg-sky-500/40 disabled:opacity-40 border border-sky-400/30 text-sky-100 transition-colors"
            title="Send"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};
