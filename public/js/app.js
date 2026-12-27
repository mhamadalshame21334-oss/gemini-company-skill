import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { OfficeAudioEngine } from './audio-engine.js';
import { CharacterManager } from './character-manager.js';
import { CAMERA_PRESETS, ISO_OFFSET, buildOfficeScene } from './scene-builder.js';
import { createStaticCampusSim } from './static-campus-sim.js';
import { GRILL_QUESTIONS, PERSONALITY_PRESETS, buildTradeoffOptions, recommendStaffing } from './staffing-advisor.js';

const relUrl = (u) => String(u || '').replace(/^\//, './');
let staticSim = null;

const DEPT_ORDER = [
  { id: 'main-hq', short: 'Software', key: '1' },
  { id: 'ui-ux-studio', short: 'UI/UX', key: '2' },
  { id: 'game-dev-studio', short: 'Game', key: '3' },
  { id: 'video-dev-studio', short: 'Video', key: '4' },
];

const audio = new OfficeAudioEngine();
const els = {
  container: document.getElementById('canvas-container'),
  nameplates: document.getElementById('nameplate-layer'),
  loading: document.getElementById('loading-overlay'),
  projectName: document.getElementById('project-name'),
  projectPhase: document.getElementById('project-phase'),
  modePill: document.getElementById('mode-pill'),
  buildingPills: document.getElementById('building-pills'),
  statTokens: document.getElementById('stat-tokens'),
  statCost: document.getElementById('stat-cost'),
  statMetrics: document.getElementById('stat-metrics'),
  avatarDock: document.getElementById('avatar-dock'),
  dockRoomLabel: document.getElementById('dock-room-label'),
  dockCount: document.getElementById('dock-count'),
  dockAgents: document.getElementById('dock-agents'),
  btnDockToggle: document.getElementById('btn-dock-toggle'),
  tickerLatest: document.getElementById('ticker-latest'),
  boardDrawer: document.getElementById('board-drawer'),
  wsIndicator: document.getElementById('ws-indicator'),
  btnSprint: document.getElementById('btn-sprint'),
  btnCmdMenu: document.getElementById('btn-cmd-menu'),
  cmdMenuModal: document.getElementById('cmd-menu-modal'),
  cmdPixel: document.getElementById('cmd-pixel'),
  cmdPixelState: document.getElementById('cmd-pixel-state'),
  cmdOrbit: document.getElementById('cmd-orbit'),
  cmdOrbitState: document.getElementById('cmd-orbit-state'),
  cmdAudio: document.getElementById('cmd-audio'),
  cmdAudioState: document.getElementById('cmd-audio-state'),
  drawer: document.getElementById('agent-drawer'),
  drawerPortrait: document.getElementById('drawer-portrait'),
  drawerName: document.getElementById('drawer-name'),
  drawerStatus: document.getElementById('drawer-status-badge'),
  drawerRole: document.getElementById('drawer-role'),
  drawerCompany: document.getElementById('drawer-company'),
  drawerModel: document.getElementById('drawer-model'),
  drawerPersonality: document.getElementById('drawer-personality'),
  btnFire: document.getElementById('btn-fire-agent'),
  auTokens: document.getElementById('au-tokens'),
  auCost: document.getElementById('au-cost'),
  auTools: document.getElementById('au-tools'),
  auIdle: document.getElementById('au-idle'),
  drawerSpeech: document.getElementById('drawer-speech'),
  screenTitle: document.getElementById('screen-title'),
  screenTypeBadge: document.getElementById('screen-type-badge'),
  screenContent: document.getElementById('screen-content'),
  screenFileLabel: document.getElementById('screen-file-label'),
  chatMessages: document.getElementById('chat-messages'),
  chatForm: document.getElementById('chat-form'),
  chatInput: document.getElementById('chat-input'),
  chkDirective: document.getElementById('chk-directive'),
  drawerStories: document.getElementById('drawer-stories'),
  drawerEvents: document.getElementById('drawer-events'),
  planModal: document.getElementById('plan-modal'),
  planModalMission: document.getElementById('plan-modal-mission'),
  kanbanGrid: document.getElementById('kanban-grid'),
  hireModal: document.getElementById('hire-modal'),
  hireForm: document.getElementById('hire-form'),
  hireCompany: document.getElementById('hire-company'),
  hirePreset: document.getElementById('hire-preset'),
  hirePersonality: document.getElementById('hire-personality'),
  buildingModal: document.getElementById('building-modal'),
  buildingForm: document.getElementById('building-form'),
  bldgTemplate: document.getElementById('bldg-template'),
  bldgPreview: document.getElementById('bldg-preview'),
  bldgColor: document.getElementById('bldg-color'),
  usageModal: document.getElementById('usage-modal'),
  usageKpis: document.getElementById('usage-kpis'),
  usageCompanies: document.getElementById('usage-companies'),
  usageTbody: document.getElementById('usage-tbody'),
  teamModal: document.getElementById('team-modal'),
  teamDeptList: document.getElementById('team-dept-list'),
  teamSelectedCount: document.getElementById('team-selected-count'),
  btnBulkFire: document.getElementById('btn-bulk-fire'),
  archivedCount: document.getElementById('archived-count'),
  teamArchivedList: document.getElementById('team-archived-list'),
  stafferModal: document.getElementById('staffer-modal'),
  stafferForm: document.getElementById('staffer-form'),
  stafferReview: document.getElementById('staffer-review'),
  stfGoal: document.getElementById('stf-goal'),
  stfTypes: document.getElementById('stf-types'),
  stfDelivs: document.getElementById('stf-delivs'),
  stfScope: document.getElementById('stf-scope'),
  stfBudget: document.getElementById('stf-budget'),
  stfLeadership: document.getElementById('stf-leadership'),
  stafferTradeoffs: document.getElementById('staffer-tradeoffs'),
  stafferSummary: document.getElementById('staffer-summary'),
  stafferDepts: document.getElementById('staffer-depts'),
  stafferAgents: document.getElementById('staffer-agents'),
  stafferStories: document.getElementById('staffer-stories'),
  downloadModal: document.getElementById('download-modal'),
  dlFullLink: document.getElementById('dl-full-link'),
  dlSkillLink: document.getElementById('dl-skill-link'),
  platformTabs: document.getElementById('platform-tabs'),
  platformSnippet: document.getElementById('platform-snippet'),
};

let snapshot = null;
let selectedAgentId = null;
let activeCompanyFilter = 'main-hq';
let dockCollapsed = false;
let sprintRunning = false;
let pixelMode = true;
let orbitUnlocked = false;
let audioOn = false;
let fireConfirmId = null;
let dockFireConfirmId = null;
let teamCloseDeptConfirmId = null;
let teamSelectedIds = new Set();
let stafferTradeoffs = [];
let selectedTradeoffId = 'balanced';
let stafferPlan = null;
let selectedProjectType = 'full_launch';
let currentFrustumSize = CAMERA_PRESETS.software_hq.frustumSize;
let cameraAnim = null;
let wsSocket = null;
let rpcSeq = 0;

function fmtTok(n = 0) { return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n); }
function fmtUsd(n = 0) { return `$${Number(n || 0).toFixed(n > 0 && n < 0.01 ? 4 : 2)}`; }
function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function personalityLabel(id) { return PERSONALITY_PRESETS[id]?.label || 'Pragmatic Builder'; }

