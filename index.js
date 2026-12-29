import fs from 'node:fs';
import path from 'node:path';

export const name = 'live-compact-panel';
export const inject = ['webServer', 'connection'];

const ROUTE = '/live-compact-panel';
const TAIL_BYTES = 8 * 1024 * 1024;
const MAX_MAINTENANCE = 4;

/// 阈值兜底值：与 dsh-live-compact 1.2.3 的默认一致；档案补丁里的显式值优先。
const FALLBACK_THRESHOLDS = {
  minTokens: 20000,
  keepRoundTokens: 32000,
  midTurn: 48000,
  chunkMin: 1000,
  chunkMax: 32000,
  bigGate: 650000,
  retainTokens: 8192,
  thresholdRatio: 0.8,
  headroomTokens: 65536,
};

/// 当前路由的窗口与输出预留：1,000,000 窗口、393,216 输出上限（magpie 的 defaultMaxTokens）、65,536 预留。
const ROUTE_WINDOW = 1000000;
const ROUTE_OUTPUT_RESERVE = 393216;
const PRESSURE_HEADROOM = 65536;

/// 压缩数据根目录：优先 DSH_HOME，退化为 profile 目录的上一级 data。
function resolveDataHome() {
  const fromEnv = process.env.DSH_HOME;
  if (fromEnv && fromEnv.length > 0) return fromEnv;
  const profileDir = process.env.DSH_PROFILE_DIR;
  if (profileDir && profileDir.length > 0) return path.resolve(profileDir, '..', '..');
  return null;
}

function readJsonFile(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/// 只读文件尾部若干字节，避免整份决策日志进入内存。
function readTailLines(file, maxBytes) {
  let handle;
  try {
    const stat = fs.statSync(file);
    const start = Math.max(0, stat.size - maxBytes);
    const length = stat.size - start;
    if (length <= 0) return [];
    const buffer = Buffer.alloc(length);
    handle = fs.openSync(file, 'r');
    fs.readSync(handle, buffer, 0, length, start);
    const lines = buffer.toString('utf8').split('\n');
    if (start > 0) lines.shift();
    return lines.filter((line) => line.trim().length > 0);
  } catch {
    return [];
  } finally {
    if (handle !== undefined) {
      try {
        fs.closeSync(handle);
      } catch {
        /* 已关闭 */
      }
    }
  }
}

function parseJsonLines(lines) {
  const rows = [];
  for (const line of lines) {
    try {
      rows.push(JSON.parse(line));
    } catch {
      /* 截断的尾行直接跳过 */
    }
  }
  return rows;
}

/// 统计某个会话的 shadow 归档占用。
function directoryUsage(directory) {
  try {
    const entries = fs.readdirSync(directory, { withFileTypes: true });
    let files = 0;
    let bytes = 0;
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      files += 1;
      try {
        bytes += fs.statSync(path.join(directory, entry.name)).size;
      } catch {
        /* 归档可能正被轮转 */
      }
    }
    return { files, bytes };
  } catch {
    return { files: 0, bytes: 0 };
  }
}

function pickDecision(row) {
  return {
    ts: row.ts ?? null,
    phase: row.phase ?? null,
    kind: row.kind ?? null,
    result: row.result ?? null,
    trigger: row.trigger ?? null,
    reason: row.reason ?? null,
    subReason: row.subReason ?? null,
    before: typeof row.before === 'number' ? row.before : null,
    after: typeof row.after === 'number' ? row.after : null,
    saved: typeof row.saved === 'number' ? row.saved : null,
    tokens: typeof row.tokens === 'number' ? row.tokens : null,
    totalTokens: typeof row.totalTokens === 'number' ? row.totalTokens : null,
    ingressSavedTokens: typeof row.ingressSavedTokens === 'number' ? row.ingressSavedTokens : null,
    durationMs: typeof row.durationMs === 'number' ? row.durationMs : null,
    startedTs: row.startedTs ?? null,
    turn: typeof row.turn === 'number' ? row.turn : null,
    target: row.target ?? null,
    removedTokens: typeof row.removedTokens === 'number' ? row.removedTokens : null,
    summaryTokens: typeof row.summaryTokens === 'number' ? row.summaryTokens : null,
    removedSummaryTokens: typeof row.removedSummaryTokens === 'number' ? row.removedSummaryTokens : null,
    removedSummaryCount: typeof row.removedSummaryCount === 'number' ? row.removedSummaryCount : null,
    compactionOutputTokens: typeof row.compactionOutputTokens === 'number' ? row.compactionOutputTokens : null,
    pool: row.pool ?? null,
  };
}

