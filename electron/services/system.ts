import os from 'os';
import { execFile } from 'child_process';
import { SystemMetrics } from '../types';

let lastCpuTimes = os.cpus().map((c) => ({ ...c.times }));

function sampleCpuPercent(): number {
  const cpus = os.cpus();
  let totalDiff = 0;
  let idleDiff = 0;

  cpus.forEach((cpu, idx) => {
    const prev = lastCpuTimes[idx] || cpu.times;
    const prevTotal = prev.user + prev.nice + prev.sys + prev.idle + prev.irq;
    const currTotal = cpu.times.user + cpu.times.nice + cpu.times.sys + cpu.times.idle + cpu.times.irq;
    totalDiff += currTotal - prevTotal;
    idleDiff += cpu.times.idle - prev.idle;
  });

  lastCpuTimes = cpus.map((c) => ({ ...c.times }));
  if (totalDiff <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round(((totalDiff - idleDiff) / totalDiff) * 100)));
}

const WATCHED_TOOLS = [
  { proc: 'Cursor', label: 'Cursor' },
  { proc: 'Code', label: 'VS Code' },
  { proc: 'ollama', label: 'Ollama' },
  { proc: 'node', label: 'Node' },
  { proc: 'python', label: 'Python' },
  { proc: 'Spotify', label: 'Spotify' },
  { proc: 'Docker Desktop', label: 'Docker' },
];

export function getSystemMetrics(): Promise<SystemMetrics> {
  return new Promise((resolve) => {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const memoryPercent = Math.round(((totalMem - freeMem) / totalMem) * 100);
    const cpuPercent = sampleCpuPercent();

    const psScript = `
$ErrorActionPreference = 'SilentlyContinue'
$bat = Get-CimInstance -ClassName Win32_Battery | Select-Object -First 1
$procs = (Get-Process | Select-Object -ExpandProperty ProcessName -Unique)
@{
  battery = if ($bat) { [int]$bat.EstimatedChargeRemaining } else { $null }
  charging = if ($bat) { [bool]($bat.BatteryStatus -eq 2) } else { $false }
  procs = @($procs)
} | ConvertTo-Json -Compress
`;
    const encoded = Buffer.from(psScript, 'utf16le').toString('base64');
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded],
      { timeout: 3000, windowsHide: true },
      (err, stdout) => {
        if (err || !stdout) {
          resolve({
            cpuPercent,
            memoryPercent,
            batteryPercent: null,
            isCharging: false,
            activeTools: [],
            hostname: os.hostname(),
          });
          return;
        }
        try {
          const parsed = JSON.parse(stdout.trim().split('\n').pop() || '{}');
          const procSet = new Set(
            (Array.isArray(parsed.procs) ? parsed.procs : []).map((p: string) => p.toLowerCase())
          );
          const activeTools = WATCHED_TOOLS.filter((t) => procSet.has(t.proc.toLowerCase())).map(
            (t) => t.label
          );
          resolve({
            cpuPercent,
            memoryPercent,
            batteryPercent: typeof parsed.battery === 'number' ? parsed.battery : null,
            isCharging: Boolean(parsed.charging),
            activeTools,
            hostname: os.hostname(),
          });
        } catch {
          resolve({
            cpuPercent,
            memoryPercent,
            batteryPercent: null,
            isCharging: false,
            activeTools: [],
            hostname: os.hostname(),
          });
        }
      }
    );
  });
}
