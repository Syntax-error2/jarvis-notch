import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveTimer,
  ChatMessage,
  ClipboardItem,
  ConnectorStatus,
  DroppedFileItem,
  JarvisSettings,
  MediaInfo,
  OrbMood,
  PeekNotification,
  ShellActivity,
  SystemMetrics,
  TabId,
} from './types';
import { OrbAvatar } from './components/OrbAvatar';
import { TopBar } from './components/TopBar';
import { HomeView } from './components/HomeView';
import { BottomBar } from './components/BottomBar';
import { ChatView } from './components/ChatView';
import { FilesView } from './components/FilesView';
import { ClipboardView } from './components/ClipboardView';
import { SettingsModal } from './components/SettingsModal';

const DEFAULT_CONNECTORS: ConnectorStatus[] = [
  { id: 'vercel', name: 'Vercel', connected: false, statusText: 'Add token', color: 'purple', lastUpdated: 0 },
  { id: 'github', name: 'GitHub', connected: false, statusText: 'Add user/token', color: 'red', lastUpdated: 0 },
  { id: 'cursor', name: 'Connect Cursor', connected: false, statusText: 'Click to launch', color: 'cyan', lastUpdated: 0 },
  { id: 'gemini', name: 'Connect Gemini', connected: false, statusText: 'Add API key', color: 'emerald', lastUpdated: 0 },
];

const DEFAULT_SETTINGS: JarvisSettings = {
  aiProvider: 'auto',
  ollamaUrl: 'http://127.0.0.1:11434',
  ollamaModel: 'llama3.2',
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  openaiApiKey: '',
  openaiModel: 'gpt-4o-mini',
  githubToken: '',
  githubUsername: '',
  vercelToken: '',
  voiceEnabled: true,
  autoCollapse: true,
  startMinimized: false,
  launchAtStartup: true,
  theme: 'mint',
  mascot: 'aegis',
  hotkey: 'Alt+Space',
};

const MASCOT_ORDER: ('aegis' | 'nyx' | 'arc' | 'orb')[] = ['aegis', 'nyx', 'arc', 'orb'];

const THEME_HEX: Record<string, string> = {
  mint: '#5eead4',
  amber: '#fbbf24',
  crimson: '#fb7185',
  frost: '#e2e8f0',
};