/// 官方摘要在日志里是 started / usable 两条，这里合并成一条并算耗时；pre-slimmed 只是内部预处理，不单独展示。
function mergeOfficialSummaries(rows) {
  const out = [];
  let pending = null;
  for (const row of rows) {
    if (row.phase === 'official-summary') {
      if (row.result === 'pre-slimmed') continue;
      if (row.result === 'started') {
        if (pending) out.push(pickDecision(pending));
        pending = row;
        continue;
      }
      if (row.result === 'usable') {
        const startTs = pending ? Date.parse(pending.ts ?? '') : NaN;
        const endTs = Date.parse(row.ts ?? '');
        const durationMs = pending && Number.isFinite(startTs) && Number.isFinite(endTs) ? Math.max(0, endTs - startTs) : null;
        out.push({ ...pickDecision(row), result: 'completed', startedTs: pending?.ts ?? null, durationMs });
        pending = null;
        continue;
      }
      if (pending) {
        out.push(pickDecision(pending));
        pending = null;
      }
      out.push(pickDecision(row));
      continue;
    }
    if (pending) {
      out.push(pickDecision(pending));
      pending = null;
    }
    out.push(pickDecision(row));
  }
  if (pending) out.push({ ...pickDecision(pending), result: 'running' });
  return out;
}

/// 读取档案补丁里 compaction-spine 行的显式数字配置，让面板显示的值与真实生效值一致。
function candidatePatchFiles() {
  const files = [];
  const profileDir = process.env.DSH_PROFILE_DIR;
  if (profileDir) files.push(path.join(profileDir, 'cordis.patch.yml'));
  const home = resolveDataHome();
  if (home) {
    try {
      for (const entry of fs.readdirSync(path.join(home, 'profiles'), { withFileTypes: true })) {
        if (entry.isDirectory()) files.push(path.join(home, 'profiles', entry.name, 'cordis.patch.yml'));
      }
    } catch {
      /* 没有 profiles 目录时忽略 */
    }
  }
  return files;
}

function parsePatchOverrides(text) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) => /^\s*-\s*id:\s*compaction-spine\b/.test(line));
  if (start < 0) return {};
  const values = {};
  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (/^\s*-\s*(?:id|name):/.test(line)) break;
    const match = /^\s+([A-Za-z][A-Za-z0-9]*):\s*(.+?)\s*$/.exec(line);
    if (!match) continue;
    const raw = match[2];
    if (/^-?\d+(?:\.\d+)?$/.test(raw)) values[match[1]] = Number(raw);
    else if (/^(?:true|false)$/.test(raw)) values[match[1]] = raw === 'true';
    else if (/^["']?[\w.-]+["']?$/.test(raw)) values[match[1]] = raw.replace(/^["']|["']$/g, '');
  }
  return values;
}

function readPatchOverrides() {
  for (const file of candidatePatchFiles()) {
    try {
      const values = parsePatchOverrides(fs.readFileSync(file, 'utf8'));
      if (Object.keys(values).length > 0) return values;
    } catch {
      /* 文件不可读时试下一个 */
    }
  }
  return {};
}