// --- True 2.5D Orthographic Camera (Default: Software HQ room focus) ---
const scene = new THREE.Scene();
const initAspect = window.innerWidth / Math.max(1, window.innerHeight);
const camera = new THREE.OrthographicCamera(
  (-currentFrustumSize * initAspect) / 2,
  (currentFrustumSize * initAspect) / 2,
  currentFrustumSize / 2,
  -currentFrustumSize / 2,
  -60,
  180,
);
camera.position.set(...CAMERA_PRESETS.software_hq.pos);

function updateOrthoCamera(frustumSize = currentFrustumSize) {
  currentFrustumSize = frustumSize;
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  camera.left = (-frustumSize * aspect) / 2;
  camera.right = (frustumSize * aspect) / 2;
  camera.top = frustumSize / 2;
  camera.bottom = -frustumSize / 2;
  camera.updateProjectionMatrix();
}

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
els.container.appendChild(renderer.domElement);

function applyPixelRatio() {
  renderer.setPixelRatio(pixelMode ? 0.58 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.classList.toggle('pixel-mode', pixelMode);
  renderCommandMenuState();
}

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enableRotate = false;
controls.enablePan = true;
controls.enableZoom = true;
controls.minZoom = 0.45;
controls.maxZoom = 2.6;
controls.maxPolarAngle = Math.PI * 0.46;
controls.target.set(...CAMERA_PRESETS.software_hq.target);
controls.update();
controls.addEventListener('start', () => { cameraAnim = null; });

const office = buildOfficeScene(scene);
const chars = new CharacterManager(scene, office.navGrid, els.nameplates, (id) => selectAgent(id));

function flyCameraTo(pos, target, frustumSize = currentFrustumSize, duration = 0.55) {
  cameraAnim = {
    startPos: camera.position.clone(),
    endPos: new THREE.Vector3(...pos),
    startTarget: controls.target.clone(),
    endTarget: new THREE.Vector3(...target),
    startFrustum: currentFrustumSize,
    endFrustum: frustumSize,
    startZoom: camera.zoom,
    elapsed: 0,
    duration,
  };
}

function focusRoom(roomId) {
  if (roomId !== 'all' && !snapshot?.companies?.[roomId]) {
    roomId = Object.keys(snapshot?.companies || {})[0] || 'all';
  }
  activeCompanyFilter = roomId;
  if (roomId === 'all') {
    flyCameraTo(CAMERA_PRESETS.campus.pos, CAMERA_PRESETS.campus.target, CAMERA_PRESETS.campus.frustumSize);
  } else {
    const cam = office.getCameraForCompany(roomId, snapshot);
    flyCameraTo(cam.pos, cam.target, cam.frustumSize || 13.6);
  }
  renderTopHud();
  renderAvatarDock();
}

function sendRpc(rpc, payload = {}, fallbackHttp = null) {
  if (staticSim) {
    staticSim.handleRpc(rpc, payload);
    return Promise.resolve({ via: 'static' });
  }
  if (wsSocket && wsSocket.readyState === WebSocket.OPEN) {
    wsSocket.send(JSON.stringify({ rpc, reqId: ++rpcSeq, ...payload }));
    return Promise.resolve({ via: 'ws' });
  }
  if (fallbackHttp) {
    return fetch(fallbackHttp.url, {
      method: fallbackHttp.method || 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: fallbackHttp.body ? JSON.stringify(fallbackHttp.body) : undefined,
    });
  }
  return Promise.resolve();
}

function getOrderedRoomTabs() {
  const companies = snapshot?.companies || {};
  const tabs = [];
  for (const d of DEPT_ORDER) {
    if (companies[d.id]) {
      tabs.push({ id: d.id, label: d.short, key: d.key, title: companies[d.id].name });
    }
  }
  for (const co of Object.values(companies)) {
    if (!tabs.some((t) => t.id === co.id)) {
      tabs.push({ id: co.id, label: co.name.split(' ')[0].slice(0, 10), key: '', title: co.name });
    }
  }
  tabs.push({ id: 'all', label: 'All', key: '5', title: 'All 6 campus plots' });
  return tabs;
}

function renderTopHud() {
  if (!snapshot) return;
  const fullProjectName = snapshot.project?.name || 'Studio HQ';
  els.projectName.textContent = fullProjectName;
  els.projectName.title = fullProjectName;
  els.projectPhase.textContent = snapshot.project?.phase || 'Ready';
  els.modePill.textContent = snapshot.mode === 'live' ? 'LIVE' : 'DEMO';
  els.modePill.className = `mode-pill ${snapshot.mode === 'live' ? 'live' : 'demo'}`;
  els.statTokens.textContent = fmtTok(snapshot.stats?.totalTokens || 0);
  els.statCost.textContent = fmtUsd(snapshot.stats?.estimatedCostUsd || 0);
  els.statMetrics.textContent = `${snapshot.stats?.workingCount ?? 0} act · ${snapshot.stats?.loungeCount ?? 0} idle · ${snapshot.stats?.totalCompanies ?? 0} bldg`;
  document.body.dataset.lighting = snapshot.lighting || 'day';

  const tabs = getOrderedRoomTabs();
  els.buildingPills.innerHTML = tabs.map((t) => {
    const kbd = t.key ? `<kbd>${t.key}</kbd>` : '';
    return `<button type="button" class="pill${activeCompanyFilter === t.id ? ' active' : ''}" data-co="${esc(t.id)}" title="${esc(t.title)}">${kbd}${esc(t.label)}</button>`;
  }).join('');
  els.buildingPills.querySelectorAll('.pill').forEach((btn) => {
    btn.addEventListener('click', () => focusRoom(btn.dataset.co));
  });
  renderCommandMenuState();
}

function renderAvatarDock() {
  if (!snapshot) return;
  const allAgents = Object.values(snapshot.agents || {});
  const co = snapshot.companies?.[activeCompanyFilter];
  const visible = activeCompanyFilter === 'all'
    ? allAgents
    : allAgents.filter((a) => a.companyId === activeCompanyFilter);

  els.dockRoomLabel.textContent = activeCompanyFilter === 'all' ? 'All Plots' : (co?.name?.replace(' Development', '') || activeCompanyFilter);
  els.dockCount.textContent = String(visible.length);
  els.avatarDock.classList.toggle('collapsed', dockCollapsed);
  els.btnDockToggle.textContent = dockCollapsed ? '▴' : '▾';

  const emptyEl = els.dockAgents.querySelector('.dock-empty');
  if (!visible.length) {
    els.dockAgents.innerHTML = '';
    const empty = document.createElement('div');
    empty.className = 'dock-empty muted mono';
    empty.style.cssText = 'font-size:10px;padding:4px 6px;';
    empty.textContent = 'Empty room — open Menu (Ctrl+K) → + Hire Agent.';
    els.dockAgents.appendChild(empty);
    return;
  }
  if (emptyEl) emptyEl.remove();

  const existing = new Map();
  for (const el of els.dockAgents.querySelectorAll('.dock-chip[data-agent-id]')) {
    existing.set(el.dataset.agentId, el);
  }
  const keepIds = new Set(visible.map((a) => a.id));
  for (const [id, el] of existing) {
    if (!keepIds.has(id)) el.remove();
  }

  for (const ag of visible) {
    const u = ag.usage || {};
    const unread = ag.unreadCount > 0 && ag.id !== selectedAgentId ? `<span class="unread-badge">${ag.unreadCount}</span>` : '';
    const isConfirm = dockFireConfirmId === ag.id;
    let chip = existing.get(ag.id);
    if (!chip) {
      chip = document.createElement('div');
      chip.className = 'dock-chip';
      chip.dataset.agentId = ag.id;
      chip.innerHTML = `
        <img class="dock-avatar" src="${relUrl(ag.portrait)}" alt="${esc(ag.name)}" />
        <div class="dock-chip-meta">
          <span class="dock-chip-name"></span>
          <span class="dock-chip-sub"></span>
        </div>
        <button type="button" class="roster-fire-btn" data-fire-id="${esc(ag.id)}"></button>`;
      chip.querySelector('.roster-fire-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        if (dockFireConfirmId !== ag.id) {
          dockFireConfirmId = ag.id;
          renderAvatarDock();
          return;
        }
        dockFireConfirmId = null;
        sendRpc('fire_agent', { agentId: ag.id, reason: 'Quick-fired from Avatar Dock' });
        if (selectedAgentId === ag.id) {
          selectedAgentId = null;
          els.drawer.classList.add('closed');
          document.body.classList.remove('inspector-open');
        }
        audio.playChime(392, 0.03);
      });
      chip.addEventListener('click', () => selectAgent(ag.id));
    }
    chip.classList.toggle('selected', ag.id === selectedAgentId);
    const img = chip.querySelector('.dock-avatar');
    const nextSrc = relUrl(ag.portrait);
    if (img.getAttribute('src') !== nextSrc) img.src = nextSrc;
    img.alt = ag.name;
    chip.querySelector('.dock-chip-name').innerHTML = `<span class="dot ${esc(ag.status)}"></span>${esc(ag.name)}${unread}`;
    chip.querySelector('.dock-chip-sub').textContent = `${fmtTok(u.totalTokens || 0)} · ${fmtUsd(u.estimatedCostUsd || 0)}`;
    const fireBtn = chip.querySelector('.roster-fire-btn');
    fireBtn.classList.toggle('confirm', isConfirm);
    fireBtn.title = `2-click quick-fire ${ag.name}`;
    fireBtn.textContent = isConfirm ? '✓?' : '🔥';
    els.dockAgents.appendChild(chip);
  }
}

