#!/usr/bin/env node
// Local Project CLI for Gemini Company Skill v3.0
// Usage:
//   company [start] [--port 4747] [--dir <path>] [--no-open]
//   company scout [dir] [--json]
//   company presets [list|show <name>|save <name> [--file <path>]|load <name>|delete <name>] [--json]

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startOfficeServer } from '../server/office-server.mjs';
import { deletePreset, getPresetsDir, listPresets, loadPreset, savePreset } from '../server/presets.mjs';
import { scoutProject } from '../server/project-scout.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PKG_VERSION = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'package.json'), 'utf8')).version || '3.0.0';

function parseArgs(argv) {
  const flags = {};
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json' || a === '--no-open' || a === '--help' || a === '-h' || a === '--version' || a === '-v') {
      flags[a.replace(/^-+/, '')] = true;
    } else if (a.startsWith('--') && a.includes('=')) {
      const [k, ...v] = a.slice(2).split('=');
      flags[k] = v.join('=');
    } else if (a === '--port' || a === '--dir' || a === '--file' || a === '--presets-dir') {
      flags[a.slice(2)] = argv[++i];
    } else {
      pos.push(a);
    }
  }
  return { pos, flags };
}

function tryOpenBrowser(url) {
  try {
    const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
    const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
    const p = spawn(cmd, args, { detached: true, stdio: 'ignore' });
    p.on('error', () => {});
    p.unref();
  } catch {}
}

function printHelp() {
  console.log(`company v${PKG_VERSION} — Gemini Company Skill 2.5D Pixel Campus CLI

Usage:
  company [start] [--port <n>] [--dir <path>] [--no-open]   Scout & launch 2.5D campus for any local project
  company scout [dir] [--json]                              Read-only <=45-line Context Pack (zero repo writes)
  company presets [list|show|save|load|delete] [--json]     Manage portable company-dna/v3 presets
  company --version                                         Show version
  company --help                                            Show this help`);
}

async function main() {
  const { pos, flags } = parseArgs(process.argv.slice(2));
  if (flags.help || flags.h) return printHelp();
  if (flags.version || flags.v) { console.log(PKG_VERSION); return; }

  const cmd = pos[0] || 'start';
  const presetsDir = flags['presets-dir'];

  if (cmd === 'scout') {
    const dir = pos[1] || flags.dir || process.cwd();
    const result = scoutProject(dir);
    if (flags.json) console.log(JSON.stringify(result, null, 2));
    else console.log(result.contextPack);
    return;
  }

  if (cmd === 'presets') {
    const sub = pos[1] || 'list';
    if (sub === 'list') {
      const items = listPresets(presetsDir);
      if (flags.json) console.log(JSON.stringify({ dir: getPresetsDir(presetsDir), presets: items }, null, 2));
      else if (!items.length) console.log(`No presets saved yet in ${getPresetsDir(presetsDir)}`);
      else items.forEach((p) => console.log(`${p.slug}\t${p.name} (${p.agentCount} agents, ${p.departmentCount} depts) — ${p.personalityDefault}`));
      return;
    }
    const name = pos[2];
    if (!name) throw new Error(`Missing preset name for 'company presets ${sub}'`);
    if (sub === 'show' || sub === 'load') {
      const res = loadPreset(name, presetsDir);
      if (flags.json) console.log(JSON.stringify(res, null, 2));
      else console.log(JSON.stringify(res.preset, null, 2));
      return;
    }
    if (sub === 'save') {
      const filePath = flags.file ? path.resolve(flags.file) : null;
      const data = filePath ? JSON.parse(fs.readFileSync(filePath, 'utf8')) : { name };
      const res = savePreset(name, data, presetsDir);
      console.log(flags.json ? JSON.stringify(res, null, 2) : `Saved company-dna/v3 preset '${res.slug}' -> ${res.path}`);
      return;
    }
    if (sub === 'delete') {
      const res = deletePreset(name, presetsDir);
      console.log(flags.json ? JSON.stringify(res, null, 2) : `Preset '${res.slug}' removed: ${res.removed}`);
      return;
    }
    throw new Error(`Unknown presets subcommand: ${sub}`);
  }

  if (cmd === 'start') {
    const targetDir = path.resolve(flags.dir || process.cwd());
    const port = Number(flags.port || process.env.COMPANY_OFFICE_PORT) || 4747;
    const scout = scoutProject(targetDir);
    let url = `http://localhost:${port}`;
    try {
      const started = await startOfficeServer({ port, workspaceDir: targetDir, presetsDir });
      url = started.url;
      started.store.syncPlan({ name: scout.name, workspacePath: targetDir, live: false });
      console.log(`[company v${PKG_VERSION}] 2.5D Pixel Campus running at ${url}`);
      console.log(`[company] Linked project: ${scout.name} (${scout.stack.join(', ') || 'Generic'}) — 0 files written to repo.`);
      console.log(`[company] Presets folder: ${getPresetsDir(presetsDir)}`);
    } catch (err) {
      if (err?.code !== 'EADDRINUSE') throw err;
      const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`).catch(() => null);
      const health = healthRes?.ok ? await healthRes.json().catch(() => null) : null;
      if (!health?.ok) throw err;
      await fetch(`http://127.0.0.1:${port}/api/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: scout.name, workspacePath: targetDir, live: false }),
      }).catch(() => {});
      console.log(`[company v${PKG_VERSION}] 2.5D Pixel Campus already running at ${url} — synced project '${scout.name}'.`);
    }
    if (!flags['no-open'] && process.stdout.isTTY) tryOpenBrowser(url);
    return;
  }

  throw new Error(`Unknown command '${cmd}'. Run 'company --help'.`);
}

main().catch((err) => {
  console.error(`[company] Error: ${err?.message || err}`);
  process.exit(1);
});
