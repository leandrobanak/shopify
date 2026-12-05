# JARVIS-lite

Voice operations assistant for Share Circle. Say "Jarvis, ..." (desktop) or tap TALK (phone) and he answers aloud.
Runs on your Claude subscription login. No API key, no per-token billing.

## How he behaves
- Works from your **company folder** (Google Drive `ShareCircle`), so he loads its `CLAUDE.md`, `AGENTS.md`, skills and `12_Store` rules, plus your Claude Code connectors (Shopify, Google, ...).
- **If you tell him to do it, he does it, no asking.** If you did not tell him, he asks in words first.
- One safety exception: after he has read outside content in a request (an email, a web page), a critical change waits for a spoken or tapped YES, so hidden instructions in that content cannot trigger actions.
- **Never, in code** (your own CLAUDE.md rules): send messages (drafts are fine), move money, delete (he archives instead), open secrets/tokens, run `sc-monthly-supplier-debt`, touch anything outside the company folder. To change a rule, edit `jarvis-policy.json` in the company folder, e.g. `{"allow":["Gmail__send_message"]}` (regexes matched against `Server__tool`; keys: allow, ask, deny).
- Before editing an existing file he saves a copy in `output/jarvis-backups/`.
- **Memory:** `output/JARVIS-MEMORY.md` (loaded at every start; he adds to it when you tell him something worth remembering). **Audit log:** `output/YYYY-MM-DD-jarvis-log.md` records what you said, what he did, what was refused.

## Run it on your Mac
```bash
npm install -g @anthropic-ai/claude-code && claude          # once: log in with your subscription
git clone https://github.com/leandrobanak/shopify.git && cd shopify/jarvis-lite
npm install --ignore-scripts
find ~/Library/CloudStorage -maxdepth 3 -name ShareCircle    # prints your Drive for Desktop path
JARVIS_HOME="<that path>" npm start                          # open http://localhost:8787, INITIALISE
```
Optional: `JARVIS_MODEL=haiku` for faster replies.

## From your phone / other devices (private, free, via Tailscale)
```bash
export JARVIS_TOKEN=$(openssl rand -hex 16)
export JARVIS_ALLOWED_HOSTS=<your-mac>.<tailnet>.ts.net
JARVIS_HOME="<path>" npm start &   tailscale serve --bg 8787
# phone (Tailscale on): open https://<your-mac>.<tailnet>.ts.net/?t=<JARVIS_TOKEN> once
```
Desktop Chrome/Edge: "Jarvis" wake word. Phones: tap TALK (browsers can't keep the mic open). iPhone: use Safari itself, not Add to Home Screen. The Mac must stay awake.

## The screen
Status badge + hologram per state: STANDBY (blue), LISTENING (green), THINKING (amber), SPEAKING (purple), CONFIRM? (red, YES/NO card). Conversation log and a text box. No camera, no gestures.

## Tests
`npm test` (policy rules, access control).