function renderBoardTicker() {
  const msgs = snapshot?.boardMessages || [];
  if (!msgs.length) return;
  els.tickerLatest.textContent = `@${msgs[0].from}: ${msgs[0].text}`;
  els.boardDrawer.innerHTML = msgs.slice(0, 16).map((m) => `<div class="board-item"><span class="board-from">@${esc(m.from)}</span><span>${esc(m.text)}</span></div>`).join('');
}

function renderCommandMenuState() {
  if (!els.cmdPixelState) return;
  const mood = snapshot?.lighting || document.body.dataset.lighting || 'day';
  els.cmdMenuModal.querySelectorAll('[data-mood]').forEach((b) => {
    b.classList.toggle('active', b.dataset.mood === mood);
  });
  els.cmdPixel.classList.toggle('active', pixelMode);
  els.cmdPixelState.textContent = pixelMode ? 'ON — Crisp NearestFilter' : 'OFF — Smooth High-DPI';
  els.cmdOrbit.classList.toggle('active', orbitUnlocked);
  els.cmdOrbitState.textContent = orbitUnlocked ? 'Unlocked — Drag to rotate' : 'Locked to 2.5D Iso';
  els.cmdAudio.classList.toggle('active', audioOn);
  els.cmdAudioState.textContent = audioOn ? 'Active chimes' : 'Muted';
  const sp = els.cmdAudio.querySelector('span');
  if (sp) sp.textContent = audioOn ? '🔊 Audio FX' : '🔇 Audio FX';
}

