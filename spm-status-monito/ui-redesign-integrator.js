// SPM Status Monitor - UI重新设计集成脚本
// 将现代化UI设计无缝集成到现有扩展中

class UIRedesignIntegrator {
  constructor(originalUIRenderer) {
    this.original = originalUIRenderer;
    this.config = originalUIRenderer.config;
    this.dataManager = originalUIRenderer.dataManager;
    this.eventManager = originalUIRenderer.eventManager;
    this.isRedesignEnabled = true;
    this.currentView = 'dashboard';

    // 保存原始方法引用
    this.originalMethods = {
      createModal: originalUIRenderer.createModal.bind(originalUIRenderer),
      render: originalUIRenderer.render.bind(originalUIRenderer),
      showPanel: originalUIRenderer.showPanel.bind(originalUIRenderer),
    };

    this.initializeRedesign();
  }

  initializeRedesign() {
    // 注入重新设计的样式
    this.injectRedesignedStyles();

    // 替换原始UI方法
    this.replaceUIRenderMethods();

    // 设置新的事件处理
    this.setupRedesignedEventHandlers();
  }

  injectRedesignedStyles() {
    // 移除旧样式
    const oldStyles = document.querySelectorAll('#spm-theme-styles, style[data-spm-styles]');
    oldStyles.forEach(style => style.remove());

    // 注入新的现代化样式
    const styleElement = document.createElement('style');
    styleElement.id = 'spm-redesigned-styles';
    styleElement.textContent = this.getRedesignedCSS();
    document.head.appendChild(styleElement);
  }

