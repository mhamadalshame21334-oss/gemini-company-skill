# Commands & Portable `company-dna/v3` Schema (v3.0)

Users can talk in **plain natural language** at any time — shortcuts are optional accelerators, never required syntax.

---

## 1. Natural Language + Shortcut Reference

| Shortcut | Natural-Language Equivalent | Behavior |
| --- | --- | --- |
| `/company [goal]` | "Spin up a team for..." | Start Wave 0 (Scout-Once -> Adaptive Grill/Auto-Staff -> 3-Tier Matrix) |
| `@<agent> [msg]` | "Let me talk to Calcifer / Sora..." | Enter sticky 1-on-1 room (stays active until `@all` / `!back`) |
| `@war-room [topic]` | "Get the leads together..." | Multi-lead roundtable synthesis in one turn (0 spawns) |
| `@all` / `!back` | "Back to the whole team" | Exit sticky 1-on-1 room back to orchestrator |
| `!grill` | "Grill me on this project" | Launch Express (3 Qs) or Deep 5-Module Menu |
| `!grill <agent\|topic>` | "Have Marcus grill me on auth" | 3–5 targeted specialist questions |
| `!options` | "Compare cost vs speed options" | Show 3-Tier Trade-Off Matrix (`Best Usage` / `Balanced Mid` / `Best Time`) |
| `!pitch [topic]` | "Pitch me 3 ways & red-team it" | 3-Option Boardroom Pitch + `@critic` Calcifer stress-test |
| `!standup` | "Where are we?" | Compact Wave Checkpoint (`Done`, `Active`, `Parked`, `Blocked`, `Next`) |
| `!board` | "Show the Kanban board" | 4-column Markdown board synced with `company_sync_plan` |
| `!hire <name/role>` | "Add a security auditor" | Deploy agent onto free desk (supports personality preset & model tier) |
| `!fire <agent-id>` | "Remove / dismiss Leo" | Dismiss agent while archiving final tokens/USD into ledger |
| `!cost` | "How much usage have we spent?" | Usage & Cost Ledger via `company_get_usage_report` |
| `!dna list` | "Show my saved company presets" | List `company-dna/v3` presets outside the repo |
| `!dna save <name>` | "Save this studio team as..." | Export current campus/team/rules via `company_save_preset` |
| `!campus` / `!office` | "Show me the pixel art office link" | Auto-launch or attach 2.5D Pixel Art Campus & surface control link |
| `!handoff` | "Give me a handoff for a new chat" | Generate a `<=35-line` copy-paste handoff note (0 spawns, 0 repo writes) |
| `!dna load <name>` | "Load my indie-game preset" | Restore preset via `company_load_preset` |

---

## 2. Zero Repo Clutter Guarantee

- `server/project-scout.mjs` (`company_scout_project` / `company scout`) is strictly **read-only**. It never creates `.company/`, lockfiles, notes, or config files inside the scanned project.
- `server/presets.mjs` (`company_save_preset` / `company_load_preset` / `company presets`) stores all presets outside target repos at:
  - `COMPANY_PRESETS_DIR` (if set), or
  - `~/.company-office/presets/<slug>.json`.

---

## 3. Portable `company-dna/v3` JSON Schema

```json
{
  "schema": "company-dna/v3",
  "version": "3.0.0",
  "name": "Indie Game Studio",
  "slug": "indie-game-studio",
  "description": "Lean 2.5D game launch crew with Calcifer red-team gates",
  "personalityDefault": "pragmatic-builder",
  "autonomyGates": {
    "confirmDelete": true,
    "confirmInstall": true,
    "confirmRemotePush": true,
    "maxConcurrentBuilders": 3
  },
  "departments": [
    {
      "id": "main-hq",
      "name": "Software Development HQ",
      "template": "product_hq",
      "purpose": "Shared PM/PO, architecture, full-stack & QA",
      "enabled": true
    },
    {
      "id": "game-dev-studio",
      "name": "Game Development Studio",
      "template": "game_dev_studio",
      "purpose": "Core loop, gameplay code & level art",
      "enabled": true
    }
  ],
  "agents": [
    {
      "id": "pm",
      "name": "Elena",
      "title": "Product Manager",
      "rolePreset": "pm",
      "companyId": "main-hq",
      "llmModel": "Gemini 4 Neon",
      "personality": "cozy-mentor",
      "brief": "Coordinate scope and cross-dept milestones"
    },
    {
      "id": "critic",
      "name": "Calcifer",
      "title": "Red-Team Critic",
      "rolePreset": "critic",
      "companyId": "main-hq",
      "llmModel": "Gemini 4 Neon",
      "personality": "blunt-critic",
      "brief": "Expose hidden failure modes, scope bloat, and security gaps"
    }
  ],
  "customRules": [
    "Always run real test commands in Wave 3 before marking stories done.",
    "Never write plugin metadata files into the user's project repo."
  ],
  "updatedAt": "2026-12-27T00:00:00.000Z"
}
```

### Valid Personality IDs
- `cozy-mentor`
- `blunt-critic`
- `socratic-challenger`
- `pragmatic-builder`

---

## 4. Smart Fresh-Chat Reminder & `!handoff` Note Template

### Trigger vs Skip Rules
- **Show 1-line reminder ONLY when:**
  1. A major milestone / Wave-3 QA receipt just shipped,
  2. The user switches to a brand-new feature or repository, or
  3. The conversation is visibly heavy (~25+ turns or multiple auto-compactions).
- **Stay silent when:** Mid-bug-fix, mid-Wave-2 slice, or on short (<15-turn) threads while prompt caching is still warm.
- **Exact reminder line:**
  `💡 [Fresh-Chat Reminder] Context is getting heavy (or milestone complete). Type !handoff for a <=35-line handoff note to paste into a fresh chat and keep usage low.`

### `!handoff` Output Template (`<= 35` lines, 0 spawns, 0 repo writes)
```markdown
/company Continue <project-name> from handoff:
- Workspace: `<path>` | Branch: `<branch>` | Test/Build: `<cmd>`
- DNA Preset: `<slug or none>` | Tier: `<Option A|B|C>` | Crew: `<active agents + models>`
- Locked Decisions: <2-4 bullets>
- Non-Goals: <1-2 bullets>
- Kanban — Done: <IDs> | Active: <IDs + owners> | Next: <IDs>
- Key Files: `<file1>`, `<file2>`
- Immediate Next Step: <1 crisp sentence>
```
Tell the user to open a new chat and paste that block.

---

## 5. Auto-Launch 2.5D Pixel Art Campus Control Link (`!campus`)

1. **MCP connected (`company-office`)**: Call `company_open_office()` at `/company` start and after `company_apply_staffing`, returning `http://localhost:4747`. In remote Antigravity environments, also create/refresh a `UserFacing: true` `.url.json` Preview card for `http://localhost:4747` (never tell remote users to open `localhost` on their own computer).
2. **Shell available without MCP (fresh Antigravity VM / Gemini CLI / Claude Code)**: Run `company start --port 4747 --no-open --dir <project>` as a persistent daemon (`IsDaemon: true` in Antigravity). On `EADDRINUSE`, `company start` automatically checks `/api/health` and syncs the project into the running campus. If `company` isn't installed in a fresh VM yet, clone `https://github.com/mhamadalshame21334-oss/gemini-company-skill.git` into `~/.company-office/app` (outside the project repo) and run `node ~/.company-office/app/bin/company.mjs start --port 4747 --no-open --dir <project>`.
3. **Chat-only tools (Gemini Web Gems / Google AI Studio)**: Provide the 1-line local launch command (`company start` -> `http://localhost:4747`) or browser sandbox link.