function renderChat(agentId) {
  const msgs = snapshot?.directChats?.[agentId] || [];
  els.chatMessages.innerHTML = msgs.map((m) => {
    const tag = m.deliveryStatus === 'replied' ? '✅ Swarm' : m.deliveryStatus === 'picked_up' ? '🔵 Picked Up' : m.deliveryStatus === 'queued' ? '📨 Queued' : '⚡ Instant';
    const html = esc(m.text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code class="mono">$1</code>').replace(/\n/g, '<br/>');
    return `<div class="chat-msg ${m.sender}"><div>${html}</div><div class="chat-meta"><span class="delivery-tag">${tag}</span><span>${new Date(m.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></div></div>`;
  }).join('');
  els.chatMessages.scrollTop = els.chatMessages.scrollHeight;
}

function renderSelectedDrawer() {
  if (!selectedAgentId || !snapshot?.agents?.[selectedAgentId]) {
    els.drawer.classList.add('closed');
    document.body.classList.remove('inspector-open');
    return;
  }
  const ag = snapshot.agents[selectedAgentId];
  const co = snapshot.companies?.[ag.companyId];
  const u = ag.usage || {};
  els.drawer.classList.remove('closed');
  document.body.classList.add('inspector-open');
  const nextPortrait = relUrl(ag.portrait);
  if (els.drawerPortrait.getAttribute('src') !== nextPortrait) els.drawerPortrait.src = nextPortrait;
  els.drawerName.textContent = ag.name;
  els.drawerStatus.textContent = ag.status.replace('_', ' ');
  els.drawerStatus.className = `status-badge ${ag.status}`;
  els.drawerRole.textContent = `${ag.title} • ${ag.department}`;
  els.drawerCompany.textContent = co?.name || ag.companyId;
  els.drawerModel.textContent = ag.llmModel || 'Gemini 4';
  els.drawerPersonality.textContent = personalityLabel(ag.personality);
  els.btnFire.textContent = fireConfirmId === ag.id ? 'Confirm?' : '🔥 Fire';
  els.btnFire.classList.toggle('confirm', fireConfirmId === ag.id);
  els.auTokens.textContent = fmtTok(u.totalTokens || 0);
  els.auCost.textContent = fmtUsd(u.estimatedCostUsd || 0);
  els.auTools.textContent = String(u.toolCalls || 0);
  els.auIdle.textContent = `${u.idleZeroTokenSeconds || 0}s`;
  els.drawerSpeech.textContent = `“${ag.spokenStatus || ag.currentActivity}”`;
  els.screenTitle.textContent = ag.screenTitle || ag.activeFile || 'studio';
  els.screenTypeBadge.textContent = (ag.screenType || 'code').toUpperCase();
  els.screenContent.innerHTML = (ag.screenLines || []).map((l) => {
    const cls = l.startsWith('+ ') ? 'add' : l.startsWith('- ') ? 'del' : l.startsWith('[PASS]') ? 'pass' : '';
    return `<span class="mon-line ${cls}">${esc(l)}</span>`;
  }).join('\n');
  els.screenFileLabel.textContent = ag.activeFile || '';
  renderChat(ag.id);

  const stories = (snapshot.plan?.stories || []).filter((s) => s.owner === ag.id);
  els.drawerStories.innerHTML = stories.length
    ? stories.map((s) => `<div class="story-card"><strong>${esc(s.id)} — ${esc(s.title)}</strong>${s.acceptance?.length ? `<ul>${s.acceptance.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}</div>`).join('')
    : '<div class="muted" style="font-size:10px">No story cards assigned yet.</div>';
  els.drawerEvents.innerHTML = (ag.recentEvents || []).slice(0, 8).map((e) => `<div class="event-item">${esc(e.text)}</div>`).join('');
}

function renderKanbanModal() {
  if (!snapshot) return;
  els.planModalMission.textContent = snapshot.project?.mission || '';
  const cols = [{ k: 'backlog', l: 'Backlog' }, { k: 'in_progress', l: 'In Progress' }, { k: 'qa', l: 'QA Check' }, { k: 'done', l: 'Done' }];
  const stories = snapshot.plan?.stories || [];
  els.kanbanGrid.innerHTML = cols.map((c) => {
    const items = stories.filter((s) => s.status === c.k);
    return `<div class="kanban-col"><div class="kanban-col-head"><span>${c.l}</span><span>${items.length}</span></div>${items.map((st) => {
      const owner = snapshot.agents?.[st.owner];
      return `<div class="k-card"><strong>${esc(st.id)}</strong> ${esc(st.title)}<div class="k-owner">${owner ? `<img src="${relUrl(owner.portrait)}" alt="${esc(owner.name)}" />` : ''}<span>${owner ? esc(owner.name) : esc(st.owner)}</span></div></div>`;
    }).join('')}</div>`;
  }).join('');
}

function populateModals() {
  if (!snapshot) return;
  els.hireCompany.innerHTML = Object.values(snapshot.companies || {}).map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  els.hirePreset.innerHTML = Object.entries(snapshot.rolePresets || {}).map(([k, p]) => `<option value="${esc(k)}">${esc(p.label)}</option>`).join('');
  els.bldgTemplate.innerHTML = Object.entries(snapshot.companyTemplates || {}).filter(([k]) => k !== 'product_hq').map(([k, t]) => `<option value="${esc(k)}">${esc(t.label)}</option>`).join('');
  const tpl = snapshot?.companyTemplates?.[els.bldgTemplate.value];
  if (tpl?.referenceArt && els.bldgPreview) els.bldgPreview.src = relUrl(tpl.referenceArt);
}

async function openUsageModal() {
  els.usageModal.classList.remove('hidden');
  let report;
  if (staticSim) report = staticSim.getUsageReport();
  else {
    try { report = await (await fetch('./api/usage')).json(); } catch { return; }
  }
  const t = report.totals || {};
  els.usageKpis.innerHTML = `
    <div class="kpi-card"><div class="k-lbl">Campus Tokens</div><div class="k-val">${fmtTok(t.totalTokens)}</div></div>
    <div class="kpi-card"><div class="k-lbl">Est. Spend (USD)</div><div class="k-val">${fmtUsd(t.estimatedCostUsd)}</div></div>
    <div class="kpi-card"><div class="k-lbl">Tool Calls</div><div class="k-val">${t.toolCalls || 0}</div></div>
    <div class="kpi-card"><div class="k-lbl">0-Token Idle</div><div class="k-val">${t.idleZeroTokenSeconds || 0}s</div></div>`;
  const maxTok = Math.max(1, ...(report.companies || []).map((c) => c.totalTokens));
  els.usageCompanies.innerHTML = (report.companies || []).map((c) => `
    <div class="bar-row">
      <strong>${esc(c.companyName)} (${c.activeAgents})</strong>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.round((c.totalTokens / maxTok) * 100)}%;background:${esc(c.accent)}"></div></div>
      <span class="mono">${fmtTok(c.totalTokens)} · ${fmtUsd(c.estimatedCostUsd)}</span>
    </div>`).join('');
  els.usageTbody.innerHTML = (report.agents || []).map((a) => `
    <tr class="${a.archived ? 'archived' : ''}">
      <td>${esc(a.name)} ${a.archived ? '(fired)' : ''}</td>
      <td>${esc(a.companyName)}</td>
      <td>${esc(a.llmModel)}</td>
      <td class="mono">${fmtTok(a.inputTokens)} / ${fmtTok(a.outputTokens)}</td>
      <td class="mono">${fmtTok(a.cacheReadTokens)}</td>
      <td class="mono"><strong>${fmtTok(a.totalTokens)}</strong></td>
      <td class="mono">${a.toolCalls || 0}</td>
      <td class="mono">${a.idleZeroTokenSeconds || 0}s</td>
      <td class="mono"><strong>${fmtUsd(a.estimatedCostUsd)}</strong></td>
    </tr>`).join('');
}

function selectAgent(agentId) {
  if (!snapshot?.agents?.[agentId]) return;
  selectedAgentId = agentId;
  fireConfirmId = null;
  chars.setSelected(agentId);
  audio.playChime(698, 0.03);
  snapshot.agents[agentId].unreadCount = 0;
  sendRpc('clear_unread', { agentId });
  const pos = chars.getActorPosition(agentId);
  if (pos) {
    flyCameraTo(
      [pos.x + ISO_OFFSET[0], pos.y + ISO_OFFSET[1], pos.z + ISO_OFFSET[2]],
      [pos.x, 0.9, pos.z],
      Math.min(currentFrustumSize, 12.2),
    );
  }
  renderAvatarDock();
  renderSelectedDrawer();
}

function applySnapshot(nextSnap) {
  snapshot = nextSnap;
  if (activeCompanyFilter !== 'all' && !snapshot.companies?.[activeCompanyFilter]) {
    activeCompanyFilter = Object.keys(snapshot.companies || {})[0] || 'all';
  }
  office.syncCompanies(snapshot);
  office.setLightingMood(snapshot.lighting || 'day');
  office.refreshWhiteboard(snapshot);
  chars.syncAgents(snapshot);
  populateModals();
  renderTopHud();
  renderAvatarDock();
  renderBoardTicker();
  renderSelectedDrawer();
}

function handleEvent(env) {
  if (env.type === 'rpc:result') return;
  if (env.type === 'snapshot') return applySnapshot(env.snapshot);
  if (!snapshot) return;
  if (env.stats) snapshot.stats = env.stats;
  const { type, payload } = env.event || {};
  if (type === 'state:reset') return applySnapshot(payload.snapshot);
  if (type === 'mode:change') snapshot.mode = payload.mode;
  else if (type === 'lighting:change') { snapshot.lighting = payload.lighting; office.setLightingMood(payload.lighting); }
  else if (type === 'plan:sync') { snapshot.project = payload.project; snapshot.plan = payload.plan; snapshot.serverHealth = payload.serverHealth; office.refreshWhiteboard(snapshot); }
  else if (type === 'company:created') { snapshot.companies[payload.company.id] = payload.company; office.syncCompanies(snapshot); populateModals(); }
  else if (type === 'company:removed') {
    delete snapshot.companies[payload.companyId];
    if (activeCompanyFilter === payload.companyId) activeCompanyFilter = Object.keys(snapshot.companies)[0] || 'all';
    office.syncCompanies(snapshot); populateModals();
  } else if (type === 'agent:update' || type === 'agent:spawn') {
    snapshot.agents[payload.agent.id] = payload.agent;
    if (payload.serverHealth) snapshot.serverHealth = payload.serverHealth;
    office.syncCompanies(snapshot);
    chars.syncAgents(snapshot);
  } else if (type === 'agent:remove') {
    delete snapshot.agents[payload.agentId];
    teamSelectedIds.delete(payload.agentId);
    if (payload.archivedRecord) {
      if (!Array.isArray(snapshot.archivedUsage)) snapshot.archivedUsage = [];
      snapshot.archivedUsage.unshift(payload.archivedRecord);
    }
    if (selectedAgentId === payload.agentId) selectedAgentId = null;
    office.syncCompanies(snapshot);
    chars.syncAgents(snapshot);
  } else if (type === 'usage:update') {
    if (snapshot.agents[payload.agentId]) snapshot.agents[payload.agentId].usage = payload.usage;
    if (payload.totals) { snapshot.stats.totalTokens = payload.totals.totalTokens; snapshot.stats.estimatedCostUsd = payload.totals.estimatedCostUsd; }
  } else if (type === 'agent:handoff') { chars.triggerHandoff(payload.from, payload.to, payload.text); audio.playChime(784, 0.025); }
  else if (type === 'agent:wave') chars.triggerWave(payload.agentId);
  else if (type === 'board:post') snapshot.boardMessages.unshift(payload.message);
  else if (type === 'chat:message') { if (!snapshot.directChats[payload.agentId]) snapshot.directChats[payload.agentId] = []; snapshot.directChats[payload.agentId].push(payload.message); }
  else if (type === 'directive:polled') { for (const d of payload.directives || []) { const m = (snapshot.directChats[d.agentId] || []).find((i) => i.directiveId === d.id); if (m) m.deliveryStatus = 'picked_up'; } }
  else if (type === 'directive:replied') { const m = (snapshot.directChats[payload.agentId] || []).find((i) => i.directiveId === payload.directiveId && i.sender === 'user'); if (m) m.deliveryStatus = 'replied'; }

  renderTopHud();
  renderAvatarDock();
  renderBoardTicker();
  renderSelectedDrawer();
  if (els.teamModal && !els.teamModal.classList.contains('hidden')) renderTeamModal();
}

function connectWebSocket() {
  const wsUrl = new URL('./ws', location.href);
  wsUrl.protocol = wsUrl.protocol === 'https:' ? 'wss:' : 'ws:';
  const ws = new WebSocket(wsUrl.href);
  wsSocket = ws;
  ws.addEventListener('open', () => { els.wsIndicator.className = 'ws-dot online'; });
  ws.addEventListener('message', (ev) => { try { handleEvent(JSON.parse(ev.data)); } catch {} });
  ws.addEventListener('close', () => { if (wsSocket === ws) wsSocket = null; els.wsIndicator.className = 'ws-dot offline'; setTimeout(connectWebSocket, 1800); });
}

// --- Team Manager Modal ---
function updateBulkFireBtn() {
  const n = teamSelectedIds.size;
  els.teamSelectedCount.textContent = `${n} agent(s) selected`;
  els.btnBulkFire.textContent = `🔥 Fire Selected (${n})`;
  els.btnBulkFire.disabled = n === 0;
}

function renderTeamModal() {
  if (!snapshot) return;
  const companies = Object.values(snapshot.companies || {});
  const allAgents = Object.values(snapshot.agents || {});
  els.teamDeptList.innerHTML = '';

  for (const co of companies) {
    const members = allAgents.filter((a) => a.companyId === co.id);
    const card = document.createElement('div');
    card.className = 'team-dept-card';
    const isCloseConfirm = teamCloseDeptConfirmId === co.id;
    const deptAction = co.isDefault
      ? '<span class="core-badge">Core HQ</span>'
      : `<button type="button" class="fire-btn${isCloseConfirm ? ' confirm' : ''}" data-close-dept="${esc(co.id)}">${isCloseConfirm ? 'Confirm Close?' : '🏚 Close Dept'}</button>`;
    card.innerHTML = `
      <div class="team-dept-head">
        <div>
          <strong>${esc(co.name)}</strong> (${members.length})
          <div class="team-dept-meta">${esc(co.purpose)}</div>
        </div>
        <div class="team-dept-actions">
          <button type="button" class="tiny-btn" data-hire-in="${esc(co.id)}">+ Hire Here</button>
          ${deptAction}
        </div>
      </div>
      <div class="team-dept-body"></div>`;

    card.querySelector('[data-hire-in]').addEventListener('click', () => {
      populateModals();
      els.hireCompany.value = co.id;
      els.teamModal.classList.add('hidden');
      els.hireModal.classList.remove('hidden');
    });
    const closeBtn = card.querySelector('[data-close-dept]');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        if (teamCloseDeptConfirmId !== co.id) { teamCloseDeptConfirmId = co.id; renderTeamModal(); return; }
        teamCloseDeptConfirmId = null;
        sendRpc('delete_company', { companyId: co.id });
        audio.playChime(360, 0.04);
      });
    }

    const body = card.querySelector('.team-dept-body');
    if (!members.length) body.innerHTML = '<div class="muted" style="padding:8px 10px;font-size:10px;">No active agents in this department.</div>';
    for (const ag of members) {
      const row = document.createElement('div');
      row.className = 'team-agent-row';
      const u = ag.usage || {};
      const moveOpts = companies.map((c) => `<option value="${esc(c.id)}"${c.id === ag.companyId ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
      const isFireConfirm = dockFireConfirmId === ag.id;
      row.innerHTML = `
        <input type="checkbox" class="team-chk" data-id="${esc(ag.id)}" ${teamSelectedIds.has(ag.id) ? 'checked' : ''} />
        <img src="${relUrl(ag.portrait)}" alt="${esc(ag.name)}" />
        <div class="team-agent-info">
          <strong>${esc(ag.name)}</strong> <span style="display:inline;color:var(--ink-muted);font-size:9.5px;">· ${esc(ag.title)}</span>
          <span>${esc(ag.llmModel)} · ${esc(personalityLabel(ag.personality))} · ⚡ ${fmtTok(u.totalTokens || 0)} · ${fmtUsd(u.estimatedCostUsd || 0)}</span>
        </div>
        <select class="team-move-select" title="Move to another building">${moveOpts}</select>
        <button type="button" class="roster-fire-btn${isFireConfirm ? ' confirm' : ''}">${isFireConfirm ? 'Confirm?' : '🔥 Fire'}</button>`;
      row.querySelector('.team-chk').addEventListener('change', (e) => {
        if (e.target.checked) teamSelectedIds.add(ag.id);
        else teamSelectedIds.delete(ag.id);
        updateBulkFireBtn();
      });
      row.querySelector('.team-move-select').addEventListener('change', (e) => {
        sendRpc('move_agent', { agentId: ag.id, companyId: e.target.value });
        audio.playChime(659, 0.03);
      });
      row.querySelector('.roster-fire-btn').addEventListener('click', () => {
        if (dockFireConfirmId !== ag.id) { dockFireConfirmId = ag.id; renderTeamModal(); return; }
        dockFireConfirmId = null;
        sendRpc('fire_agent', { agentId: ag.id, reason: 'Dismissed from Team Manager' });
        audio.playChime(392, 0.03);
      });
      body.appendChild(row);
    }
    els.teamDeptList.appendChild(card);
  }

  updateBulkFireBtn();
  const archived = snapshot.archivedUsage || [];
  els.archivedCount.textContent = String(archived.length);
  els.teamArchivedList.innerHTML = archived.length
    ? archived.slice(0, 20).map((a) => `<div>• <strong>${esc(a.name)}</strong> (${esc(a.companyName || '')}) — ${fmtTok(a.totalTokens || 0)} · ${fmtUsd(a.estimatedCostUsd || 0)} <em>${esc(a.reason || '')}</em></div>`).join('')
    : '<div class="muted">No dismissed agents yet.</div>';
}