/// 面板用的阈值阶梯：官方触发点按 floor(min(W × 0.8, W − O − B)) 计算。
function computeThresholds(model) {
  const overrides = readPatchOverrides();
  const pick = (key) => (typeof overrides[key] === 'number' ? overrides[key] : FALLBACK_THRESHOLDS[key]);
  const ratio = pick('thresholdRatio');
  // DSH 0.4 起官方压力按整窗计算：min(W × ratio, W − headroom)，不再先扣输出预留（0.3 才是 W − O − B）。
  const headroom = pick('headroomTokens');
  const officialTrigger = Math.floor(Math.min(ROUTE_WINDOW * ratio, ROUTE_WINDOW - headroom));
  // 阶段折叠没有固定百分比阈值：经济路径看 λ，压力阀看 usableWindow 减刹车余量。
  const conservatism = overrides.foldConservatism ?? 'auto';
  const lambda = typeof conservatism === 'number' && conservatism > 0
    ? conservatism
    : conservatism === 'light' ? 2
      : conservatism === 'standard' ? 1
        : (/\b(?:flash|lite|mini|haiku|nano|small|step-5)\b/i.test(model ?? '') ? 2 : 1);
  const hysteresis = typeof overrides.activeWorkHysteresis === 'number' && overrides.activeWorkHysteresis > 0
    ? overrides.activeWorkHysteresis
    : 2;
  const usableWindow = Math.max(Math.floor(ROUTE_WINDOW * 0.5), ROUTE_WINDOW - ROUTE_OUTPUT_RESERVE);
  const marginLow = 12000;
  const marginHigh = Math.min(Math.round(0.35 * usableWindow), 24000);
  return {
    window: ROUTE_WINDOW,
    outputReserve: ROUTE_OUTPUT_RESERVE,
    headroom,
    thresholdRatio: ratio,
    officialTrigger,
    minTokens: pick('minTokens'),
    keepRoundTokens: pick('keepRoundTokens'),
    midTurn: pick('midTurn'),
    chunkMin: pick('chunkMin'),
    chunkMax: pick('chunkMax'),
    bigGate: pick('bigGate'),
    retainTokens: pick('retainTokens'),
    fold: {
      conservatism,
      lambda,
      hysteresis,
      usableWindow,
      urgentLow: usableWindow - marginHigh,
      urgentHigh: usableWindow - marginLow,
    },
  };
}

/// 只统计当前会话：折叠次数取自 phase=cut 且已提交的决策，省下 token 为其 saved 之和。
function collectSessionStats(sessionId) {
  const home = resolveDataHome();
  if (!home) return { ok: false, error: 'DSH_HOME 与 DSH_PROFILE_DIR 都不可用' };
  const shadowDir = path.join(home, 'compaction-spine', 'shadow');
  const rows = parseJsonLines(readTailLines(path.join(shadowDir, 'spine-decisions.jsonl'), TAIL_BYTES))
    .filter((row) => !sessionId || row.sid === sessionId);
  const cuts = rows.filter((row) => row.phase === 'cut' && row.result === 'committed');
  const ingress = rows.filter((row) => row.kind === 'ingress-offload');
  const sum = (list, key) => list.reduce((total, row) => total + (typeof row[key] === 'number' ? row[key] : 0), 0);
  const withContext = [...rows].reverse().find((row) => typeof row.after === 'number' || typeof row.totalTokens === 'number');
  const lastOfficial = [...rows].reverse().find((row) => row.phase === 'official-summary' && row.result === 'usable');
  const officialTs = lastOfficial ? Date.parse(lastOfficial.ts ?? '') : 0;
  const contextTs = withContext ? Date.parse(withContext.ts ?? '') : 0;
  // 官方摘要记录不带 token 数；摘要之后的第一条带数字的记录出来前，旧数字不能当现值用。
  const contextStale = officialTs > contextTs;
  const lastKnownContext = withContext ? (withContext.after ?? withContext.totalTokens ?? null) : null;
  const engineRow = [...rows].reverse().find((row) => row.engine) ?? null;
  const maintenanceRows = parseJsonLines(readTailLines(path.join(shadowDir, 'spine-maintenance.jsonl'), TAIL_BYTES))
    .filter((row) => !sessionId || row.sid === sessionId);
  const maintenance = maintenanceRows.slice(-MAX_MAINTENANCE)
    .map((row) => ({ ts: row.ts ?? null, trigger: row.trigger ?? null, result: row.result ?? null, cuts: row.cuts ?? null }));
  // 决策行本身不带轮次：用同会话维护日志里的 turn 按时间就近归属（取 ts ≤ 决策 ts 的最近一条）。
  const turnMarks = maintenanceRows
    .filter((row) => typeof row.turn === 'number' && typeof row.ts === 'string')
    .map((row) => ({ ts: Date.parse(row.ts), turn: row.turn }))
    .filter((mark) => Number.isFinite(mark.ts))
    .sort((a, b) => a.ts - b.ts);
  const turnAt = (tsMs) => {
    let low = 0;
    let high = turnMarks.length - 1;
    let found = null;
    while (low <= high) {
      const mid = (low + high) >> 1;
      if (turnMarks[mid].ts <= tsMs) {
        found = turnMarks[mid].turn;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    return found;
  };
  const rowsWithTurn = rows.map((row) => ({ ...row, turn: turnAt(Date.parse(row.ts ?? '')) }));
  const hostStats = readJsonFile(path.join(shadowDir, 'spine-stats.json'));
  return {
    ok: true,
    scope: 'session',
    sessionId: sessionId ?? null,
    engine: engineRow?.engine ?? null,
    model: engineRow?.model ?? null,
    provider: engineRow?.provider ?? null,
    cuts: cuts.length,
    savedTokens: sum(cuts, 'saved'),
    ingressCount: ingress.length,
    ingressSavedTokens: sum(ingress, 'ingressSavedTokens'),
    contextTokens: contextStale ? null : lastKnownContext,
    contextLastKnown: lastKnownContext,
    contextStale,
    decisions: mergeOfficialSummaries(rowsWithTurn).filter((row) => row.phase !== 'engine'),
    maintenance,
    sessionShadow: sessionId ? directoryUsage(path.join(shadowDir, sessionId)) : directoryUsage(shadowDir),
    hostStats: hostStats ? { cuts: hostStats.cuts ?? null, savedTokens: hostStats.savedTokens ?? null } : null,
    thresholds: computeThresholds(engineRow?.model ?? null),
  };
}

function allowRequest(ctx, req) {
  const connection = ctx.connection;
  if (connection && typeof connection.requestRejection === 'function') {
    return connection.requestRejection.call(connection, req) === undefined;
  }
  return true;
}

function writeJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(payload));
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/// 读取请求体（限制 64KB），解析失败返回 null。
async function readJsonBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 64 * 1024) return null;
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  } catch {
    return null;
  }
}

