import React, { useState } from 'react';
import {
  Pause,
  Play,
  Terminal,
  Plus,
  RefreshCw,
  CornerDownLeft,
  ChevronDown,
  ChevronUp,
  Activity,
} from 'lucide-react';
import { ConnectorStatus, MascotId, OrbMood, ShellActivity } from '../types';
import { OrbAvatar } from './OrbAvatar';

interface HomeViewProps {
  mood: OrbMood;
  mascot: MascotId;
  ringPercent: number;
  accentHex: string;
  shellCurrent: ShellActivity | null;
  shellHistory: ShellActivity[];
  connectors: ConnectorStatus[];
  activeAgentLabel: string;
  onRunCommand: (cmd: string) => void;
  onKillCommand: () => void;
  onOrbClick: () => void;
  onCycleMascot: () => void;
  onConnectorClick: (connector: ConnectorStatus) => void;
  onRefreshConnectors: () => void;
}

const ACCENT_RIM: Record<string, { border: string; led: string; text: string }> = {
  purple: {
    border: 'border-purple-400/25 hover:border-purple-300/55',
    led: 'bg-purple-400 shadow-[0_0_8px_rgba(192,132,252,0.9)]',
    text: 'text-purple-100',
  },
  red: {
    border: 'border-rose-400/25 hover:border-rose-300/55',
    led: 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)]',
    text: 'text-rose-100',
  },
  cyan: {
    border: 'border-teal-400/25 hover:border-teal-300/55',
    led: 'bg-teal-300 shadow-[0_0_8px_rgba(94,234,212,0.9)]',
    text: 'text-teal-50',
  },
  emerald: {
    border: 'border-emerald-400/25 hover:border-emerald-300/55',
    led: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]',
    text: 'text-emerald-50',
  },
};

