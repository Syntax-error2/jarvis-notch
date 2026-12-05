import { ConnectorStatus, JarvisSettings, SystemMetrics } from '../types';

async function fetchJsonWithTimeout(url: string, headers: Record<string, string>, timeoutMs = 4000): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function pollConnectors(
  settings: JarvisSettings,
  metrics: SystemMetrics
): Promise<ConnectorStatus[]> {
  const now = Date.now();

  const [vercelStatus, githubStatus, ollamaReachable] = await Promise.all([
    checkVercel(settings, now),
    checkGitHub(settings, now),
    checkOllama(settings.ollamaUrl),
  ]);

  const cursorRunning =
    metrics.activeTools.includes('Cursor') || metrics.activeTools.includes('VS Code');

  const cursorStatus: ConnectorStatus = {
    id: 'cursor',
    name: cursorRunning ? (metrics.activeTools.includes('Cursor') ? 'Cursor' : 'VS Code') : 'Connect Cursor',
    connected: cursorRunning,
    statusText: cursorRunning ? 'IDE Active' : 'Click to launch',
    detail: cursorRunning ? 'Detected running on desktop' : 'Local editor not running',
    color: 'cyan',
    lastUpdated: now,
  };

  const geminiConnected = Boolean(settings.geminiApiKey) || ollamaReachable;
  const geminiStatus: ConnectorStatus = {
    id: 'gemini',
    name: settings.geminiApiKey
      ? 'Gemini'
      : ollamaReachable
        ? 'Ollama'
        : 'Connect Gemini',
    connected: geminiConnected,
    statusText: settings.geminiApiKey
      ? settings.geminiModel
      : ollamaReachable
        ? settings.ollamaModel
        : 'Add API key or Ollama',
    detail: settings.geminiApiKey
      ? 'Cloud AI ready'
      : ollamaReachable
        ? 'Local Ollama detected'
        : 'Using Local Jarvis Engine',
    color: 'emerald',
    lastUpdated: now,
  };

  return [vercelStatus, githubStatus, cursorStatus, geminiStatus];
}

async function checkVercel(settings: JarvisSettings, now: number): Promise<ConnectorStatus> {
  if (!settings.vercelToken) {
    return {
      id: 'vercel',
      name: 'Vercel',
      connected: false,
      statusText: 'Add token in settings',
      url: 'https://vercel.com/dashboard',
      color: 'purple',
      lastUpdated: now,
    };
  }

  const data = await fetchJsonWithTimeout('https://api.vercel.com/v6/deployments?limit=1', {
    Authorization: `Bearer ${settings.vercelToken}`,
  });

  const latest = data?.deployments?.[0];
  if (latest) {
    return {
      id: 'vercel',
      name: 'Vercel',
      connected: true,
      statusText: `${latest.name}: ${latest.state || latest.readyState || 'READY'}`,
      detail: latest.url ? `https://${latest.url}` : undefined,
      url: latest.inspectorUrl || 'https://vercel.com/dashboard',
      color: 'purple',
      lastUpdated: now,
    };
  }

  return {
    id: 'vercel',
    name: 'Vercel',
    connected: false,
    statusText: 'Token invalid or offline',
    url: 'https://vercel.com/dashboard',
    color: 'purple',
    lastUpdated: now,
  };
}

async function checkGitHub(settings: JarvisSettings, now: number): Promise<ConnectorStatus> {
  if (!settings.githubToken && !settings.githubUsername) {
    return {
      id: 'github',
      name: 'GitHub',
      connected: false,
      statusText: 'Add token/user in settings',
      url: 'https://github.com',
      color: 'red',
      lastUpdated: now,
    };
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Jarvis-Notch',
  };
  if (settings.githubToken) {
    headers.Authorization = `Bearer ${settings.githubToken}`;
  }

  const endpoint = settings.githubToken
    ? 'https://api.github.com/user/repos?sort=updated&per_page=1'
    : `https://api.github.com/users/${encodeURIComponent(settings.githubUsername)}/repos?sort=updated&per_page=1`;

  const repos = await fetchJsonWithTimeout(endpoint, headers);
  const latest = Array.isArray(repos) ? repos[0] : null;

  if (latest) {
    return {
      id: 'github',
      name: 'GitHub',
      connected: true,
      statusText: latest.name,
      detail: `${latest.stargazers_count ?? 0}★ · updated`,
      url: latest.html_url || 'https://github.com',
      color: 'red',
      lastUpdated: now,
    };
  }

  return {
    id: 'github',
    name: 'GitHub',
    connected: false,
    statusText: 'Offline or rate limited',
    url: 'https://github.com',
    color: 'red',
    lastUpdated: now,
  };
}

export async function checkOllama(ollamaUrl: string): Promise<boolean> {
  const data = await fetchJsonWithTimeout(`${ollamaUrl.replace(/\/$/, '')}/api/tags`, {}, 1500);
  return Boolean(data && Array.isArray(data.models));
}
