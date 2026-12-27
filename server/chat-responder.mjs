// Dual-Mode 1-on-1 Private Desk Chat Responder:
// 1) Instant (<150ms) grounded first-person telemetry reply from live agent state.
// 2) Actionable directives automatically queue into pendingDirectives for real Antigravity swarm agents.

const ACTION_VERBS =
  /\b(add|fix|change|update|refactor|build|create|implement|remove|delete|move|switch|prioritize|write|test|run|deploy|push|commit|rename|optimize|patch|investigate|debug|install|review|summon|call|go to)\b/i;

function isStatusQuestion(text) {
  const t = text.trim();
  if (t.endsWith('?') && !/\b(can you|could you|please)\s+(add|fix|change|update|refactor|build|create|implement|remove|move|run)/i.test(t)) {
    return true;
  }
  return /\b(what are you|status|progress|doing|working on|blocker|blocked|diff|screen|file|criteria|story|stories|plan|why|how|who|tell me|show me|explain)\b/i.test(t);
}

export function isActionableDirective(text, forceDirective = false) {
  if (forceDirective) return true;
  const t = String(text || '').trim();
  if (!t) return false;
  if (isStatusQuestion(t) && !/\b(please|can you|could you)\s+(add|fix|change|refactor|build|create|implement|run|test)\b/i.test(t)) {
    return false;
  }
  return ACTION_VERBS.test(t);
}

function formatStories(stories = []) {
  if (!stories.length) return 'no specific story cards assigned yet';
  return stories
    .slice(0, 3)
    .map((s) => `${s.id} "${s.title}" [${s.status.replace('_', ' ')}]`)
    .join('; ');
}

function personalityPrefix(agent) {
  switch (agent.personality) {
    case 'cozy-mentor': return '🌿 ';
    case 'blunt-critic': return '🔥 ';
    case 'socratic-challenger': return '🤔 ';
    default: return '';
  }
}

function personalityTone(agent) {
  if (agent.personality === 'blunt-critic') return 'Direct, zero-fluff, hunting failure modes:';
  if (agent.personality === 'socratic-challenger') return 'Quick check before we lock this in:';
  if (agent.personality === 'cozy-mentor') return 'Happy to walk through it calmly:';
  return '';
}

