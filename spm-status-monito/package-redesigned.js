// SPM Status Monitor V8.4 - UI重新设计版本部署脚本
// 该脚本用于打包包含现代化UI的完整扩展

const fs = require('fs');
const path = require('path');
const archiver = require('archiver');

async function createRedesignedPackage() {
  console.log('开始打包 SPM Status Monitor V8.4 重新设计版本...');

  const sourceDir = path.resolve(__dirname);
  const outputPath = path.resolve(__dirname, '..', 'SPM-Status-Monitor-v8.4-redesigned.zip');

  // 要包含的文件
  const filesToInclude = [
    'index.js',
    'src/main.js',
    'dist/bundle.js',
    'ui-redesign-integrator.js',
    'ui-integration-script.js',
    'ui-redesign-plan.js',
    'ui-components-redesigned.js',
    'ui-styles-redesigned.css',
    'package.json',
    'README.md',
    'LICENSE',
    'manifest.json',
    'extension.json',
  ];

  // 创建zip文件
  const output = fs.createWriteStream(outputPath);
  const archive = archiver('zip', { zlib: { level: 9 } });

  output.on('close', () => {
    const sizeKB = (archive.pointer() / 1024).toFixed(2);
    console.log(`✅ 打包完成！`);
    console.log(`📦 文件：${outputPath}`);
    console.log(`📊 大小：${sizeKB} KB`);
    console.log(`📁 包含 ${archive.pointer() === 0 ? '0' : filesToInclude.length} 个文件`);
  });

  archive.on('error', err => {
    console.error('❌ 打包失败:', err);
    throw err;
  });

  archive.pipe(output);

  // 添加文件到压缩包
  for (const file of filesToInclude) {
    const filePath = path.resolve(sourceDir, file);
    if (fs.existsSync(filePath)) {
      if (fs.statSync(filePath).isDirectory()) {
        archive.directory(filePath, file);
      } else {
        archive.file(filePath, { name: file });
      }
      console.log(`✓ 添加: ${file}`);
    } else {
      console.log(`⚠️ 跳过不存在的文件: ${file}`);
    }
  }

  // 添加版本信息文件
  const versionInfo = {
    version: '8.4.0',
    name: 'SPM Status Monitor - UI重新设计版',
    description: '基于Material Design 3的现代化UI重新设计版本',
    features: [
      '现代化Material Design 3界面',
      '响应式侧边栏导航',
      '卡片式仪表盘布局',
      '改进的数据表格视图',
      '深色/浅色主题支持',
      '移动端适配',
      '完整功能保留',
    ],
    buildDate: new Date().toISOString(),
    compatibility: 'SillyTavern 1.8+',
    author: 'SPM开发团队',
  };

  archive.append(JSON.stringify(versionInfo, null, 2), { name: 'VERSION_INFO.json' });

  // 添加安装说明
  const installGuide = `# SPM Status Monitor V8.4 - UI重新设计版

## ✨ 新特性
- 🎨 全新的Material Design 3现代化界面
- 📱 响应式设计，支持移动端
- 🎯 侧边栏导航，更好的用户体验
- 📊 卡片式仪表盘，信息展示更清晰
- 🌙 深色/浅色主题自动适配
- ⚡ 保留所有原有功能

## 📦 安装说明
1. 解压缩到 SillyTavern/data/default-user/extensions/ 目录
2. 重启 SillyTavern 或重新加载扩展
3. 点击聊天界面的 "SPM状态监控" 按钮即可体验新界面

## 🔧 技术特性
- 基于Material Design 3设计系统
- CSS Grid和Flexbox响应式布局
- 现代化的CSS自定义属性系统
- 平滑的过渡动画和交互效果
- 无障碍友好的界面设计

## 📈 版本信息
- 版本：V8.4.0
- 构建时间：${new Date().toLocaleString()}
- 兼容性：SillyTavern 1.8+

## 🐛 问题反馈
如遇到问题，请检查浏览器控制台输出并反馈给开发团队。

---
SPM开发团队 © 2024
`;

  archive.append(installGuide, { name: 'INSTALL_GUIDE.md' });

  await archive.finalize();
}

// 如果直接运行此脚本
if (require.main === module) {
  createRedesignedPackage().catch(console.error);
}

module.exports = { createRedesignedPackage };