const MANUAL_FOLD_PROMPT = [
  '【手动阶段折叠】请立即按本条请求末尾的 <live_compact_notice> 执行一次 L3 阶段折叠：',
  '只调用一次 live_compact_context（action=\'fold\'），按通知列出的区间提交，最多 5 个 changes；',
  '摘要按通知里的保真合同写，保留编号、数字、单位、路径与未决问题。',
  '不要调用其它工具。若没有收到折叠通知，直接回复「当前没有可折叠的内容」即可。',
].join('\n');

/// 记录一次手动折叠的探测结果，方便在失败时定位是引擎、会话状态还是控制器的问题。
function noteFoldProbe(record) {
  try {
    const home = resolveDataHome();
    if (!home) return;
    const directory = path.join(home, 'compaction-spine');
    fs.mkdirSync(directory, { recursive: true });
    const file = path.join(directory, 'manual-fold-debug.jsonl');
    if (fs.existsSync(file) && fs.statSync(file).size > 512 * 1024) fs.truncateSync(file, 0);
    fs.appendFileSync(file, `${JSON.stringify({ ts: new Date().toISOString(), ...record })}\n`);
  } catch {
    /* 诊断日志不可写时不影响折叠 */
  }
}

/// 收集所有可能接管会话的压缩引擎：根服务 + 每个插件 fiber 在其自身作用域里解析到的 compaction。
/// 预设/子代理会话可能挂在隔离子上下文里，根 ctx 只能看到根引擎。
function collectCompactionEngines(ctx, rootEngine) {
  const engines = new Set();
  const add = (value) => {
    if (!value || typeof value !== 'object') return;
    let target = value;
    try {
      const original = value[Symbol.for('cordis.original')];
      if (original && typeof original === 'object') target = original;
    } catch {
      /* 忽略代理读取失败 */
    }
    try {
      if (target.sessionState instanceof Map) engines.add(target);
    } catch {
      /* 非引擎对象跳过 */
    }
  };
  add(rootEngine);
  try {
    for (const runtime of ctx.registry?.values?.() ?? []) {
      for (const fiber of runtime.fibers ?? []) {
        try {
          add(fiber.ctx?.get?.('compaction'));
        } catch {
          /* 未注入 compaction 的 fiber 跳过 */
        }
      }
    }
  } catch {
    /* 注册表不可遍历时保留根引擎 */
  }
  return engines;
}

