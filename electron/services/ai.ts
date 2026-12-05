import { ChatMessage, DroppedFileItem, JarvisSettings, SystemMetrics } from '../types';
import { checkOllama } from './connectors';

export interface AIResponse {
  reply: string;
  suggestedCommand?: string;
  providerUsed: string;
  action?: { type: 'timer'; seconds: number; label: string } | { type: 'open_app'; target: string };
}

const SYSTEM_PROMPT = `You are Jarvis, a concise, sharp, helpful AI assistant living inside a Windows Dynamic Notch HUD on the user's laptop.
Keep answers brief (2-5 sentences unless code is requested) so they fit cleanly in a compact notch interface.
If the user asks to run a Windows PowerShell command, include a single fenced block labeled \`\`\`powershell ... \`\`\` so the HUD can offer a one-click Run button.`;

export async function askJarvis(
  prompt: string,
  settings: JarvisSettings,
  history: ChatMessage[],
  attachedFiles: DroppedFileItem[],
  metrics: SystemMetrics
): Promise<AIResponse> {
  const trimmed = prompt.trim();

  // Quick local intents that should always feel instant (timers, direct shell prefix, system status)
  const localShortcut = tryLocalIntent(trimmed, attachedFiles, metrics);
  if (localShortcut) {
    return localShortcut;
  }

  const fileContext = attachedFiles.length
    ? `\n\nAttached files on user's notch shelf:\n${attachedFiles
        .slice(0, 3)
        .map((f) => `- ${f.name} (${f.path}):\n${f.preview.slice(0, 1200)}`)
        .join('\n\n')}`
    : '';

  const fullUserPrompt = `${trimmed}${fileContext}`;

  const provider = await resolveProvider(settings);

  if (provider === 'gemini' && settings.geminiApiKey) {
    const res = await callGemini(fullUserPrompt, settings, history);
    if (res) return res;
  }

  if (provider === 'openai' && settings.openaiApiKey) {
    const res = await callOpenAI(fullUserPrompt, settings, history);
    if (res) return res;
  }

  if (provider === 'ollama') {
    const res = await callOllama(fullUserPrompt, settings, history);
    if (res) return res;
  }

  return buildFallbackLocalReply(trimmed, attachedFiles, metrics);
}

async function resolveProvider(settings: JarvisSettings): Promise<string> {
  if (settings.aiProvider !== 'auto') return settings.aiProvider;
  if (settings.geminiApiKey) return 'gemini';
  if (settings.openaiApiKey) return 'openai';
  if (await checkOllama(settings.ollamaUrl)) return 'ollama';
  return 'local';
}

function extractPowerShellCommand(text: string): string | undefined {
  const match = text.match(/```(?:powershell|ps1|sh|bash|cmd)\s*\n([\s\S]*?)```/i);
  return match ? match[1].trim() : undefined;
}