export const HomeView: React.FC<HomeViewProps> = ({
  mood,
  mascot,
  ringPercent,
  accentHex,
  shellCurrent,
  shellHistory,
  connectors,
  activeAgentLabel,
  onRunCommand,
  onKillCommand,
  onOrbClick,
  onCycleMascot,
  onConnectorClick,
  onRefreshConnectors,
}) => {
  const [quickCmd, setQuickCmd] = useState('');
  const [showQuickInput, setShowQuickInput] = useState(false);
  const [showOutput, setShowOutput] = useState(false);

  const isRunning = shellCurrent?.status === 'running';
  const lastActivity = shellHistory[0];
  const hasOutput = Boolean(shellCurrent?.output?.trim());

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCmd.trim()) return;
    onRunCommand(quickCmd.trim());
    setQuickCmd('');
    setShowQuickInput(false);
    setShowOutput(true);
  };

  const formatTimeAgo = (ts?: number) => {
    if (!ts) return 'standby';
    const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return `${Math.floor(diff / 3600)}h ago`;
  };

  return (
    <div className="px-3.5 py-1.5 flex flex-col gap-2">
      {/* Asymmetric 7/5 Hardware Instrument Split */}
      <div className="grid grid-cols-12 gap-2.5">
        {/* LEFT (7 cols): Optical Core Bay */}
        <div className="col-span-7 rounded-2xl instrument-bay border border-white/[0.07] px-3.5 py-3 flex items-center gap-3.5 min-h-[134px]">
          <OrbAvatar
            size="lg"
            variant="white"
            mascot={mascot}
            mood={mood}
            ringPercent={ringPercent}
            accentHex={accentHex}
            showBadge
            onClick={onOrbClick}
            onCycleMascot={onCycleMascot}
          />

          <div className="flex-1 min-w-0 flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-[11.5px] text-zinc-400">
              <Activity className="w-3.5 h-3.5 text-teal-300/80 shrink-0" />
              <span className="truncate font-medium">
                {isRunning ? 'Executing local task' : 'Ready for command'}
              </span>
            </div>

            {showQuickInput ? (
              <form onSubmit={handleQuickSubmit} className="flex items-center gap-1">
                <input
                  type="text"
                  autoFocus
                  value={quickCmd}
                  onChange={(e) => setQuickCmd(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setShowQuickInput(false);
                  }}
                  placeholder="Type PowerShell command..."
                  className="w-full bg-[#06080b] border border-teal-400/50 rounded-lg px-2.5 py-1.5 text-xs font-mono text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                />
                <button
                  type="submit"
                  className="p-1.5 rounded-lg bg-teal-400/20 text-teal-200 hover:bg-teal-400/30"
                  title="Run"
                >
                  <CornerDownLeft className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#07090d]/90 border border-white/[0.06] hover:border-teal-300/30 transition-colors">
                <button
                  type="button"
                  onClick={() => (isRunning ? onKillCommand() : setShowQuickInput(true))}
                  title={isRunning ? 'Stop running command' : 'Run PowerShell command'}
                  className="text-teal-300 hover:text-white transition-colors shrink-0"
                >
                  {isRunning ? (
                    <Pause className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3 h-3 fill-current" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowQuickInput(true)}
                  className="text-left truncate text-xs text-zinc-200 hover:text-white transition-colors flex-1"
                  title="Click to run a PowerShell command"
                >
                  <span className="font-mono text-zinc-300">
                    {shellCurrent?.command || 'Run shell command...'}
                  </span>
                </button>
              </div>
            )}

            <div className="flex items-center justify-between gap-1 text-[10.5px] text-zinc-500">
              <div className="flex items-center gap-1.5 min-w-0">
                <Terminal className="w-3 h-3 shrink-0 text-zinc-500" />
                <span className="truncate font-mono">
                  {lastActivity
                    ? `${lastActivity.status} · ${formatTimeAgo(lastActivity.startedAt)}`
                    : `${activeAgentLabel} · standby`}
                </span>
              </div>
              {hasOutput && (
                <button
                  type="button"
                  onClick={() => setShowOutput((s) => !s)}
                  className="text-teal-300 hover:text-teal-200 shrink-0 flex items-center gap-0.5 text-[10px]"
                  title="Toggle terminal output"
                >
                  <span>Log</span>
                  {showOutput ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT (5 cols): Tactile Backlit Hardware Connector Keys */}
        <div className="col-span-5 flex flex-col justify-between gap-2 min-h-[134px]">
          <div className="grid grid-cols-2 gap-1.5 flex-1">
            {connectors.slice(0, 4).map((c) => {
              const rim = ACCENT_RIM[c.color] || ACCENT_RIM.cyan;
              const isLit = c.connected || c.id === 'vercel' || c.id === 'github';

              if (isLit) {
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onConnectorClick(c)}
                    title={`${c.name}: ${c.statusText}${c.detail ? ` — ${c.detail}` : ''}`}
                    className={`hardware-key rounded-xl border ${rim.border} px-2.5 py-2 flex flex-col justify-between text-left transition-all duration-150 active:scale-[0.98]`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <OrbAvatar size="xs" variant={c.color} />
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          c.connected ? rim.led : 'bg-zinc-700'
                        }`}
                      />
                    </div>
                    <div className="min-w-0 mt-1">
                      <div className={`text-[11.5px] font-semibold truncate ${rim.text}`}>
                        {c.name}
                      </div>
                      <div className="text-[9.5px] text-zinc-500 truncate">{c.statusText}</div>
                    </div>
                  </button>
                );
              }

              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onConnectorClick(c)}
                  title={`${c.name}: ${c.statusText}`}
                  className="hardware-key rounded-xl border border-white/[0.07] hover:border-white/20 px-2.5 py-2 flex flex-col justify-between text-left transition-all duration-150 active:scale-[0.98]"
                >
                  <Plus className="w-3.5 h-3.5 text-zinc-500" />
                  <div className="text-[11px] font-medium text-zinc-300 truncate">{c.name}</div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] font-mono text-zinc-600">Connectors</span>
            <button
              type="button"
              onClick={onRefreshConnectors}
              className="flex items-center gap-1 text-[10px] text-zinc-500 hover:text-teal-300 transition-colors"
              title="Refresh live connector status"
            >
              <RefreshCw className="w-2.5 h-2.5" />
              <span>Sync</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Streaming Terminal Output Drawer */}
      {showOutput && hasOutput && shellCurrent && (
        <div className="rounded-xl bg-[#07090d] border border-white/[0.07] px-3 py-2 max-h-[84px] overflow-y-auto font-mono text-[10.5px] text-teal-100/85 whitespace-pre-wrap">
          {shellCurrent.output.trim()}
        </div>
      )}
    </div>
  );
};
