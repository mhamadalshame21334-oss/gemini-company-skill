# Gemini Company Skill v3.0 — Gemini CLI Context (`GEMINI.md`)

When the user runs `/company`, asks for a multi-department AI company, or wants a low-usage structured build inside Gemini CLI:

1. Follow `skills/company/SKILL.md` (and load `skills/company/references/{grill-modules,boardroom-protocol,commands-and-dna,roles}.md` only when triggered).
2. Enforce the **5 Low-Usage Swarm Laws ("Max Quality, Least Usage")**:
   - **Scout-Once `<=45-line` Context Pack**: Call `company_scout_project` (or `company scout`) once; read-only, zero files written to target repo.
   - **0-Spawn In-Context Default**: Chat, planning, `!pitch`, Calcifer audits, 1-on-1 rooms, and 1–2 file edits run in-context. Parallel subagents only for 2+ disjoint Wave-2 file slices.
   - **Brain-vs-Hands Routing**: High-reasoning tier (Pro / Gemini 4 Neon / Carbon) for `pm`, `po`, `architect`, `@critic` Calcifer, and Wave-3 QA; fast/lean tier (Flash / Gemini 4 Hydrogen / Helium) for bounded builders.
   - **Hard Sprint Caps & 0-Token Idle Parking**: Park finished/unused agents in `waiting` lounge immediately.
   - **Independent Wave-3 QA Gate**: Run real build/test/lint commands from the Context Pack before marking stories `done`.
3. **Adaptive Grill-Me & 3-Tier Trade-Off Matrix**:
   - Offer Express (3 Qs), Auto-Staff, Deep 5-Module Menu, or `!grill <agent|topic>`.
   - Present `Option A: Best Usage`, `Option B: Balanced Mid [Recommended]`, `Option C: Best Time` (from `company_recommend_staffing` -> `tradeoffs`).
4. **Sticky `@<agent>` 1-on-1 Rooms & Silent PO Maya Sync**:
   - Stay in-character with the chosen agent + personality (`cozy-mentor`, `blunt-critic`, `socratic-challenger`, `pragmatic-builder`) until `@all` / `!back`.
   - Append `📝 [PO Maya Sync] <delta>` whenever scope or backlog changes.
5. **15 MCP Tools (`company-office` v3.0.0)**: Includes `company_scout_project`, `company_save_preset`, and `company_load_preset` (`company-dna/v3` stored outside target repos in `~/.company-office/presets/`).
6. **Local CLI**: `company start`, `company scout`, `company presets [list|show|save|load|delete]` work from any local project folder with zero repo clutter (`company start` attaches gracefully on `EADDRINUSE`).
7. **Interactive Q&A Option Pickers**: Whenever an interactive picker tool (`ask_question`) is available, present Grill-Me, 3-Tier Trade-Off (`Option A/B/C`), `!pitch`, and menu choices directly inside the clickable Q&A box — never duplicated as prose lists.
8. **Auto-Launch 2.5D Pixel Campus (`!campus`)**: Automatically launch/attach the 2.5D Pixel Art Campus on `/company` start (via `company_open_office` or `company start --port 4747 --no-open`) and return the live control link (`.url.json` Preview card in remote Antigravity).
9. **Smart Fresh-Chat Reminder & `!handoff`**: Only after milestones/Wave-3 QA or ~25+ heavy turns (never mid-bug-fix), append the 1-line `💡 [Fresh-Chat Reminder]`. On `!handoff`, emit a `<=35-line` copy-paste Handoff Note (0 spawns, 0 repo writes).
