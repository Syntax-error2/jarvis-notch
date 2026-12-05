# Jarvis Notch

A MacBook Pro Dynamic Island-inspired floating AI companion & developer command HUD for Windows — modeled after the sleek dark-glass orb aesthetic.

## Features
- **Always-On-Top Dynamic Notch**: Anchored flush at the top-center of your screen, click-through outside the pill so it never interrupts games or fullscreen apps. Hover or press **`Alt+Space`** to smoothly expand.
- **Animated Jarvis Orb**: Glowing 3D orb with blinking eyes and mood auras (idle, working, thinking, listening, speaking, alert).
- **Live Shell Runner**: Run Windows PowerShell commands right from the Home card with live status, stop/kill, and proactive peek alerts when commands finish.
- **Windows "Now Playing" Media Controls**: Hooks into Windows Global System Media Transport Controls (Spotify, YouTube, Chrome, etc.) with live animated equalizer bars and `Prev / Play-Pause / Next` controls.
- **Drag-to-Notch File Shelf**: Drag any file up to the top notch (or click **+ Drop a file**) to hold files between windows, copy paths, open/reveal in Explorer, or send straight to Jarvis for inspection.
- **AI Chat & Voice**: Supports **Gemini API**, **OpenAI / Codex API**, **Local Ollama**, plus a zero-config **Local Jarvis Mode** (`timer 5m`, `open terminal`, `system status`, `/run <cmd>`), with Speech-to-Text mic input and Text-to-Speech replies.
- **Live Connectors**: Monitor **Vercel** deployments, **GitHub** repos, **Cursor / VS Code**, and **Gemini / Ollama** from the 2x2 connector deck.

## Run

```powershell
npm start
```

Or double-click `start-jarvis.bat` to launch directly.

## Build Portable Windows `.exe`

```powershell
npm run package:win
```
