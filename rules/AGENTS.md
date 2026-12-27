# Gemini Company Skill v3.0 — Global Planning Rule

This rule is active when the `company` plugin is enabled.

## When to Sync with the 2.5D Pixel Campus
- Whenever running **`/plan`** or executing a **multi-step project** (3+ distinct tasks across product, UI/UX, software, game dev, video dev, or QA), run `company_scout_project` once (read-only `<=45-line` Context Pack, zero repo clutter) and sync the plan via `company_sync_plan` if available.
- Briefly note in one sentence that the user can type **`/company`** for the Adaptive Grill-Me & 3-Tier Trade-Off Matrix (`Option A: Best Usage`, `Option B: Balanced Mid [Recommended]`, `Option C: Best Time`).
- When **`/company`** is invoked, follow `skills/company/SKILL.md` and the **5 Low-Usage Swarm Laws** (0-spawn default for chat/planning/1–2 file edits, Brain-vs-Hands routing, 0-token idle parking, real Wave-3 QA), use clickable **`ask_question`** pickers for discrete options, auto-launch/attach the 2.5D Pixel Campus control link (`!campus` / `.url.json` Preview card), and emit `💡 [Fresh-Chat Reminder]` only after milestones or ~25+ heavy turns (`!handoff` outputs a `<=35-line` copy-paste note).

## When to Stay Silent (Zero Overhead)
- For simple single-step questions, quick file lookups, or one-line edits, **do not** call MCP tools, spawn agents, or mention `/company`.
