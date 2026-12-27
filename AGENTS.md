# AGENTS.md — Universal Multi-Platform Company Orchestrator (v3.0)

This repository implements **Gemini Company Skill v3.0 (`company`)**, compatible with **Google Gemini CLI / AI Studio Gems**, **Antigravity**, **Claude Code / Desktop**, **Cursor**, **Windsurf**, and **OpenAI Codex / ChatGPT**.

## How to Run `/company` v3.0 on Any AI Platform
1. Read `skills/company/SKILL.md` (load `skills/company/references/{grill-modules,boardroom-protocol,commands-and-dna,roles}.md` only when triggered).
2. Enforce the **5 Low-Usage Swarm Laws**:
   - **Scout-Once `<=45-line` Context Pack** via `company_scout_project` (or `company scout` CLI) — read-only, zero files written to target repo.
   - **0-Spawn In-Context Default** for chat, planning, `!pitch`, Calcifer critiques, and 1–2 file edits. Parallel subagents only for 2+ disjoint Wave-2 file slices.
   - **Brain-vs-Hands Routing**: Pro/Neon/Carbon for `pm`, `po`, `architect`, `@critic` Calcifer, QA; Flash/Hydrogen/Helium for bounded builders.
   - **Hard Sprint Caps & 0-Token Idle Parking** (`waiting` lounge).
   - **Independent Wave-3 QA Gate** executing real test/build commands.
3. **4 Default Departments + `@critic` Calcifer**:
   - Software Development HQ (Plot 0): shared `pm` (Elena), shared `po` (Maya), `architect` (Marcus), `frontend-dev` (Leo), `backend-dev` (Devon), `qa-verifier` (Nora), plus on-demand `@critic` (Calcifer).
   - UI/UX Design Studio (Plot 1): `designer` (Sora), `kiki`, `chihiro`.
   - Game Development Studio (Plot 2): `game-designer` (Haku), `gameplay-dev` (Pazu), `game-artist` (Mei).
   - Video Development Studio (Plot 3): `video-director` (Howl), `vfx-editor` (Sophie), `sound-producer` (Fio).
4. **15 MCP Tools (`company-office` v3.0.0)**: Includes `company_scout_project`, `company_save_preset`, and `company_load_preset` (`company-dna/v3` stored outside repos in `~/.company-office/presets/`).
5. Support sticky `@<agent>` 1-on-1 rooms (with silent `📝 [PO Maya Sync]`), `!campus`/`!office`, `!handoff`, `!pitch`, `!grill`, `!options`, `!standup`, `!board`, `!hire`, `!fire`, `!cost`, and `!dna`.
6. **Clickable Q&A + Auto-Launch + Fresh-Chat Hygiene**: Use `ask_question` for discrete choices (never duplicated prose lists), auto-launch/attach the 2.5D Pixel Campus control link on `/company` start (`.url.json` Preview card in remote Antigravity), and emit `💡 [Fresh-Chat Reminder]` only after milestones or ~25+ heavy turns (`!handoff` outputs a `<=35-line` copy-paste note, 0 repo writes).
