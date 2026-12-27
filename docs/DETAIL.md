# 压缩面板

在 DSH 右侧边栏新增一个「压缩」页签，只读展示 `dsh-live-compact` 的运行状态。

## 展示内容

- **折叠次数**：本会话累计的折叠次数（`cuts`）。
- **省下 token**：折叠累计省下的 token（`savedTokens`）。
- **当前上下文**：最近一次决策记录的上下文总量（`totalTokens`）。
- **入站折叠**：工具输出过长被归档的次数与省下的 token。
- **最近决策**：时间、阶段、跳过或执行的原因、当时的上下文量。
- **归档文件**：本会话 shadow 目录下的文件数与体积。

## 数据来源

只读 `compaction-spine/shadow` 下的 `spine-stats.json`、`spine-decisions.jsonl` 与 `spine-maintenance.jsonl`，
不写入任何状态，也不改动 live-compact 的配置。

## 限制

- 只在安装了 `dsh-better-sidebar` 的 profile 中出现；没有该服务时插件不启用。
- 数据每 5 秒刷新一次，非实时推送。