// --- Smart Staffer Wizard & 3-Tier Trade-Off Matrix ---
function initStafferWizard() {
  const typeQ = GRILL_QUESTIONS.find((q) => q.id === 'projectType');
  const delivQ = GRILL_QUESTIONS.find((q) => q.id === 'deliverables');
  if (typeQ) {
    els.stfTypes.innerHTML = typeQ.options.map((o) => `<button type="button" class="staffer-pill${o.id === selectedProjectType ? ' active' : ''}" data-type="${esc(o.id)}">${esc(o.label)}<small>${esc(o.hint)}</small></button>`).join('');
    els.stfTypes.querySelectorAll('.staffer-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedProjectType = btn.dataset.type;
        els.stfTypes.querySelectorAll('.staffer-pill').forEach((b) => b.classList.toggle('active', b.dataset.type === selectedProjectType));
      });
    });
  }
  if (delivQ) {
    els.stfDelivs.innerHTML = delivQ.options.map((o) => `<label class="staffer-check"><input type="checkbox" name="stf-deliv" value="${esc(o.id)}" /><span>${esc(o.label)}</span></label>`).join('');
  }
}

function renderStafferReview() {
  if (!stafferPlan) return;
  els.stafferTradeoffs.innerHTML = stafferTradeoffs.map((opt) => `
    <button type="button" class="tradeoff-card${opt.id === selectedTradeoffId ? ' active' : ''}" data-tier-id="${esc(opt.id)}">
      <div class="tradeoff-card-head">
        <span>${esc(opt.label)}</span>
        ${opt.recommended ? '<span class="rec-badge">REC</span>' : ''}
      </div>
      <div class="tradeoff-metrics">${fmtTok(opt.estUsageTokens)} · ${fmtUsd(opt.estUsageUsd)} · ${esc(opt.estTimeLabel)}</div>
      <small>${esc(opt.crewSummary)}</small>
      <small>${esc(opt.goalFit)}</small>
    </button>`).join('');
  els.stafferTradeoffs.querySelectorAll('.tradeoff-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      const chosen = stafferTradeoffs.find((o) => o.id === btn.dataset.tierId);
      if (!chosen) return;
      selectedTradeoffId = chosen.id;
      stafferPlan = structuredClone(chosen.plan);
      renderStafferReview();
    });
  });

  const activeDepts = stafferPlan.departments.filter((d) => d.enabled).length;
  const activeAgents = stafferPlan.agents.filter((a) => a.enabled).length;
  els.stafferSummary.innerHTML = `
    <strong>${esc(stafferPlan.projectName)}</strong> — ${activeAgents} agent(s) across ${activeDepts} dept(s) · <strong>${esc(stafferPlan.estimatedCostTier)}</strong>
    <ul>${(stafferPlan.rationale || []).map((r) => `<li>${esc(r)}</li>`).join('')}</ul>`;

  els.stafferDepts.innerHTML = stafferPlan.departments.map((d, idx) => `
    <label class="staffer-check">
      <input type="checkbox" data-dept-idx="${idx}" ${d.enabled ? 'checked' : ''} ${d.id === 'main-hq' ? 'disabled' : ''} />
      <span><strong>${esc(d.name)}</strong><br/><small class="muted">${esc(d.reason)}</small></span>
    </label>`).join('');
  els.stafferDepts.querySelectorAll('[data-dept-idx]').forEach((chk) => {
    chk.addEventListener('change', (e) => {
      const d = stafferPlan.departments[Number(e.target.dataset.deptIdx)];
      d.enabled = e.target.checked;
      stafferPlan.agents.forEach((a) => { if (a.companyId === d.id) a.enabled = d.enabled; });
      renderStafferReview();
    });
  });

  const modelChoices = ['Gemini 4 Neon', 'Gemini 4 Carbon', 'Gemini 4 Hydrogen', 'Gemini 4 Helium'];
  els.stafferAgents.innerHTML = stafferPlan.agents.map((a, idx) => {
    const deptName = stafferPlan.departments.find((d) => d.id === a.companyId)?.name || a.companyId;
    const opts = modelChoices.map((m) => `<option value="${m}"${m === a.llmModel ? ' selected' : ''}>${m.replace('Gemini 4 ', '')}</option>`).join('');
    return `
      <div class="staffer-agent-row">
        <input type="checkbox" data-ag-idx="${idx}" ${a.enabled ? 'checked' : ''} />
        <div class="sa-meta">
          <strong>${esc(a.name)}</strong> — ${esc(a.title)} ${a.isLeadership ? '<span class="lead-badge">LEAD</span>' : ''}
          <small>${esc(deptName)} · ${esc(a.reason)}</small>
        </div>
        <select class="team-move-select" data-ag-model="${idx}">${opts}</select>
      </div>`;
  }).join('');
  els.stafferAgents.querySelectorAll('[data-ag-idx]').forEach((chk) => {
    chk.addEventListener('change', (e) => { stafferPlan.agents[Number(e.target.dataset.agIdx)].enabled = e.target.checked; renderStafferReview(); });
  });
  els.stafferAgents.querySelectorAll('[data-ag-model]').forEach((sel) => {
    sel.addEventListener('change', (e) => { stafferPlan.agents[Number(e.target.dataset.agModel)].llmModel = e.target.value; });
  });
  els.stafferStories.innerHTML = (stafferPlan.stories || []).map((s) => `<div class="story-card"><strong>${esc(s.id)} — ${esc(s.title)}</strong> <span class="muted">(@${esc(s.owner)})</span></div>`).join('');
}

