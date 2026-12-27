# live-compact-panel

DeepSeek Harness 右侧边栏插件：新增「压缩」页签，只读展示 `dsh-live-compact` 的运行状态。

## 功能

- 当前会话的折叠次数、累计省下的 token、当前上下文
- 阈值刻度与引擎状态（活跃/峰值 token、KV 缓存命中等）
- 入站折叠次数与省下 token
- 最近决策：时间、阶段、跳过或执行原因、上下文量
- 归档文件数量与占用
- 每 5 秒刷新一次，纯只读，不写任何状态，不改 live-compact 配置

## 依赖

- `dsh-live-compact`（读取其 `compaction-spine/shadow` 日志）
- `dsh-better-sidebar`（提供右侧边栏容器；缺少它时插件不启用）
- DSH `>=0.3.0-rc.5`

## 安装

```sh
git clone https://github.com/1234gfz/live-compact-panel.git
dsh plugin --profile <你的profile> add ./live-compact-panel
```

也可以直接在 DSH 插件管理界面添加本地目录。安装或重载后，右侧边栏出现「压缩」页签。

## 数据来源

只读以下文件（位于 `$DSH_HOME/compaction-spine/shadow/`）：

- `spine-stats.json`
- `spine-decisions.jsonl`
- `spine-maintenance.jsonl`

Host 端会依次从 `DSH_HOME`、`DSH_PROFILE_DIR` 或用户主目录回退解析数据路径；如果面板提示读取失败，请确认 `dsh-live-compact` 已经产生过 shadow 数据。

更多细节见 [docs/DETAIL.md](docs/DETAIL.md)。

## 许可

暂未指定许可证。
