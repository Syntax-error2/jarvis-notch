import React, { useEffect, useRef, useState } from 'react';
import { MascotId, OrbMood } from '../types';

interface OrbAvatarProps {
  size?: 'xs' | 'sm' | 'lg';
  variant?: 'white' | 'purple' | 'red' | 'cyan' | 'emerald';
  mascot?: MascotId;
  mood?: OrbMood;
  ringPercent?: number;
  accentHex?: string;
  showBadge?: boolean;
  onClick?: () => void;
  onCycleMascot?: () => void;
}

const AURA_BY_MOOD: Record<OrbMood, string> = {
  idle: 'shadow-[0_0_26px_rgba(94,234,212,0.34)]',
  working: 'shadow-[0_0_34px_rgba(94,234,212,0.72)]',
  thinking: 'shadow-[0_0_34px_rgba(192,132,252,0.72)]',
  listening: 'shadow-[0_0_38px_rgba(56,189,248,0.88)]',
  speaking: 'shadow-[0_0_34px_rgba(52,211,153,0.78)]',
  success: 'shadow-[0_0_34px_rgba(52,211,153,0.85)]',
  alert: 'shadow-[0_0_36px_rgba(245,158,11,0.85)]',
};

const RING_STROKE_BY_MOOD: Record<OrbMood, string> = {
  idle: '#5eead4',
  working: '#38bdf8',
  thinking: '#c084fc',
  listening: '#60a5fa',
  speaking: '#34d399',
  success: '#34d399',
  alert: '#f59e0b',
};

const MINI_AURA: Record<string, string> = {
  white: 'shadow-[0_0_10px_rgba(94,234,212,0.5)]',
  purple: 'shadow-[0_0_12px_rgba(168,85,247,0.75)]',
  red: 'shadow-[0_0_12px_rgba(239,68,68,0.75)]',
  cyan: 'shadow-[0_0_12px_rgba(45,212,191,0.75)]',
  emerald: 'shadow-[0_0_12px_rgba(52,211,153,0.75)]',
};

