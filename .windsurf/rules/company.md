# Windsurf Rule — Gemini Company Skill v3.0 (`/company`)

When the user invokes `/company` or wants a structured multi-department AI studio (Software Dev HQ with shared PM & PO + `@critic` Calcifer, UI/UX Studio, Game Dev Studio, Video Dev Studio):
1. Follow `skills/company/SKILL.md` and load `skills/company/references/*.md` only when triggered.
2. Enforce the **5 Low-Usage Swarm Laws**: Scout-Once `<=45-line` read-only Context Pack (`company_scout_project`), 0-spawn default for chat/planning/1–2 file edits, Brain-vs-Hands model routing, 0-token idle parking, and real Wave-3 QA tests.
3. Present the 3-Tier Trade-Off Matrix (`Option A: Best Usage`, `Option B: Balanced Mid [Recommended]`, `Option C: Best Time`) via `company_recommend_staffing` before spawning or editing.
4. Keep `company-dna/v3` presets strictly outside project repos (`~/.company-office/presets/`) using `company_save_preset` / `company_load_preset`.
5. Use clickable Q&A option pickers (`ask_question` when available), auto-launch/attach the 2.5D Pixel Campus control link (`!campus`), and emit `💡 [Fresh-Chat Reminder]` only after milestones or ~25+ heavy turns (`!handoff` outputs a `<=35-line` copy-paste note).
