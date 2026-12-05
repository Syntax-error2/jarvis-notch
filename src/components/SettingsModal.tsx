import React, { useState } from 'react';
import { X, Save, Power, Minimize2, EyeOff } from 'lucide-react';
import { AIProvider, JarvisSettings, MascotId, NotchTheme } from '../types';

const THEME_SWATCHES: { id: NotchTheme; label: string; hex: string }[] = [
  { id: 'mint', label: 'Obsidian Mint', hex: '#5eead4' },
  { id: 'amber', label: 'Stark Amber', hex: '#fbbf24' },
  { id: 'crimson', label: 'Crimson Core', hex: '#fb7185' },
  { id: 'frost', label: 'Ghost Frost', hex: '#e2e8f0' },
];

const MASCOT_CHOICES: { id: MascotId; label: string }[] = [
  { id: 'aegis', label: 'Aegis Bot' },
  { id: 'nyx', label: 'Nyx Cat' },
  { id: 'arc', label: 'Arc Core' },
  { id: 'orb', label: 'Orb' },
];

interface SettingsModalProps {
  settings: JarvisSettings;
  onSave: (partial: Partial<JarvisSettings>) => void;
  onClose: () => void;
  onMinimizeToNotch: () => void;
  onHideToTray: () => void;
  onQuit: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onSave,
  onClose,
  onMinimizeToNotch,
  onHideToTray,
  onQuit,
}) => {
  const [form, setForm] = useState<JarvisSettings>({ ...settings });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    onClose();
  };

  return (
    <div className="px-3 py-1.5">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl instrument-bay border border-white/[0.08] p-3.5 flex flex-col gap-2.5 h-[220px] overflow-y-auto"
      >
        <div className="flex items-center justify-between pb-1.5 border-b border-white/[0.06]">
          <span className="text-xs font-semibold text-zinc-100">
            Jarvis Settings & Connectors
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/10"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Mascot Picker */}
        <div className="flex items-center justify-between gap-2 py-0.5">
          <span className="text-[10.5px] text-zinc-400">Mascot</span>
          <div className="flex items-center gap-1.5">
            {MASCOT_CHOICES.map((m) => {
              const active = (form.mascot || 'aegis') === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setForm({ ...form, mascot: m.id })}
                  className={`px-2 py-1 rounded-lg border text-[10.5px] transition-all ${
                    active
                      ? 'bg-zinc-800 border-teal-300/50 text-white font-semibold'
                      : 'bg-zinc-900/70 border-white/[0.07] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Signature Optical Theme Swatches */}
        <div className="flex items-center justify-between gap-2 py-1">
          <span className="text-[10.5px] text-zinc-400">Optical Theme</span>
          <div className="flex items-center gap-1.5">
            {THEME_SWATCHES.map((t) => {
              const active = form.theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setForm({ ...form, theme: t.id })}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[10.5px] transition-all ${
                    active
                      ? 'bg-zinc-800 border-white/30 text-white'
                      : 'bg-zinc-900/70 border-white/[0.07] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <span
                    style={{ backgroundColor: t.hex, boxShadow: active ? `0 0 8px ${t.hex}` : 'none' }}
                    className="w-2 h-2 rounded-full"
                  />
                  <span>{t.label.split(' ')[1]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <label className="flex flex-col gap-1">
            <span className="text-[10.5px] text-zinc-400">AI Brain Provider</span>
            <select
              value={form.aiProvider}
              onChange={(e) => setForm({ ...form, aiProvider: e.target.value as AIProvider })}
              className="bg-zinc-900 border border-white/10 rounded-lg px-2 py-1 text-xs text-zinc-100 focus:outline-none focus:border-sky-500"
            >
              <option value="auto">Auto (Gemini → OpenAI → Ollama → Local)</option>
              <option value="gemini">Gemini API</option>
              <option value="openai">OpenAI / Codex API</option>
              <option value="ollama">Local Ollama</option>
              <option value="local">Local Jarvis Only (Offline)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[10.5px] text-zinc-400">Ollama Model (Local)</span>
            <input
              type="text"
              value={form.ollamaModel}
              onChange={(e) => setForm({ ...form, ollamaModel: e.target.value })}
              placeholder="llama3.2"
              className="bg-zinc-900 border border-white/10 rounded-lg px-2 py-1 text-xs text-zinc-100 focus:outline-none focus:border-sky-500"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[10.5px] text-zinc-400">Gemini API Key</span>
            <input
              type="password"
              value={form.geminiApiKey}
              onChange={(e) => setForm({ ...form, geminiApiKey: e.target.value })}
              placeholder="AIza..."
              className="bg-zinc-900 border border-white/10 rounded-lg px-2 py-1 text-xs text-zinc-100 focus:outline-none focus:border-sky-500"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[10.5px] text-zinc-400">OpenAI API Key</span>
            <input
              type="password"
              value={form.openaiApiKey}
              onChange={(e) => setForm({ ...form, openaiApiKey: e.target.value })}
              placeholder="sk-..."
              className="bg-zinc-900 border border-white/10 rounded-lg px-2 py-1 text-xs text-zinc-100 focus:outline-none focus:border-sky-500"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[10.5px] text-zinc-400">GitHub Username or Token</span>
            <input
              type="text"
              value={form.githubUsername}
              onChange={(e) => setForm({ ...form, githubUsername: e.target.value })}
              placeholder="octocat"
              className="bg-zinc-900 border border-white/10 rounded-lg px-2 py-1 text-xs text-zinc-100 focus:outline-none focus:border-sky-500"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[10.5px] text-zinc-400">Vercel Access Token</span>
            <input
              type="password"
              value={form.vercelToken}
              onChange={(e) => setForm({ ...form, vercelToken: e.target.value })}
              placeholder="vercel_..."
              className="bg-zinc-900 border border-white/10 rounded-lg px-2 py-1 text-xs text-zinc-100 focus:outline-none focus:border-sky-500"
            />
          </label>
        </div>

        <div className="flex items-center justify-between pt-1.5 border-t border-white/[0.06] gap-2 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            <label className="flex items-center gap-1.5 text-[11px] text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.autoCollapse}
                onChange={(e) => setForm({ ...form, autoCollapse: e.target.checked })}
                className="accent-teal-400"
              />
              Auto-collapse
            </label>

            <label className="flex items-center gap-1.5 text-[11px] text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.startMinimized}
                onChange={(e) => setForm({ ...form, startMinimized: e.target.checked })}
                className="accent-teal-400"
              />
              Start minimized
            </label>

            <label className="flex items-center gap-1.5 text-[11px] text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.launchAtStartup}
                onChange={(e) => setForm({ ...form, launchAtStartup: e.target.checked })}
                className="accent-teal-400"
              />
              Start with Windows
            </label>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onMinimizeToNotch}
              title="Collapse into the compact top notch pill"
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-800/90 hover:bg-zinc-700 border border-white/10 text-[11px] text-zinc-200 transition-colors"
            >
              <Minimize2 className="w-3 h-3" />
              Minimize
            </button>

            <button
              type="button"
              onClick={onHideToTray}
              title="Hide completely to system tray (Alt+Space to bring back)"
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-800/90 hover:bg-zinc-700 border border-white/10 text-[11px] text-zinc-300 transition-colors"
            >
              <EyeOff className="w-3 h-3" />
              Tray
            </button>

            <button
              type="button"
              onClick={onQuit}
              title="Quit Jarvis Notch"
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] text-rose-400 hover:bg-rose-500/10 transition-colors"
            >
              <Power className="w-3 h-3" />
              Quit
            </button>

            <button
              type="submit"
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-teal-300 hover:bg-teal-200 text-zinc-950 text-xs font-semibold transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              Save
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