// --- Download Plugin & Gemini / AI Setup Modal ---
const PLATFORM_SNIPPETS = {
  gemini: `# 1. Install Gemini CLI extension + /company command + local 'company' CLI:
git clone https://github.com/mhamadalshame21334-oss/gemini-company-skill.git
cd gemini-company-skill
./install.sh --platform gemini
# (Windows PowerShell: .\\install.ps1 -Platform gemini)

# 2. Run from ANY local project folder (zero files written to your repo):
company scout            # Read-only <=45-line Context Pack
company start            # Launch 2.5D Pixel Campus linked to this project
company presets list     # View saved company-dna/v3 presets

# 3. Gemini CLI slash command:
/company Build a cozy SaaS dashboard with low token usage

# 4. Gemini Web Gems / Google AI Studio:
# Paste platforms/gemini-gem.md into your Gem System Instructions!`,
  antigravity: `# macOS / Linux (Node.js 20+):
git clone https://github.com/mhamadalshame21334-oss/gemini-company-skill.git
cd gemini-company-skill
./install.sh --platform antigravity

# Windows (PowerShell):
.\\install.ps1 -Platform antigravity

# Start in chat:
/company Build a cozy 3D indie game with launch trailer`,
  'claude-code': `# Install v3.0 skill, 15-tool MCP & 'company' CLI for Claude Code:
./install.sh --platform claude
# (Windows: .\\install.ps1 -Platform claude)

# Run /company inside any project folder.`,
  'claude-desktop': `{
  "mcpServers": {
    "company-office": {
      "command": "node",
      "args": ["/ABS/PATH/TO/gemini-company-skill/mcp/company-mcp.mjs"]
    }
  }
}
// macOS: ~/Library/Application Support/Claude/claude_desktop_config.json
// Windows: %APPDATA%\\Claude\\claude_desktop_config.json
// Linux: ~/.config/Claude/claude_desktop_config.json`,
  cursor: `# Install rules, MCP & 'company' CLI for Cursor & Windsurf:
./install.sh --platform cursor
./install.sh --platform windsurf

# Files synced:
.cursor/rules/company.mdc
.windsurf/rules/company.md`,
  codex: `# Install /company v3.0 universal skill for OpenAI Codex:
./install.sh --platform codex

# Or drop AGENTS.md + skills/company/SKILL.md + references/
# into any ChatGPT Project or Codex repo!`,
  'remote-mcp': `# Deploy server/office-server.mjs (Render, Railway, Fly, Docker):
docker build -t gemini-company-office .
docker run -p 8080:8080 -e COMPANY_MCP_TOKEN="YOUR_SECRET" gemini-company-office

# Streamable HTTP MCP Endpoint (15 tools):
POST https://YOUR-DOMAIN/mcp
Authorization: Bearer YOUR_SECRET

# Legacy SSE MCP Endpoint:
GET https://YOUR-DOMAIN/sse?token=YOUR_SECRET`,
};

