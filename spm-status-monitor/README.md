# SPM Status Monitor (SillyTavern Extension)

SPM 状态监控与数据表格视图。集成 SPM 6.0 监督层/5.5 MVU 与 8.1 数据表写入：
- 自动获取系统数据（优先 SPM 6.0 监督层 → 5.5 监督层 → MVU/降级）。
- 面板 UI：概览、数据记录（表格）、历史趋势、性能、主题、设置。
- 表格系统：搜索/排序/分页/导入/导出，优先读取 `spm_system.table_data.*`。
- 自动写入 8.1 数据表：新数据可自动追加到 `spm_system.table_data.<index>`（可在设置中关闭）。

## 安装

当本仓库发布到 GitHub 后，按以下两种方式安装：

- Extensions Manager（推荐）
  1. 打开 SillyTavern → Extensions → Manage Extensions → Install from GitHub URL。
  2. 粘贴仓库地址：`https://github.com/tian2418671-sys/spm-status-monitor.git`
  3. 在列表中启用“SPM Status Monitor”。

- 手动复制（开发调试）
  - 将本目录 `extensions/spm-status-monitor/` 复制到 SillyTavern 的 `public/scripts/extensions/third-party/spm-status-monitor/`。
  - 或直接放到 `public/extensions/spm-status-monitor/`（取决于你的 ST 包结构），重启页面后在扩展面板启用。

> 参考：
> - https://sillytavern.wiki/for-contributors/writing-extensions/
> - https://sillytavern.wiki/usage/st-script/

## 使用

- 启用扩展后，页面右下角会出现“🎭”悬浮按钮，点击打开面板。
- 默认开启“打开面板暂停刷新”，避免操作中被重置。
- 表格页优先显示 `spm_system.table_data.*`；没有则回退到内部历史。

## 配置

面板内“设置”页提供：
- 自动写入 8.1 数据表(MVU)
- 8.1 表格号（留空自动，默认 12）
- 8.1 表最大行数（默认 500）
- 刷新间隔、主题、通知、打开面板时暂停刷新、不透明度

配置默认存储在 `localStorage: spm-status-config`；如需迁移到扩展设置存储，可在后续版本通过适配器实现。

## 与其他脚本/扩展协作

- 事件兼容：监听 TavernHelper `_bind._eventOn('messageReceived'|'variableChanged')`，或在事件不可用时回退定时刷新。
- 数据接口：页面上暴露一个窄全局 `window.spmStatusMonitor`，包含模块引用与 `destroy()` 清理方法，供集成/调试使用。

## 开发

- index.js：扩展入口，注册 init/unload。默认动态加载工作区内现有主脚本文件。
- 建议在发布仓库中将主脚本打包为 `index.bundle.js` 并由 index.js 直接引用，避免路径依赖。

许可证：与主仓库一致。

仓库地址：
- https://github.com/tian2418671-sys/spm-status-monitor