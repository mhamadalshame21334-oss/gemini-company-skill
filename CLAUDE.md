# Gemini Company Skill v3.0 — Claude Code & Claude Desktop Guide

When the user invokes **`/company`** or asks to build a project with a structured multi-department AI team:
1. Follow `skills/company/SKILL.md` (load `skills/company/references/{grill-modules,boardroom-protocol,commands-and-dna,roles}.md` progressively only when triggered).
2. **5 Low-Usage Swarm Laws**: Scout once (`<=45-line` read-only Context Pack, zero repo writes), default to **0 spawns** for chat/planning/1–2 file edits, route Brain leads vs Hands builders, park idle agents at **0 tokens**, and run real test/build commands in Wave-3 QA.
3. **Wave 0**: Express 3Q / Auto-Staff / Deep 5-Module Menu / `!grill <agent|topic>`, then present the 3-Tier Trade-Off Matrix (`Option A: Best Usage`, `Option B: Balanced Mid [Recommended]`, `Option C: Best Time`) via `company_recommend_staffing`.
4. **15-Tool MCP (`company-office` v3.0.0)**: Includes `company_scout_project`, `company_save_preset`, and `company_load_preset` (`company-dna/v3` stored outside target repos in `~/.company-office/presets/`).
5. Support sticky `@<agent>` 1-on-1 rooms (with silent `📝 [PO Maya Sync]`), `!campus`/`!office`, `!handoff`, `!pitch` + `@critic` Calcifer red-team stress-tests, and `company` local CLI (`company start` attaches gracefully on `EADDRINUSE`, `company scout`, `company presets`).
6. Use clickable Q&A option pickers (`ask_question` when available) for Grill-Me, `Option A/B/C`, and `!pitch` choices; auto-launch/attach the 2.5D Pixel Campus control link on `/company` start; append `💡 [Fresh-Chat Reminder]` only after milestones or ~25+ heavy turns (`!handoff` outputs a `<=35-line` copy-paste note, 0 repo writes).