export function tryLocalIntent(
  prompt: string,
  files: DroppedFileItem[],
  metrics: SystemMetrics
): AIResponse | null {
  const lower = prompt.toLowerCase();

  // Direct shell command: "/run <cmd>" or "run: <cmd>"
  const runMatch = prompt.match(/^(?:\/run|run:)\s+(.+)$/i);
  if (runMatch) {
    return {
      reply: `Ready to run in PowerShell:\n\`${runMatch[1].trim()}\``,
      suggestedCommand: runMatch[1].trim(),
      providerUsed: 'Local Jarvis',
    };
  }

  // Instant inline calculator: "calc 128 * 42" or "= (50 + 25) * 3"
  const calcMatch = prompt.match(/^(?:calc|=)\s+([0-9+\-*/().%\s^]+)$/i);
  if (calcMatch) {
    try {
      const expr = calcMatch[1].replace(/\^/g, '**').trim();
      if (/^[0-9+\-*/().%\s*]+$/.test(expr)) {
        const result = Function(`"use strict"; return (${expr});`)();
        if (typeof result === 'number' && Number.isFinite(result)) {
          return {
            reply: `\`${calcMatch[1].trim()}\` = **${result}**`,
            providerUsed: 'Local Jarvis',
          };
        }
      }
    } catch {
      // fall through
    }
  }

  // Timer intent: "set timer 5m" / "timer 30s" / "remind me in 10 minutes"
  const timerMatch = lower.match(/(?:timer|remind(?:\s+me)?\s+in)\s+(\d+)\s*(s|sec|secs|second|seconds|m|min|mins|minute|minutes|h|hr|hour|hours)/i);
  if (timerMatch) {
    const amount = parseInt(timerMatch[1], 10);
    const unit = timerMatch[2][0];
    const seconds = unit === 'h' ? amount * 3600 : unit === 'm' ? amount * 60 : amount;
    const label = `${amount}${unit} timer`;
    return {
      reply: `Timer set for **${amount}${unit}**. I'll peek down from the notch when time's up.`,
      providerUsed: 'Local Jarvis',
      action: { type: 'timer', seconds, label },
    };
  }

  // Open common apps: "open notepad", "open calculator", "open vscode", "open spotify"
  const openMatch = lower.match(/^open\s+(notepad|calculator|calc|explorer|terminal|wt|cmd|powershell|spotify|vscode|code|cursor|chrome|edge|settings)$/);
  if (openMatch) {
    const map: Record<string, string> = {
      notepad: 'notepad.exe',
      calculator: 'calc.exe',
      calc: 'calc.exe',
      explorer: 'explorer.exe',
      terminal: 'wt.exe',
      wt: 'wt.exe',
      cmd: 'cmd.exe',
      powershell: 'powershell.exe',
      spotify: 'spotify:',
      vscode: 'code',
      code: 'code',
      cursor: 'cursor',
      chrome: 'chrome',
      edge: 'msedge',
      settings: 'ms-settings:',
    };
    const target = map[openMatch[1]] || openMatch[1];
    return {
      reply: `Launching **${openMatch[1]}** now.`,
      providerUsed: 'Local Jarvis',
      action: { type: 'open_app', target },
    };
  }

  // System health status
  if (/(?:cpu|ram|memory|battery|system\s+status|stats)/.test(lower) && lower.length < 45) {
    const bat =
      metrics.batteryPercent !== null
        ? `${metrics.batteryPercent}%${metrics.isCharging ? ' (charging)' : ''}`
        : 'Desktop / AC';
    const tools = metrics.activeTools.length ? metrics.activeTools.join(', ') : 'None detected';
    return {
      reply: `**System Status (${metrics.hostname})**\n• CPU: ${metrics.cpuPercent}% · RAM: ${metrics.memoryPercent}%\n• Battery: ${bat}\n• Active tools: ${tools}`,
      providerUsed: 'Local Jarvis',
    };
  }

  // Summarize/inspect dropped files when no cloud key is needed
  if (/summarize|what.*file|inspect/.test(lower) && files.length > 0 && lower.includes('file') && lower.length < 40) {
    const top = files[0];
    const lines = top.preview.split('\n').length;
    return {
      reply: `**${top.name}** (${top.ext}, ${lines} preview lines)\nPath: \`${top.path}\`\n\nPreview snippet:\n\`\`\`\n${top.preview.slice(0, 350)}\n\`\`\`\nAdd a Gemini, OpenAI, or Ollama provider in Settings for deep AI summaries.`,
      providerUsed: 'Local Jarvis',
    };
  }

  return null;
}

function buildFallbackLocalReply(
  prompt: string,
  files: DroppedFileItem[],
  metrics: SystemMetrics
): AIResponse {
  return {
    reply: `I'm running in **Local Mode** (no cloud API key or local Ollama detected yet).\n\nRight now I can instantly:\n• Run commands: \`/run git status\`\n• Set notch timers: \`timer 5m\`\n• Launch apps: \`open terminal\`, \`open spotify\`, \`open vscode\`\n• Check laptop stats: \`system status\` (CPU ${metrics.cpuPercent}%, RAM ${metrics.memoryPercent}%)\n${files.length ? `• Inspect your ${files.length} shelved file(s)` : '• Catch files dragged to the notch'}\n\nOpen **Settings (⚙)** to plug in a **Gemini API key**, **OpenAI key**, or start **Ollama** locally for full conversational AI!`,
    providerUsed: 'Local Jarvis',
  };
}

async function callGemini(
  prompt: string,
  settings: JarvisSettings,
  history: ChatMessage[]
): Promise<AIResponse | null> {
  try {
    const model = settings.geminiModel || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.geminiApiKey)}`;
    const recent = history.slice(-6).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [...recent, { role: 'user', parts: [{ text: prompt }] }],
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as any;
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!reply) return null;
    return {
      reply,
      suggestedCommand: extractPowerShellCommand(reply),
      providerUsed: `Gemini (${model})`,
    };
  } catch {
    return null;
  }
}

async function callOpenAI(
  prompt: string,
  settings: JarvisSettings,
  history: ChatMessage[]
): Promise<AIResponse | null> {
  try {
    const model = settings.openaiModel || 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.openaiApiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as any;
    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) return null;
    return {
      reply,
      suggestedCommand: extractPowerShellCommand(reply),
      providerUsed: `OpenAI (${model})`,
    };
  } catch {
    return null;
  }
}

async function callOllama(
  prompt: string,
  settings: JarvisSettings,
  history: ChatMessage[]
): Promise<AIResponse | null> {
  try {
    const model = settings.ollamaModel || 'llama3.2';
    const base = settings.ollamaUrl.replace(/\/$/, '');
    const res = await fetch(`${base}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        stream: false,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as any;
    const reply = data?.message?.content?.trim();
    if (!reply) return null;
    return {
      reply,
      suggestedCommand: extractPowerShellCommand(reply),
      providerUsed: `Ollama (${model})`,
    };
  } catch {
    return null;
  }
}
