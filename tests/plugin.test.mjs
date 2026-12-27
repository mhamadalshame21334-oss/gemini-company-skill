import assert from 'node:assert/strict';
import { execFile, execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { buildTradeoffOptions } from '../public/js/staffing-advisor.js';

const execFileAsync = promisify(execFile);
import { startOfficeServer } from '../server/office-server.mjs';
import { deletePreset, listPresets, loadPreset, savePreset } from '../server/presets.mjs';
import { scoutProject } from '../server/project-scout.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function mkTempDir(prefix) { return fs.mkdtempSync(path.join(os.tmpdir(), prefix)); }

test('v3.0 manifests, Gemini files, SKILL.md playbooks, subpath safety, and zip packs are valid', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.version, '3.0.0');
  assert.equal(pkg.bin.company, './bin/company.mjs');

  const pluginJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugin.json'), 'utf8'));
  assert.equal(pluginJson.name, 'company');
  assert.equal(pluginJson.version, '3.0.0');
  assert.ok(pluginJson.skills.includes('./skills') && pluginJson.rules.includes('./rules'));

  const claudePlugin = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin/plugin.json'), 'utf8'));
  assert.equal(claudePlugin.version, '3.0.0');

  const geminiExt = JSON.parse(fs.readFileSync(path.join(ROOT, 'gemini-extension.json'), 'utf8'));
  assert.equal(geminiExt.name, 'company');
  assert.equal(geminiExt.version, '3.0.0');
  assert.equal(geminiExt.contextFileName, 'GEMINI.md');
  assert.ok(geminiExt.mcpServers['company-office']);

  for (const rel of [
    '.mcp.json', 'GEMINI.md', 'CLAUDE.md', 'AGENTS.md',
    '.cursor/rules/company.mdc', '.windsurf/rules/company.md',
    'platforms/gemini-company.toml', 'platforms/gemini-gem.md', 'platforms/remote-mcp-guide.md',
    'bin/company.mjs', 'server/project-scout.mjs', 'server/presets.mjs',
    'skills/company/references/grill-modules.md',
    'skills/company/references/boardroom-protocol.md',
    'skills/company/references/commands-and-dna.md',
    'skills/company/references/roles.md',
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing required v3.0 file: ${rel}`);
  }

  const skillMd = fs.readFileSync(path.join(ROOT, 'skills', 'company', 'SKILL.md'), 'utf8');
  const skillLines = skillMd.trim().split('\n').length;
  assert.ok(skillLines >= 140 && skillLines <= 270, `Expected concise SKILL.md (~230 lines), got ${skillLines}`);
  assert.match(skillMd, /^---\s*\nname:\s*company\b/);
  for (const tool of [
    'company_hire_agent', 'company_create_building', 'company_get_usage_report',
    'company_recommend_staffing', 'company_apply_staffing',
    'company_scout_project', 'company_save_preset', 'company_load_preset',
  ]) {
    assert.ok(skillMd.includes(tool), `SKILL.md missing ${tool}`);
  }

  const rolesMd = fs.readFileSync(path.join(ROOT, 'skills/company/references/roles.md'), 'utf8');
  assert.ok(rolesMd.includes('Calcifer') && rolesMd.includes('cozy-mentor') && rolesMd.includes('blunt-critic'));

  for (const token of ['!handoff', 'Fresh-Chat Reminder', '!campus', 'ask_question']) {
    assert.ok(skillMd.includes(token), `SKILL.md missing ${token}`);
  }
  const commandsMd = fs.readFileSync(path.join(ROOT, 'skills/company/references/commands-and-dna.md'), 'utf8');
  for (const token of ['!handoff', 'Fresh-Chat Reminder', '!campus', 'EADDRINUSE']) {
    assert.ok(commandsMd.includes(token), `commands-and-dna.md missing ${token}`);
  }
  const grillMd = fs.readFileSync(path.join(ROOT, 'skills/company/references/grill-modules.md'), 'utf8');
  assert.ok(grillMd.includes('ask_question'), 'grill-modules.md must mandate ask_question');
  const boardMd = fs.readFileSync(path.join(ROOT, 'skills/company/references/boardroom-protocol.md'), 'utf8');
  assert.ok(boardMd.includes('ask_question'), 'boardroom-protocol.md must mandate ask_question');

  // Subpath safety in public/index.html & public/js/*.js (no bare root-relative /assets/ or /api/ fetches)
  const indexHtml = fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8');
  assert.doesNotMatch(indexHtml, /(?:src|href)=["']\/(?!\/)/, 'public/index.html must use ./ relative URLs');
  assert.ok(indexHtml.includes('Orthographic') || indexHtml.includes('2.5D'));
  assert.ok(indexHtml.includes('cmd-menu-modal') && indexHtml.includes('avatar-dock'));

  const appJs = fs.readFileSync(path.join(ROOT, 'public/js/app.js'), 'utf8');
  assert.ok(appJs.includes('OrthographicCamera'));
  assert.doesNotMatch(appJs, /fetch\(["']\/(?!\/)/, 'app.js fetch URLs must be ./ relative');

  const texJs = fs.readFileSync(path.join(ROOT, 'public/js/pixel-textures.js'), 'utf8');
  assert.ok(texJs.includes('THREE.NearestFilter') && texJs.includes('generateMipmaps = false'));
  assert.doesNotMatch(texJs, /THREE\.LinearFilter|LinearMipmapLinearFilter/);

  const charJs = fs.readFileSync(path.join(ROOT, 'public/js/character-manager.js'), 'utf8');
  assert.ok(charJs.includes('THREE.NearestFilter') && charJs.includes('0x44352b'));

  const sceneJs = fs.readFileSync(path.join(ROOT, 'public/js/scene-builder.js'), 'utf8');
  assert.ok(sceneJs.includes('ISO_OFFSET = [18, 16.5, 18]'));

  for (const zipPath of [
    path.join(ROOT, 'dist/company-swarm-plugin-v3.0.0.zip'),
    path.join(ROOT, 'dist/company-skill-pack-v3.0.0.zip'),
    path.join(ROOT, 'public/downloads/company-skill-pack-v3.0.0.zip'),
  ]) {
    assert.ok(fs.existsSync(zipPath), `Missing zip: ${zipPath}`);
    execFileSync('python3', ['-m', 'zipfile', '-t', zipPath]);
  }
});

test('all 11 Studio Ghibli Blender GLB rigs, 7 clips, UV textures, portraits & logo pass validation', () => {
  const out = execFileSync('python3', [path.join(ROOT, 'scripts/ubuntu_character_pipeline/verify_glb_assets.py')], { encoding: 'utf8' });
  assert.match(out, /ALL 11 GLB rigs.*7 animation clips each.*PASSED!/);
});

test('project-scout is strictly read-only, detects stack/commands, and caps Context Pack <=45 lines', () => {
  const fakeRepo = mkTempDir('company-scout-');
  try {
    fs.writeFileSync(path.join(fakeRepo, 'package.json'), JSON.stringify({
      name: 'demo-api',
      dependencies: { express: '^4.0.0', three: '^0.160.0' },
      scripts: { test: 'node --test', build: 'echo build' },
    }), 'utf8');
    fs.writeFileSync(path.join(fakeRepo, 'index.js'), 'console.log("hi");\n', 'utf8');
    const beforeFiles = fs.readdirSync(fakeRepo).sort();

    const res = scoutProject(fakeRepo);
    assert.equal(res.ok, true);
    assert.equal(res.name, 'demo-api');
    assert.ok(res.stack.includes('Node.js'));
    assert.ok(res.frameworks.includes('Express') && res.frameworks.includes('Three.js'));
    assert.equal(res.commands.test, 'npm test');
    assert.equal(res.commands.build, 'npm run build');
    assert.ok(res.contextPackLines <= 45, `contextPack exceeded 45 lines: ${res.contextPackLines}`);
    assert.deepEqual(fs.readdirSync(fakeRepo).sort(), beforeFiles, 'project-scout must write 0 files to target repo');
  } finally { fs.rmSync(fakeRepo, { recursive: true, force: true }); }
});

test('presets.mjs saves/lists/loads/deletes company-dna/v3 presets outside target repos', () => {
  const presetsDir = mkTempDir('company-presets-');
  try {
    const saved = savePreset('Indie Launch Crew', {
      description: 'Lean 2.5D game launch crew',
      personalityDefault: 'blunt-critic',
      departments: [{ id: 'main-hq', name: 'Software HQ', template: 'product_hq', enabled: true }],
      agents: [{ id: 'critic', name: 'Calcifer', title: 'Red-Team Critic', rolePreset: 'critic', companyId: 'main-hq', personality: 'blunt-critic' }],
    }, presetsDir);
    assert.equal(saved.ok, true);
    assert.equal(saved.preset.schema, 'company-dna/v3');
    assert.equal(saved.preset.version, '3.0.0');

    const listed = listPresets(presetsDir);
    assert.equal(listed.length, 1);
    assert.equal(listed[0].slug, 'indie-launch-crew');

    const loaded = loadPreset('indie-launch-crew', presetsDir);
    assert.equal(loaded.preset.agents[0].name, 'Calcifer');

    const del = deletePreset('indie-launch-crew', presetsDir);
    assert.equal(del.removed, true);
    assert.equal(listPresets(presetsDir).length, 0);
  } finally { fs.rmSync(presetsDir, { recursive: true, force: true }); }
});

test('bin/company.mjs CLI supports --version, scout --json, and presets list', () => {
  const presetsDir = mkTempDir('company-cli-presets-');
  try {
    const ver = execFileSync(process.execPath, [path.join(ROOT, 'bin/company.mjs'), '--version'], { encoding: 'utf8' }).trim();
    assert.equal(ver, '3.0.0');

    const scoutOut = execFileSync(process.execPath, [path.join(ROOT, 'bin/company.mjs'), 'scout', ROOT, '--json'], { encoding: 'utf8' });
    const scoutJson = JSON.parse(scoutOut);
    assert.equal(scoutJson.ok, true);
    assert.ok(scoutJson.contextPackLines <= 45);

    const listOut = execFileSync(process.execPath, [path.join(ROOT, 'bin/company.mjs'), 'presets', 'list', '--json'], {
      encoding: 'utf8',
      env: { ...process.env, COMPANY_PRESETS_DIR: presetsDir },
    });
    const listJson = JSON.parse(listOut);
    assert.deepEqual(listJson.presets, []);
  } finally { fs.rmSync(presetsDir, { recursive: true, force: true }); }
});

test('buildTradeoffOptions returns Option A Best Usage, Option B Balanced Mid [Recommended], Option C Best Time', () => {
  const opts = buildTradeoffOptions({ goal: 'Build a SaaS dashboard', projectType: 'software' });
  assert.equal(opts.length, 3);
  assert.match(opts[0].label, /Option A.*Best Usage/);
  assert.match(opts[1].label, /Option B.*Balanced Mid.*Recommended/);
  assert.equal(opts[1].recommended, true);
  assert.match(opts[2].label, /Option C.*Best Time/);
  assert.ok(opts[0].estUsageTokens <= opts[1].estUsageTokens);
  assert.ok(opts[1].estUsageTokens <= opts[2].estUsageTokens);
});

test('company start attaches gracefully on EADDRINUSE and desk chat handles !handoff & !campus', async () => {
  const dataDir = mkTempDir('company-attach-');
  const fakeRepo = mkTempDir('company-linked-');
  fs.writeFileSync(path.join(fakeRepo, 'package.json'), JSON.stringify({ name: 'linked-ui-kit' }), 'utf8');
  const srv = await startOfficeServer({ port: 0, dataDir });
  try {
    const { stdout: out } = await execFileAsync(process.execPath, [
      path.join(ROOT, 'bin/company.mjs'), 'start', '--port', String(srv.port), '--dir', fakeRepo, '--no-open',
    ], { encoding: 'utf8' });
    assert.match(out, /already running/i);
    assert.match(out, /linked-ui-kit/);

    const snap = await (await fetch(`${srv.url}/api/state`)).json();
    assert.equal(snap.project.name, 'linked-ui-kit');

    const handoffRes = await (await fetch(`${srv.url}/api/agents/pm/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '!handoff' }),
    })).json();
    assert.equal(handoffRes.ok, true);
    assert.match(handoffRes.agentMessage.text, /\/company Continue linked-ui-kit from handoff:/);

    const campusRes = await (await fetch(`${srv.url}/api/agents/pm/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '!campus' }),
    })).json();
    assert.equal(campusRes.ok, true);
    assert.match(campusRes.agentMessage.text, /2\.5D Pixel Art Campus controls/);
  } finally {
    await srv.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
    fs.rmSync(fakeRepo, { recursive: true, force: true });
  }
});

test('hook-ingest.mjs strictly prints {} protojson stdout and updates live state', async () => {
  const dataDir = mkTempDir('company-hook-');
  const srv = await startOfficeServer({ port: 0, dataDir });
  try {
    const stdout = execFileSync(process.execPath, [path.join(ROOT, 'scripts/hook-ingest.mjs')], {
      input: JSON.stringify({
        hookEventName: 'PreToolUse',
        toolName: 'replace_file_content',
        cwd: '/tmp/my-app',
        toolInput: { TargetFile: '/tmp/my-app/public/js/scene.js', Description: 'Ghibli clouds', TargetContent: 'a', ReplacementContent: 'b' },
      }),
      encoding: 'utf8',
      env: { ...process.env, COMPANY_OFFICE_URL: srv.url, PLUGIN_DATA: dataDir },
    });
    assert.equal(stdout.trim(), '{}');
    const snap = await (await fetch(`${srv.url}/api/state`)).json();
    assert.equal(snap.mode, 'live');
    assert.equal(snap.agents['frontend-dev'].screenType, 'diff');
  } finally { await srv.close(); fs.rmSync(dataDir, { recursive: true, force: true }); }
});

test('6-plot / 4-default-dept campus (15 agents), Hire @critic Calcifer, Move, Fire, Bulk-Fire, Close Dept & Add 5th/6th Bldg work cleanly', async () => {
  const dataDir = mkTempDir('company-campus-v3-');
  const srv = await startOfficeServer({ port: 0, dataDir });
  try {
    const init = await (await fetch(`${srv.url}/api/state`)).json();
    assert.equal(init.buildingSlots.length, 6);
    assert.equal(Object.keys(init.companies).length, 4);
    assert.equal(Object.keys(init.agents).length, 15);
    assert.ok(init.rolePresets.critic);

    // Add 5th & 6th buildings
    const b5 = await (await fetch(`${srv.url}/api/companies`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Aegis Security', template: 'security_firm', spawnStarterTeam: true }),
    })).json();
    assert.equal(b5.company.plotIndex, 4);

    const b6 = await (await fetch(`${srv.url}/api/companies`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Launch Cottage', template: 'marketing_studio', spawnStarterTeam: false }),
    })).json();
    assert.equal(b6.company.plotIndex, 5);

    // Hire @critic Calcifer with blunt-critic personality and move between studios
    const hRes = await (await fetch(`${srv.url}/api/agents/hire`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Calcifer', title: 'Red-Team Critic', rolePreset: 'critic', personality: 'blunt-critic', companyId: 'ui-ux-studio', llmModel: 'Gemini 4 Neon' }),
    })).json();
    assert.equal(hRes.ok, true);
    assert.equal(hRes.agent.personality, 'blunt-critic');

    const mvRes = await (await fetch(`${srv.url}/api/agents/${hRes.agent.id}/move`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ companyId: 'video-dev-studio' }),
    })).json();
    assert.equal(mvRes.agent.companyId, 'video-dev-studio');

    const chatRes = await (await fetch(`${srv.url}/api/agents/${hRes.agent.id}/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '!pitch' }),
    })).json();
    assert.match(chatRes.agentMessage.text, /Calcifer/);

    const bfRes = await (await fetch(`${srv.url}/api/agents/bulk-fire`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agentIds: [hRes.agent.id], reason: 'Bulk QA test' }),
    })).json();
    assert.equal(bfRes.firedCount, 1);

    const usage = await (await fetch(`${srv.url}/api/usage`)).json();
    assert.ok(usage.agents.some((a) => a.id === hRes.agent.id && a.archived === true));

    const d5 = await (await fetch(`${srv.url}/api/companies/${b5.company.id}`, { method: 'DELETE' })).json();
    assert.equal(d5.removed, true);
    const d6 = await (await fetch(`${srv.url}/api/companies/${b6.company.id}`, { method: 'DELETE' })).json();
    assert.equal(d6.removed, true);
  } finally { await srv.close(); fs.rmSync(dataDir, { recursive: true, force: true }); }
});