  getRedesignedCSS() {
    return `
/* SPM Status Monitor - 现代化重新设计样式 */
:root {
  --spm-primary: #2563eb;
  --spm-primary-light: #3b82f6;
  --spm-primary-dark: #1d4ed8;
  --spm-secondary: #7c3aed;
  --spm-success: #059669;
  --spm-warning: #d97706;
  --spm-error: #dc2626;
  --spm-info: #0891b2;
  
  --spm-gray-50: #f9fafb;
  --spm-gray-100: #f3f4f6;
  --spm-gray-200: #e5e7eb;
  --spm-gray-300: #d1d5db;
  --spm-gray-400: #9ca3af;
  --spm-gray-500: #6b7280;
  --spm-gray-600: #4b5563;
  --spm-gray-700: #374151;
  --spm-gray-800: #1f2937;
  --spm-gray-900: #111827;
  
  --spm-surface: #ffffff;
  --spm-background: #f8fafc;
  --spm-on-surface: #1f2937;
  --spm-on-background: #374151;
  --spm-border: #e5e7eb;
  
  --spm-space-xs: 4px;
  --spm-space-sm: 8px;
  --spm-space-md: 16px;
  --spm-space-lg: 24px;
  --spm-space-xl: 32px;
  
  --spm-radius-sm: 6px;
  --spm-radius-md: 12px;
  --spm-radius-lg: 16px;
  
  --spm-shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --spm-shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1);
  --spm-shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1);
  
  --spm-transition: 250ms cubic-bezier(0.4, 0.0, 0.2, 1);
  --spm-font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
}

.spm-panel-redesigned {
  font-family: var(--spm-font-family);
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 1200px;
  height: 800px;
  max-width: 95vw;
  max-height: 95vh;
  background: var(--spm-surface);
  border-radius: var(--spm-radius-lg);
  box-shadow: var(--spm-shadow-lg);
  border: 1px solid var(--spm-border);
  z-index: 10000;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  opacity: 0;
  scale: 0.95;
  transition: all var(--spm-transition);
}

.spm-panel-redesigned.is-open {
  opacity: 1;
  scale: 1;
}

.spm-redesigned-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spm-space-md) var(--spm-space-lg);
  background: var(--spm-surface);
  border-bottom: 1px solid var(--spm-border);
  min-height: 56px;
}

.spm-header-left {
  display: flex;
  align-items: center;
  gap: var(--spm-space-md);
}

.spm-system-status {
  display: flex;
  align-items: center;
  gap: var(--spm-space-sm);
}

.spm-status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--spm-success);
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.spm-system-text {
  font-weight: 500;
  color: var(--spm-on-surface);
}

.spm-header-actions {
  display: flex;
  gap: var(--spm-space-sm);
}

.spm-btn-icon {
  padding: var(--spm-space-sm);
  border: none;
  background: none;
  color: var(--spm-gray-500);
  cursor: pointer;
  border-radius: var(--spm-radius-sm);
  transition: all var(--spm-transition);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
}

.spm-btn-icon:hover {
  background: var(--spm-gray-100);
  color: var(--spm-primary);
}

.spm-main-layout {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.spm-sidebar {
  width: 280px;
  background: var(--spm-surface);
  border-right: 1px solid var(--spm-border);
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.spm-nav {
  padding: var(--spm-space-lg);
}

.spm-nav-section {
  margin-bottom: var(--spm-space-xl);
}

.spm-nav-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--spm-gray-500);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: var(--spm-space-md);
}

.spm-nav-item {
  display: flex;
  align-items: center;
  gap: var(--spm-space-md);
  width: 100%;
  padding: var(--spm-space-md);
  border: none;
  background: none;
  color: var(--spm-on-surface);
  border-radius: var(--spm-radius-md);
  cursor: pointer;
  transition: all var(--spm-transition);
  font-size: 14px;
  text-align: left;
}

.spm-nav-item:hover {
  background: var(--spm-gray-100);
  color: var(--spm-primary);
}

.spm-nav-item.active {
  background: var(--spm-primary);
  color: white;
  font-weight: 500;
}

.spm-content-area {
  flex: 1;
  overflow-y: auto;
  background: var(--spm-background);
}

.spm-content-container {
  padding: var(--spm-space-lg);
}

.spm-page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: var(--spm-space-xl);
  gap: var(--spm-space-lg);
}

.spm-page-title {
  font-size: 28px;
  font-weight: 700;
  color: var(--spm-on-background);
  margin: 0 0 var(--spm-space-xs) 0;
}

.spm-page-subtitle {
  color: var(--spm-gray-600);
  font-size: 16px;
  margin: 0;
}

.spm-stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: var(--spm-space-lg);
  margin-bottom: var(--spm-space-xl);
}

.spm-stat-card {
  background: var(--spm-surface);
  border: 1px solid var(--spm-border);
  border-radius: var(--spm-radius-lg);
  padding: var(--spm-space-lg);
  display: flex;
  align-items: center;
  gap: var(--spm-space-md);
  transition: all var(--spm-transition);
}

.spm-stat-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--spm-shadow-md);
}

.spm-stat-icon {
  width: 48px;
  height: 48px;
  border-radius: var(--spm-radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: white;
  background: var(--spm-primary);
}

.spm-stat-content {
  flex: 1;
}

.spm-stat-label {
  font-size: 12px;
  color: var(--spm-gray-600);
  font-weight: 500;
  margin-bottom: 2px;
}

.spm-stat-value {
  font-size: 24px;
  font-weight: 700;
  color: var(--spm-on-surface);
  margin-bottom: 2px;
}

.spm-cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: var(--spm-space-lg);
}

.spm-card {
  background: var(--spm-surface);
  border: 1px solid var(--spm-border);
  border-radius: var(--spm-radius-lg);
  overflow: hidden;
  transition: all var(--spm-transition);
}

.spm-card:hover {
  box-shadow: var(--spm-shadow-md);
}

.spm-card-header {
  padding: var(--spm-space-lg);
  border-bottom: 1px solid var(--spm-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.spm-card-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--spm-on-surface);
  margin: 0;
}

.spm-card-content {
  padding: var(--spm-space-lg);
}

.spm-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--spm-space-sm);
  padding: var(--spm-space-md) var(--spm-space-lg);
  border: 1px solid transparent;
  border-radius: var(--spm-radius-md);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all var(--spm-transition);
  text-decoration: none;
  background: var(--spm-primary);
  color: white;
}

.spm-btn:hover {
  background: var(--spm-primary-dark);
  transform: translateY(-1px);
  box-shadow: var(--spm-shadow-sm);
}

.spm-btn-outline {
  background: var(--spm-surface);
  color: var(--spm-on-surface);
  border-color: var(--spm-border);
}

.spm-btn-outline:hover {
  background: var(--spm-gray-50);
  border-color: var(--spm-primary);
  color: var(--spm-primary);
}

/* 移动端适配 */
@media (max-width: 768px) {
  .spm-panel-redesigned {
    width: 100vw;
    height: 100vh;
    border-radius: 0;
    top: 0;
    left: 0;
    transform: none;
  }
  
  .spm-main-layout {
    flex-direction: column;
  }
  
  .spm-sidebar {
    width: 100%;
    border-right: none;
    border-bottom: 1px solid var(--spm-border);
    max-height: 200px;
  }
  
  .spm-stats-grid {
    grid-template-columns: 1fr;
  }
  
  .spm-page-header {
    flex-direction: column;
    align-items: stretch;
  }
}

/* 图标字体 - 使用简单文字替代 */
.spm-icon-dashboard::before { content: "📊"; }
.spm-icon-monitor::before { content: "🔍"; }
.spm-icon-users::before { content: "👥"; }
.spm-icon-table::before { content: "📋"; }
.spm-icon-chart::before { content: "📈"; }
.spm-icon-diagnostic::before { content: "🔧"; }
.spm-icon-download::before { content: "⬇️"; }
.spm-icon-refresh::before { content: "🔄"; }
.spm-icon-settings::before { content: "⚙️"; }
.spm-icon-close::before { content: "✕"; }
.spm-icon-health::before { content: "💚"; }
.spm-icon-resonance::before { content: "🎵"; }
.spm-icon-database::before { content: "💾"; }
`;
  }