export function buildInstantReply(agent, storeState, userMessage, directiveQueued) {
  const lower = userMessage.trim().toLowerCase();
  const assignedStories = (storeState.plan?.stories || []).filter((s) => s.owner === agent.id);
  const recent = (agent.recentEvents || []).slice(0, 3);
  const screenPreview = (agent.screenLines || []).slice(0, 4).join(' | ');
  const recentMentions = (storeState.boardMessages || [])
    .filter((m) => m.from === agent.id || m.to === agent.id)
    .slice(0, 2);
  const pfx = personalityPrefix(agent);
  const poSync = directiveQueued && agent.id !== 'po'
    ? `\n\n📝 [PO Maya Sync] Logged directive \`${directiveQueued.id}\` under @${agent.id} (${storeState.project?.phase || 'Active Sprint'}).`
    : '';

  if (directiveQueued) {
    return `${pfx}Got it — queued **"${userMessage.trim()}"** directly into my swarm inbox (ID \`${directiveQueued.id}\`) as **${agent.name} (${agent.title})**. Current focus: **${agent.currentActivity}** on \`${agent.activeFile}\`.${poSync}`;
  }

  if (lower.startsWith('!cost') || /\b(usage|token|cost|spend|price|budget|billing)\b/i.test(lower)) {
    const u = agent.usage || {};
    return `${pfx}Live usage on **${agent.llmModel}**: **${(u.totalTokens || 0).toLocaleString()}** total tokens (${(u.inputTokens || 0).toLocaleString()} in / ${(u.outputTokens || 0).toLocaleString()} out / ${(u.cacheReadTokens || 0).toLocaleString()} cached), **${u.toolCalls || 0}** tool calls, **$${(u.estimatedCostUsd || 0).toFixed(4)}** est. cost, and **${u.idleZeroTokenSeconds || 0}s** parked at **0 tokens**!`;
  }

  if (lower.startsWith('!board')) {
    const stories = storeState.plan?.stories || [];
    const cols = ['backlog', 'in_progress', 'qa', 'done'].map((k) => {
      const items = stories.filter((s) => s.status === k).map((s) => `${s.id}(@${s.owner})`).join(', ') || '—';
      return `**${k.toUpperCase()}**: ${items}`;
    });
    return `${pfx}Kanban Board (${storeState.project?.name || 'HQ'}):\n${cols.join(' | ')}`;
  }

  if (lower.startsWith('!standup')) {
    const active = Object.values(storeState.agents || {}).filter((a) => a.status === 'working' || a.status === 'war_room').length;
    const parked = Object.values(storeState.agents || {}).filter((a) => a.status === 'waiting').length;
    return `${pfx}**Standup (${storeState.project?.phase || 'Active Sprint'})**: ${active} active, ${parked} parked (0 tok). My slice: **${agent.currentActivity}** (\`${agent.activeFile}\`).`;
  }

  if (lower.startsWith('!grill')) {
    return `${pfx}**${agent.name} Deep-Grill (3 Qs)**:\n1. What is the single non-negotiable DoD check for this slice?\n2. What should we explicitly cut so we keep token spend low?\n3. Which failure mode scares you most if this ships today?`;
  }

  if (lower.startsWith('!options')) {
    return `${pfx}3-Tier Staffing Trade-Offs:\n• **Option A (Best Usage)**: lean hands-first crew, lowest cost.\n• **Option B (Balanced Mid [Recommended])**: Brain leads + targeted Hands + QA.\n• **Option C (Best Time)**: parallel multi-dept sprint, fastest delivery.`;
  }

  if (lower.startsWith('!pitch')) {
    return `${pfx}**3-Option Pitch** — (1) Lean thin slice, (2) Balanced modular seam [Rec], (3) Bold full-craft path.\n🔥 **@critic Calcifer check**: watch for scope bloat, unowned edge cases, and skipping Wave-3 real tests!`;
  }

  if (lower.startsWith('!handoff')) {
    const stories = storeState.plan?.stories || [];
    const activeAgents = Object.values(storeState.agents || {}).filter((a) => a.status !== 'waiting').map((a) => `@${a.id}`).join(', ') || `@${agent.id}`;
    const open = stories.filter((s) => s.status !== 'done').map((s) => `${s.id}[${s.status}](@${s.owner})`).join(', ') || 'none';
    return `${pfx}**Fresh-Chat Handoff Note** (paste into a new chat):\n\`\`\`\n/company Continue ${storeState.project?.name || 'Studio HQ'} from handoff:\n- Phase: ${storeState.project?.phase || 'Active Sprint'} | Active Crew: ${activeAgents}\n- Open Stories: ${open}\n- Focus: ${agent.currentActivity} (${agent.activeFile})\n\`\`\``;
  }

  if (lower.startsWith('!campus') || lower.startsWith('!office')) {
    return `${pfx}2.5D Pixel Art Campus controls: keys **1–5** switch rooms (\`1 Software\`, \`2 UI/UX\`, \`3 Game\`, \`4 Video\`, \`5 All\`), **Ctrl/Cmd+K** opens Command Menu, **🧠 Staff** compares 3 tiers, and **⚡ Cost** shows live usage!`;
  }

  if (/\b(block|stuck|error|issue|problem|fail)\b/i.test(lower)) {
    if (agent.status === 'error') {
      return `${pfx}Hit a snag on \`${agent.activeFile}\`: **${agent.currentActivity}**. Check Live Screen for exact error lines or send a directive to pivot.`;
    }
    if (agent.status === 'waiting') {
      return `${pfx}No blockers — parked in the Lounge at **0 tokens** waiting for the next \`@${agent.id}\` handoff.`;
    }
    return `${pfx}No blockers! \`${agent.activeFile}\` is healthy (${agent.stepsCount} steps logged; ${formatStories(assignedStories)}).`;
  }

  if (/\b(diff|code|screen|terminal|file|show)\b/i.test(lower)) {
    return `${pfx}My ${agent.screenType.toUpperCase()} monitor shows \`${agent.screenTitle}\`: \`${screenPreview || 'Ready for input'}\`.`;
  }

  if (/\b(story|stories|criteria|acceptance|plan|kanban)\b/i.test(lower)) {
    const criteria = assignedStories[0]?.acceptance?.join('; ');
    return `${pfx}In **${storeState.project?.phase || 'Active Sprint'}**, I own: ${formatStories(assignedStories)}.${criteria ? ` Checks: ${criteria}.` : ''}`;
  }

  if (/\b(team|handoff|board|mention|talking)\b/i.test(lower)) {
    if (!recentMentions.length) {
      return `${pfx}No recent \`@mentions\` yet — focused on **${agent.currentActivity}**.`;
    }
    return `${pfx}Latest board traffic: ${recentMentions.map((m) => `\`@${m.from}\`: "${m.text}"`).join(' • ')}.`;
  }

  const lastLog = recent[0]?.text ? ` Recent: ${recent[0].text}.` : '';
  const coName = storeState.companies?.[agent.companyId]?.name || 'Software Development HQ';
  const tone = personalityTone(agent);
  const zoneLabel = agent.targetZone === 'war_room'
    ? `in the ${coName} War Room`
    : agent.targetZone === 'lounge'
      ? `parked in the ${coName} Lounge (0 tokens)`
      : `at my desk inside **${coName}**`;

  return `${pfx}${tone ? `${tone} ` : ''}I'm **${agent.name}** (${agent.title}), ${zoneLabel}, working on **${agent.currentActivity}** (\`${agent.activeFile}\`, ${agent.llmModel}).${lastLog} Try \`!cost\`, \`!board\`, \`!grill\`, or \`!pitch\`!`;
}