/// 给阶段折叠控制器装一次性强制：下一次请求组装时把已完成的工作组全部授权，
/// 再由 sessionController.prompt 触发一回合，模型会按通知调用 live_compact_context。
async function manualStageFold(ctx, sessionId) {
  if (!sessionId) return { ok: false, code: 'bad-request', error: '缺少 sessionId' };
  const agents = ctx.get('agents');
  const liveAgent = agents?.get?.(sessionId);
  if (liveAgent?.status && liveAgent.status !== 'idle') {
    return { ok: false, code: 'busy', error: '当前会话正在运行，请等这一轮结束后再点' };
  }
  const rootEngine = ctx.get('compaction');
  if (!rootEngine || !(rootEngine.sessionState instanceof Map)) {
    return { ok: false, code: 'no-engine', error: '未找到 dsh-live-compact 压缩引擎' };
  }
  // 同一条链路可能有多个引擎（根引擎 + 预设/子代理引擎），找真正持有该会话状态的那个。
  const engines = collectCompactionEngines(ctx, rootEngine);
  const derefAgent = (value) => (typeof value?.deref === 'function' ? value.deref() : value);
  const holders = [];
  for (const candidate of engines) {
    const found = candidate?.sessionState?.get?.(sessionId);
    if (found) holders.push([candidate, found]);
  }
  if (holders.length === 0) {
    noteFoldProbe({
      sid: sessionId,
      result: 'no-state',
      engines: engines.size,
      rootEngine: rootEngine.constructor?.name ?? null,
      rootStates: rootEngine.sessionState.size,
      engineStates: [...engines].map((engine) => engine.sessionState?.size ?? -1),
    });
    return { ok: false, code: 'no-state', error: '压缩引擎里还没有这个会话的状态，先正常对话一轮再试' };
  }
  const owns = ([engine, holder]) => {
    try {
      const session = derefAgent(holder.liveAgent)?.session;
      return Boolean(session) && engine.ownsSession?.(session) === true;
    } catch {
      return false;
    }
  };
  const [stateEngine, state] =
    holders.find((entry) => owns(entry) && entry[1].penro) ??
    holders.find((entry) => owns(entry)) ??
    holders.find((entry) => entry[1].penro) ??
    holders[0];
  const agent = derefAgent(state.liveAgent) ?? liveAgent;
  if (!agent) return { ok: false, code: 'no-agent', error: '当前会话不在运行中，无法触发阶段折叠' };
  if (agent.status && agent.status !== 'idle') {
    return { ok: false, code: 'busy', error: '当前会话正在运行，请等这一轮结束后再点' };
  }
  const sessionController = ctx.get('sessionController');
  if (!sessionController?.prompt) {
    return { ok: false, code: 'no-session-controller', error: '宿主未提供 sessionController，无法触发回合' };
  }

  const owner = { state: 'waiting', rangeCount: 0, controller: null, installed: false, capture: null };
  const install = (controller) => {
    if (!controller?.policy?.decide || controller.__manualFold) return false;
    const policy = controller.policy;
    const originalDecide = policy.decide;
    function restore() {
      if (policy.decide === wrapper) policy.decide = originalDecide;
      if (controller.__manualFold === owner) controller.__manualFold = null;
    }
    owner.restore = restore;
    function wrapper(nodes, latestTokens, opts) {
      const decision = originalDecide.call(this, nodes, latestTokens, opts);
      if (owner.state !== 'waiting' || !opts || opts.deferNotice !== true) return decision;
      const inv = decision?.inventory;
      if (!inv || !Array.isArray(inv.completedNodes)) return decision;
      const completed = inv.completedNodes.filter((node) => node.foldable !== false);
      const ids = completed.map((node) => node.id);
      const removable = completed.reduce((sum, node) => sum + (Number(node.tokens) || 0), 0);
      // 不管成功与否都只改写一次：后续请求恢复引擎原本的经济判定。
      owner.state = ids.length > 0 && removable > 0 ? 'used' : 'empty';
      owner.rangeCount = ids.length;
      restore();
      if (owner.state !== 'used') return decision;
      decision.shouldNotify = true;
      decision.mode = 'done';
      decision.urgent = false;
      decision.piggybackFold = false;
      decision.foldOnlyAuthorized = false;
      decision.removableTokens = removable;
      decision.candidateIds = ids;
      decision.authorizedIds = ids;
      decision.authorizedWorkIds = ids;
      decision.authorizedSummaryIds = [];
      decision.allowedUpToId = ids[ids.length - 1];
      return decision;
    }
    policy.decide = wrapper;
    controller.__manualFold = owner;
    owner.controller = controller;
    owner.installed = true;
    // 清掉让 offer() 提前返回的冷却字段；真正的拦截仍由 live-compact 的区间校验负责。
    controller.foldPausedForTurn = false;
    controller.foldCooldownUntilStep = 0;
    controller.turnFoldRejections = 0;
    controller.consecutiveFoldRejections = 0;
    controller.noticeCooldown = 0;
    controller.urgentCooldown = 0;
    controller.postFoldUntil = 0;
    return true;
  };

  const existing = state.penro;
  noteFoldProbe({
    sid: sessionId,
    result: existing ? 'has-controller' : 'capture',
    engines: engines.size,
    hasPenro: Boolean(existing),
    hasPolicy: Boolean(existing?.policy?.decide),
  });
  if (existing) {
    if (existing.__manualFold) {
      return { ok: false, code: 'pending', error: '已有一次手动折叠正在等待执行，请稍候' };
    }
    if (!install(existing)) {
      return { ok: false, code: 'no-controller', error: '阶段折叠控制器不可用，请先正常对话一轮再试' };
    }
  } else {
    // 控制器会在该会话下一次请求组装时创建。sessionController 会先调 engine.stateFor(agent)，
    // 而 stateFor 可能因会话对象变化把 state 整个换新，所以既要拦截当前 state，也要拦截
    // stateFor 的返回值，在新 state 上装一次性的 penro 属性捕获。
    const captures = [];
    const attachCapture = (target) => {
      if (!target || owner.installed) return;
      const current = target.penro;
      if (current) {
        if (!install(current)) owner.state = 'failed';
        return;
      }
      if (captures.some((item) => item.target === target)) return;
      let captured;
      function getter() {
        return captured;
      }
      function setter(value) {
        captured = value;
        if (!value) return;
        try {
          Object.defineProperty(target, 'penro', { configurable: true, enumerable: true, writable: true, value });
        } catch {
          /* 属性不可重定义时仍保留访问器 */
        }
        if (owner.installed) return;
        owner.installed = true;
        owner.restoreStateFor?.();
        noteFoldProbe({ sid: sessionId, result: 'captured', hasPolicy: Boolean(value?.policy?.decide) });
        if (!install(value)) owner.state = 'failed';
      }
      try {
        Object.defineProperty(target, 'penro', { configurable: true, enumerable: true, get: getter, set: setter });
        captures.push({ target, getter, get: () => captured });
        noteFoldProbe({ sid: sessionId, result: 'capture-attached', sameState: target === state });
      } catch {
        /* 目标对象不可拦截时放弃 */
      }
    };
    const originalStateFor = stateEngine.stateFor;
    const wrappedStateFor = function (target, options) {
      const result = originalStateFor.call(this, target, options);
      if (result && !owner.installed && (target?.session?.id === sessionId || target?.session?.id === undefined)) {
        attachCapture(result);
      }
      return result;
    };
    if (typeof originalStateFor === 'function') {
      try {
        stateEngine.stateFor = wrappedStateFor;
        owner.restoreStateFor = () => {
          if (stateEngine.stateFor === wrappedStateFor) stateEngine.stateFor = originalStateFor;
        };
      } catch {
        /* 引擎对象不可写时只拦截当前 state */
      }
    }
    attachCapture(state);
    const cleanup = () => {
      owner.restoreStateFor?.();
      for (const item of captures) {
        const descriptor = Object.getOwnPropertyDescriptor(item.target, 'penro');
        if (descriptor?.get !== item.getter) continue;
        try {
          Object.defineProperty(item.target, 'penro', {
            configurable: true,
            enumerable: true,
            writable: true,
            value: item.get(),
          });
        } catch {
          /* 已无法还原时保留访问器 */
        }
      }
    };
    owner.captureCleanup = cleanup;
    const timer = setTimeout(cleanup, 60000);
    timer.unref?.();
  }

  let accepted = false;
  try {
    const request = {
      requestId: `manual-fold-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      sessionId,
      mode: 'queue',
      content: [{ type: 'text', text: MANUAL_FOLD_PROMPT }],
    };
    const controllerAbort = new AbortController();
    const timer = setTimeout(() => controllerAbort.abort(), 15000);
    try {
      const result = await sessionController.prompt(request, controllerAbort.signal);
      accepted = result?.accepted === true;
    } finally {
      clearTimeout(timer);
    }
  } catch (error) {
    owner.state = 'failed';
    owner.restore?.();
    return { ok: false, code: 'prompt-failed', error: `提交折叠请求失败：${String(error?.message ?? error)}` };
  }
  if (!accepted) {
    owner.state = 'failed';
    owner.restore?.();
    return { ok: false, code: 'not-accepted', error: '宿主没有接收折叠请求' };
  }

  // 等模型回合的第一个请求组装完：此时 decide 已被调用，能判断有没有可折内容、有没有真的发出通知。
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline && owner.state === 'waiting') await sleep(80);
  if (owner.state === 'waiting') {
    if (!owner.installed) {
      return { ok: false, code: 'not-offered', error: '没有捕获到阶段折叠控制器，请先正常对话一轮后再试' };
    }
    return { ok: true, code: 'queued', message: '折叠请求已排队，模型开始下一回合时会处理' };
  }
  if (owner.state === 'empty') {
    return { ok: false, code: 'empty', error: '没有可折叠的已完成内容（最近一轮的内容仍受保护）' };
  }
  if (owner.state === 'failed') {
    return { ok: false, code: 'no-controller', error: '阶段折叠控制器不可用，请先正常对话一轮再试' };
  }
  await sleep(80);
  const controller = owner.controller;
  const delivered = controller.grant?.decision?.shouldNotify === true && controller.invitation != null;
  if (!delivered) {
    return { ok: false, code: 'not-offered', error: '插件没有放行这次折叠（内容太少或区间受保护）' };
  }
  return { ok: true, code: 'notified', ranges: owner.rangeCount, message: `已发出折叠提示（${owner.rangeCount} 个已完成片段），模型正在执行` };
}

export function apply(ctx) {
  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'prefix',
      path: ROUTE,
      handler: async (req, res) => {
        if (!allowRequest(ctx, req)) {
          writeJson(res, 403, { ok: false, error: 'forbidden' });
          return;
        }
        const url = new URL(req.url ?? '/', 'http://dsh.internal');
        if (req.method === 'GET' && url.pathname === `${ROUTE}/stats`) {
          try {
            writeJson(res, 200, collectSessionStats(url.searchParams.get('sessionId')));
          } catch (error) {
            writeJson(res, 500, { ok: false, error: String(error?.message ?? error) });
          }
          return;
        }
        if (req.method === 'POST' && url.pathname === `${ROUTE}/fold`) {
          const body = await readJsonBody(req);
          if (!body) {
            writeJson(res, 400, { ok: false, error: '请求体不是合法 JSON' });
            return;
          }
          try {
            const result = await manualStageFold(ctx, typeof body.sessionId === 'string' ? body.sessionId : null);
            writeJson(res, result.ok ? 200 : 409, result);
          } catch (error) {
            writeJson(res, 500, { ok: false, error: String(error?.message ?? error) });
          }
          return;
        }
        writeJson(res, 404, { ok: false, error: 'not found' });
      },
    }),
  );
}
