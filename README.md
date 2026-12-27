# Gemini Company Skill v3.0

True **2.5D Orthographic Pixel-Art Studio Ghibli Multi-Department AI Campus**, **5-Pillar "Max Quality, Least Usage" Swarm Engine**, native **Google Gemini AI** integration (Gemini CLI extension, `/company` command, Web Gems / AI Studio System Prompt), local **`company` CLI**, and **15-tool MCP server** (`stdio`, Streamable HTTP `/mcp`, legacy SSE `/sse`).

> Separated cleanly on its own repository (`gemini-company-skill`) seeded from `company-swarm-plugin` tag `v2.0.0`, keeping Claude Code's separate `company-swarm-plugin` `main` branch completely untouched.

---

## Highlights in v3.0.0

### 1. True 2.5D Orthographic Pixel-Art Cutaway & Minimalist Pixel HUD
- Crisp **`THREE.NearestFilter`** (`generateMipmaps = false`) across canvas, monitor, whiteboard, companion, and GLB textures — keeping `#44352B` espresso inverted-hull outlines on all 11 Ghibli chibi rigs + cat/owl companions.
- **`THREE.OrthographicCamera`** at `[+18, +16.5, +18]` isometric cutaway angle with single-room focus (`1 Software` [default], `2 UI/UX`, `3 Game`, `4 Video`, `5 All`), low cutaway East baseboard wall, and eaves-mounted signboards so characters appear ~2.2× larger and unobstructed.
- Minimal **top-left room pill**, **top-right 4-button mini-pill** (`⚡ Cost`, `🧠 Staff`, `▶`, `☰` `Ctrl/Cmd+K` Command Menu), **collapsible bottom avatar dock** (with 2-click `🔥` quick-fire), compact **340px right inspector card**, and non-overlapping `[● Name]` pixel badges.
- 100% `./` relative URLs for GitHub Pages subpath safety.

### 2. Chat-First `/company` v3.0 Skill & 5 Low-Usage Swarm Laws
- Rewritten [`skills/company/SKILL.md`](./skills/company/SKILL.md) + progressive-disclosure playbooks in `skills/company/references/`:
  - `grill-modules.md`: Express (3 Qs), Auto-Staff, Deep 5-Module Menu, 4 Personalities (*Cozy Mentor*, *Blunt Critic*, *Socratic Challenger*, *Pragmatic Builder*), and `!grill <agent|topic>`.
  - `boardroom-protocol.md`: Smart-Trigger **3-Tier Trade-Off Matrix** (`Option A: Best Usage`, `Option B: Balanced Mid [Recommended]`, `Option C: Best Time`), `!pitch` + **`@critic` Calcifer** red-team audit, Sticky `@<agent>` 1-on-1 Rooms with silent `📝 [PO Maya Sync]`, and `!standup`/`!board`.
  - `commands-and-dna.md`: Natural language + power shortcuts (`!campus`, `!handoff`, etc.), `<=35-line` fresh-chat handoff template, and portable `company-dna/v3` schema.
  - `roles.md`: Full 4-department roster + `@critic` Calcifer + 4 personalities.
- **Interactive Q&A Option Pickers**: Uses clickable `ask_question` boxes (instead of written-out lists) for Grill-Me questions, 3-Tier Trade-Off choices, `!pitch` picks, and menus whenever supported.
- **Auto-Launch 2.5D Pixel Campus (`!campus` / `!office`)**: `/company` auto-launches or attaches (`EADDRINUSE`-safe) to the live 2.5D Pixel Art Campus and returns the control link (or Preview card in remote Antigravity).
- **Smart Fresh-Chat Reminder & `!handoff`**: Quiet `💡 [Fresh-Chat Reminder]` after milestones or ~25+ heavy turns (never mid-task) plus a `<=35-line` copy-paste Handoff Note (0 repo writes).
- **5 Low-Usage Swarm Laws**: (1) Scout-Once `<=45-line` Context Pack, (2) 0-spawn in-context default for chat/planning/1–2 file edits, (3) Brain-vs-Hands tiered model routing, (4) Hard sprint caps & 0-token idle parking, (5) Independent Wave-3 QA gate running real test/build commands.

### 3. Local `company` CLI, Gemini AI Integration & 15-Tool MCP
- Zero-dependency read-only `server/project-scout.mjs` (0 files written to target repo).
- Portable `company-dna/v3` presets in `server/presets.mjs` stored strictly outside project repos (`~/.company-office/presets/` or `COMPANY_PRESETS_DIR`).
- Executable `bin/company.mjs` CLI (`company start`, `company scout`, `company presets`).
- Native Google Gemini AI files: `gemini-extension.json`, `GEMINI.md`, `platforms/gemini-company.toml`, `platforms/gemini-gem.md`.
- **15 MCP Tools** (`company_scout_project`, `company_save_preset`, `company_load_preset` added).

---

## Quick Install

```bash
git clone https://github.com/mhamadalshame21334-oss/gemini-company-skill.git
cd gemini-company-skill
./install.sh --platform gemini      # or antigravity | claude | cursor | windsurf | codex | all
```

Windows PowerShell:
```powershell
.\install.ps1 -Platform gemini      # or antigravity | claude | cursor | windsurf | codex | all
```

Run from **any** local project folder (zero repo clutter):
```bash
company scout            # Read-only <=45-line Context Pack
company start            # Launch 2.5D Pixel Campus linked to this folder
company presets list     # Manage portable company-dna/v3 presets
```

## Verify Locally
```bash
node --test tests/plugin.test.mjs
python3 scripts/ubuntu_character_pipeline/verify_glb_assets.py
npm run package
```