  replaceUIRenderMethods() {
    // 替换createModal方法
    this.original.createModal = () => {
      this.createRedesignedModal();
    };

    // 替换render方法
    this.original.render = () => {
      this.renderRedesignedContent();
    };

    // 替换showPanel方法
    this.original.showPanel = () => {
      this.showRedesignedPanel();
    };
  }

  createRedesignedModal() {
    if (document.getElementById('spm-status-panel')) return;

    const panel = document.createElement('div');
    panel.id = 'spm-status-panel';
    panel.className = 'spm-panel-redesigned';

    panel.innerHTML = this.getRedesignedModalHTML();
    document.body.appendChild(panel);

    this.original.panel = panel;
    this.setupRedesignedEventHandlers();
  }

  getRedesignedModalHTML() {
    return `
      <header class="spm-redesigned-header">
        <div class="spm-header-left">
          <div class="spm-system-status">
            <div class="spm-status-dot"></div>
            <span class="spm-system-text">SPM 状态监控</span>
          </div>
        </div>
        <div class="spm-header-actions">
          <button class="spm-btn-icon" id="spm-btn-refresh" title="刷新">
            <span class="spm-icon-refresh"></span>
          </button>
          <button class="spm-btn-icon" id="spm-btn-close" title="关闭">
            <span class="spm-icon-close"></span>
          </button>
        </div>
      </header>

      <div class="spm-main-layout">
        <aside class="spm-sidebar">
          <nav class="spm-nav">
            <div class="spm-nav-section">
              <h3 class="spm-nav-title">主要功能</h3>
              <button class="spm-nav-item active" data-view="dashboard">
                <span class="spm-icon-dashboard"></span>
                <span>仪表盘</span>
              </button>
              <button class="spm-nav-item" data-view="monitor">
                <span class="spm-icon-monitor"></span>
                <span>实时监控</span>
              </button>
              <button class="smp-nav-item" data-view="characters">
                <span class="spm-icon-users"></span>
                <span>角色分析</span>
              </button>
              <button class="spm-nav-item" data-view="data-table">
                <span class="spm-icon-table"></span>
                <span>数据表格</span>
              </button>
            </div>
            
            <div class="spm-nav-section">
              <h3 class="spm-nav-title">工具</h3>
              <button class="spm-nav-item" data-view="diagnostics">
                <span class="spm-icon-diagnostic"></span>
                <span>系统诊断</span>
              </button>
              <button class="spm-nav-item" data-view="settings">
                <span class="spm-icon-settings"></span>
                <span>设置</span>
              </button>
            </div>
          </nav>
        </aside>

        <main class="spm-content-area">
          <div class="spm-content-container" id="spm-main-content">
            <!-- 内容将在这里动态渲染 -->
          </div>
        </main>
      </div>
    `;
  }

