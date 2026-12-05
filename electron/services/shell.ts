import { spawn, ChildProcess } from 'child_process';
import os from 'os';
import { ShellActivity } from '../types';

export class ShellRunner {
  private currentProc: ChildProcess | null = null;
  private currentActivity: ShellActivity | null = null;
  private history: ShellActivity[] = [];
  private onUpdate: (activity: ShellActivity, history: ShellActivity[]) => void;

  constructor(onUpdate: (activity: ShellActivity, history: ShellActivity[]) => void) {
    this.onUpdate = onUpdate;
  }

  getState(): { current: ShellActivity | null; history: ShellActivity[] } {
    return {
      current: this.currentActivity,
      history: [...this.history],
    };
  }

  run(command: string, cwd?: string): ShellActivity {
    if (this.currentProc) {
      this.kill();
    }

    const activity: ShellActivity = {
      id: `cmd_${Date.now()}`,
      command: command.trim(),
      status: 'running',
      output: '',
      startedAt: Date.now(),
    };

    this.currentActivity = activity;
    this.history = [activity, ...this.history].slice(0, 15);
    this.emit();

    const proc = spawn('powershell.exe', ['-NoProfile', '-Command', command], {
      cwd: cwd || os.homedir(),
      windowsHide: true,
    });

    this.currentProc = proc;

    const appendOutput = (chunk: Buffer) => {
      const text = chunk.toString('utf-8');
      activity.output = (activity.output + text).slice(-6000);
      this.emit();
    };

    proc.stdout?.on('data', appendOutput);
    proc.stderr?.on('data', appendOutput);

    proc.on('close', (code) => {
      if (this.currentProc === proc) {
        this.currentProc = null;
      }
      if (activity.status === 'running') {
        activity.status = code === 0 ? 'completed' : 'failed';
      }
      activity.exitCode = code;
      activity.endedAt = Date.now();
      this.emit();
    });

    proc.on('error', (err) => {
      if (this.currentProc === proc) {
        this.currentProc = null;
      }
      activity.status = 'failed';
      activity.output += `\n[Error] ${err.message}`;
      activity.endedAt = Date.now();
      this.emit();
    });

    return activity;
  }

  kill(): boolean {
    if (!this.currentProc || !this.currentActivity) return false;
    try {
      this.currentActivity.status = 'killed';
      this.currentActivity.endedAt = Date.now();
      this.currentProc.kill();
      this.currentProc = null;
      this.emit();
      return true;
    } catch {
      return false;
    }
  }

  private emit(): void {
    if (this.currentActivity) {
      this.onUpdate({ ...this.currentActivity }, [...this.history]);
    }
  }
}
