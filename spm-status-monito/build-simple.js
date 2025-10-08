// 简化构建脚本 - 创建包含完整功能的bundle.js
// 这个脚本会将src/main.js包装成一个简单的IIFE格式的bundle

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const srcFile = path.join(__dirname, 'src', 'main.js');
const distDir = path.join(__dirname, 'dist');
const distFile = path.join(distDir, 'bundle.js');

try {
  // 确保dist目录存在
  if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
  }

  // 读取源文件
  const sourceCode = fs.readFileSync(srcFile, 'utf8');

  // 检查源文件是否已经是IIFE格式
  const isAlreadyIIFE = sourceCode.trim().startsWith('(') || sourceCode.includes('(() => {');

  let bundleCode;
  if (isAlreadyIIFE) {
    // 如果已经是IIFE格式，直接使用，只添加防重复加载检查
    bundleCode = `// SPM Status Monitor V8.3 - Complete Bundle
// Generated at ${new Date().toISOString()}

// 防止重复加载
if (window.spmStatusMonitor) {
  console.log('[SPM Status Monitor] 已加载，跳过重复初始化');
} else {
  ${sourceCode}
}`;
  } else {
    // 包装成IIFE格式
    bundleCode = `// SPM Status Monitor V8.3 - Complete Bundle
// Generated at ${new Date().toISOString()}
(function() {
  'use strict';
  
  // 防止重复加载
  if (window.spmStatusMonitor) {
    console.log('[SPM Status Monitor] 已加载，跳过重复初始化');
    return;
  }

  ${sourceCode}
})();`;
  }

  // 写入bundle文件
  fs.writeFileSync(distFile, bundleCode, 'utf8');

  const stats = fs.statSync(distFile);
  console.log(`✅ Bundle创建成功!`);
  console.log(`📁 输出路径: ${distFile}`);
  console.log(`📊 文件大小: ${(stats.size / 1024).toFixed(2)} KB`);
} catch (error) {
  console.error('❌ Bundle创建失败:', error);
  process.exit(1);
}
