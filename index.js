// SPM 状态监控（数据表格版）扩展入口
// 说明：该入口用于在 SillyTavern 的第三方扩展加载器中动态引入打包后的 dist/bundle.js
// 离线/本地安装时，只需将整个文件夹拷贝至 SillyTavern/public/scripts/extensions/third-party/SMPZTL/
// 扩展加载器会首先加载本文件，然后本文件再追加加载 dist/bundle.js（IIFE 形式，无需模块支持）。
(function () {
  try {
    var already = document.querySelector('script[data-spm-status-bundle]');
    if (already) return; // 避免重复注入
    var s = document.createElement('script');
    s.src = 'dist/bundle.js';
    s.setAttribute('data-spm-status-bundle', '1');
    s.defer = true;
    var target =
      document.currentScript && document.currentScript.parentNode
        ? document.currentScript.parentNode
        : document.head || document.documentElement;
    target.appendChild(s);
  } catch (e) {
    console.error('[SPM Status Monitor] 入口加载失败：', e);
  }
})();
// SillyTavern Extension: SPM Status Monitor
// 将现有的“SPM状态监控 - 数据表格版 V8.x”包装为扩展。

(() => {
  const EXT_ID = 'spm-status-monitor';
  const EXT_NAME = 'SPM Status Monitor';

  // 轻量日志
  const log = (...args) => console.log(`[${EXT_NAME}]`, ...args);

  // 动态注入扩展内置打包脚本（生产应为已打包产物）
  async function loadMainScript() {
    if (window.spmStatusMonitor) return true; // 已加载
    try {
      // 计算基准路径：严格以当前脚本 index.js 的 src 为基准，避免依赖目录名
      const currentScript =
        document.currentScript ||
        (function () {
          const scripts = document.getElementsByTagName('script');
          return scripts[scripts.length - 1] || null;
        })();
      const baseUrl = currentScript ? new URL('.', currentScript.src).href : new URL('.', location.href).href;
      const prodPath = new URL('dist/bundle.js', baseUrl).href;
      const devPath = new URL('bundle.js', baseUrl).href;
      try {
        await injectScript(prodPath);
        log('已加载生产包 dist/bundle.js');
      } catch (e) {
        log('生产包缺失或加载失败，回退到开发加载器 bundle.js');
        await injectScript(devPath);
      }
      return true;
    } catch (e) {
      console.error(`[${EXT_NAME}] 主脚本加载失败:`, e);
      return false;
    }
  }

  function injectScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve(true);
      s.onerror = err => reject(err);
      document.head.appendChild(s);
    });
  }

  // 注册扩展：优先使用 SillyTavern.registerExtension，新版 API；否则降级为自启动
  function register() {
    const st = window?.SillyTavern;
    if (st && typeof st.registerExtension === 'function') {
      st.registerExtension({
        name: EXT_NAME,
        async init() {
          log('init');
          const ok = await loadMainScript();
          if (!ok) throw new Error('主脚本加载失败');
          log('ready');
        },
        async settings() {
          // 暂不接管设置，沿用内置面板
          return `<div class="note">SPM Status Monitor 的设置位于面板内部。</div>`;
        },
        async unload() {
          log('unload');
          try {
            window.spmStatusMonitor?.destroy?.();
          } catch {}
          try {
            document.getElementById('spm-theme-styles')?.remove();
          } catch {}
          try {
            document.getElementById('spm-launch-button')?.remove();
          } catch {}
          try {
            document.getElementById('spm-modal-backdrop')?.remove();
          } catch {}
          delete window.spmStatusMonitor;
        },
      });
      log('已通过 SillyTavern.registerExtension 注册');
    } else {
      // 无扩展 API 时，直接加载主脚本
      loadMainScript();
      log('未检测到 registerExtension，已作为普通用户脚本加载');
    }
  }

  // 延后注册，等待 DOM 与 SillyTavern 环境
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', register);
  } else {
    register();
  }
})();