function formatCountdown(endsAt: number, now: number): string {
  const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function App() {
  const [expanded, setExpanded] = useState(true);
  const [pinned, setPinned] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [showSettings, setShowSettings] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [peekNote, setPeekNote] = useState<PeekNotification | null>(null);

  const [media, setMedia] = useState<MediaInfo>({
    hasMedia: false,
    isPlaying: false,
    title: '',
    artist: '',
    appName: '',
    thumbnail: '',
  });
  const [metrics, setMetrics] = useState<SystemMetrics>({
    cpuPercent: 12,
    memoryPercent: 48,
    batteryPercent: 85,
    isCharging: false,
    activeTools: [],
    hostname: 'Windows',
  });
  const [connectors, setConnectors] = useState<ConnectorStatus[]>(DEFAULT_CONNECTORS);
  const [shellCurrent, setShellCurrent] = useState<ShellActivity | null>(null);
  const [shellHistory, setShellHistory] = useState<ShellActivity[]>([]);
  const [files, setFiles] = useState<DroppedFileItem[]>([]);
  const [clipboardItems, setClipboardItems] = useState<ClipboardItem[]>([]);
  const [activeTimer, setActiveTimer] = useState<ActiveTimer | null>(null);
  const [nowTick, setNowTick] = useState(Date.now());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [settings, setSettings] = useState<JarvisSettings>(DEFAULT_SETTINGS);
  const [isThinking, setIsThinking] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const collapseTimerRef = useRef<number | null>(null);
  const peekTimerRef = useRef<number | null>(null);
  const recognitionRef = useRef<any>(null);

  const hasBridge = typeof window !== 'undefined' && Boolean(window.jarvis);

  const clearCollapseTimer = () => {
    if (collapseTimerRef.current) {
      window.clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = null;
    }
  };

  // Live 1-second tick only when a timer is active
  useEffect(() => {
    if (!activeTimer) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [activeTimer]);

  // Initial state hydration & IPC listeners
  useEffect(() => {
    if (!hasBridge) return;
    const j = window.jarvis;

    j.getSettings().then((loaded) => {
      setSettings(loaded);
      if (loaded.startMinimized) {
        setPinned(false);
        setExpanded(false);
        j.setIgnoreMouseEvents(true);
      }
    });
    j.getMedia().then(setMedia);
    j.getSystemMetrics().then(setMetrics);
    j.getConnectors().then((c) => {
      if (c.length) setConnectors(c);
    });
    j.getShellState().then(({ current, history }) => {
      setShellCurrent(current);
      setShellHistory(history);
    });
    j.getFiles().then(setFiles);
    j.getClipboard().then(setClipboardItems);
    j.getTimer().then(setActiveTimer);
    j.getChatHistory().then(setMessages);

    const unsubs = [
      j.onMediaUpdate(setMedia),
      j.onSystemUpdate(setMetrics),
      j.onConnectorsUpdate((c) => {
        if (c.length) setConnectors(c);
      }),
      j.onShellUpdate(({ current, history }) => {
        setShellCurrent(current);
        setShellHistory(history);
      }),
      j.onClipboardUpdate(setClipboardItems),
      j.onTimerUpdate(setActiveTimer),
      j.onToggleNotch(() => {
        setExpanded((prev) => {
          const next = !prev;
          setPinned(next);
          window.jarvis.setIgnoreMouseEvents(!next);
          return next;
        });
      }),
      j.onPeekNotification((note) => {
        setPeekNote(note);
        if (peekTimerRef.current) window.clearTimeout(peekTimerRef.current);
        peekTimerRef.current = window.setTimeout(() => setPeekNote(null), 5000);
      }),
    ];

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [hasBridge]);

  const speakText = useCallback(
    (text: string) => {
      if (!settings.voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const clean = text.replace(/```[\s\S]*?```/g, 'Command ready.').replace(/[*_`#]/g, '');
        const utter = new SpeechSynthesisUtterance(clean.slice(0, 220));
        utter.rate = 1.08;
        utter.pitch = 1.0;
        window.speechSynthesis.speak(utter);
      } catch {
        // ignore
      }
    },
    [settings.voiceEnabled]
  );

  const handleSendChat = useCallback(
    async (prompt: string) => {
      if (!hasBridge || !prompt.trim()) return;
      setActiveTab('chat');
      setShowSettings(false);
      setIsThinking(true);
      try {
        const { history, reply } = await window.jarvis.sendChat(prompt);
        setMessages(history);
        if (reply?.content) speakText(reply.content);
      } finally {
        setIsThinking(false);
      }
    },
    [hasBridge, speakText]
  );

  const handleToggleVoiceInput = useCallback(() => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      handleSendChat('system status');
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => setIsListening(true);
    rec.onend = () => setIsListening(false);
    rec.onerror = () => setIsListening(false);
    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        handleSendChat(transcript);
      }
    };
    recognitionRef.current = rec;
    rec.start();
  }, [isListening, handleSendChat]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    clearCollapseTimer();
    if (!isDraggingFile) setIsDraggingFile(true);
    if (!expanded) setExpanded(true);
    if (hasBridge) window.jarvis.setIgnoreMouseEvents(false);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDraggingFile(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
    if (!hasBridge) return;

    const dropped = Array.from(e.dataTransfer.files || []);
    const paths = dropped
      .map((f) => window.jarvis.getPathForFile(f))
      .filter((p) => Boolean(p));

    if (paths.length > 0) {
      const updated = await window.jarvis.addFiles(paths);
      setFiles(updated);
      setActiveTab('files');
      setShowSettings(false);
    }
  };

  const handleMouseEnterNotch = () => {
    clearCollapseTimer();
    if (hasBridge) window.jarvis.setIgnoreMouseEvents(false);
    setExpanded(true);
  };

  const handleMouseLeaveNotch = () => {
    if (hasBridge) window.jarvis.setIgnoreMouseEvents(true);
    if (pinned || showSettings || isListening || isDraggingFile) return;
    if (!settings.autoCollapse) return;

    clearCollapseTimer();
    collapseTimerRef.current = window.setTimeout(() => {
      setExpanded(false);
    }, 520);
  };

  const activeAgentLabel = useMemo(() => {
    if (settings.geminiApiKey) return 'Gemini';
    if (settings.openaiApiKey) return 'Codex';
    const gem = connectors.find((c) => c.id === 'gemini');
    if (gem?.connected) return gem.name;
    return 'Jarvis';
  }, [settings, connectors]);

  const orbMood: OrbMood = useMemo(() => {
    if (isListening) return 'listening';
    if (isThinking) return 'thinking';
    if (shellCurrent?.status === 'running') return 'working';
    if (peekNote) return peekNote.mood;
    return 'idle';
  }, [isListening, isThinking, shellCurrent, peekNote]);

  const handleConnectorClick = async (c: ConnectorStatus) => {
    if (!hasBridge) return;
    if (c.id === 'cursor') {
      await window.jarvis.launchApp(c.name === 'VS Code' ? 'code' : 'cursor');
      return;
    }
    if (c.connected && c.url) {
      await window.jarvis.openExternal(c.url);
      return;
    }
    setShowSettings(true);
  };

  const timerText = activeTimer ? formatCountdown(activeTimer.endsAt, nowTick) : null;
  const timerProgress = activeTimer
    ? Math.max(
        0,
        Math.min(100, ((activeTimer.endsAt - nowTick) / (activeTimer.totalSeconds * 1000)) * 100)
      )
    : 0;
  const accentHex = THEME_HEX[settings.theme || 'mint'] || THEME_HEX.mint;
  const statusPercent =
    metrics.batteryPercent !== null ? metrics.batteryPercent : Math.max(1, 100 - metrics.cpuPercent);

  const minimizeToNotch = () => {
    setShowSettings(false);
    setPinned(false);
    setExpanded(false);
    if (hasBridge) window.jarvis.setIgnoreMouseEvents(true);
  };

  const cycleMascot = async () => {
    const current = settings.mascot || 'aegis';
    const next = MASCOT_ORDER[(MASCOT_ORDER.indexOf(current) + 1) % MASCOT_ORDER.length];
    setSettings((prev) => ({ ...prev, mascot: next }));
    if (hasBridge) {
      const updated = await window.jarvis.updateSettings({ mascot: next });
      setSettings(updated);
    }
  };

  return (
    <div
      className="w-full h-full flex items-start justify-center pointer-events-none"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* DYNAMIC NOTCH WITH CONCAVE BEZEL EARS */}
      <div
        onMouseEnter={handleMouseEnterNotch}
        onMouseLeave={handleMouseLeaveNotch}
        className="pointer-events-auto relative flex items-start"
      >
        {/* Left concave bezel flare */}
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          className="shrink-0 text-[#040507] -mr-[1px]"
          aria-hidden="true"
        >
          <path d="M0 0 H14 V14 C14 6.268 7.732 0 0 0 Z" fill="currentColor" />
        </svg>

        <div
          className={`notch-spring obsidian-shell text-zinc-100 overflow-hidden ${
            expanded
              ? 'w-[676px] rounded-b-[28px]'
              : peekNote
                ? 'w-[356px] h-[40px] rounded-b-[20px]'
                : timerText
                  ? 'w-[282px] h-[34px] rounded-b-[18px]'
                  : 'w-[244px] h-[32px] rounded-b-[18px]'
          }`}
        >
        {!expanded ? (
          /* COLLAPSED LIVING NOTCH PILL WITH HORIZON BAR */
          <button
            type="button"
            onClick={() => {
              setExpanded(true);
              setPinned(true);
            }}
            className="relative w-full h-full px-3.5 flex items-center justify-between gap-2 text-left"
          >
            <div className="flex items-center gap-2 min-w-0">
              {media.isPlaying && media.thumbnail ? (
                <img
                  src={media.thumbnail}
                  alt=""
                  className="w-4 h-4 rounded object-cover shrink-0 border border-white/15"
                />
              ) : (
                <OrbAvatar size="xs" variant="white" mascot={settings.mascot || 'aegis'} mood={orbMood} accentHex={accentHex} />
              )}

              {peekNote ? (
                <span className="text-[11.5px] font-medium text-amber-200 truncate">
                  {peekNote.title}: {peekNote.body}
                </span>
              ) : media.isPlaying && media.title ? (
                <span className="text-[11px] font-medium text-zinc-200 truncate">
                  {media.title}
                </span>
              ) : shellCurrent?.status === 'running' ? (
                <span className="text-[11px] font-mono text-teal-200 truncate">
                  {shellCurrent.command}
                </span>
              ) : (
                <span className="text-[11px] font-medium text-zinc-300 truncate tracking-tight">
                  {activeAgentLabel}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {timerText && (
                <span className="text-[10.5px] font-mono font-semibold text-amber-300 tabular-nums">
                  {timerText}
                </span>
              )}

              {media.isPlaying ? (
                <div className="flex items-end gap-[2px] h-2.5">
                  <span style={{ backgroundColor: accentHex }} className="w-[2px] rounded-full animate-eq-1" />
                  <span style={{ backgroundColor: accentHex }} className="w-[2px] rounded-full animate-eq-2" />
                  <span style={{ backgroundColor: accentHex }} className="w-[2px] rounded-full animate-eq-3" />
                </div>
              ) : (
                <div
                  className="flex items-center gap-1.5"
                  title={`CPU ${metrics.cpuPercent}% · RAM ${metrics.memoryPercent}%`}
                >
                  {/* Micro CPU/RAM twin bars */}
                  <div className="flex items-end gap-[2px] h-2.5">
                    <span
                      style={{
                        height: `${Math.max(25, metrics.cpuPercent)}%`,
                        backgroundColor: accentHex,
                      }}
                      className="w-[2px] rounded-full opacity-80 transition-all duration-500"
                    />
                    <span
                      style={{
                        height: `${Math.max(25, metrics.memoryPercent)}%`,
                      }}
                      className="w-[2px] rounded-full bg-zinc-400/70 transition-all duration-500"
                    />
                  </div>
                  <span
                    style={{ color: accentHex }}
                    className="text-[10.5px] font-mono font-semibold tabular-nums"
                  >
                    {statusPercent}%
                  </span>
                </div>
              )}
            </div>

            {/* 1.5px LIVING HORIZON LIGHT BAR */}
            <div className="absolute bottom-0 left-3 right-3 h-[1.5px] bg-white/[0.06] overflow-hidden rounded-full">
              {activeTimer ? (
                <div
                  style={{ width: `${timerProgress}%`, backgroundColor: '#fbbf24' }}
                  className="h-full transition-all duration-500 shadow-[0_0_8px_#fbbf24]"
                />
              ) : shellCurrent?.status === 'running' || isThinking ? (
                <div
                  style={{ backgroundColor: accentHex }}
                  className="h-full w-1/3 animate-horizon-scan shadow-[0_0_10px_currentColor]"
                />
              ) : (
                <div
                  style={{
                    background: `linear-gradient(90deg, transparent, ${accentHex}, transparent)`,
                  }}
                  className="h-full w-full opacity-45"
                />
              )}
            </div>
          </button>
        ) : (
          /* EXPANDED JARVIS HUD */
          <div className="flex flex-col">
            <TopBar
              activeTab={activeTab}
              onSelectTab={(tab) => {
                setShowSettings(false);
                setActiveTab(tab);
              }}
              fileCount={files.length}
              clipCount={clipboardItems.length}
              metrics={metrics}
              activeAgentLabel={activeAgentLabel}
              timerText={timerText}
              onCancelTimer={() => hasBridge && window.jarvis.cancelTimer()}
              voiceEnabled={settings.voiceEnabled}
              onToggleVoice={async () => {
                const next = !settings.voiceEnabled;
                setSettings((s) => ({ ...s, voiceEnabled: next }));
                if (hasBridge) await window.jarvis.updateSettings({ voiceEnabled: next });
              }}
              pinned={pinned}
              onTogglePin={() => setPinned((p) => !p)}
              onMinimize={minimizeToNotch}
              onOpenSettings={() => setShowSettings((s) => !s)}
              accentHex={accentHex}
            />

            {showSettings ? (
              <SettingsModal
                settings={settings}
                onSave={async (partial) => {
                  setSettings((prev) => ({ ...prev, ...partial }));
                  if (hasBridge) {
                    const updated = await window.jarvis.updateSettings(partial);
                    setSettings(updated);
                  }
                }}
                onClose={() => setShowSettings(false)}
                onMinimizeToNotch={minimizeToNotch}
                onHideToTray={() => {
                  setShowSettings(false);
                  if (hasBridge) window.jarvis.hideToTray();
                }}
                onQuit={() => hasBridge && window.jarvis.quitApp()}
              />
            ) : activeTab === 'home' ? (
              <HomeView
                mood={orbMood}
                mascot={settings.mascot || 'aegis'}
                ringPercent={statusPercent}
                accentHex={accentHex}
                shellCurrent={shellCurrent}
                shellHistory={shellHistory}
                connectors={connectors}
                activeAgentLabel={activeAgentLabel}
                onRunCommand={(cmd) => hasBridge && window.jarvis.runCommand(cmd)}
                onKillCommand={() => hasBridge && window.jarvis.killCommand()}
                onOrbClick={() => setActiveTab('chat')}
                onCycleMascot={cycleMascot}
                onConnectorClick={handleConnectorClick}
                onRefreshConnectors={() => hasBridge && window.jarvis.refreshConnectors()}
              />
            ) : activeTab === 'chat' ? (
              <ChatView
                messages={messages}
                files={files}
                isThinking={isThinking}
                isListening={isListening}
                onSend={handleSendChat}
                onToggleVoiceInput={handleToggleVoiceInput}
                onRunCommand={(cmd) => {
                  if (hasBridge) {
                    window.jarvis.runCommand(cmd);
                    setActiveTab('home');
                  }
                }}
                onClearChat={async () => {
                  if (hasBridge) setMessages(await window.jarvis.clearChat());
                }}
              />
            ) : activeTab === 'clipboard' ? (
              <ClipboardView
                items={clipboardItems}
                onCopy={(text) => hasBridge && window.jarvis.copyClipboardItem(text)}
                onRemove={async (id) => {
                  if (hasBridge) setClipboardItems(await window.jarvis.removeClipboardItem(id));
                }}
                onClear={async () => {
                  if (hasBridge) setClipboardItems(await window.jarvis.clearClipboard());
                }}
                onAskJarvis={handleSendChat}
              />
            ) : (
              <FilesView
                files={files}
                onPickFiles={async () => {
                  if (hasBridge) setFiles(await window.jarvis.pickFiles());
                }}
                onRemoveFile={async (id) => {
                  if (hasBridge) setFiles(await window.jarvis.removeFile(id));
                }}
                onClearFiles={async () => {
                  if (hasBridge) setFiles(await window.jarvis.clearFiles());
                }}
                onOpenFile={(p) => hasBridge && window.jarvis.openFile(p)}
                onRevealFile={(p) => hasBridge && window.jarvis.revealFile(p)}
                onCopyPath={(p) => hasBridge && window.jarvis.copyText(p)}
                onAskAboutFile={(f) => handleSendChat(`Inspect and summarize my file "${f.name}"`)}
              />
            )}

            <BottomBar
              media={media}
              isDraggingFile={isDraggingFile}
              onMediaControl={(action) => hasBridge && window.jarvis.controlMedia(action)}
              onPickFiles={async () => {
                if (!hasBridge) return;
                const updated = await window.jarvis.pickFiles();
                setFiles(updated);
                if (updated.length > 0) setActiveTab('files');
              }}
              onQuickTimer={() => hasBridge && window.jarvis.startTimer(25 * 60, '25m focus')}
              onScreenshot={() => hasBridge && window.jarvis.takeScreenshot()}
            />
          </div>
        )}
        </div>

        {/* Right concave bezel flare */}
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          className="shrink-0 text-[#040507] -ml-[1px]"
          aria-hidden="true"
        >
          <path d="M14 0 H0 V14 C0 6.268 6.268 0 14 0 Z" fill="currentColor" />
        </svg>
      </div>
    </div>
  );
}
