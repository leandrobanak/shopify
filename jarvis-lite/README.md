# JARVIS-lite

A small, read-only voice assistant. Say "Jarvis, ..." and it answers aloud. Zero npm dependencies.

## Run (on your own computer, Node 20+, Chrome or Edge)
```bash
npm install -g @anthropic-ai/claude-code && claude   # once: log in with your Claude subscription
cd jarvis-lite && npm start          # no API key needed
# open http://localhost:8787, click INITIALISE, allow the mic, say "Jarvis, what time is it?"
```

## How it works
- Ears and voice: the browser's built-in speech recognition and speech synthesis. Wake word = the word "jarvis" in the transcript. Chrome's speech recognition sends audio to Google's servers.
- Brain: `server.mjs` runs the official `claude -p` CLI with your subscription login. No API key and no per-token billing; usage counts against your plan limits. Optional: `JARVIS_MODEL=haiku` for faster replies. Memory is in RAM only (`--no-session-persistence`).
- Face: a fake hologram with a different colour and motion per state: STANDBY (blue, slow), LISTENING (green, ripples flow inward), THINKING (amber, orbiting dots), SPEAKING (purple, voice bars that pulse with each spoken word). A badge and hint always say what Jarvis is doing, and a conversation log lets you read everything. You can also type. No camera, no gestures.

## Safety
- Tools offered: Read, Glob, Grep only. Bash, Write, Edit, web and MCP are disabled. Runs with the working folder `~/jarvis-workspace` (override with `JARVIS_WORKSPACE`); Claude Code's default permission mode denies reads outside it (verified for /etc/hostname).
- Server binds to 127.0.0.1, checks Host and Origin (blocks other websites and DNS rebinding).
- Treat the workspace as data the model reads: don't put untrusted documents with instructions in it.

## Not included (on purpose)
Shell, file writes, browser control, camera, gestures, third-party wake-word or voice services. Add them one at a time, behind a flag, if you want them.

`npm test` checks the origin guard and error handling.

## Use it from your phone, other computers, anywhere (still free, still your subscription)
Your Claude login lives in the `claude` command on one computer, so run Jarvis there (a Mac that stays awake, or any always-on machine you own) and reach it privately from your other devices with Tailscale (free for personal use). Nothing is opened to the public internet; the server still listens on 127.0.0.1 only.

1. Install Tailscale on that computer and on your phone/laptop, signed in to the same account.
2. On the computer: 
   ```bash
   export JARVIS_TOKEN=$(openssl rand -hex 16)      # keep this secret
   export JARVIS_ALLOWED_HOSTS=<your-machine>.<tailnet>.ts.net
   npm start &
   tailscale serve --bg 8787                         # private HTTPS inside your tailnet
   ```
3. On your phone (Tailscale on): open `https://<your-machine>.<tailnet>.ts.net/?t=<JARVIS_TOKEN>` once. The token is remembered and removed from the address bar. Use the same link on any device.

Phones use **tap to talk** (iOS and Android browsers can't keep the mic open for a wake word). Desktop Chrome/Edge keeps the "Jarvis" wake word. On iPhone use Safari itself, not "Add to Home Screen" (home-screen apps can't use speech recognition). HTTPS is required for the mic, which `tailscale serve` provides.

Don't want to run anything? The Claude mobile and desktop apps already work on every device with your account, including voice. Jarvis-lite adds the wake word, the HUD and your own tool limits.
