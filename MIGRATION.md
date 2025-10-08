# SPM Status Monitor 独立仓库迁移指南

## 📋 迁移概述

SPM Status Monitor 扩展已从主仓库 `gemini` 中独立出来，现在是一个完全独立的 SillyTavern 扩展仓库。

## 🔄 迁移步骤

### 1. 从主仓库迁移

如果您之前使用的是主仓库中的版本，请按以下步骤迁移：

#### 方式一：使用 Extensions Manager（推荐）

1. **卸载旧版本**
   - 打开 SillyTavern → Extensions → Manage Extensions
   - 找到并禁用/卸载旧的 SPM Status Monitor 扩展

2. **安装新版本**
   - 在 Extensions Manager 中点击 "Install from GitHub URL"
   - 输入新的仓库地址：`https://github.com/tian2418671-sys/spm-status-monitor.git`
   - 启用新安装的扩展

#### 方式二：手动迁移

1. **备份配置**

   ```javascript
   // 在浏览器控制台中执行，备份当前配置
   const config = localStorage.getItem('spm-status-config');
   console.log('当前配置:', config);
   ```

2. **删除旧文件**

   ```bash
   # 删除旧的扩展文件
   rm -rf /path/to/SillyTavern/public/scripts/extensions/third-party/spm-status-monitor/
   ```

3. **安装新版本**

   ```bash
   # 克隆新仓库
   git clone https://github.com/tian2418671-sys/spm-status-monitor.git
   
   # 复制到 SillyTavern 扩展目录
   cp -r spm-status-monitor /path/to/SillyTavern/public/scripts/extensions/third-party/
   ```

4. **恢复配置**

   ```javascript
   // 在浏览器控制台中执行，恢复配置
   localStorage.setItem('spm-status-config', '你的配置JSON字符串');
   ```

### 2. 配置迁移

#### 自动迁移

- 新版本会自动检测并迁移现有的 `localStorage` 配置
- 无需手动操作，配置会自动保留

#### 手动迁移（如果需要）

```javascript
// 导出旧配置
const oldConfig = localStorage.getItem('spm-status-config');
console.log('旧配置:', oldConfig);

// 导入到新版本
localStorage.setItem('spm-status-config', oldConfig);
```

## 🆕 新功能

独立仓库版本包含以下新功能和改进：

### 1. 完整的项目结构

- ✅ 独立的 `package.json` 配置
- ✅ 完整的构建脚本
- ✅ 标准的 `.gitignore` 文件
- ✅ MIT 许可证

### 2. 改进的文档

- ✅ 详细的 README.md
- ✅ 安装和使用指南
- ✅ 开发文档
- ✅ 迁移指南

### 3. 构建系统

```bash
# 开发模式
npm run dev

# 生产构建
npm run build

# 清理构建文件
npm run clean
```

## 🔧 开发迁移

如果您是开发者，从主仓库迁移到独立仓库：

### 1. 克隆新仓库

```bash
git clone https://github.com/tian2418671-sys/spm-status-monitor.git
cd spm-status-monitor
```

### 2. 安装依赖

```bash
npm install
```

### 3. 开发模式

```bash
npm run dev
```

### 4. 构建发布

```bash
npm run build
```

## 🐛 故障排除

### 问题 1：扩展无法加载

**解决方案：**

1. 检查文件路径是否正确
2. 确认 `index.js` 文件存在
3. 查看浏览器控制台错误信息

### 问题 2：配置丢失

**解决方案：**

1. 检查 `localStorage` 中是否有 `spm-status-config`
2. 手动恢复配置（见上面的配置迁移部分）

### 问题 3：数据表格为空

**解决方案：**

1. 确认 SPM 系统正在运行
2. 检查是否有角色被选中
3. 查看控制台是否有错误信息

### 问题 4：主题不生效

**解决方案：**

1. 清除浏览器缓存
2. 重新加载页面
3. 检查 CSS 变量是否正确设置

## 📞 获取帮助

如果您在迁移过程中遇到问题：

1. **查看文档**：阅读 [README.md](README.md) 获取详细说明
2. **检查 Issues**：访问 [GitHub Issues](https://github.com/tian2418671-sys/spm-status-monitor/issues)
3. **提交问题**：如果问题仍未解决，请提交新的 Issue

## 🔄 版本兼容性

| 版本       | 兼容性     | 说明                   |
| ---------- | ---------- | ---------------------- |
| v0.1.0     | ✅ 完全兼容 | 独立仓库版本，功能完整 |
| 主仓库版本 | ⚠️ 已弃用   | 建议迁移到独立仓库版本 |

## 📝 更新日志

### v0.1.0 (2024-01-XX)

- 🎉 首次独立发布
- ✨ 完整的项目结构
- 📚 详细的文档
- 🔧 构建系统
- 🎨 多主题支持
- 💾 MVU 表格集成

---

**注意**：主仓库中的 SPM Status Monitor 版本将不再维护，请尽快迁移到独立仓库版本。
