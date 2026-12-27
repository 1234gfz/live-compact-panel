import fs from 'node:fs';
import os from 'node:os';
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
};

/// 当前路由的窗口与输出预留：1,000,000 窗口、393,216 输出上限（magpie 的 defaultMaxTokens）、65,536 预留。
const ROUTE_WINDOW = 1000000;
const ROUTE_OUTPUT_RESERVE = 393216;
const PRESSURE_HEADROOM = 65536;

/// 压缩数据根目录：优先 DSH_HOME，其次 DSH_PROFILE_DIR 的上一级 data，
/// 最后回退到 DSH 默认的 ~/.dsh（宿主进程不一定把这两个环境变量传进来）。
function resolveDataHome() {
  const fromEnv = process.env.DSH_HOME;
  if (fromEnv && fromEnv.trim().length > 0) return fromEnv.trim();
  const profileDir = process.env.DSH_PROFILE_DIR;
  if (profileDir && profileDir.trim().length > 0) return path.resolve(profileDir.trim(), '..', '..');
  const userHome = process.env.USERPROFILE || process.env.HOME || os.homedir();
  if (userHome && userHome.length > 0) return path.join(userHome, '.dsh');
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
  const officialTrigger = Math.floor(Math.min(ROUTE_WINDOW * ratio, ROUTE_WINDOW - ROUTE_OUTPUT_RESERVE - PRESSURE_HEADROOM));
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
    headroom: PRESSURE_HEADROOM,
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
        if (req.method !== 'GET' || url.pathname !== `${ROUTE}/stats`) {
          writeJson(res, 404, { ok: false, error: 'not found' });
          return;
        }
        try {
          writeJson(res, 200, collectSessionStats(url.searchParams.get('sessionId')));
        } catch (error) {
          writeJson(res, 500, { ok: false, error: String(error?.message ?? error) });
        }
      },
    }),
  );
}

export const __test = { resolveDataHome, collectSessionStats };
