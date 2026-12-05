import { describe, it, expect } from 'vitest';
import { tryLocalIntent } from '../electron/services/ai';
import { SystemMetrics } from '../electron/types';

const mockMetrics: SystemMetrics = {
  cpuPercent: 22,
  memoryPercent: 54,
  batteryPercent: 80,
  isCharging: true,
  activeTools: ['Cursor', 'Node'],
  hostname: 'TEST-LAPTOP',
};

describe('Local Jarvis Intent Engine', () => {
  it('parses /run commands into suggestedCommand', () => {
    const res = tryLocalIntent('/run Get-Date', [], mockMetrics);
    expect(res).not.toBeNull();
    expect(res?.suggestedCommand).toBe('Get-Date');
  });

  it('parses timer requests into timer actions', () => {
    const res = tryLocalIntent('timer 5m', [], mockMetrics);
    expect(res).not.toBeNull();
    expect(res?.action).toEqual({ type: 'timer', seconds: 300, label: '5m timer' });
  });

  it('parses open app commands', () => {
    const res = tryLocalIntent('open terminal', [], mockMetrics);
    expect(res).not.toBeNull();
    expect(res?.action).toEqual({ type: 'open_app', target: 'wt.exe' });
  });

  it('computes inline calculator expressions safely', () => {
    const res = tryLocalIntent('calc 128 * 42', [], mockMetrics);
    expect(res).not.toBeNull();
    expect(res?.reply).toContain('5376');
  });

  it('returns system status metrics cleanly', () => {
    const res = tryLocalIntent('system status', [], mockMetrics);
    expect(res).not.toBeNull();
    expect(res?.reply).toContain('CPU: 22%');
    expect(res?.reply).toContain('80% (charging)');
    expect(res?.reply).toContain('Cursor, Node');
  });
});
