window.__ModuleLoader__.load({
  id: '@local/live-compact-panel',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const DICT = {
      zh: {
        title: '压缩',
        description: '当前会话的 live-compact 折叠统计与最近决策',
        cuts: '小切次数',
        saved: '小切省下',
        context: '当前上下文',
        ingress: '入站折叠',
        decisions: '最近决策',
        turnDivider: '第 {n} 轮',
        empty: '本会话还没有折叠记录。',
        cutCommitted: 'L2 小切',
        cutSkipped: 'L2 小切 · 跳过',
        cutFailed: 'L2 小切 · 失败',
        cutFailMap: {
          'spine: invalid shared shadow raw pin bus': '影子归档共享总线无效',
        },
        officialSummary: '官方大压缩',
        officialRunning: '官方大压缩 · 进行中…',
        officialDuration: '用时 {s} 秒',
        officialCompaction: '官方大压缩 · 预检',
        ingressOffload: 'L1 入站归档',
        stageFold: 'L3 阶段折叠',
        stageFoldReject: 'L3 阶段折叠 · 被拒',
        foldRejectMap: {
          'Insufficient net saving': '净省不足',
          'Protected or stale range': '区间过期或受保护',
          'fold-paused': '本轮已暂停折叠',
          'Fold must be called alone': '必须单独调用',
        },
        recall: '回读',
        maintenanceSkip: '跳过维护',
        foldDetail: '移除 {a} → 摘要 {b}',
        recallDetail: '原文 {t}',
        triggerMap: { pressure: '压力触发', 'model-switch': '切换模型' },
        engineRow: '引擎',
        savedPrefix: '省',
        beforeAfter: '折叠前 {a} → 折叠后 {b}',
        contextOnly: '当时上下文 {n}',
        reasonMap: {
          'low-gain': '收益不足',
          'rewrite-cost': '重写太贵',
          'rewrite-budget': '额度用尽',
          'cache-prefix': '前缀保护',
          'repeat-gain': '重复切收益低',
          'turn-end-low-gain': '轮末收益不足',
          'no-legal-span': '没有可切段落',
          'pressure-summary-backoff': '官方摘要重试中',
          'official-checkpoint': '官方摘要节点',
        },
        loading: '读取中…',
        failed: '读取失败',
        refresh: '每 5 秒刷新一次',
        shadow: '归档文件',
        times: '次',
        yesterday: '昨天',
        settings: '打开设置',
        settingsPath: '插件页 → dsh-live-compact → 配置',
        settingsFailed: '未能自动跳转，请手动打开',
        manualFold: '立即阶段折叠',
        manualFoldRunning: '正在请求…',
        manualFoldHint: '只做 L3 阶段折叠，不触发官方大压缩',
        manualFoldBusy: '当前会话正在运行，等这一轮结束再点',
        manualFoldQueued: '折叠请求已排队，模型开始下一回合时会处理',
        manualFoldNotified: '已发出折叠提示（{n} 个已完成片段），模型正在执行…',
        manualFoldEmpty: '没有可折叠的已完成内容（最近一轮仍受保护）',
        manualFoldNotOffered: '插件没有放行这次折叠（内容太少或区间受保护）',
        manualFoldNoState: '引擎里还没有这个会话的状态，先正常对话一轮再试',
        manualFoldNoController: '阶段折叠控制器还没准备好，先正常对话一轮再试',
        manualFoldPending: '已有一个折叠请求在等待执行，稍候再点',
        manualFoldNoSessionController: '宿主没有提供会话控制接口，无法触发回合',
        manualFoldNoSession: '没有当前会话，无法折叠',
        manualFoldFailed: '折叠请求失败',
        scope: '当前会话',
        bandTitle: '窗口占用',
        bandStart: 'L2 小切起点',
        bandMid: 'L2 轮中起点',
        bandOfficial: '官方大压缩触发',
        bandGate: 'L2 小切停手',
        next: '下一道',
        currentStage: '当前',
        remain: '距官方摘要',
        retain: '摘要后保留原文',
        foldEcon: '阶段折叠 λ {l} · 活跃 ×{h}',
        foldPressure: '压力阀 ≈ {a}–{b}（{p}）',
        scaleTitle: '阈值刻度',
        staleNote: '官方摘要刚完成，下一次请求后更新（摘要前 {v}）',
        officialTitle: '引擎状态',
        oActivePeak: '活跃 / 峰值 token',
        oSaved: '估算净节省',
        oCacheHit: 'KV 缓存命中',
        oOffloads: 'L1 入站归档',
        oCuts: 'L2 本地小切',
        oFolds: 'L3 阶段折叠',
        oNative: '原生压缩',
        oPolicy: 'τ / offload_q',
        oPreset: '策略预设',
        oFrozen: '已冻结',
      },
      en: {
        title: 'Compaction',
        description: 'This session\'s live-compact fold statistics and recent decisions',
        cuts: 'Cuts',
        saved: 'Cut savings',
        context: 'Context',
        ingress: 'Ingress folds',
        decisions: 'Recent decisions',
        turnDivider: 'Turn {n}',
        empty: 'No folds recorded for this session yet.',
        cutCommitted: 'L2 cut',
        cutSkipped: 'L2 cut · skipped',
        cutFailed: 'L2 cut · failed',
        cutFailMap: {
          'spine: invalid shared shadow raw pin bus': 'invalid shared shadow raw pin bus',
        },
        officialSummary: 'official compaction',
        officialRunning: 'official compaction · running…',
        officialDuration: 'took {s}s',
        officialCompaction: 'official compaction · precheck',
        ingressOffload: 'L1 ingress',
        stageFold: 'L3 stage fold',
        stageFoldReject: 'L3 stage fold · rejected',
        foldRejectMap: {
          'Insufficient net saving': 'insufficient net saving',
          'Protected or stale range': 'stale or protected range',
          'fold-paused': 'folding paused this turn',
          'Fold must be called alone': 'must be called alone',
        },
        recall: 'recall',
        maintenanceSkip: 'maintenance skipped',
        foldDetail: 'removed {a} → summary {b}',
        recallDetail: 'source {t}',
        triggerMap: { pressure: 'pressure', 'model-switch': 'model switch' },
        engineRow: 'engine',
        savedPrefix: 'saved',
        beforeAfter: '{a} → {b}',
        contextOnly: 'context {n}',
        reasonMap: {
          'low-gain': 'gain too small',
          'rewrite-cost': 'rewrite too costly',
          'rewrite-budget': 'budget used up',
          'cache-prefix': 'prefix guard',
          'repeat-gain': 'repeat gain too small',
          'turn-end-low-gain': 'turn-end gain too small',
          'no-legal-span': 'no legal span',
          'pressure-summary-backoff': 'summary retrying',
          'official-checkpoint': 'official checkpoint',
        },
        loading: 'Loading…',
        failed: 'Failed to load',
        refresh: 'Refreshes every 5s',
        shadow: 'Archive files',
        times: 'folds',
        yesterday: 'Yesterday',
        settings: 'Open settings',
        settingsPath: 'Plugins page → dsh-live-compact → Config',
        settingsFailed: 'Could not navigate; open it manually',
        manualFold: 'Fold now',
        manualFoldRunning: 'Requesting…',
        manualFoldHint: 'L3 stage fold only; never triggers official compaction',
        manualFoldBusy: 'This session is running; try again when the turn ends',
        manualFoldQueued: 'Fold request queued; it runs when the next turn starts',
        manualFoldNotified: 'Fold notice sent ({n} completed blocks); the model is folding…',
        manualFoldEmpty: 'Nothing foldable yet (the latest turn is still protected)',
        manualFoldNotOffered: 'The plugin did not offer a fold (too little content or protected range)',
        manualFoldNoState: 'The engine has no state for this session yet; chat once and retry',
        manualFoldNoController: 'The stage-fold controller is not ready yet; chat once and retry',
        manualFoldPending: 'A fold request is already pending; try again shortly',
        manualFoldNoSessionController: 'The host exposes no session controller to start a turn',
        manualFoldNoSession: 'No active session to fold',
        manualFoldFailed: 'Fold request failed',
        scope: 'This session',
        bandTitle: 'Window usage',
        bandStart: 'L2 cut start',
        bandMid: 'L2 mid-turn',
        bandOfficial: 'official compaction',
        bandGate: 'L2 cut stop',
        next: 'next',
        currentStage: 'current',
        remain: 'to official summary',
        retain: 'raw kept after summary',
        foldEcon: 'stage fold λ {l} · active ×{h}',
        foldPressure: 'pressure valve ≈ {a}–{b} ({p})',
        scaleTitle: 'Thresholds',
        staleNote: 'Official summary just ran; updates after the next request (before: {v})',
        officialTitle: 'Engine status',
        oActivePeak: 'Active / peak tokens',
        oSaved: 'Estimated net savings',
        oCacheHit: 'KV cache hit',
        oOffloads: 'L1 ingress archive',
        oCuts: 'L2 local cuts',
        oFolds: 'L3 stage folds',
        oNative: 'Native compactions',
        oPolicy: 'τ / offload_q',
        oPreset: 'Preset',
        oFrozen: 'frozen',
      },
    };

    const MUTED = { color: 'var(--dsw-alias-text-secondary, #8a8f98)' };
    const ROW = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' };
    const CARD = {
      border: '1px solid var(--dsw-alias-border-subtle, rgba(127,127,127,0.28))',
      borderRadius: '10px',
      padding: '8px 10px',
      display: 'flex',
      flexDirection: 'column',
      gap: '2px',
    };
    const CARD_BOX = {
      border: '1px solid var(--dsw-alias-border-subtle, rgba(127,127,127,0.28))',
      borderRadius: '10px',
      padding: '8px 10px',
      minWidth: 0,
      display: 'flex',
      flexDirection: 'column',
      gap: '1px',
    };
    const CARD_TITLE = { ...MUTED, fontSize: '11px', fontWeight: 600, marginBottom: '2px' };
    const BUTTON = {
      border: '1px solid var(--dsw-alias-border-subtle, rgba(127,127,127,0.28))',
      background: 'transparent',
      color: 'inherit',
      borderRadius: '8px',
      padding: '4px 10px',
      fontSize: '12px',
      cursor: 'pointer',
    };
    const BLUE = '#4b8bf5';
    const AMBER = '#e0a127';
    const RED = '#d6483c';

    function formatTokens(value) {
      if (typeof value !== 'number' || Number.isNaN(value)) return '—';
      if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
      if (value >= 1e3) return `${Math.round(value / 1e3)}k`;
      return String(value);
    }

    function formatBytes(value) {
      if (typeof value !== 'number' || value <= 0) return '0 B';
      if (value >= 1024 * 1024 * 1024) return `${(value / 1024 / 1024 / 1024).toFixed(1)} GB`;
      if (value >= 1024 * 1024) return `${(value / 1024 / 1024).toFixed(1)} MB`;
      if (value >= 1024) return `${(value / 1024).toFixed(1)} KB`;
      return `${value} B`;
    }

    function formatPercent(value) {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) return '—';
      return `${Math.round(value * 100)}%`;
    }

    function formatPolicy(value) {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return '—';
      return String(Number(value.toFixed(3)));
    }

    function formatTime(value) {
      if (!value) return '';
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return '';
      const hh = String(date.getHours()).padStart(2, '0');
      const mm = String(date.getMinutes()).padStart(2, '0');
      const ss = String(date.getSeconds()).padStart(2, '0');
      return `${hh}:${mm}:${ss}`;
    }

    /// 非当天的记录给个日期标签：昨天显示“昨天”，更早显示 MM-DD（跨年带年份）；当天返回 null 不显示。
    function dayTag(value, t) {
      if (!value) return null;
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return null;
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const day = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
      const diffDays = Math.round((today - day) / 86400000);
      if (diffDays <= 0) return null;
      if (diffDays === 1) return t('yesterday');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const dayOfMonth = String(date.getDate()).padStart(2, '0');
      return date.getFullYear() === now.getFullYear()
        ? `${month}-${dayOfMonth}`
        : `${date.getFullYear()}-${month}-${dayOfMonth}`;
    }

    function reasonOf(row) {
      const parts = [row.phase ?? row.kind, row.result, row.reason, row.subReason].filter(Boolean);
      if (parts.length > 0) return parts.join(' · ');
      return '—';
    }

    function tailOf(row) {
      if (typeof row.saved === 'number') return `-${formatTokens(row.saved)}`;
      if (typeof row.ingressSavedTokens === 'number') return `-${formatTokens(row.ingressSavedTokens)}`;
      return formatTokens(row.after ?? row.totalTokens);
    }

    function Metric(props) {
      return h('div', { style: CARD },
        h('span', { style: { ...MUTED, fontSize: '12px' } }, props.label),
        h('span', { style: { fontSize: '18px', fontWeight: 600 } }, props.value));
    }

    /// 把日志里的 phase/reason 翻成人话：标题行说做了什么，副行说当时的量。
    function describeDecision(row, t) {
      const reason = t('reasonMap')[row.reason] ?? row.reason;
      if (row.phase === 'cut' && row.result === 'committed') {
        return { title: t('cutCommitted'), tone: 'positive', detail: '', delta: `−${formatTokens(row.saved ?? 0)}` };
      }
      if (row.phase === 'cut') {
        const why = t('cutFailMap')[row.reason] ?? row.reason ?? '';
        return { title: `${t('cutFailed')}${why ? ` · ${why}` : ''}`, tone: 'muted', detail: '', delta: '' };
      }
      if (row.phase === 'cut-skip') {
        return {
          title: `${t('cutSkipped')}${reason ? ` · ${reason}` : ''}`,
          tone: 'muted',
          detail: row.totalTokens ? t('contextOnly').replace('{n}', formatTokens(row.totalTokens)) : '',
          delta: '',
        };
      }
      if (row.phase === 'official-summary') {
        const seconds = typeof row.durationMs === 'number' ? Math.max(1, Math.round(row.durationMs / 1000)) : null;
        const detail = row.result === 'running'
          ? ''
          : (seconds != null ? t('officialDuration').replace('{s}', String(seconds)) : '');
        return {
          title: row.result === 'running' ? t('officialRunning') : t('officialSummary'),
          tone: 'attention',
          detail,
          delta: row.tokens ? `−${formatTokens(row.tokens)}` : '',
        };
      }
      if (row.phase === 'official-compaction') {
        const trigger = row.trigger ? (t('triggerMap')[row.trigger] ?? '') : '';
        const backoff = row.reason ? (t('reasonMap')[row.reason] ?? '') : '';
        return { title: t('officialCompaction'), tone: 'attention', detail: [trigger, backoff].filter(Boolean).join(' · '), delta: '' };
      }
      if (row.kind === 'stage-fold') {
        const removed = row.removedTokens;
        const summary = row.summaryTokens;
        const net = typeof removed === 'number' ? Math.max(0, removed - (summary ?? 0)) : null;
        return {
          title: t('stageFold'),
          tone: 'fold',
          detail: typeof removed === 'number'
            ? t('foldDetail').replace('{a}', formatTokens(removed)).replace('{b}', formatTokens(summary ?? 0))
            : '',
          delta: net !== null ? `−${formatTokens(net)}` : '',
        };
      }
      if (row.kind === 'recall') {
        return { title: t('recall'), tone: 'recall', detail: row.target ? t('recallDetail').replace('{t}', row.target) : '', delta: '' };
      }
      if (row.phase === 'stage-fold') {
        const why = t('foldRejectMap')[row.reason] ?? row.reason ?? '';
        return { title: `${t('stageFoldReject')}${why ? ` · ${why}` : ''}`, tone: 'muted', detail: '', delta: '' };
      }
      if (row.phase === 'maintenance-skip') {
        return { title: `${t('maintenanceSkip')}${reason ? ` · ${reason}` : ''}`, tone: 'muted', detail: '', delta: '' };
      }
      if (row.kind === 'ingress-offload') {
        return { title: t('ingressOffload'), tone: 'ingress', detail: '', delta: row.ingressSavedTokens ? `−${formatTokens(row.ingressSavedTokens)}` : '' };
      }
      return { title: row.phase ?? row.kind ?? '—', tone: 'muted', detail: '', delta: '' };
    }

    function DecisionRow(props) {
      const row = props.row;
      const t = props.t;
      const info = describeDecision(row, t);
      const tone = info.tone === 'positive' ? 'var(--dsw-alias-accent, #4b8bf5)'
        : info.tone === 'attention' ? '#d98a0b'
        : info.tone === 'fold' ? '#8b5cf6'
        : info.tone === 'ingress' ? '#0d9488'
        : info.tone === 'recall' ? '#64748b'
        : 'inherit';
      const detail = info.detail
        || (typeof row.before === 'number' && typeof row.after === 'number'
          ? t('beforeAfter').replace('{a}', formatTokens(row.before)).replace('{b}', formatTokens(row.after))
          : '');
      return h('div', { style: { display: 'flex', alignItems: 'baseline', gap: '8px', fontSize: '12px' } },
        h('span', { style: { ...MUTED, fontSize: '10px', minWidth: '26px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', flex: 'none' } }, `${props.seq}.`),
        dayTag(row.ts, t)
          ? h('span', {
            style: {
              flex: 'none', fontSize: '10px', lineHeight: '14px', padding: '0 4px', borderRadius: '4px',
              background: 'rgba(224,161,39,0.16)', color: '#c98a0f', fontWeight: 600,
            },
          }, dayTag(row.ts, t))
          : null,
        h('span', { style: { ...MUTED, fontVariantNumeric: 'tabular-nums', flex: 'none' } }, formatTime(row.ts)),
        h('span', { style: { flex: 1, minWidth: 0, color: tone, fontWeight: info.tone === 'muted' ? 400 : 600 } },
          info.title,
          detail ? h('span', { style: { ...MUTED, fontWeight: 400, fontSize: '11px', marginLeft: '6px' } }, detail) : null),
        h('span', { style: { ...MUTED, fontWeight: 600, flex: 'none' } }, info.delta));
    }

    /// 阈值刻度行：百分比、名称、token 数三列；窄卡片里只保留当前阶段的高亮。
    function ScaleRow(props) {
      const active = props.active;
      const reached = props.reached;
      return h('div', {
        style: {
          display: 'grid', gridTemplateColumns: '46px minmax(0, 1fr) auto', alignItems: 'baseline',
          columnGap: '5px', padding: '1px 0', fontSize: '11px',
          opacity: active || reached ? 1 : 0.8,
        },
      },
      h('span', {
        style: {
          display: 'flex', alignItems: 'center', gap: '4px',
          fontWeight: active ? 700 : 500,
          color: active ? props.color : 'var(--dsw-alias-text-primary, inherit)',
          fontVariantNumeric: 'tabular-nums',
        },
      },
      h('span', { style: { width: '5px', height: '5px', borderRadius: '3px', background: props.color, flex: 'none' } }),
      props.percent),
      h('span', { style: { color: active ? props.color : 'inherit', fontWeight: active ? 700 : 400, whiteSpace: 'nowrap' } },
        props.label,
        active ? h('span', { style: { ...MUTED, fontWeight: 400, marginLeft: '4px' } }, props.activeLabel) : null),
      h('span', { style: { ...MUTED, textAlign: 'right', fontVariantNumeric: 'tabular-nums' } }, props.tokens));
    }

    /// 窗口占用：一条进度条 + 行式阈值刻度，全部走文档流，不用绝对定位。
    function PressureBand(props) {
      const t = props.t;
      const thresholds = props.thresholds;
      const contextTokens = props.contextTokens;
      const stale = props.stale === true;
      const lastKnown = props.lastKnown;
      const window = thresholds?.window ?? 1000000;
      const toPercent = (value) => Math.max(0, Math.min(100, (value / window) * 100));
      const current = typeof contextTokens === 'number' ? toPercent(contextTokens) : 0;
      const hasCurrent = typeof contextTokens === 'number';
      const official = thresholds?.officialTrigger ?? 0;
      const remain = hasCurrent && official ? Math.max(0, official - contextTokens) : null;
      const fill = current >= toPercent(thresholds?.bigGate ?? 0) ? RED : current >= toPercent(official) ? AMBER : BLUE;

      const bar = h('div', {
        style: {
          height: '10px', borderRadius: '5px', overflow: 'hidden',
          background: 'var(--dsw-alias-border-subtle, rgba(127,127,127,0.2))',
        },
      }, h('div', { style: { width: `${current}%`, height: '100%', background: fill, borderRadius: '5px' } }));

      const caption = h('div', { style: { fontSize: '12px', marginTop: '4px' } },
        hasCurrent
          ? `${formatTokens(contextTokens)} / ${formatTokens(window)} = ${current.toFixed(1)}%`
            + (remain !== null ? `，${t('remain')} ${formatTokens(remain)}（${(remain / window * 100).toFixed(1)}%）` : '')
          : stale
            ? t('staleNote').replace('{v}', formatTokens(lastKnown))
            : '');

      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
        h('div', { style: CARD_TITLE }, t('bandTitle')),
        bar,
        caption);
    }

    /// 阈值刻度卡：与官方状态卡并排；窄卡片里只高亮当前所处阶段。
    function ThresholdCard(props) {
      const t = props.t;
      const thresholds = props.thresholds;
      const contextTokens = props.contextTokens;
      const window = thresholds?.window ?? 1000000;
      const toPercent = (value) => Math.max(0, Math.min(100, (value / window) * 100));
      const official = thresholds?.officialTrigger ?? 0;
      const hasCurrent = typeof contextTokens === 'number';
      // 按阈值从小到大排：minTokens 被调高后可能超过硬编码的轮中紧急线，固定顺序会“倒挂”。
      const rows = [
        { key: 'start', label: t('bandStart'), color: BLUE, value: thresholds?.minTokens ?? 0 },
        { key: 'mid', label: t('bandMid'), color: BLUE, value: thresholds?.midTurn ?? 0 },
        { key: 'official', label: t('bandOfficial'), color: AMBER, value: official },
        { key: 'gate', label: t('bandGate'), color: RED, value: thresholds?.bigGate ?? 0 },
      ].sort((a, b) => a.value - b.value);
      let currentIndex = -1;
      if (hasCurrent) {
        rows.forEach((row, index) => {
          if (contextTokens >= row.value) currentIndex = index;
        });
      }
      return h('div', { style: CARD_BOX },
        h('div', { style: CARD_TITLE }, t('scaleTitle')),
        rows.map((row, index) => h(ScaleRow, {
          key: row.key,
          percent: `${toPercent(row.value).toFixed(1)}%`,
          label: row.label,
          tokens: formatTokens(row.value),
          color: row.color,
          active: index === currentIndex,
          reached: hasCurrent && contextTokens >= row.value,
          activeLabel: t('currentStage'),
        })),
        h('div', { style: { ...MUTED, fontSize: '11px', marginTop: '4px' } },
          `${t('retain')} ${formatTokens(thresholds?.retainTokens ?? 0)}（${(((thresholds?.retainTokens ?? 0) / window) * 100).toFixed(1)}%）`),
        thresholds?.fold ? h('div', { style: { ...MUTED, fontSize: '11px' } },
          t('foldEcon')
            .replace('{l}', String(thresholds.fold.lambda))
            .replace('{h}', String(thresholds.fold.hysteresis))) : null,
        thresholds?.fold ? h('div', { style: { ...MUTED, fontSize: '11px' } },
          t('foldPressure')
            .replace('{a}', formatTokens(thresholds.fold.urgentLow))
            .replace('{b}', formatTokens(thresholds.fold.urgentHigh))
            .replace('{p}', `${(thresholds.fold.urgentLow / window * 100).toFixed(1)}%–${(thresholds.fold.urgentHigh / window * 100).toFixed(1)}%`)) : null);
    }

    function Panel(props) {
      const sessionId = props?.scope?.sessionId ?? null;
      const t = props?.t ?? ((key) => DICT.zh[key] ?? key);
      const onOpenSettings = props?.onOpenSettings;
      const [state, setState] = React.useState({ status: 'loading' });
      const [settingsHint, setSettingsHint] = React.useState(null);
      const [foldBusy, setFoldBusy] = React.useState(false);
      const [foldHint, setFoldHint] = React.useState(null);
      const [tick, setTick] = React.useState(0);
      const rootRef = React.useRef(null);
      const [scrollHeight, setScrollHeight] = React.useState(null);
      const stickRef = React.useRef(true);

      // 整个面板自己当滚动容器：按它在窗口里的顶部位置算出可用高度，小窗口也能滚到底。
      React.useEffect(() => {
        const measure = () => {
          const el = rootRef.current;
          if (!el) return;
          const top = el.getBoundingClientRect().top;
          setScrollHeight(Math.max(160, Math.floor(window.innerHeight - top - 12)));
        };
        measure();
        window.addEventListener('resize', measure);
        return () => window.removeEventListener('resize', measure);
      }, [state.status]);

      // 最新记录在最上面，首次加载滚到顶；之后只有用户本来就在顶部时才跟随新记录。
      React.useEffect(() => {
        const el = rootRef.current;
        if (el && stickRef.current) el.scrollTop = 0;
      }, [state]);

      React.useEffect(() => {
        let alive = true;
        const load = async () => {
          try {
            const query = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : '';
            const [response, officialResponse] = await Promise.all([
              fetch(`/live-compact-panel/stats${query}`, { credentials: 'same-origin' }),
              sessionId
                ? fetch(`/api/live-compact/status?sessionId=${encodeURIComponent(sessionId)}`, {
                  credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' },
                }).catch(() => null)
                : Promise.resolve(null),
            ]);
            const payload = await response.json();
            let official = null;
            if (officialResponse && officialResponse.ok) {
              const status = await officialResponse.json().catch(() => null);
              if (status && status.sessionId === sessionId) official = status;
            }
            if (!alive) return;
            if (payload.ok) setState({ status: 'ready', data: payload, official });
            else setState({ status: 'error', error: payload.error });
          } catch (error) {
            if (alive) setState({ status: 'error', error: String(error?.message ?? error) });
          }
        };
        load();
        const timer = setInterval(load, 5000);
        return () => {
          alive = false;
          clearInterval(timer);
        };
      }, [sessionId, tick]);

      if (state.status === 'loading') {
        return h('div', { style: { padding: '16px', ...MUTED } }, t('loading'));
      }
      if (state.status === 'error') {
        return h('div', { style: { padding: '16px' } },
          h('div', { style: { fontWeight: 600 } }, t('failed')),
          h('pre', { style: { ...MUTED, whiteSpace: 'pre-wrap', fontSize: '12px' } }, state.error ?? ''));
      }

      const data = state.data;
      const decisions = data.decisions ?? [];
      const shadow = data.sessionShadow ?? { files: 0, bytes: 0 };

      const headerLine = h('div', { style: ROW },
        h('div', null,
          h('div', { style: { fontWeight: 600, fontSize: '14px' } }, t('title')),
          h('div', { style: { ...MUTED, fontSize: '11px' } }, t('scope'))),
        h('div', { style: { ...MUTED, fontSize: '11px' } },
          `${data.engine ?? '—'}${data.model ? ` · ${data.model}` : ''}`));

      const metricGrid = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '6px' } },
        h(Metric, { label: t('cuts'), value: `${data.cuts ?? 0}` }),
        h(Metric, { label: t('saved'), value: formatTokens(data.savedTokens) }),
        h(Metric, { label: t('context'), value: data.contextTokens == null ? '—' : formatTokens(data.contextTokens) }));

      const band = h(PressureBand, {
        t,
        thresholds: data.thresholds,
        contextTokens: data.contextTokens,
        stale: data.contextStale,
        lastKnown: data.contextLastKnown,
      });

      const footnote = h('div', { style: { ...MUTED, fontSize: '11px' } },
        `${t('ingress')}: ${data.ingressCount ?? 0} ${t('times')} / ${formatTokens(data.ingressSavedTokens)}`,
        ` · ${t('shadow')}: ${shadow.files} / ${formatBytes(shadow.bytes)}`);

      const official = state.official;
      const officialRows = official ? [
        [t('oActivePeak'), `${formatTokens(official.activeTokens)} / ${formatTokens(official.peakTokens)}`],
        [t('oSaved'), formatTokens(official.savedTokens)],
        [t('oCacheHit'), formatPercent(official.cacheHitRate)],
        [t('oOffloads'), String(official.offloads ?? '—')],
        [t('oCuts'), String(official.cuts ?? '—')],
        [t('oFolds'), String(official.folds ?? '—')],
        [t('oNative'), String(official.nativeCompactions ?? '—')],
        [t('oPolicy'), `${formatPolicy(official.tau)} / ${formatPolicy(official.offload_q)}`],
        [t('oPreset'), `${official.preset ?? '—'}${official.frozen ? ` · ${t('oFrozen')}` : ''}`],
      ] : [];
      const officialCard = official ? h('div', { style: CARD_BOX },
        h('div', { style: CARD_TITLE }, t('officialTitle')),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: '1px 8px', fontSize: '11px' } },
          officialRows.flatMap(([label, value]) => [
            h('span', { key: `${label}-label`, style: MUTED }, label),
            h('span', { key: `${label}-value`, style: { textAlign: 'right', fontVariantNumeric: 'tabular-nums' } }, value),
          ]))) : null;

      const cards = h('div', {
        style: {
          display: 'grid', gridTemplateColumns: official ? 'repeat(2, minmax(0, 1fr))' : '1fr',
          gap: '8px', alignItems: 'stretch',
        },
      },
      h(ThresholdCard, { t, thresholds: data.thresholds, contextTokens: data.contextTokens }),
      officialCard);

      const meaningful = decisions.filter((row) => row.phase !== 'engine');
      const listItems = [];
      let lastTurn = null;
      for (let index = meaningful.length - 1; index >= 0; index -= 1) {
        const row = meaningful[index];
        const turn = typeof row.turn === 'number' ? row.turn : null;
        if (turn !== null && turn !== lastTurn) {
          listItems.push(h('div', {
            key: `turn-${turn}-${index}`,
            style: {
              ...MUTED, fontSize: '11px', fontWeight: 600, marginTop: listItems.length === 0 ? 0 : '6px', paddingTop: '4px',
              borderTop: listItems.length === 0 ? 'none' : '1px dashed var(--dsw-alias-border-subtle, rgba(127,127,127,0.4))',
            },
          }, `── ${t('turnDivider').replace('{n}', String(turn))} ──`));
          lastTurn = turn;
        }
        listItems.push(h(DecisionRow, { key: `${row.ts ?? 'row'}-${index}`, row, seq: index + 1, t }));
      }
      const list = meaningful.length === 0
        ? h('div', { style: { ...MUTED, fontSize: '12px' } }, t('empty'))
        : h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px' } }, listItems);

      const decisionsBlock = h('div', null,
        h('div', { style: { fontWeight: 600, marginBottom: '6px' } }, t('decisions')),
        list);

      const settingsBlock = h('div', { style: { ...ROW, justifyContent: 'flex-start' } },
        h('button', {
          type: 'button',
          style: BUTTON,
          onClick: () => {
            const moved = onOpenSettings ? onOpenSettings() : false;
            setSettingsHint(moved ? t('settingsPath') : t('settingsFailed'));
          },
        }, t('settings')),
        h('span', { style: { ...MUTED, fontSize: '11px' } }, settingsHint ?? t('settingsPath')));

      const triggerFold = async () => {
        if (!sessionId || foldBusy) {
          if (!sessionId) setFoldHint(t('manualFoldNoSession'));
          return;
        }
        setFoldBusy(true);
        setFoldHint(null);
        try {
          const response = await fetch('/live-compact-panel/fold', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ sessionId }),
          });
          const result = await response.json().catch(() => null);
          if (!result) {
            setFoldHint(`${t('manualFoldFailed')} (${response.status})`);
            return;
          }
          if (result.ok) {
            const n = typeof result.ranges === 'number' ? result.ranges : null;
            setFoldHint(result.code === 'notified' && n !== null
              ? t('manualFoldNotified').replace('{n}', String(n))
              : result.code === 'queued' ? t('manualFoldQueued') : t('manualFoldQueued'));
            setTick((value) => value + 1);
            return;
          }
          const byCode = {
            busy: t('manualFoldBusy'),
            empty: t('manualFoldEmpty'),
            'not-offered': t('manualFoldNotOffered'),
            'no-state': t('manualFoldNoState'),
            'no-controller': t('manualFoldNoController'),
            pending: t('manualFoldPending'),
            'no-session-controller': t('manualFoldNoSessionController'),
            'no-agent': t('manualFoldNoSession'),
          };
          setFoldHint(byCode[result.code] ?? `${t('manualFoldFailed')}: ${result.error ?? result.code ?? response.status}`);
        } catch (error) {
          setFoldHint(`${t('manualFoldFailed')}: ${String(error?.message ?? error)}`);
        } finally {
          setFoldBusy(false);
        }
      };

      const foldBlock = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
        h('div', { style: { ...ROW, justifyContent: 'flex-start' } },
          h('button', {
            type: 'button',
            disabled: foldBusy,
            style: { ...BUTTON, borderColor: BLUE, color: BLUE, fontWeight: 600, opacity: foldBusy ? 0.6 : 1 },
            onClick: triggerFold,
          }, foldBusy ? t('manualFoldRunning') : t('manualFold')),
          h('span', { style: { ...MUTED, fontSize: '11px' } }, foldHint ?? t('manualFoldHint'))));

      return h('div', {
        ref: rootRef,
        onScroll: (event) => {
          const el = event.currentTarget;
          stickRef.current = el.scrollTop < 24;
        },
        style: {
          padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px',
          maxHeight: scrollHeight ? `${scrollHeight}px` : undefined,
          overflowY: 'auto', boxSizing: 'border-box',
        },
      },
        headerLine,
        metricGrid,
        band,
        cards,
        foldBlock,
        settingsBlock,
        footnote,
        h('div', { style: { ...MUTED, fontSize: '11px' } }, t('refresh')),
        decisionsBlock);
    }

    return {
      inject: ['betterSidebar', 'locale', 'layout'],
      apply(ctx) {
        const t = ctx.locale.bind('liveCompactPanel');
        const openSettings = () => {
          try {
            ctx.layout.selectPanel('plugins');
            return true;
          } catch {
            return false;
          }
        };
        ctx.effect(() => ctx.locale.register('liveCompactPanel', DICT), 'live-compact-panel: locale');
        ctx.effect(() => ctx.betterSidebar.registerTab({
          id: 'live-compact-panel',
          title: () => t('title'),
          description: () => t('description'),
          order: 60,
          single: true,
          component: (props) => h(Panel, { ...props, t, onOpenSettings: openSettings }),
        }), 'live-compact-panel: sidebar tab');
      },
    };
  },
});
