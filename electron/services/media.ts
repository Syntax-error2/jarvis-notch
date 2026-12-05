import { execFile } from 'child_process';
import { MediaInfo } from '../types';

const MEDIA_QUERY_SCRIPT = `
$ErrorActionPreference = 'SilentlyContinue'
try {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime | Out-Null
  $asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'
  })[0]

  function Await($WinRtTask, $ResultType) {
    $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
    $netTask = $asTask.Invoke($null, @($WinRtTask))
    $netTask.Wait(1500) | Out-Null
    $netTask.Result
  }

  [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime] | Out-Null
  [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType=WindowsRuntime] | Out-Null
  $mgr = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
  $session = $mgr.GetCurrentSession()
  if ($null -eq $session) {
    @{ hasMedia = $false; isPlaying = $false; title = ''; artist = ''; appName = ''; thumbnail = '' } | ConvertTo-Json -Compress
    exit 0
  }
  $info = Await ($session.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
  $pb = $session.GetPlaybackInfo()
  $isPlaying = ($pb.PlaybackStatus.ToString() -eq 'Playing')
  $appId = $session.SourceAppUserModelId

  $thumbB64 = ''
  try {
    if ($null -ne $info.Thumbnail) {
      $stream = Await ($info.Thumbnail.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
      if ($null -ne $stream -and $stream.Size -gt 0 -and $stream.Size -lt 500000) {
        $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
        $bytesLoaded = Await ($reader.LoadAsync([uint32]$stream.Size)) ([uint32])
        $bytes = New-Object byte[] $bytesLoaded
        $reader.ReadBytes($bytes)
        $ct = if ($stream.ContentType) { $stream.ContentType } else { 'image/png' }
        $thumbB64 = "data:$ct;base64," + [Convert]::ToBase64String($bytes)
        $reader.Dispose()
        $stream.Dispose()
      }
    }
  } catch {}

  @{
    hasMedia = [bool]($info.Title)
    isPlaying = $isPlaying
    title = [string]$info.Title
    artist = [string]$info.Artist
    appName = [string]$appId
    thumbnail = $thumbB64
  } | ConvertTo-Json -Compress
} catch {
  @{ hasMedia = $false; isPlaying = $false; title = ''; artist = ''; appName = ''; thumbnail = '' } | ConvertTo-Json -Compress
}
`;

export function getNowPlaying(): Promise<MediaInfo> {
  return new Promise((resolve) => {
    const fallback: MediaInfo = {
      hasMedia: false,
      isPlaying: false,
      title: '',
      artist: '',
      appName: '',
      thumbnail: '',
    };

    const encoded = Buffer.from(MEDIA_QUERY_SCRIPT, 'utf16le').toString('base64');
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded],
      { timeout: 4000, maxBuffer: 2 * 1024 * 1024, windowsHide: true },
      (err, stdout) => {
        if (err || !stdout) {
          resolve(fallback);
          return;
        }
        try {
          const line = stdout.trim().split('\n').pop() || '';
          const parsed = JSON.parse(line);
          resolve({
            hasMedia: Boolean(parsed.hasMedia),
            isPlaying: Boolean(parsed.isPlaying),
            title: String(parsed.title || '').trim(),
            artist: String(parsed.artist || '').trim(),
            appName: String(parsed.appName || '').trim(),
            thumbnail: String(parsed.thumbnail || ''),
          });
        } catch {
          resolve(fallback);
        }
      }
    );
  });
}

const VK_CODES: Record<'playPause' | 'next' | 'prev', number> = {
  playPause: 0xb3,
  next: 0xb0,
  prev: 0xb1,
};

export function sendMediaControl(action: 'playPause' | 'next' | 'prev'): Promise<boolean> {
  return new Promise((resolve) => {
    const vk = VK_CODES[action];
    const script = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class MediaKeySender {
  [DllImport("user32.dll")]
  public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);
}
"@
[MediaKeySender]::keybd_event(${vk}, 0, 0, [UIntPtr]::Zero)
Start-Sleep -Milliseconds 30
[MediaKeySender]::keybd_event(${vk}, 0, 2, [UIntPtr]::Zero)
`;
    const encoded = Buffer.from(script, 'utf16le').toString('base64');
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded],
      { timeout: 3000, windowsHide: true },
      (err) => resolve(!err)
    );
  });
}
