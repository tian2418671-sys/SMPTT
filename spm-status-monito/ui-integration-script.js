// SPM Status Monitor - UI重新设计集成脚本到主入口文件
// 修改index.js以自动使用重新设计的UI

function integrateRedesignedUI() {
  console.log('[SPM UI重新设计] 开始整合现代化UI...');

  // 等待主脚本加载完成
  const checkUIRenderer = () => {
    if (typeof UIRenderer !== 'undefined') {
      console.log('[SPM UI重新设计] 发现UIRenderer，开始UI重新设计集成');

      // 确保重新设计集成器已加载
      if (typeof UIRedesignIntegrator === 'undefined') {
        loadRedesignIntegrator().then(() => {
          applyUIRedesign();
        });
      } else {
        applyUIRedesign();
      }
    } else {
      setTimeout(checkUIRenderer, 100);
    }
  };

  checkUIRenderer();
}

function loadRedesignIntegrator() {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `${extensionFolderPath}/ui-redesign-integrator.js`;
    script.onload = () => {
      console.log('[SPM UI重新设计] 重新设计集成器加载完成');
      resolve();
    };
    script.onerror = error => {
      console.error('[SPM UI重新设计] 重新设计集成器加载失败:', error);
      reject(error);
    };
    document.head.appendChild(script);
  });
}

function applyUIRedesign() {
  try {
    // 检查是否已经应用了重新设计
    if (window.spmUIRedesignApplied) {
      console.log('[SPM UI重新设计] UI重新设计已经应用，跳过');
      return;
    }

    // 找到UIRenderer实例
    const uiRenderer = window.spmUIRenderer || window.ui || (window.SPMStatusMonitor && window.SPMStatusMonitor.ui);

    if (!uiRenderer) {
      console.warn('[SPM UI重新设计] 未找到UIRenderer实例，无法应用重新设计');
      return;
    }

    console.log('[SPM UI重新设计] 找到UIRenderer，应用重新设计...');

    // 应用重新设计
    const redesignIntegrator = new UIRedesignIntegrator(uiRenderer);

    // 保存重新设计集成器引用
    window.spmUIRedesignIntegrator = redesignIntegrator;
    window.spmUIRedesignApplied = true;

    console.log('[SPM UI重新设计] UI重新设计应用成功！');

    // 触发重新渲染事件
    document.dispatchEvent(
      new CustomEvent('spm-ui-redesigned', {
        detail: { integrator: redesignIntegrator },
      }),
    );
  } catch (error) {
    console.error('[SPM UI重新设计] 应用重新设计时出错:', error);
  }
}

// 导出函数
window.integrateRedesignedUI = integrateRedesignedUI;

// 自动执行集成
document.addEventListener('DOMContentLoaded', () => {
  // 延迟执行以确保主脚本已加载
  setTimeout(integrateRedesignedUI, 500);
});

// 也在脚本加载时立即尝试
integrateRedesignedUI();