function renderMascotFace(
  mascot: MascotId,
  gaze: { x: number; y: number },
  accent: string,
  mood: OrbMood,
  mini = false
) {
  const scale = mini ? 0.35 : 1;
  const gx = gaze.x * scale;
  const gy = gaze.y * scale;
  const eyeScaleY = mood === 'success' ? 0.55 : mood === 'listening' ? 1.15 : 1;

  if (mascot === 'aegis') {
    // AEGIS: Sleek Mecha Visor Bot with glowing optical eyes
    return (
      <svg viewBox="0 0 72 72" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id="aegisShell" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#262b36" />
            <stop offset="55%" stopColor="#12151c" />
            <stop offset="100%" stopColor="#080a0f" />
          </linearGradient>
        </defs>
        {/* Side acoustic ear-pods */}
        <rect x="3" y="26" width="6" height="20" rx="3" fill="#1e2430" stroke={accent} strokeWidth="0.9" strokeOpacity="0.6" />
        <rect x="63" y="26" width="6" height="20" rx="3" fill="#1e2430" stroke={accent} strokeWidth="0.9" strokeOpacity="0.6" />
        {/* Top antenna nub */}
        <line x1="36" y1="6" x2="36" y2="12" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        <circle cx="36" cy="5" r="2.2" fill={accent} />
        {/* Helmet body */}
        <rect
          x="10"
          y="12"
          width="52"
          height="48"
          rx="18"
          fill="url(#aegisShell)"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="1.4"
        />
        {/* Recessed optical visor */}
        <rect
          x="16"
          y="23"
          width="40"
          height="22"
          rx="10"
          fill="#040507"
          stroke={accent}
          strokeOpacity="0.45"
          strokeWidth="1"
        />
        {/* Cursor-tracking glowing LED eyes */}
        <g transform={`translate(${gx}, ${gy})`} className="animate-blink" style={{ transformOrigin: '36px 34px' }}>
          <rect
            x="24"
            y={34 - 5.5 * eyeScaleY}
            width="6.5"
            height={11 * eyeScaleY}
            rx="3.2"
            fill={accent}
          />
          <rect
            x="41.5"
            y={34 - 5.5 * eyeScaleY}
            width="6.5"
            height={11 * eyeScaleY}
            rx="3.2"
            fill={accent}
          />
        </g>
        {/* Chin vent line */}
        <line x1="30" y1="52" x2="42" y2="52" stroke="rgba(255,255,255,0.22)" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (mascot === 'nyx') {
    // NYX: Sleek Cyber Kitsune / Cat silhouette with pointed glowing ears
    return (
      <svg viewBox="0 0 72 72" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id="nyxBody" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#232833" />
            <stop offset="60%" stopColor="#10131a" />
            <stop offset="100%" stopColor="#07090d" />
          </linearGradient>
        </defs>
        {/* Pointed cyber ears */}
        <path d="M15 31 L11 10 L29 21 Z" fill="url(#nyxBody)" stroke="rgba(255,255,255,0.18)" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M57 31 L61 10 L43 21 Z" fill="url(#nyxBody)" stroke="rgba(255,255,255,0.18)" strokeWidth="1.3" strokeLinejoin="round" />
        {/* Glowing inner ears */}
        <path d="M16.5 26 L14.5 15.5 L24 21.5 Z" fill={accent} fillOpacity="0.65" />
        <path d="M55.5 26 L57.5 15.5 L48 21.5 Z" fill={accent} fillOpacity="0.65" />
        {/* Cat head */}
        <path
          d="M12 36 C12 22 22 17 36 17 C50 17 60 22 60 36 C60 51 49 60 36 60 C23 60 12 51 12 36 Z"
          fill="url(#nyxBody)"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="1.4"
        />
        {/* Subtle cyber whiskers */}
        <line x1="7" y1="39" x2="14" y2="40" stroke={accent} strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="8" y1="44" x2="14" y2="44" stroke={accent} strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="65" y1="39" x2="58" y2="40" stroke={accent} strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="64" y1="44" x2="58" y2="44" stroke={accent} strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
        {/* Cursor-tracking sharp glowing eyes */}
        <g transform={`translate(${gx}, ${gy})`} className="animate-blink" style={{ transformOrigin: '36px 38px' }}>
          <ellipse cx="26" cy="38" rx="4.2" ry={5.8 * eyeScaleY} fill={accent} />
          <ellipse cx="46" cy="38" rx="4.2" ry={5.8 * eyeScaleY} fill={accent} />
          <circle cx="27" cy="36.5" r="1.4" fill="#040507" />
          <circle cx="47" cy="36.5" r="1.4" fill="#040507" />
        </g>
        {/* Minimalist nose */}
        <path d="M33.5 46 L38.5 46 L36 48.8 Z" fill={accent} fillOpacity="0.8" />
      </svg>
    );
  }

  if (mascot === 'arc') {
    // ARC: Stark-style Geometric Optical Core Reactor
    return (
      <svg viewBox="0 0 72 72" className="w-full h-full">
        <circle cx="36" cy="36" r="30" fill="#070a0f" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />
        <circle cx="36" cy="36" r="24" fill="none" stroke={accent} strokeWidth="2.5" strokeDasharray="12 6" strokeOpacity="0.7" />
        <circle cx="36" cy="36" r="16" fill="#0c121b" stroke={accent} strokeWidth="1.4" />
        {/* Cursor-tracking optical iris */}
        <g transform={`translate(${gx * 1.1}, ${gy * 1.1})`}>
          <circle cx="36" cy="36" r="9.5" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1.5" />
          <circle cx="36" cy="36" r="4.8" fill={accent} />
          <circle cx="34.5" cy="34.5" r="1.5" fill="#ffffff" />
        </g>
      </svg>
    );
  }

  // ORB: Classic 3D Sphere
  const eyeHeight = mood === 'success' ? 'h-[11px]' : mood === 'listening' ? 'h-[17px]' : 'h-[15px]';
  return (
    <div
      className={`relative w-full h-full rounded-full orb-white ${AURA_BY_MOOD[mood]} flex items-center justify-center`}
    >
      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-white/55 via-transparent to-black/25 pointer-events-none" />
      <div
        style={{ transform: `translate3d(${gx}px, ${gy}px, 0)` }}
        className="flex items-center gap-[7px] transition-transform duration-100 ease-out animate-blink"
      >
        <span className={`w-[6.5px] ${eyeHeight} rounded-full bg-zinc-950 transition-all`} />
        <span className={`w-[6.5px] ${eyeHeight} rounded-full bg-zinc-950 transition-all`} />
      </div>
    </div>
  );
}

export const OrbAvatar: React.FC<OrbAvatarProps> = ({
  size = 'lg',
  variant = 'white',
  mascot = 'aegis',
  mood = 'idle',
  ringPercent = 75,
  accentHex = '#5eead4',
  showBadge = false,
  onClick,
  onCycleMascot,
}) => {
  const orbClass = `orb-${variant}`;
  const containerRef = useRef<HTMLButtonElement>(null);
  const [gaze, setGaze] = useState({ x: 2, y: 0 });

  useEffect(() => {
    if (size !== 'lg') return;
    const handleMove = (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const maxOffset = 5.5;
      const factor = Math.min(1, dist / 240);
      setGaze({
        x: Math.round((dx / dist) * maxOffset * factor * 10) / 10,
        y: Math.round((dy / dist) * (maxOffset * 0.65) * factor * 10) / 10,
      });
    };

    window.addEventListener('mousemove', handleMove);
    return () => window.removeEventListener('mousemove', handleMove);
  }, [size]);

  const activeColor = mood === 'idle' ? accentHex : RING_STROKE_BY_MOOD[mood];

  if (size === 'xs') {
    if (variant !== 'white') {
      return (
        <div
          onClick={onClick}
          className={`relative w-[18px] h-[18px] rounded-full ${orbClass} ${MINI_AURA[variant]} flex items-center justify-center shrink-0`}
        >
          <div className="flex gap-[2.5px] translate-x-[0.5px] animate-blink">
            <span className="w-[2px] h-[5px] rounded-full bg-zinc-950/90" />
            <span className="w-[2px] h-[5px] rounded-full bg-zinc-950/90" />
          </div>
        </div>
      );
    }

    return (
      <div onClick={onClick} className="relative w-[22px] h-[22px] shrink-0 flex items-center justify-center">
        {renderMascotFace(mascot, { x: 0, y: 0 }, activeColor, mood, true)}
      </div>
    );
  }

  if (size === 'sm') {
    return (
      <div
        onClick={onClick}
        className={`relative w-6 h-6 rounded-full ${orbClass} ${MINI_AURA[variant]} flex items-center justify-center shrink-0`}
      >
        <div className="flex gap-[3.5px] translate-x-[1px] animate-blink">
          <span className="w-[2.5px] h-[6px] rounded-full bg-zinc-950/90" />
          <span className="w-[2.5px] h-[6px] rounded-full bg-zinc-950/90" />
        </div>
      </div>
    );
  }

  // Hero Mascot + Precision SVG Telemetry Ring
  const r = 44;
  const circumference = 2 * Math.PI * r;
  const clamped = Math.max(4, Math.min(100, ringPercent));
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <button
      ref={containerRef}
      type="button"
      onClick={onClick}
      onContextMenu={(e) => {
        if (onCycleMascot) {
          e.preventDefault();
          onCycleMascot();
        }
      }}
      title="Click to chat · Right-click to switch mascot"
      className="relative w-[96px] h-[96px] flex items-center justify-center group focus:outline-none shrink-0"
    >
      {/* Precision SVG Telemetry Ring */}
      <svg
        className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
        viewBox="0 0 96 96"
      >
        <circle
          cx="48"
          cy="48"
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1.5"
          strokeDasharray="2 4"
        />
        <circle
          cx="48"
          cy="48"
          r={r}
          fill="none"
          stroke={activeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-700 ease-out opacity-85"
        />
      </svg>

      {/* Slowly orbiting reticle dot */}
      <div className="absolute inset-0 animate-slow-orbit pointer-events-none">
        <span
          style={{ backgroundColor: activeColor }}
          className="absolute top-[2px] left-1/2 -translate-x-1/2 w-[4px] h-[4px] rounded-full shadow-[0_0_8px_currentColor]"
        />
      </div>

      {/* Listening / working sonar pulse */}
      {(mood === 'listening' || mood === 'working') && (
        <span
          style={{ borderColor: activeColor }}
          className="absolute inset-2 rounded-full border opacity-45 animate-ping pointer-events-none"
        />
      )}

      {/* Mascot Body */}
      <div className="relative w-[70px] h-[70px] animate-orb-float flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
        {renderMascotFace(mascot, gaze, activeColor, mood, false)}
      </div>

      {/* Status LED badge */}
      {showBadge && (
        <span
          style={{ backgroundColor: activeColor }}
          className="absolute bottom-1.5 right-1.5 w-4 h-4 rounded-full border-2 border-[#080a0e] flex items-center justify-center shadow-md"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-zinc-950 animate-pulse" />
        </span>
      )}
    </button>
  );
};
