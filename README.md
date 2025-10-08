# SPM Status Monitor V8.3 (SillyTavern Extension)# SPM Status Monitor V8.3 (SillyTavern Extension)# SPM Status Monitor V8.3 (SillyTavern Extens### 主要功能



[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)1. **总览页面**：显示当前系统状态、角色、人格、技巧等关键信息

[![Version](https://img.shields.io/badge/version-8.3.0-blue.svg)](https://github.com/tian2418671-sys/SMPZTL)

[![Version](https://img.shields.io/badge/version-8.3.0-blue.svg)](https://github.com/tian2418671-sys/SMPZTL)2. **角色视图**：按角色展示最近状态，支持筛选和状态徽章

SPM 状态监控与数据表格视图。集成 SPM 6.0 监督层/5.5 MVU 与 8.1 数据表写入：

3. **数据表格**：完整的数据记录，支持搜索、排序、分页

- 🔍 **自动获取系统数据**：优先 SPM 6.0 监督层 → 5.5 监督层 → MVU/降级

- 📊 **面板 UI**：概览、角色视图、数据记录（表格）、诊断自检、设置SPM 状态监控与数据表格视图。集成 SPM 6.0 监督层/5.5 MVU 与 8.1 数据表写入：4. **诊断自检**：

- 📋 **表格系统**：搜索/排序/分页/导入/导出，优先读取 `spm_system.table_data.*`

- 💾 **自动写入 8.1 数据表**：新数据可自动追加到 `spm_system.table_data.<index>`（可在设置中关闭）- 🏥 **系统健康检查**：四项核心检查，总体健康度评分

- 🏥 **系统健康检查**：完整的系统状态诊断和验证功能

- 🔧 **故障排除**：智能诊断工具，自动生成优化建议- 🔍 **自动获取系统数据**：优先 SPM 6.0 监督层 → 5.5 监督层 → MVU/降级   - 🔧 **系统验证**：功能完整性测试，故障诊断



## 🚀 安装- 📊 **面板 UI**：概览、角色视图、数据记录（表格）、诊断自检、设置   - 📊 **性能监控**：响应时间、内存使用、缓存效率



### 方式一：Extensions Manager（推荐）- 📋 **表格系统**：搜索/排序/分页/导入/导出，优先读取 `spm_system.table_data.*`   - 💡 **智能建议**：基于检查结果的优化建议



1. 打开 SillyTavern → Extensions → Manage Extensions → Install from GitHub URL- 💾 **自动写入 8.1 数据表**：新数据可自动追加到 `spm_system.table_data.<index>`（可在设置中关闭）5. **设置页面**：配置自动写入、主题、刷新间隔等选项

2. 粘贴仓库地址：`https://github.com/tian2418671-sys/SMPZTL.git`

3. 在列表中启用"SPM Status Monitor"- 🏥 **系统健康检查**：完整的系统状态诊断和验证功能



### 方式二：手动安装- 🔧 **故障排除**：智能诊断工具，自动生成优化建议### 新增V8.3功能



```bash## 🚀 安装- ✨ **完整自检系统**：实现UI面板设计草图中的所有自检功能要求

# 克隆仓库到 SillyTavern 扩展目录

cd /path/to/SillyTavern/public/scripts/extensions/third-party/- 🏥 **健康度评分**：SPM 5.5系统、SPM 6.0监督层、数据完整性、本地存储四项检查

git clone https://github.com/tian2418671-sys/SMPZTL.git

### 方式一：Extensions Manager（推荐）- 🧪 **验证测试**：依赖项检查、数据读写测试、MVU表格操作验证

# 或者下载ZIP文件并解压到扩展目录

```- 📈 **可视化报告**：详细的健康检查报告和验证结果弹窗



⚠️ **重要提示**：确保扩展文件直接位于 `third-party/SMPZTL/` 目录下，而不是在子文件夹中。文件结构应该是：1. 打开 SillyTavern → Extensions → Manage Extensions → Install from GitHub URL- 🔍 **故障诊断**：自动检测"完全没有效果"问题的根本原因



```2. 粘贴仓库地址：`https://github.com/tian2418671-sys/SMPZTL.git`

third-party/SMPZTL/

├── index.js          # 扩展入口文件3. 在列表中启用"SPM Status Monitor"[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

├── manifest.json     # 扩展清单

├── src/main.js       # 主脚本[![Version](https://img.shields.io/badge/version-8.3.0-blue.svg)](https://github.com/tian2418671-sys/SMPZTL)

├── dist/bundle.js    # 构建文件

└── README.md         # 说明文档### 方式二：手动安装

```

SPM 状态监控与数据表格视图。集成 SPM 6.0 监督层/5.5 MVU 与 8.1 数据表写入：

> 📖 参考文档：

>```bash

> - [SillyTavern 扩展开发指南](https://sillytavern.wiki/for-contributors/writing-extensions/)

> - [SillyTavern 脚本使用说明](https://sillytavern.wiki/usage/st-script/)# 克隆仓库到 SillyTavern 扩展目录- 🔍 **自动获取系统数据**：优先 SPM 6.0 监督层 → 5.5 监督层 → MVU/降级



## 📖 使用cd /path/to/SillyTavern/public/scripts/extensions/third-party/- 📊 **面板 UI**：概览、角色视图、数据记录（表格）、诊断自检、设置



- 启用扩展后，页面右下角会出现"SPM"悬浮按钮，点击打开面板git clone https://github.com/tian2418671-sys/SMPZTL.git- 📋 **表格系统**：搜索/排序/分页/导入/导出，优先读取 `spm_system.table_data.*`

- 默认开启"打开面板暂停刷新"，避免操作中被重置

- 表格页优先显示 `spm_system.table_data.*`；没有则回退到内部历史- 💾 **自动写入 8.1 数据表**：新数据可自动追加到 `spm_system.table_data.<index>`（可在设置中关闭）



### 主要功能# 或者下载ZIP文件并解压到扩展目录- 🏥 **系统健康检查**：完整的系统状态诊断和验证功能



1. **总览页面**：显示当前系统状态、角色、人格、技巧等关键信息```- 🔧 **故障排除**：智能诊断工具，自动生成优化建议

2. **角色视图**：按角色展示最近状态，支持筛选和状态徽章

3. **数据表格**：完整的数据记录，支持搜索、排序、分页

4. **诊断自检**：

   - 🏥 **系统健康检查**：四项核心检查，总体健康度评分⚠️ **重要提示**：确保扩展文件直接位于 `third-party/SMPZTL/` 目录下，而不是在子文件夹中。文件结构应该是：## 🚀 安装

   - 🔧 **系统验证**：功能完整性测试，故障诊断

   - 📊 **性能监控**：响应时间、内存使用、缓存效率```

   - 💡 **智能建议**：基于检查结果的优化建议

5. **设置页面**：配置自动写入、主题、刷新间隔等选项third-party/SMPZTL/### 方式一：Extensions Manager（推荐）



### 新增V8.3功能├── index.js          # 扩展入口文件



- ✨ **完整自检系统**：实现UI面板设计草图中的所有自检功能要求├── manifest.json     # 扩展清单1. 打开 SillyTavern → Extensions → Manage Extensions → Install from GitHub URL

- 🏥 **健康度评分**：SPM 5.5系统、SPM 6.0监督层、数据完整性、本地存储四项检查

- 🧪 **验证测试**：依赖项检查、数据读写测试、MVU表格操作验证├── src/main.js       # 主脚本2. 粘贴仓库地址：`https://github.com/tian2418671-sys/SMPZTL.git`

- 📈 **可视化报告**：详细的健康检查报告和验证结果弹窗

- 🔍 **故障诊断**：自动检测"完全没有效果"问题的根本原因├── dist/bundle.js    # 构建文件3. 在列表中启用"SPM Status Monitor"



## ⚙️ 配置└── README.md         # 说明文档



面板内"设置"页提供以下配置选项：```### 方式二：手动安装（开发调试）



- ✅ **自动写入 8.1 数据表(MVU)**：是否自动将数据写入 MVU 表格

- 🔢 **8.1 表格号**：指定表格索引（留空自动，默认 12）

- 📊 **8.1 表最大行数**：限制表格最大行数（默认 500）> 📖 参考文档：```bash

- 🎨 **主题选择**：赛博朋克、深空蓝、极光绿等主题

- ⏱️ **刷新间隔**：数据更新频率># 克隆仓库

- 🔔 **通知设置**：是否显示通知

- ⏸️ **打开面板时暂停刷新**：避免操作中被重置> - [SillyTavern 扩展开发指南](https://sillytavern.wiki/for-contributors/writing-extensions/)git clone https://github.com/tian2418671-sys/SMPZTL.git

- 👁️ **界面不透明度**：调整面板透明度

> - [SillyTavern 脚本使用说明](https://sillytavern.wiki/usage/st-script/)

配置默认存储在 `localStorage: spm-status-config`

# 复制到 SillyTavern 扩展目录

## 🔧 开发

## 📖 使用cp -r SMPZTL /path/to/SillyTavern/public/scripts/extensions/third-party/

### 项目结构



```

SMPZTL/- 启用扩展后，页面右下角会出现"SPM"悬浮按钮，点击打开面板# 或在 SillyTavern 中直接放到 public/extensions/SMPZTL/

├── src/

│   └── main.js          # 主脚本文件- 默认开启"打开面板暂停刷新"，避免操作中被重置```

├── dist/

│   └── bundle.js        # 构建后的文件- 表格页优先显示 `spm_system.table_data.*`；没有则回退到内部历史

├── index.js             # 扩展入口文件

├── manifest.json        # 扩展清单> 📖 参考文档：

├── extension.json       # 扩展配置

├── package.json         # 项目配置### 主要功能>

└── README.md           # 说明文档

```> - [SillyTavern 扩展开发指南](https://sillytavern.wiki/for-contributors/writing-extensions/)



### 构建命令1. **总览页面**：显示当前系统状态、角色、人格、技巧等关键信息> - [SillyTavern 脚本使用说明](https://sillytavern.wiki/usage/st-script/)



```bash2. **角色视图**：按角色展示最近状态，支持筛选和状态徽章

# 安装依赖

npm install3. **数据表格**：完整的数据记录，支持搜索、排序、分页## 📖 使用



# 开发模式（监听文件变化）4. **诊断自检**：

npm run dev

   - 🏥 **系统健康检查**：四项核心检查，总体健康度评分- 启用扩展后，页面右下角会出现"SPM"悬浮按钮，点击打开面板

# 生产构建

npm run build   - 🔧 **系统验证**：功能完整性测试，故障诊断- 默认开启"打开面板暂停刷新"，避免操作中被重置



# 清理构建文件   - 📊 **性能监控**：响应时间、内存使用、缓存效率- 表格页优先显示 `spm_system.table_data.*`；没有则回退到内部历史

npm run clean

```   - 💡 **智能建议**：基于检查结果的优化建议



## 🤝 与其他脚本/扩展协作5. **设置页面**：配置自动写入、主题、刷新间隔等选项### 主要功能



- **事件兼容**：监听 TavernHelper `_bind._eventOn('messageReceived'|'variableChanged')`，或在事件不可用时回退定时刷新

- **数据接口**：页面上暴露全局 `window.spmStatusMonitor`，包含模块引用与 `destroy()` 清理方法，供集成/调试使用

### 新增V8.3功能1. **总览页面**：显示当前系统状态、角色、人格、技巧等关键信息

## 📝 许可证

2. **数据表格**：完整的数据记录，支持搜索、排序、分页

本项目采用 [MIT 许可证](LICENSE)

- ✨ **完整自检系统**：实现UI面板设计草图中的所有自检功能要求3. **设置页面**：配置自动写入、主题、刷新间隔等选项

## 🔗 相关链接

- 🏥 **健康度评分**：SPM 5.5系统、SPM 6.0监督层、数据完整性、本地存储四项检查

- **仓库地址**：<https://github.com/tian2418671-sys/SMPZTL>

- **问题反馈**：<https://github.com/tian2418671-sys/SMPZTL/issues>- 🧪 **验证测试**：依赖项检查、数据读写测试、MVU表格操作验证## ⚙️ 配置

- **功能请求**：<https://github.com/tian2418671-sys/SMPZTL/issues>

- 📈 **可视化报告**：详细的健康检查报告和验证结果弹窗

## 📋 更新日志

- 🔍 **故障诊断**：自动检测"完全没有效果"问题的根本原因面板内"设置"页提供以下配置选项：

### v8.3.0 (2024-12-19)



- ✨ 完整的自检系统实现

- 🏥 系统健康检查功能## ⚙️ 配置- ✅ **自动写入 8.1 数据表(MVU)**：是否自动将数据写入 MVU 表格

- 🔧 系统验证和故障诊断

- 📊 完整的数据表格功能- 🔢 **8.1 表格号**：指定表格索引（留空自动，默认 12）

- 🎨 多主题支持

- 💾 MVU 表格集成面板内"设置"页提供以下配置选项：- 📊 **8.1 表最大行数**：限制表格最大行数（默认 500）



---- 🎨 **主题选择**：赛博朋克、深空蓝、极光绿等主题



**注意**：本扩展现在已正确组织文件结构，可以通过 SillyTavern Extensions Manager 直接安装。- ✅ **自动写入 8.1 数据表(MVU)**：是否自动将数据写入 MVU 表格- ⏱️ **刷新间隔**：数据更新频率

- 🔢 **8.1 表格号**：指定表格索引（留空自动，默认 12）- 🔔 **通知设置**：是否显示通知

- 📊 **8.1 表最大行数**：限制表格最大行数（默认 500）- ⏸️ **打开面板时暂停刷新**：避免操作中被重置

- 🎨 **主题选择**：赛博朋克、深空蓝、极光绿等主题- 👁️ **界面不透明度**：调整面板透明度

- ⏱️ **刷新间隔**：数据更新频率

- 🔔 **通知设置**：是否显示通知配置默认存储在 `localStorage: spm-status-config`

- ⏸️ **打开面板时暂停刷新**：避免操作中被重置

- 👁️ **界面不透明度**：调整面板透明度## 🔧 开发



配置默认存储在 `localStorage: spm-status-config`### 项目结构



## 🔧 开发```

spm-status-monitor/

### 项目结构├── src/

│   └── main.js          # 主脚本文件

```├── dist/

SMPZTL/│   └── bundle.js        # 构建后的文件

├── src/├── index.js             # 扩展入口文件

│   └── main.js          # 主脚本文件├── manifest.json        # 扩展清单

├── dist/├── extension.json       # 扩展配置

│   └── bundle.js        # 构建后的文件├── package.json         # 项目配置

├── index.js             # 扩展入口文件└── README.md           # 说明文档

├── manifest.json        # 扩展清单```

├── extension.json       # 扩展配置

├── package.json         # 项目配置### 构建命令

└── README.md           # 说明文档

``````bash

# 安装依赖

### 构建命令npm install



```bash# 开发模式（监听文件变化）

# 安装依赖npm run dev

npm install

# 生产构建

# 开发模式（监听文件变化）npm run build

npm run dev

# 清理构建文件

# 生产构建npm run clean

npm run build```



# 清理构建文件### 开发说明

npm run clean

```- `index.js`：扩展入口，注册 init/unload 生命周期

- `src/main.js`：主脚本文件，包含所有核心功能

## 🤝 与其他脚本/扩展协作- 建议在发布时将主脚本打包为 `index.bundle.js` 并由 index.js 直接引用



- **事件兼容**：监听 TavernHelper `_bind._eventOn('messageReceived'|'variableChanged')`，或在事件不可用时回退定时刷新## 🤝 与其他脚本/扩展协作

- **数据接口**：页面上暴露全局 `window.spmStatusMonitor`，包含模块引用与 `destroy()` 清理方法，供集成/调试使用

- **事件兼容**：监听 TavernHelper `_bind._eventOn('messageReceived'|'variableChanged')`，或在事件不可用时回退定时刷新

## 📝 许可证- **数据接口**：页面上暴露全局 `window.spmStatusMonitor`，包含模块引用与 `destroy()` 清理方法，供集成/调试使用



本项目采用 [MIT 许可证](LICENSE)## 📝 许可证



## 🔗 相关链接本项目采用 [MIT 许可证](LICENSE)



- **仓库地址**：<https://github.com/tian2418671-sys/SMPZTL>## 🔗 相关链接

- **问题反馈**：<https://github.com/tian2418671-sys/SMPZTL/issues>

- **功能请求**：<https://github.com/tian2418671-sys/SMPZTL/issues>- **仓库地址**：<https://github.com/tian2418671-sys/SMPZTL>

- **问题反馈**：<https://github.com/tian2418671-sys/SMPZTL/issues>

## 📋 更新日志- **功能请求**：<https://github.com/tian2418671-sys/SMPZTL/issues>



### v8.3.0 (2024-12-19)## 📋 更新日志



- ✨ 完整的自检系统实现### v0.1.0 (2024-01-XX)

- 🏥 系统健康检查功能

- 🔧 系统验证和故障诊断- ✨ 初始版本发布

- 📊 完整的数据表格功能- 🔍 支持 SPM 6.0/5.5 系统数据监控

- 🎨 多主题支持- 📊 完整的数据表格功能

- 💾 MVU 表格集成- 🎨 多主题支持

- 💾 MVU 表格自动写入功能

---

**注意**：本扩展现在已正确组织文件结构，可以通过 SillyTavern Extensions Manager 直接安装。