async function openDownloadModal() {
  els.downloadModal.classList.remove('hidden');
  try {
    const res = await fetch('./downloads/company-swarm-plugin-v3.0.0.zip', { method: 'HEAD' });
    if (res.ok && res.headers.get('content-type')?.includes('zip')) {
      els.dlFullLink.href = './downloads/company-swarm-plugin-v3.0.0.zip';
      els.dlFullLink.removeAttribute('target');
      els.dlFullLink.setAttribute('download', '');
    }
  } catch {}
  const activeTab = els.platformTabs.querySelector('.plat-tab.active')?.dataset.plat || 'gemini';
  els.platformSnippet.textContent = PLATFORM_SNIPPETS[activeTab] || PLATFORM_SNIPPETS.gemini;
}

// --- 3D Raycasting ---
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };
renderer.domElement.addEventListener('pointerdown', (e) => { downPos = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
  const r = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects([...chars.pickables, ...office.interactiveObjects], false);
  if (!hits.length) return;
  const d = hits[0].object.userData;
  if (d.interactiveType === 'agent') selectAgent(d.agentId);
  else if (d.interactiveType === 'whiteboard') { renderKanbanModal(); els.planModal.classList.remove('hidden'); }
  else if (d.interactiveType === 'empty_plot') { populateModals(); els.buildingModal.classList.remove('hidden'); }
  else if (d.interactiveType === 'company') focusRoom(d.companyId);
});

// --- UI & Command Menu Wiring ---
function openCmdMenu() { renderCommandMenuState(); els.cmdMenuModal.classList.remove('hidden'); }
els.btnCmdMenu.addEventListener('click', openCmdMenu);
els.btnDockToggle.addEventListener('click', () => { dockCollapsed = !dockCollapsed; renderAvatarDock(); });
document.getElementById('btn-board-expand').addEventListener('click', () => { els.boardDrawer.classList.toggle('hidden'); });
document.getElementById('btn-usage').addEventListener('click', openUsageModal);
document.getElementById('btn-staffer').addEventListener('click', () => {
  initStafferWizard();
  els.stafferForm.classList.remove('hidden');
  els.stafferReview.classList.add('hidden');
  els.stafferModal.classList.remove('hidden');
});

els.btnSprint.addEventListener('click', () => {
  sprintRunning = !sprintRunning;
  els.btnSprint.textContent = sprintRunning ? '⏸' : '▶';
  els.btnSprint.classList.toggle('running', sprintRunning);
  sendRpc('demo', { action: sprintRunning ? 'start' : 'stop', intervalMs: 6500 });
});

document.getElementById('cmd-team').addEventListener('click', () => {
  els.cmdMenuModal.classList.add('hidden');
  teamCloseDeptConfirmId = null;
  renderTeamModal();
  els.teamModal.classList.remove('hidden');
});
document.getElementById('cmd-hire').addEventListener('click', () => {
  els.cmdMenuModal.classList.add('hidden');
  populateModals();
  els.hireModal.classList.remove('hidden');
});
document.getElementById('cmd-building').addEventListener('click', () => {
  els.cmdMenuModal.classList.add('hidden');
  populateModals();
  els.buildingModal.classList.remove('hidden');
});
document.getElementById('cmd-plan').addEventListener('click', () => {
  els.cmdMenuModal.classList.add('hidden');
  renderKanbanModal();
  els.planModal.classList.remove('hidden');
});
document.getElementById('cmd-download').addEventListener('click', () => {
  els.cmdMenuModal.classList.add('hidden');
  openDownloadModal();
});
document.getElementById('cmd-reset').addEventListener('click', () => {
  els.cmdMenuModal.classList.add('hidden');
  sprintRunning = false;
  els.btnSprint.textContent = '▶';
  els.btnSprint.classList.remove('running');
  sendRpc('demo', { action: 'reset' });
});
els.cmdMenuModal.querySelectorAll('[data-mood]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const mood = btn.dataset.mood;
    office.setLightingMood(mood);
    document.body.dataset.lighting = mood;
    sendRpc('lighting', { lighting: mood });
    renderCommandMenuState();
  });
});
els.cmdPixel.addEventListener('click', () => { pixelMode = !pixelMode; applyPixelRatio(); });
els.cmdOrbit.addEventListener('click', () => {
  orbitUnlocked = !orbitUnlocked;
  controls.enableRotate = orbitUnlocked;
  if (!orbitUnlocked) focusRoom(activeCompanyFilter);
  renderCommandMenuState();
});
els.cmdAudio.addEventListener('click', () => {
  audioOn = audio.toggle();
  renderCommandMenuState();
});

els.btnBulkFire.addEventListener('click', () => {
  if (!teamSelectedIds.size) return;
  const ids = [...teamSelectedIds];
  teamSelectedIds.clear();
  sendRpc('bulk_fire_agents', { agentIds: ids, reason: 'Bulk dismissed from Team Manager' });
  audio.playChime(350, 0.04);
});

els.stafferForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const deliverables = [...document.querySelectorAll('input[name="stf-deliv"]:checked')].map((el) => el.value);
  const answers = {
    goal: els.stfGoal.value.trim(),
    projectType: selectedProjectType,
    deliverables,
    scope: els.stfScope.value,
    budget: els.stfBudget.value,
    leadership: els.stfLeadership.value,
  };
  stafferTradeoffs = buildTradeoffOptions(answers);
  const rec = stafferTradeoffs.find((o) => o.recommended) || stafferTradeoffs[0];
  selectedTradeoffId = rec.id;
  stafferPlan = structuredClone(rec.plan || recommendStaffing(answers));
  els.stafferForm.classList.add('hidden');
  els.stafferReview.classList.remove('hidden');
  renderStafferReview();
});
document.getElementById('btn-staffer-back').addEventListener('click', () => {
  els.stafferReview.classList.add('hidden');
  els.stafferForm.classList.remove('hidden');
});
document.getElementById('btn-staffer-apply').addEventListener('click', () => {
  if (!stafferPlan) return;
  sendRpc('apply_staffing', { payload: stafferPlan });
  els.stafferModal.classList.add('hidden');
  focusRoom('main-hq');
  audio.playChime(784, 0.05);
});

els.platformTabs.querySelectorAll('.plat-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    els.platformTabs.querySelectorAll('.plat-tab').forEach((t) => t.classList.toggle('active', t === tab));
    els.platformSnippet.textContent = PLATFORM_SNIPPETS[tab.dataset.plat] || '';
  });
});
document.getElementById('btn-copy-snippet').addEventListener('click', (e) => {
  navigator.clipboard?.writeText(els.platformSnippet.textContent || '').catch(() => {});
  e.target.textContent = 'Copied!';
  setTimeout(() => { e.target.textContent = 'Copy'; }, 1200);
});

