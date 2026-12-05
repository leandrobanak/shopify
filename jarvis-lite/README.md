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
- Face: canvas HUD that reacts to listening, thinking and speaking.

## Safety
- Tools offered: Read, Glob, Grep only. Bash, Write, Edit, web and MCP are disabled. Runs with the working folder `~/jarvis-workspace` (override with `JARVIS_WORKSPACE`); Claude Code's default permission mode denies reads outside it (verified for /etc/hostname).
- Server binds to 127.0.0.1, checks Host and Origin (blocks other websites and DNS rebinding).
- Treat the workspace as data the model reads: don't put untrusted documents with instructions in it.

## Not included (on purpose)
Shell, file writes, browser control, camera, gestures, third-party wake-word or voice services. Add them one at a time, behind a flag, if you want them.

`npm test` checks the origin guard and error handling.
