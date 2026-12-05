import React from 'react';
import {
  Music,
  Plus,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Upload,
  Camera,
  Timer,
} from 'lucide-react';
import { MediaInfo } from '../types';

interface BottomBarProps {
  media: MediaInfo;
  isDraggingFile: boolean;
  onMediaControl: (action: 'playPause' | 'next' | 'prev') => void;
  onPickFiles: () => void;
  onQuickTimer: () => void;
  onScreenshot: () => void;
}

export const BottomBar: React.FC<BottomBarProps> = ({
  media,
  isDraggingFile,
  onMediaControl,
  onPickFiles,
  onQuickTimer,
  onScreenshot,
}) => {
  return (
    <div className="flex items-center justify-between gap-2 px-3.5 pt-2 pb-3 mt-0.5 border-t border-white/[0.06]">
      <div className="flex items-center gap-2 min-w-0">
        {/* Framed Media Transport Strip */}
        <div className="hardware-key flex items-center gap-2 h-9 px-2.5 rounded-xl border border-white/[0.08] max-w-[335px]">
          {media.thumbnail ? (
            <img
              src={media.thumbnail}
              alt=""
              className="w-6 h-6 rounded-lg object-cover shrink-0 ring-1 ring-white/15"
            />
          ) : media.isPlaying ? (
            <div className="w-6 h-6 rounded-lg bg-teal-400/12 border border-teal-300/25 flex items-center justify-center shrink-0">
              <div className="flex items-end gap-[2px] h-3">
                <span className="w-[2px] bg-teal-300 rounded-full animate-eq-1" />
                <span className="w-[2px] bg-teal-300 rounded-full animate-eq-2" />
                <span className="w-[2px] bg-teal-300 rounded-full animate-eq-3" />
              </div>
            </div>
          ) : (
            <div className="w-6 h-6 rounded-lg bg-white/[0.04] flex items-center justify-center shrink-0">
              <Music className="w-3.5 h-3.5 text-zinc-400" />
            </div>
          )}

          <span className="text-xs font-medium text-zinc-200 truncate">
            {media.hasMedia
              ? `${media.title}${media.artist ? ` — ${media.artist}` : ''}`
              : 'Now playing'}
          </span>

          <div className="flex items-center gap-0.5 pl-1.5 border-l border-white/[0.08] ml-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onMediaControl('prev')}
              title="Previous track"
              className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <SkipBack className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onMediaControl('playPause')}
              title={media.isPlaying ? 'Pause' : 'Play'}
              className="p-1 rounded-md text-zinc-100 hover:text-teal-300 hover:bg-white/10 transition-colors"
            >
              {media.isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={() => onMediaControl('next')}
              title="Next track"
              className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <SkipForward className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Magnetic Optical Drop Target */}
        <button
          type="button"
          onClick={onPickFiles}
          className={`flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-medium transition-all shrink-0 ${
            isDraggingFile
              ? 'bg-teal-400/20 border-teal-300 border-dashed text-teal-100 scale-[1.03] shadow-[0_0_24px_rgba(94,234,212,0.35)]'
              : 'hardware-key border-white/[0.08] hover:border-white/20 text-zinc-200 hover:text-white'
          }`}
        >
          {isDraggingFile ? (
            <>
              <Upload className="w-3.5 h-3.5 animate-bounce" />
              <span>Release to shelf</span>
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5 text-zinc-400" />
              <span>Drop a file</span>
            </>
          )}
        </button>
      </div>

      {/* Tactile Utility Keys */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onQuickTimer}
          title="Start 25m focus timer in notch"
          className="hardware-key flex items-center gap-1 h-9 px-2.5 rounded-xl border border-white/[0.08] hover:border-amber-400/45 text-[11px] font-mono text-zinc-300 hover:text-amber-200 transition-colors"
        >
          <Timer className="w-3.5 h-3.5" />
          <span>25m</span>
        </button>

        <button
          type="button"
          onClick={onScreenshot}
          title="Snip screen (Windows Snipping Tool)"
          className="hardware-key flex items-center justify-center w-9 h-9 rounded-xl border border-white/[0.08] hover:border-teal-300/45 text-zinc-300 hover:text-teal-200 transition-colors"
        >
          <Camera className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