document.querySelectorAll('[data-close-modal]').forEach((b) => {
  b.addEventListener('click', () => document.getElementById(b.dataset.closeModal).classList.add('hidden'));
});
document.querySelectorAll('.modal-backdrop').forEach((m) => {
  m.addEventListener('click', (e) => { if (e.target === m) m.classList.add('hidden'); });
});

els.bldgTemplate.addEventListener('change', () => {
  const tpl = snapshot?.companyTemplates?.[els.bldgTemplate.value];
  if (tpl) {
    document.getElementById('bldg-purpose').value = tpl.defaultPurpose;
    els.bldgColor.value = tpl.palette.accent;
    if (tpl.referenceArt && els.bldgPreview) els.bldgPreview.src = relUrl(tpl.referenceArt);
  }
});

els.hireForm.addEventListener('submit', (e) => {
  e.preventDefault();
  sendRpc('hire_agent', {
    payload: {
      name: document.getElementById('hire-name').value.trim(),
      companyId: els.hireCompany.value,
      rolePreset: els.hirePreset.value,
      personality: els.hirePersonality.value,
      title: document.getElementById('hire-title').value.trim(),
      llmModel: document.getElementById('hire-model').value,
      brief: document.getElementById('hire-brief').value.trim(),
    },
  });
  els.hireForm.reset();
  els.hireModal.classList.add('hidden');
  audio.playChime(740, 0.04);
});

els.buildingForm.addEventListener('submit', (e) => {
  e.preventDefault();
  sendRpc('create_company', {
    payload: {
      template: els.bldgTemplate.value,
      name: document.getElementById('bldg-name').value.trim(),
      purpose: document.getElementById('bldg-purpose').value.trim(),
      accentColor: els.bldgColor.value,
      spawnStarterTeam: document.getElementById('bldg-starter').checked,
    },
  });
  els.buildingForm.reset();
  els.buildingModal.classList.add('hidden');
  focusRoom('all');
  audio.playChime(659, 0.05);
});

els.btnFire.addEventListener('click', () => {
  if (!selectedAgentId) return;
  if (fireConfirmId !== selectedAgentId) { fireConfirmId = selectedAgentId; renderSelectedDrawer(); return; }
  const id = selectedAgentId;
  fireConfirmId = null;
  sendRpc('fire_agent', { agentId: id, reason: 'Dismissed from Inspector Card' });
  els.drawer.classList.add('closed');
  document.body.classList.remove('inspector-open');
  audio.playChime(392, 0.03);
});

document.getElementById('btn-close-drawer').addEventListener('click', () => {
  selectedAgentId = null;
  fireConfirmId = null;
  chars.setSelected(null);
  els.drawer.classList.add('closed');
  document.body.classList.remove('inspector-open');
  renderAvatarDock();
  focusRoom(activeCompanyFilter);
});

document.querySelectorAll('.drawer-tabs .tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.drawer-tabs .tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

document.getElementById('btn-copy-mention').addEventListener('click', (e) => {
  if (!selectedAgentId) return;
  navigator.clipboard?.writeText(`@${selectedAgentId}`).catch(() => {});
  e.target.textContent = 'Copied!';
  setTimeout(() => { e.target.textContent = 'Copy @mention'; }, 1200);
});

document.querySelectorAll('.quick-prompts .chip').forEach((chip) => {
  chip.addEventListener('click', () => { els.chatInput.value = chip.dataset.q; els.chatForm.requestSubmit(); });
});

els.chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!selectedAgentId) return;
  const message = els.chatInput.value.trim();
  if (!message) return;
  els.chatInput.value = '';
  sendRpc('chat', { agentId: selectedAgentId, message, forceDirective: els.chkDirective.checked });
  audio.playChime(880, 0.03);
});

document.querySelectorAll('[data-agent-action]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!selectedAgentId) return;
    const action = btn.dataset.agentAction;
    const partner = Object.keys(snapshot?.agents || {}).find((id) => id !== selectedAgentId && snapshot.agents[id].companyId !== snapshot.agents[selectedAgentId].companyId) || 'architect';
    sendRpc('agent_action', { agentId: selectedAgentId, action, to: action === 'handoff' ? partner : undefined });
  });
});

// Keyboard shortcuts: 1-5 Room tabs, Ctrl/Cmd+K Command Menu, Esc Close
window.addEventListener('keydown', (e) => {
  const tag = (e.target?.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (els.cmdMenuModal.classList.contains('hidden')) openCmdMenu();
    else els.cmdMenuModal.classList.add('hidden');
    return;
  }
  if (e.key === 'Escape') {
    const openModal = document.querySelector('.modal-backdrop:not(.hidden)');
    if (openModal) { openModal.classList.add('hidden'); return; }
    if (!els.drawer.classList.contains('closed')) {
      selectedAgentId = null;
      chars.setSelected(null);
      els.drawer.classList.add('closed');
      document.body.classList.remove('inspector-open');
      renderAvatarDock();
    }
    return;
  }
  if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
  const keyMap = { '1': 'main-hq', '2': 'ui-ux-studio', '3': 'game-dev-studio', '4': 'video-dev-studio', '5': 'all' };
  if (keyMap[e.key]) {
    e.preventDefault();
    focusRoom(keyMap[e.key]);
  }
});

window.addEventListener('resize', () => {
  updateOrthoCamera(currentFrustumSize);
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
let elapsed = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  if (cameraAnim) {
    cameraAnim.elapsed += dt;
    const t = Math.min(1, cameraAnim.elapsed / cameraAnim.duration);
    const ease = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(cameraAnim.startPos, cameraAnim.endPos, ease);
    controls.target.lerpVectors(cameraAnim.startTarget, cameraAnim.endTarget, ease);
    camera.zoom = cameraAnim.startZoom + (1 - cameraAnim.startZoom) * ease;
    updateOrthoCamera(cameraAnim.startFrustum + (cameraAnim.endFrustum - cameraAnim.startFrustum) * ease);
    if (t >= 1) cameraAnim = null;
  }
  controls.update();
  office.updateEnvironment(dt, elapsed, snapshot);
  chars.update(dt, camera, window.innerWidth, window.innerHeight, snapshot?.companyZoneTargets, activeCompanyFilter);
  renderer.render(scene, camera);
}

async function boot() {
  try {
    applyPixelRatio();
    chars.loadModel('./assets/models/agency-creative.glb').catch(() => {});
    chars.loadModel('./assets/models/specialist.glb').catch(() => {});
    chars.loadModel('./assets/models/overflow-dev.glb').catch(() => {});
    let initial = null;
    try {
      const res = await fetch('./api/state', { cache: 'no-store' });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) initial = await res.json();
    } catch {}
    if (initial) {
      applySnapshot(initial);
      connectWebSocket();
    } else {
      staticSim = createStaticCampusSim(handleEvent);
      applySnapshot(staticSim.getSnapshot());
      els.wsIndicator.className = 'ws-dot online';
      els.wsIndicator.title = 'Interactive Browser Sandbox (GitHub Pages)';
    }
    focusRoom(snapshot?.companies?.['main-hq'] ? 'main-hq' : 'all');
  } catch (err) {
    console.error('[company-office] Boot failed:', err);
  } finally {
    setTimeout(() => els.loading.classList.add('done'), 360);
  }
  animate();
}
boot();