export async function optionalGeminiEnhance(agent, storeState, userMessage, fallbackReply) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || process.env.COMPANY_DISABLE_GEMINI_CHAT === '1') {
    return fallbackReply;
  }
  const model = process.env.GEMINI_CHAT_MODEL || 'gemini-2.5-flash';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1600);
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const prompt = [
      `You are ${agent.name}, ${agent.title} (personality: ${agent.personality || 'pragmatic-builder'}, voice: ${agent.voiceTone}) inside a live 2.5D pixel-art AI company studio.`,
      `Current status: ${agent.status} | Activity: ${agent.currentActivity} | File: ${agent.activeFile}.`,
      `Screen lines:\n${(agent.screenLines || []).slice(0, 8).join('\n')}`,
      `User asks you 1-on-1: "${userMessage}"`,
      `Reply in first person in 2-3 concise sentences grounded ONLY in the telemetry above. Do not invent unseen code.`,
    ].join('\n');
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      signal: controller.signal,
    });
    if (!res.ok) return fallbackReply;
    const json = await res.json();
    const candidate = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    return candidate ? candidate.trim() : fallbackReply;
  } catch {
    return fallbackReply;
  } finally {
    clearTimeout(timer);
  }
}

export async function handleAgentChat(store, agentId, { message, forceDirective = false } = {}) {
  const start = Date.now();
  const agent = store.ensureAgent(agentId);
  const text = String(message || '').trim();
  if (!text) {
    throw new Error('Message cannot be empty');
  }

  const actionable = isActionableDirective(text, Boolean(forceDirective));
  const directive = actionable ? store.queueDirective(agent.id, text) : null;

  const userMsg = store.appendChatMessage(agent.id, {
    sender: 'user',
    text,
    deliveryStatus: directive ? 'queued' : 'instant',
    directiveId: directive ? directive.id : null,
  });

  const baseReply = buildInstantReply(agent, store.state, text, directive);
  const replyText = actionable ? baseReply : await optionalGeminiEnhance(agent, store.state, text, baseReply);

  const agentMsg = store.appendChatMessage(agent.id, {
    sender: 'agent',
    text: replyText,
    deliveryStatus: directive ? 'queued' : 'instant',
    directiveId: directive ? directive.id : null,
  });

  // Trigger brief WaveTalk greeting reaction in 3D office
  store.emitEvent('agent:wave', { agentId: agent.id });

  return {
    agentId: agent.id,
    userMessage: userMsg,
    agentMessage: agentMsg,
    directive,
    latencyMs: Date.now() - start,
  };
}
