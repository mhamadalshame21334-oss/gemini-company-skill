# Adaptive Grill-Me Modules & Specialist Drills (v3.0)

Load this playbook during **Wave 0** whenever the user runs `/company`, asks to be grilled, or types `!grill [agent|topic]`. Never dump all 5 deep modules at once — adapt to how clear the user's request already is.

---

## Mode Selection (Choose the Lightest Fit)

| Trigger | Mode | Token Budget |
| --- | --- | --- |
| Rich brief provided, or user says "auto-staff" / "just pick" | **Auto-Staff** | 0 grill Qs -> Scout-Once + 3-Tier Trade-Off Matrix immediately |
| Normal brief with a few open decisions (default) | **Express Grill** | Exactly **3 compact Qs** |
| High ambiguity, flagship/multi-dept launch, or "deep grill" | **Deep 5-Module Menu** | User picks 1–5 modules (run 1 module per turn) |
| `!grill <agent\|topic>` | **Specialist Deep-Grill** | 3–5 targeted Qs in that specialist's voice (0 extra spawns) |

---

## 1. Express Grill (3 Questions — Default)

**ALWAYS use the interactive clickable Q&A picker (`ask_question`) when available** — never write out the choices as prose bullets before calling it. Embed concise descriptions inside each clickable option, put the recommended choice first with `(Recommended)`, and omit manual "Other" options (the UI provides write-in automatically). Fall back to compact numbered `A/B/C` text only on chat-only platforms without an interactive picker.

1. **Goal & DoD**: Single must-have outcome that makes this "done" (e.g., runnable MVP, polished release, design system, playable loop, launch video).
2. **Scope & Non-Goals**: What to explicitly **exclude** this sprint (`is_multi_select: true` works well here).
3. **Trade-Off Bias**: **Option B: Balanced Mid (Recommended)**, **Option A: Best Usage**, or **Option C: Best Time**.

After the user picks, immediately surface the **3-Tier Trade-Off** choices via `ask_question` (see `boardroom-protocol.md`).

---

## 2. Auto-Staff Fast Path

When the user already gave concrete deliverables, constraints, and stack (or explicitly asks for "auto-staff"):
1. Run `company_scout_project` once (`<= 45` lines).
2. Infer `projectType`, `deliverables`, `scope`, `budget`, and `leadership`.
3. Present the **3-Tier Trade-Off** choices directly via `ask_question` (with Est. Usage, Est. Time, and Crew inside each clickable option — table fallback only on chat-only tools). Wait for confirmation before editing code or spawning workers.

---

## 3. Deep 5-Module Menu

When triggered, present the 5 modules via **`ask_question` with `is_multi_select: true`** (do **not** paste the whole module list in chat prose first; run 1 selected module per turn using clickable `ask_question` prompts):

### Module 1 — Vision, Audience & Scope Cut-Lines
- Who is the primary user and what single pain/joy matters most?
- What is the v1 "shippable thin slice" vs v2 backlog?
- What are 2 explicit non-goals (things we refuse to build this sprint)?
- Success signal: how will we tell in 60 seconds that it worked?

### Module 2 — Custom Roles & 4 Personality Presets
- Which departments should stay **active** vs **parked at 0 tokens** (Software HQ, UI/UX Studio, Game Dev Studio, Video Dev Studio, Security Observatory, Custom)?
- Do you want `@critic` (**Calcifer**, Red-Team Critic) active in Wave 1/3?
- Choose default **team personality preset** (can be overridden per agent):
  1. **Cozy Mentor** (`cozy-mentor`): Warm, encouraging, step-by-step explanations with gentle nudges. Best for learning or solo creative builds.
  2. **Blunt Critic** (`blunt-critic`): Zero-fluff, direct, hunts edge cases, bloat, and weak assumptions. Default for `@critic` Calcifer and strict audits.
  3. **Socratic Challenger** (`socratic-challenger`): Asks sharp probing questions before accepting a shortcut; surfaces hidden trade-offs.
  4. **Pragmatic Builder** (`pragmatic-builder`): Crisp, ship-focused, minimal prose, prefers proven defaults and concrete diffs. Default for builders.
- Any custom specialists to `!hire` (or save into a `company-dna/v3` preset)?

### Module 3 — Tech / UI / Game / Video Stack & DoD
- Confirm detected stack from Scout Context Pack (or target engine: Web/React/Node, Python, Go, Rust, Godot, Unity, Unreal, Blender, FFmpeg/DaVinci).
- **UI/UX**: Token palette, light/dark/pixel aesthetic, responsive breakpoints, accessibility target?
- **Game Dev**: Target FPS, camera/controls, core win/loss loop, placeholder vs final 3D/2D art?
- **Video Dev**: Aspect ratio, length, pacing beats, narration/SFX/music stems, export format?
- **Verification DoD**: Exact build/test/lint/smoke command that Wave 3 QA must pass.

### Module 4 — Autonomy Gates & Token/Cost Guardrails
- **Approval gates**: Ask before (a) deleting files, (b) installing packages, (c) deploying/pushing remotely, (d) adding new agents/buildings?
- **Sprint cap**: Max concurrent Wave-2 workers (default: `3` balanced, `1` lean, `6` fast) and target budget tier (`lean` / `balanced` / `full`).
- **Model routing**: Confirm Brain-vs-Hands split (leads on Pro/Neon/Carbon, bounded builders on Flash/Hydrogen/Helium).

### Module 5 — Monetization, Packaging & Launch Plan
- Distribution target: local CLI, GitHub Pages, Docker/Cloud Run, app store, Steam/itch.io, social launch video?
- Packaging artifacts: release `.zip`, `company-dna/v3` preset, docs/README, demo GIF/video?
- Optional monetization/tiering constraints (free/OSS, freemium, SaaS, one-time).

---

## 4. `!grill <agent|topic>` Specialist Deep-Grills

Run 3–5 sharp, role-specific questions **in-context (0 spawns)** while entering a sticky 1-on-1 room with that specialist — use **`ask_question`** whenever options are discrete (append `📝 [PO Maya Sync]` if answers change scope):

- **`!grill @critic` (Calcifer — Blunt Critic)**: Threat model, failure modes, rollback path, single points of failure, unnecessary complexity/dependencies.
- **`!grill @architect` (Marcus)**: Data flow, state ownership, API boundaries, migration/backwards-compat risk, disjoint file slicing.
- **`!grill @designer` (Sora)**: Primary user journey, visual hierarchy, density/HUD restraint, states (empty/loading/error), mobile/narrow width behavior.
- **`!grill @game-designer` (Haku)**: 30-second fun loop, core verb/controls, juice/feedback, tuning knobs, scope-safe MVP level.
- **`!grill @video-director` (Howl)**: Hook in first 3 seconds, audience takeaway, beat sheet timing, visual motifs, audio mood.
- **`!grill @qa-verifier` (Nora)**: Exact acceptance criteria, real test commands, edge-case matrix, visual/manual smoke checks.
- **`!grill <topic>`** (e.g., `!grill auth`, `!grill perf`, `!grill pricing`): Pick the best-matching specialist automatically and drill 3–5 focused questions on `<topic>`.
