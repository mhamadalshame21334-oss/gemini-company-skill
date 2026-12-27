// Portable company-dna/v3 preset store living strictly OUTSIDE project repos.
// Directory: COMPANY_PRESETS_DIR or ~/.company-office/presets/

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const PRESET_SCHEMA = 'company-dna/v3';
const VALID_PERSONALITIES = new Set([
  'cozy-mentor',
  'blunt-critic',
  'socratic-challenger',
  'pragmatic-builder',
]);

export function getPresetsDir(customDir) {
  return path.resolve(customDir || process.env.COMPANY_PRESETS_DIR || path.join(os.homedir(), '.company-office', 'presets'));
}

export function slugifyPresetName(raw = '') {
  const s = String(raw || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
  if (!s) throw new Error('Preset name must contain at least one letter or digit');
  return s;
}

function resolvePresetPath(nameOrSlug, customDir) {
  const slug = slugifyPresetName(nameOrSlug);
  const dir = getPresetsDir(customDir);
  const full = path.resolve(dir, `${slug}.json`);
  if (!full.startsWith(dir + path.sep)) {
    throw new Error('Invalid preset path');
  }
  return { dir, slug, full };
}

export function normalizePreset(input = {}, fallbackName = '') {
  const name = String(input.name || fallbackName || input.slug || 'Custom Studio').trim().slice(0, 64);
  const slug = slugifyPresetName(input.slug || name);
  const personalityDefault = VALID_PERSONALITIES.has(input.personalityDefault)
    ? input.personalityDefault
    : 'pragmatic-builder';
  const gates = input.autonomyGates && typeof input.autonomyGates === 'object' ? input.autonomyGates : {};

  return {
    schema: PRESET_SCHEMA,
    version: '3.0.0',
    name,
    slug,
    description: String(input.description || '').trim().slice(0, 240),
    personalityDefault,
    autonomyGates: {
      confirmDelete: gates.confirmDelete !== false,
      confirmInstall: gates.confirmInstall !== false,
      confirmRemotePush: gates.confirmRemotePush !== false,
      maxConcurrentBuilders: Math.max(1, Math.min(12, Number(gates.maxConcurrentBuilders) || 3)),
    },
    departments: Array.isArray(input.departments)
      ? input.departments.map((d) => ({
          id: String(d.id || slugifyPresetName(d.name || d.template || 'dept')),
          name: String(d.name || 'Department').slice(0, 48),
          template: String(d.template || 'custom'),
          purpose: String(d.purpose || '').slice(0, 140),
          enabled: d.enabled !== false,
        }))
      : [],
    agents: Array.isArray(input.agents)
      ? input.agents.slice(0, 20).map((a) => ({
          id: String(a.id || slugifyPresetName(a.name || 'agent')),
          name: String(a.name || 'Agent').slice(0, 28),
          title: String(a.title || 'Specialist').slice(0, 44),
          rolePreset: String(a.rolePreset || 'specialist'),
          companyId: String(a.companyId || 'main-hq'),
          llmModel: String(a.llmModel || 'Gemini 4 Hydrogen'),
          personality: VALID_PERSONALITIES.has(a.personality) ? a.personality : personalityDefault,
          brief: String(a.brief || '').slice(0, 240),
        }))
      : [],
    customRules: Array.isArray(input.customRules)
      ? input.customRules.map((r) => String(r).trim()).filter(Boolean).slice(0, 20)
      : [],
    updatedAt: new Date().toISOString(),
  };
}

export function listPresets(customDir) {
  const dir = getPresetsDir(customDir);
  if (!fs.existsSync(dir)) return [];
  const items = [];
  for (const fname of fs.readdirSync(dir).sort()) {
    if (!fname.endsWith('.json')) continue;
    try {
      const data = JSON.parse(fs.readFileSync(path.join(dir, fname), 'utf8'));
      items.push({
        slug: data.slug || path.basename(fname, '.json'),
        name: data.name || path.basename(fname, '.json'),
        schema: data.schema || PRESET_SCHEMA,
        version: data.version || '3.0.0',
        description: data.description || '',
        personalityDefault: data.personalityDefault || 'pragmatic-builder',
        departmentCount: Array.isArray(data.departments) ? data.departments.length : 0,
        agentCount: Array.isArray(data.agents) ? data.agents.length : 0,
        updatedAt: data.updatedAt || null,
      });
    } catch {}
  }
  return items;
}

export function savePreset(name, data = {}, customDir) {
  const { dir, slug, full } = resolvePresetPath(name || data.name || data.slug, customDir);
  fs.mkdirSync(dir, { recursive: true });
  const preset = normalizePreset({ ...data, name: name || data.name, slug }, name);
  fs.writeFileSync(full, `${JSON.stringify(preset, null, 2)}\n`, 'utf8');
  return { ok: true, slug, path: full, preset };
}

export function loadPreset(name, customDir) {
  const { slug, full } = resolvePresetPath(name, customDir);
  if (!fs.existsSync(full)) {
    throw new Error(`Preset '${slug}' not found in ${getPresetsDir(customDir)}`);
  }
  const raw = JSON.parse(fs.readFileSync(full, 'utf8'));
  const preset = normalizePreset(raw, slug);
  return { ok: true, slug, path: full, preset };
}

export function deletePreset(name, customDir) {
  const { slug, full } = resolvePresetPath(name, customDir);
  if (!fs.existsSync(full)) return { ok: true, slug, removed: false };
  fs.unlinkSync(full);
  return { ok: true, slug, removed: true };
}