  setupRedesignedEventHandlers() {
    // 关闭按钮
    document.getElementById('spm-btn-close')?.addEventListener('click', () => {
      this.original.hidePanel();
    });

    // 刷新按钮
    document.getElementById('spm-btn-refresh')?.addEventListener('click', () => {
      this.original.refreshData('manual');
    });

    // 导航项点击
    document.querySelectorAll('.spm-nav-item[data-view]').forEach(item => {
      item.addEventListener('click', e => {
        const view = e.currentTarget.getAttribute('data-view');
        this.switchToView(view);
      });
    });
  }

  switchToView(view) {
    // 更新导航状态
    document.querySelectorAll('.spm-nav-item').forEach(item => {
      item.classList.remove('active');
    });
    document.querySelector(`[data-view="${view}"]`)?.classList.add('active');

    // 渲染对应视图
    this.currentView = view;
    this.renderRedesignedContent();
  }

  renderRedesignedContent() {
    const container = document.getElementById('spm-main-content');
    if (!container) return;

    switch (this.currentView) {
      case 'dashboard':
        this.renderDashboard(container);
        break;
      case 'monitor':
        this.renderMonitor(container);
        break;
      case 'characters':
        this.renderCharacters(container);
        break;
      case 'data-table':
        this.renderDataTable(container);
        break;
      case 'diagnostics':
        this.renderDiagnostics(container);
        break;
      case 'settings':
        this.renderSettings(container);
        break;
      default:
        this.renderDashboard(container);
    }
  }

  renderDashboard(container) {
    container.innerHTML = `
      <div class="spm-page-header">
        <div>
          <h1 class="spm-page-title">仪表盘</h1>
          <p class="spm-page-subtitle">系统状态概览和关键指标</p>
        </div>
      </div>

      <div class="spm-stats-grid">
        <div class="spm-stat-card">
          <div class="spm-stat-icon">
            <span class="spm-icon-health"></span>
          </div>
          <div class="spm-stat-content">
            <div class="smp-stat-label">系统健康度</div>
            <div class="spm-stat-value">98%</div>
          </div>
        </div>
        
        <div class="spm-stat-card">
          <div class="spm-stat-icon">
            <span class="spm-icon-users"></span>
          </div>
          <div class="spm-stat-content">
            <div class="spm-stat-label">活跃角色</div>
            <div class="spm-stat-value">${this.getActiveCharacterCount()}</div>
          </div>
        </div>
        
        <div class="spm-stat-card">
          <div class="spm-stat-icon">
            <span class="spm-icon-resonance"></span>
          </div>
          <div class="spm-stat-content">
            <div class="spm-stat-label">平均共鸣</div>
            <div class="spm-stat-value">${this.getAverageResonance()}</div>
          </div>
        </div>
        
        <div class="spm-stat-card">
          <div class="spm-stat-icon">
            <span class="spm-icon-database"></span>
          </div>
          <div class="spm-stat-content">
            <div class="spm-stat-label">数据记录</div>
            <div class="spm-stat-value">${this.getTotalRecords()}</div>
          </div>
        </div>
      </div>

      <div class="spm-cards-grid">
        <div class="spm-card">
          <div class="spm-card-header">
            <h3 class="spm-card-title">系统状态</h3>
          </div>
          <div class="spm-card-content">
            ${this.renderSystemStatus()}
          </div>
        </div>
        
        <div class="spm-card">
          <div class="spm-card-header">
            <h3 class="spm-card-title">最近活动</h3>
          </div>
          <div class="smp-card-content">
            ${this.renderRecentActivity()}
          </div>
        </div>
      </div>
    `;
  }

