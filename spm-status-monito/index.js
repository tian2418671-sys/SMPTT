// SPM 状态监控（数据表格版）扩展入口
// 说明：该入口用于在 SillyTavern 的第三方扩展加载器中动态引入 src/main.js 或 dist/bundle.js
// 优先加载开发版本（src/main.js），如果不存在则加载生产版本（dist/bundle.js）
// 这样可以确保在开发环境中使用未压缩版本，便于调试

(() => {
  const EXT_ID = 'spm-status-monitor';
  const EXT_NAME = 'SPM Status Monitor';

  // 轻量日志
  const log = (...args) => console.log(`[${EXT_NAME}]`, ...args);

  // 检查是否已经加载过
  if (window.spmStatusMonitor) {
    log('扩展已加载，跳过重复初始化');
    return;
  }

  // 加载UI重新设计集成器
  async function loadUIRedesignIntegrator() {
    try {
      const currentScript =
        document.currentScript ||
        (function () {
          const scripts = document.getElementsByTagName('script');
          return scripts[scripts.length - 1] || null;
        })();
      const baseUrl = currentScript ? new URL('.', currentScript.src).href : new URL('.', location.href).href;
      const integratorPath = new URL('ui-integration-script.js', baseUrl).href;

      await injectScript(integratorPath);
      log('UI重新设计集成器加载完成');

      // 触发UI重新设计集成
      if (window.integrateRedesignedUI) {
        window.integrateRedesignedUI();
      }
    } catch (e) {
      log('UI重新设计集成器加载失败，使用原始UI:', e);
    }
  }

  // 动态注入扩展内置打包脚本
  async function loadMainScript() {
    try {
      // 计算基准路径：严格以当前脚本 index.js 的 src 为基准
      const currentScript =
        document.currentScript ||
        (function () {
          const scripts = document.getElementsByTagName('script');
          return scripts[scripts.length - 1] || null;
        })();
      const baseUrl = currentScript ? new URL('.', currentScript.src).href : new URL('.', location.href).href;

      // 优先加载开发版本（未压缩），方便调试
      const devPath = new URL('src/main.js', baseUrl).href;
      const prodPath = new URL('dist/bundle.js', baseUrl).href;

      try {
        await injectScript(devPath);
        log('已加载开发版本 src/main.js');
      } catch (e) {
        log('开发版本不可用，回退到生产版本 dist/bundle.js');
        await injectScript(prodPath);
      }
      return true;
    } catch (e) {
      console.error(`[${EXT_NAME}] 主脚本加载失败:`, e);
      return false;
    }
  }

  function injectScript(src) {
    return new Promise((resolve, reject) => {
      // 防止重复加载
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        resolve(true);
        return;
      }

      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve(true);
      s.onerror = err => reject(err);
      document.head.appendChild(s);
    });
  }

  // 等待DOM就绪的增强函数
  function waitForDOMReady() {
    return new Promise(resolve => {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', resolve, { once: true });
      } else {
        resolve();
      }
    });
  }

  // 注册扩展：优先使用 SillyTavern.registerExtension，否则直接加载
  function register() {
    const st = window?.SillyTavern;
    if (st && typeof st.registerExtension === 'function') {
      st.registerExtension({
        name: EXT_NAME,
        async init() {
          log('init');
          await waitForDOMReady();
          const ok = await loadMainScript();
          if (!ok) throw new Error('主脚本加载失败');

          // 等待一小段时间让脚本初始化完成
          await new Promise(resolve => setTimeout(resolve, 100));

          // 加载UI重新设计集成器
          await loadUIRedesignIntegrator();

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
      (async () => {
        await waitForDOMReady();
        await loadMainScript();
        log('未检测到 registerExtension，已作为普通用户脚本加载');
      })();
    }
  }

  // 延后注册，等待 DOM 与 SillyTavern 环境
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', register);
  } else {
    register();
  }
})();
