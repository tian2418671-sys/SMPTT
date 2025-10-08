# SPM Status Monitor V8.3 (SillyTavern Extens### 主要功能

1. **总览页面**：显示当前系统状态、角色、人格、技巧等关键信息
2. **角色视图**：按角色展示最近状态，支持筛选和状态徽章
3. **数据表格**：完整的数据记录，支持搜索、排序、分页
4. **诊断自检**：
   - 🏥 **系统健康检查**：四项核心检查，总体健康度评分
   - 🔧 **系统验证**：功能完整性测试，故障诊断
   - 📊 **性能监控**：响应时间、内存使用、缓存效率
   - 💡 **智能建议**：基于检查结果的优化建议
5. **设置页面**：配置自动写入、主题、刷新间隔等选项

### 新增V8.3功能

- ✨ **完整自检系统**：实现UI面板设计草图中的所有自检功能要求
- 🏥 **健康度评分**：SPM 5.5系统、SPM 6.0监督层、数据完整性、本地存储四项检查
- 🧪 **验证测试**：依赖项检查、数据读写测试、MVU表格操作验证
- 📈 **可视化报告**：详细的健康检查报告和验证结果弹窗
- 🔍 **故障诊断**：自动检测"完全没有效果"问题的根本原因

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Version](https://img.shields.io/badge/version-8.3.0-blue.svg)](https://github.com/tian2418671-sys/SMPZTL)

SPM 状态监控与数据表格视图。集成 SPM 6.0 监督层/5.5 MVU 与 8.1 数据表写入：

- 🔍 **自动获取系统数据**：优先 SPM 6.0 监督层 → 5.5 监督层 → MVU/降级
- 📊 **面板 UI**：概览、角色视图、数据记录（表格）、诊断自检、设置
- 📋 **表格系统**：搜索/排序/分页/导入/导出，优先读取 `spm_system.table_data.*`
- 💾 **自动写入 8.1 数据表**：新数据可自动追加到 `spm_system.table_data.<index>`（可在设置中关闭）
- 🏥 **系统健康检查**：完整的系统状态诊断和验证功能
- 🔧 **故障排除**：智能诊断工具，自动生成优化建议

## 🚀 安装

### 方式一：Extensions Manager（推荐）

1. 打开 SillyTavern → Extensions → Manage Extensions → Install from GitHub URL
2. 粘贴仓库地址：`https://github.com/tian2418671-sys/SMPZTL.git`
3. 在列表中启用"SPM Status Monitor"

### 方式二：手动安装（开发调试）

```bash
# 克隆仓库
git clone https://github.com/tian2418671-sys/SMPZTL.git

# 复制到 SillyTavern 扩展目录
cp -r SMPZTL /path/to/SillyTavern/public/scripts/extensions/third-party/

# 或在 SillyTavern 中直接放到 public/extensions/SMPZTL/
```

> 📖 参考文档：
>
> - [SillyTavern 扩展开发指南](https://sillytavern.wiki/for-contributors/writing-extensions/)
> - [SillyTavern 脚本使用说明](https://sillytavern.wiki/usage/st-script/)

## 📖 使用

- 启用扩展后，页面右下角会出现"SPM"悬浮按钮，点击打开面板
- 默认开启"打开面板暂停刷新"，避免操作中被重置
- 表格页优先显示 `spm_system.table_data.*`；没有则回退到内部历史

### 主要功能

1. **总览页面**：显示当前系统状态、角色、人格、技巧等关键信息
2. **数据表格**：完整的数据记录，支持搜索、排序、分页
3. **设置页面**：配置自动写入、主题、刷新间隔等选项

## ⚙️ 配置

面板内"设置"页提供以下配置选项：

- ✅ **自动写入 8.1 数据表(MVU)**：是否自动将数据写入 MVU 表格
- 🔢 **8.1 表格号**：指定表格索引（留空自动，默认 12）
- 📊 **8.1 表最大行数**：限制表格最大行数（默认 500）
- 🎨 **主题选择**：赛博朋克、深空蓝、极光绿等主题
- ⏱️ **刷新间隔**：数据更新频率
- 🔔 **通知设置**：是否显示通知
- ⏸️ **打开面板时暂停刷新**：避免操作中被重置
- 👁️ **界面不透明度**：调整面板透明度

配置默认存储在 `localStorage: spm-status-config`

## 🔧 开发

### 项目结构

```
spm-status-monitor/
├── src/
│   └── main.js          # 主脚本文件
├── dist/
│   └── bundle.js        # 构建后的文件
├── index.js             # 扩展入口文件
├── manifest.json        # 扩展清单
├── extension.json       # 扩展配置
├── package.json         # 项目配置
└── README.md           # 说明文档
```

### 构建命令

```bash
# 安装依赖
npm install

# 开发模式（监听文件变化）
npm run dev

# 生产构建
npm run build

# 清理构建文件
npm run clean
```

### 开发说明

- `index.js`：扩展入口，注册 init/unload 生命周期
- `src/main.js`：主脚本文件，包含所有核心功能
- 建议在发布时将主脚本打包为 `index.bundle.js` 并由 index.js 直接引用

## 🤝 与其他脚本/扩展协作

- **事件兼容**：监听 TavernHelper `_bind._eventOn('messageReceived'|'variableChanged')`，或在事件不可用时回退定时刷新
- **数据接口**：页面上暴露全局 `window.spmStatusMonitor`，包含模块引用与 `destroy()` 清理方法，供集成/调试使用

## 📝 许可证

本项目采用 [MIT 许可证](LICENSE)

## 🔗 相关链接

- **仓库地址**：<https://github.com/tian2418671-sys/SMPZTL>
- **问题反馈**：<https://github.com/tian2418671-sys/SMPZTL/issues>
- **功能请求**：<https://github.com/tian2418671-sys/SMPZTL/issues>

## 📋 更新日志

### v0.1.0 (2024-01-XX)

- ✨ 初始版本发布
- 🔍 支持 SPM 6.0/5.5 系统数据监控
- 📊 完整的数据表格功能
- 🎨 多主题支持
- 💾 MVU 表格自动写入功能