test('Smart Staffer recommend (with 3-tier tradeoffs) + apply endpoints tune campus live', async () => {
  const dataDir = mkTempDir('company-staffer-');
  const srv = await startOfficeServer({ port: 0, dataDir });
  try {
    const sw = await (await fetch(`${srv.url}/api/staffing/recommend`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ goal: 'Build a SaaS dashboard API', projectType: 'software', scope: 'mvp', budget: 'lean', leadership: 'shared_hq' }),
    })).json();
    assert.equal(sw.ok, true);
    assert.equal(sw.tradeoffs.length, 3);
    assert.ok(sw.recommendation.departments.find((d) => d.id === 'game-dev-studio').enabled === false);

    const ap = await (await fetch(`${srv.url}/api/staffing/apply`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sw.recommendation),
    })).json();
    assert.equal(ap.applied, true);
    assert.ok(ap.fired.length > 0);
    const after = await (await fetch(`${srv.url}/api/state`)).json();
    assert.ok(!after.companies['game-dev-studio']);
  } finally { await srv.close(); fs.rmSync(dataDir, { recursive: true, force: true }); }
});

test('MCP stdio exposes all 15 tools (v3.0.0); Remote HTTP /mcp & /sse enforce optional Bearer token auth', async () => {
  const dataDir = mkTempDir('company-mcp-v3-');
  const presetsDir = mkTempDir('company-mcp-presets-');
  const openSrv = await startOfficeServer({ port: 0, dataDir, workspaceDir: ROOT, presetsDir, mcpToken: '' });
  const authSrv = await startOfficeServer({ port: 0, dataDir: mkTempDir('company-mcp-auth-'), mcpToken: 'secret-123' });

  const mcpProc = spawn(process.execPath, [path.join(ROOT, 'mcp/company-mcp.mjs')], {
    env: { ...process.env, COMPANY_OFFICE_URL: openSrv.url, COMPANY_MCP_NO_AUTOSPAWN: '1' },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const rl = readline.createInterface({ input: mcpProc.stdout });
  const waiters = new Map();
  rl.on('line', (line) => { const m = JSON.parse(line); if (m.id !== undefined && waiters.has(m.id)) { waiters.get(m.id)(m); waiters.delete(m.id); } });
  const callStdio = (id, method, params) => new Promise((r) => { waiters.set(id, r); mcpProc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`); });

  try {
    const initResp = await callStdio(1, 'initialize', { protocolVersion: '2024-11-05', capabilities: {} });
    assert.equal(initResp.result.serverInfo.version, '3.0.0');
    const list = await callStdio(2, 'tools/list', {});
    const names = list.result.tools.map((t) => t.name);
    assert.equal(names.length, 15);
    for (const req of [
      'company_recommend_staffing', 'company_apply_staffing', 'company_hire_agent',
      'company_fire_agent', 'company_create_building', 'company_get_usage_report',
      'company_scout_project', 'company_save_preset', 'company_load_preset',
    ]) {
      assert.ok(names.includes(req), `Missing MCP tool ${req}`);
    }

    // Call new v3 tools end-to-end over stdio
    const scoutCall = await callStdio(3, 'tools/call', { name: 'company_scout_project', arguments: { dir: ROOT } });
    const scoutPayload = JSON.parse(scoutCall.result.content[0].text);
    assert.equal(scoutPayload.ok, true);
    assert.ok(scoutPayload.contextPackLines <= 45);

    const saveCall = await callStdio(4, 'tools/call', { name: 'company_save_preset', arguments: { name: 'MCP Test Studio' } });
    const savePayload = JSON.parse(saveCall.result.content[0].text);
    assert.equal(savePayload.preset.schema, 'company-dna/v3');

    const loadCall = await callStdio(5, 'tools/call', { name: 'company_load_preset', arguments: { name: 'mcp-test-studio' } });
    const loadPayload = JSON.parse(loadCall.result.content[0].text);
    assert.equal(loadPayload.preset.name, 'MCP Test Studio');

    // Open HTTP /mcp
    const info = await (await fetch(`${openSrv.url}/mcp`)).json();
    assert.equal(info.version, '3.0.0');
    assert.equal(info.tools, 15);
    assert.equal(info.authRequired, false);
    const httpList = await (await fetch(`${openSrv.url}/mcp`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 10, method: 'tools/list', params: {} }),
    })).json();
    assert.equal(httpList.result.tools.length, 15);

    // Legacy SSE /sse endpoint handshake
    const sseAbort = new AbortController();
    const sseRes = await fetch(`${openSrv.url}/sse`, { signal: sseAbort.signal });
    assert.equal(sseRes.status, 200);
    const reader = sseRes.body.getReader();
    const firstChunk = new TextDecoder().decode((await reader.read()).value);
    assert.match(firstChunk, /event: endpoint/);
    sseAbort.abort();

    // Bearer token protected /mcp
    const denied = await fetch(`${authSrv.url}/mcp`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    });
    assert.equal(denied.status, 401);
    const allowed = await fetch(`${authSrv.url}/mcp`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer secret-123' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    });
    assert.equal(allowed.status, 200);
    assert.equal((await allowed.json()).result.tools.length, 15);
  } finally {
    mcpProc.kill();
    await openSrv.close();
    await authSrv.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
    fs.rmSync(presetsDir, { recursive: true, force: true });
  }
});

test('install.sh installs gemini by default, preserves settings, links ~/.local/bin/company, and handles --platform all', () => {
  const fakeHome = mkTempDir('company-install-v3-');
  try {
    fs.mkdirSync(path.join(fakeHome, '.gemini', 'config'), { recursive: true });
    fs.writeFileSync(path.join(fakeHome, '.gemini', 'config', 'config.json'), JSON.stringify({ keep: 1 }), 'utf8');
    fs.writeFileSync(path.join(fakeHome, '.gemini', 'settings.json'), JSON.stringify({ theme: 'dark' }), 'utf8');
    const env = { ...process.env, HOME: fakeHome, PATH: `${path.dirname(process.execPath)}:/usr/local/bin:/usr/bin:/bin` };

    execFileSync('bash', [path.join(ROOT, 'install.sh')], { env, encoding: 'utf8' });
    assert.ok(fs.existsSync(path.join(fakeHome, '.gemini/commands/company.toml')));
    assert.ok(fs.existsSync(path.join(fakeHome, '.gemini/extensions/company/gemini-extension.json')));
    const gSettings = JSON.parse(fs.readFileSync(path.join(fakeHome, '.gemini/settings.json'), 'utf8'));
    assert.equal(gSettings.theme, 'dark');
    assert.ok(gSettings.mcpServers['company-office']);
    assert.ok(fs.existsSync(path.join(fakeHome, '.local/bin/company')));

    execFileSync('bash', [path.join(ROOT, 'install.sh'), '--platform', 'all'], { env, encoding: 'utf8' });
    const cfg = JSON.parse(fs.readFileSync(path.join(fakeHome, '.gemini', 'config', 'config.json'), 'utf8'));
    assert.equal(cfg.keep, 1);
    assert.equal(cfg.plugins.company.enabled, true);
    assert.ok(fs.existsSync(path.join(fakeHome, '.claude/skills/company/SKILL.md')));
    assert.ok(fs.existsSync(path.join(fakeHome, '.cursor/rules/company.mdc')));
    assert.ok(fs.existsSync(path.join(fakeHome, '.codeium/windsurf/memories/company.md')));
    assert.ok(fs.existsSync(path.join(fakeHome, '.codex/skills/company/SKILL.md')));
  } finally { fs.rmSync(fakeHome, { recursive: true, force: true }); }
});