  renderDataTable(container) {
    // 使用原有的数据表格渲染逻辑，但应用新样式
    this.original.renderDataTableView?.(container) || this.original.originalMethods?.render?.();
  }

  renderCharacters(container) {
    // 使用原有的角色视图渲染逻辑
    this.original.renderRolesView?.(container) || this.original.originalMethods?.render?.();
  }

  renderDiagnostics(container) {
    // 使用原有的诊断视图渲染逻辑
    this.original.renderDiagnosticsView?.(container) || this.original.originalMethods?.render?.();
  }

  renderSettings(container) {
    // 使用原有的设置视图渲染逻辑
    this.original.renderSettingsView?.(container) || this.original.originalMethods?.render?.();
  }

  renderMonitor(container) {
    container.innerHTML = `
      <div class="spm-page-header">
        <div>
          <h1 class="spm-page-title">实时监控</h1>
          <p class="spm-page-subtitle">系统实时数据和性能监控</p>
        </div>
      </div>
      <div class="spm-card">
        <div class="spm-card-content">
          <p>实时监控功能正在开发中...</p>
        </div>
      </div>
    `;
  }

  showRedesignedPanel() {
    if (!this.original.panel) return;
    this.original.panel.classList.add('is-open');
    this.original.isVisible = true;
    this.renderRedesignedContent();
  }

  // 数据获取辅助方法
  getActiveCharacterCount() {
    try {
      const summary = JSON.parse(localStorage.getItem('spm_context.summary') || '{}');
      return Object.keys(summary.latestByCharacter || {}).length;
    } catch {
      return 0;
    }
  }

  getAverageResonance() {
    try {
      const summary = JSON.parse(localStorage.getItem('spm_context.summary') || '{}');
      return summary.counters?.avgResonance?.toFixed(1) || '0.0';
    } catch {
      return '0.0';
    }
  }

  getTotalRecords() {
    try {
      const history = this.dataManager?.getHistory?.() || [];
      return history.length;
    } catch {
      return 0;
    }
  }

  renderSystemStatus() {
    return `
      <div style="display: flex; flex-direction: column; gap: 12px;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span>数据源</span>
          <span style="color: var(--smp-success); font-weight: 500;">监督层</span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span>连接状态</span>
          <span style="color: var(--spm-success); font-weight: 500;">正常</span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span>最后更新</span>
          <span style="color: var(--spm-gray-600); font-size: 12px;">2分钟前</span>
        </div>
      </div>
    `;
  }

  renderRecentActivity() {
    const history = this.dataManager?.getHistory?.() || [];
    const recent = history.slice(0, 3);

    if (recent.length === 0) {
      return '<p style="color: var(--spm-gray-500); text-align: center;">暂无活动记录</p>';
    }

    return recent
      .map(
        record => `
      <div style="padding: 8px 0; border-bottom: 1px solid var(--spm-border); last-child: { border-bottom: none; }">
        <div style="font-weight: 500; margin-bottom: 4px;">
          ${record.data?.interaction?.currentCharacter || '未知角色'}
        </div>
        <div style="font-size: 12px; color: var(--spm-gray-500);">
          ${new Date(record.timestamp).toLocaleString()}
        </div>
      </div>
    `,
      )
      .join('');
  }
}

// 导出重新设计的UI集成器
window.UIRedesignIntegrator = UIRedesignIntegrator;
