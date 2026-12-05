import React from 'react';
import {
  Home,
  MessageCircle,
  Inbox,
  ClipboardList,
  Settings,
  Volume2,
  VolumeX,
  Pin,
  PinOff,
  Minimize2,
  Timer,
  X,
} from 'lucide-react';
import { SystemMetrics, TabId } from '../types';

interface TopBarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  fileCount: number;
  clipCount: number;
  metrics: SystemMetrics;
  activeAgentLabel: string;
  timerText: string | null;
  onCancelTimer: () => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  pinned: boolean;
  onTogglePin: () => void;
  onMinimize: () => void;
  onOpenSettings: () => void;
  accentHex: string;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  fileCount,
  clipCount,
  metrics,
  activeAgentLabel,
  timerText,
  onCancelTimer,
  voiceEnabled,
  onToggleVoice,
  pinned,
  onTogglePin,
  onMinimize,
  onOpenSettings,
  accentHex,
}) => {
  const statusPercent =
    metrics.batteryPercent !== null ? metrics.batteryPercent : Math.max(1, 100 - metrics.cpuPercent);

  const navBtn = (id: TabId, icon: React.ReactNode, label: string, badge?: number) => {
    const active = activeTab === id;
    return (
      <button
        type="button"
        onClick={() => onSelectTab(id)}
        title={label}
        className={`relative flex items-center justify-center w-8 h-7 rounded-lg transition-all duration-150 ${
          active
            ? 'bg-zinc-100 text-zinc-950 shadow-[0_1px_6px_rgba(255,255,255,0.22)]'
            : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06]'
        }`}
      >
        {icon}
        {badge !== undefined && badge > 0 && (
          <span
            className={`absolute -top-1 -right-1 min-w-[14px] h-[14px] px-1 rounded-full text-[9px] font-mono font-bold flex items-center justify-center ${
              active ? 'bg-teal-400 text-zinc-950' : 'bg-teal-300/90 text-zinc-950'
            }`}
          >
            {badge > 9 ? '9+' : badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="flex items-center justify-between px-3.5 pt-2.5 pb-1.5">
      {/* Recessed anodized segmented switcher */}
      <div className="flex items-center gap-0.5 p-0.5 rounded-xl bg-[#0d1016] border border-white/[0.07] shadow-inner">
        {navBtn('home', <Home className="w-3.5 h-3.5" />, 'Home HUD')}
        {navBtn('chat', <MessageCircle className="w-3.5 h-3.5" />, 'Jarvis Chat & Voice')}
        {navBtn('files', <Inbox className="w-3.5 h-3.5" />, 'File Shelf', fileCount)}
        {navBtn('clipboard', <ClipboardList className="w-3.5 h-3.5" />, 'Clipboard History', clipCount)}
      </div>

      {/* Right optical telemetry + hardware controls */}
      <div className="flex items-center gap-1.5">
        {timerText && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/12 border border-amber-400/35 text-xs text-amber-200">
            <Timer className="w-3 h-3 text-amber-400 animate-pulse" />
            <span className="font-mono font-semibold tabular-nums">{timerText}</span>
            <button
              type="button"
              onClick={onCancelTimer}
              title="Cancel timer"
              className="text-amber-300/70 hover:text-amber-100"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        <div
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0d1016] border border-white/[0.07] text-xs"
          title={`CPU ${metrics.cpuPercent}% · RAM ${metrics.memoryPercent}%`}
        >
          <span
            style={{ backgroundColor: accentHex, boxShadow: `0 0 8px ${accentHex}` }}
            className="w-1.5 h-1.5 rounded-full"
          />
          <span className="font-medium text-zinc-200 tracking-tight">{activeAgentLabel}</span>
          <span
            style={{ color: accentHex }}
            className="font-mono font-semibold tabular-nums text-[11px]"
          >
            {statusPercent}%
          </span>
        </div>

        <div className="flex items-center gap-0.5 pl-1 border-l border-white/[0.07]">
          <button
            type="button"
            onClick={onMinimize}
            title="Minimize to compact notch pill"
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onTogglePin}
            title={pinned ? 'Unpin notch (auto-collapse on leave)' : 'Pin notch open'}
            className={`p-1.5 rounded-lg transition-colors ${
              pinned ? 'text-teal-300 bg-teal-400/12' : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06]'
            }`}
          >
            {pinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings & Connectors"
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleVoice}
            title={voiceEnabled ? 'Mute Jarvis voice' : 'Enable Jarvis voice'}
            className={`p-1.5 rounded-lg transition-colors ${
              voiceEnabled
                ? 'text-zinc-200 hover:bg-white/[0.06]'
                : 'text-zinc-600 hover:text-zinc-300 hover:bg-white/[0.06]'
            }`}
          >
            {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
};
