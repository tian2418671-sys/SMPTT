// SPM Status Monitor - 重新设计的UI组件实现
// 现代化卡片布局，响应式设计，提升用户体验

/**
 * 重新设计的主面板HTML结构
 * 采用侧边栏+主内容区布局，卡片化设计
 */
function createRedesignedModal() {
  if (document.getElementById('spm-status-panel')) return;

  const panel = document.createElement('div');
  panel.id = 'spm-status-panel';
  panel.className = 'spm-panel-redesigned';

  panel.innerHTML = `
    <!-- 主容器 -->
    <div class="spm-container">
      
      <!-- 顶部状态栏 -->
      <header class="spm-status-bar">
        <div class="spm-status-left">
          <div class="spm-system-indicator">
            <div class="spm-indicator-dot" id="spm-system-status"></div>
            <span class="spm-system-text">SPM 6.0 运行中</span>
          </div>
          <div class="spm-data-source" id="spm-current-source">数据源: 监督层</div>
        </div>
        
        <div class="spm-status-center">
          <div class="spm-last-update" id="spm-last-update">
            <i class="spm-icon-clock"></i>
            <span>2分钟前更新</span>
          </div>
        </div>
        
        <div class="spm-status-right">
          <button class="spm-btn-icon" id="spm-btn-refresh" title="刷新数据">
            <i class="spm-icon-refresh"></i>
          </button>
          <button class="spm-btn-icon" id="spm-btn-settings" title="设置">
            <i class="spm-icon-settings"></i>
          </button>
          <button class="spm-btn-icon" id="spm-btn-close" title="关闭">
            <i class="spm-icon-close"></i>
          </button>
        </div>
      </header>

      <!-- 主内容区 -->
      <div class="spm-main-layout">
        
        <!-- 左侧导航栏 -->
        <aside class="spm-sidebar">
          <nav class="spm-nav">
            
            <!-- 概览部分 -->
            <div class="spm-nav-section">
              <h3 class="spm-nav-title">概览</h3>
              <ul class="spm-nav-list">
                <li>
                  <button class="spm-nav-item active" data-view="dashboard">
                    <i class="spm-icon-dashboard"></i>
                    <span>仪表盘</span>
                  </button>
                </li>
                <li>
                  <button class="spm-nav-item" data-view="monitor">
                    <i class="spm-icon-monitor"></i>
                    <span>实时监控</span>
                  </button>
                </li>
              </ul>
            </div>

            <!-- 数据管理 -->
            <div class="spm-nav-section">
              <h3 class="spm-nav-title">数据管理</h3>
              <ul class="spm-nav-list">
                <li>
                  <button class="spm-nav-item" data-view="characters">
                    <i class="spm-icon-users"></i>
                    <span>角色分析</span>
                  </button>
                </li>
                <li>
                  <button class="spm-nav-item" data-view="data-table">
                    <i class="spm-icon-table"></i>
                    <span>数据表格</span>
                  </button>
                </li>
                <li>
                  <button class="spm-nav-item" data-view="analytics">
                    <i class="spm-icon-chart"></i>
                    <span>统计分析</span>
                  </button>
                </li>
              </ul>
            </div>

            <!-- 工具 -->
            <div class="spm-nav-section">
              <h3 class="spm-nav-title">工具</h3>
              <ul class="spm-nav-list">
                <li>
                  <button class="spm-nav-item" data-view="diagnostics">
                    <i class="spm-icon-diagnostic"></i>
                    <span>系统诊断</span>
                  </button>
                </li>
                <li>
                  <button class="spm-nav-item" data-view="export">
                    <i class="spm-icon-download"></i>
                    <span>数据导出</span>
                  </button>
                </li>
              </ul>
            </div>
            
          </nav>

          <!-- 快速操作面板 -->
          <div class="spm-quick-actions">
            <h4 class="spm-quick-title">快速操作</h4>
            <div class="spm-quick-grid">
              <button class="spm-quick-btn" id="spm-quick-inject" title="注入测试数据">
                <i class="spm-icon-inject"></i>
              </button>
              <button class="spm-quick-btn" id="spm-quick-clear" title="清空历史">
                <i class="spm-icon-clear"></i>
              </button>
              <button class="spm-quick-btn" id="spm-quick-sync" title="同步数据">
                <i class="spm-icon-sync"></i>
              </button>
              <button class="spm-quick-btn" id="spm-quick-backup" title="备份数据">
                <i class="spm-icon-backup"></i>
              </button>
            </div>
          </div>
          
        </aside>

        <!-- 主内容区域 -->
        <main class="spm-content-area">
          <div class="spm-content-container" id="spm-main-content">
            <!-- 动态内容将在这里渲染 -->
          </div>
        </main>

      </div>
    </div>

    <!-- 拖拽和调整大小控制点 -->
    <div class="spm-resize-handles">
      <div class="spm-resize-handle spm-resize-n"></div>
      <div class="spm-resize-handle spm-resize-e"></div>
      <div class="spm-resize-handle spm-resize-s"></div>
      <div class="spm-resize-handle spm-resize-w"></div>
      <div class="spm-resize-handle spm-resize-ne"></div>
      <div class="spm-resize-handle spm-resize-se"></div>
      <div class="spm-resize-handle spm-resize-sw"></div>
      <div class="spm-resize-handle spm-resize-nw"></div>
    </div>
  `;

  document.body.appendChild(panel);
  return panel;
}

/**
 * 仪表盘视图 - 卡片化概览
 */
function renderDashboardView(container) {
  container.innerHTML = `
    <div class="spm-dashboard">
      
      <!-- 页面标题 -->
      <div class="spm-page-header">
        <h1 class="spm-page-title">仪表盘</h1>
        <p class="spm-page-subtitle">系统状态概览和关键指标</p>
      </div>

      <!-- 统计卡片行 -->
      <div class="spm-stats-grid">
        
        <!-- 系统健康度 -->
        <div class="spm-stat-card spm-stat-primary">
          <div class="spm-stat-icon">
            <i class="spm-icon-health"></i>
          </div>
          <div class="spm-stat-content">
            <div class="spm-stat-label">系统健康度</div>
            <div class="spm-stat-value" id="spm-health-score">98%</div>
            <div class="spm-stat-change positive">+2% 较昨日</div>
          </div>
        </div>

        <!-- 活跃角色数 -->
        <div class="spm-stat-card spm-stat-success">
          <div class="spm-stat-icon">
            <i class="spm-icon-users"></i>
          </div>
          <div class="spm-stat-content">
            <div class="spm-stat-label">活跃角色</div>
            <div class="spm-stat-value" id="spm-active-chars">12</div>
            <div class="spm-stat-change neutral">无变化</div>
          </div>
        </div>

        <!-- 平均共鸣值 -->
        <div class="spm-stat-card spm-stat-warning">
          <div class="spm-stat-icon">
            <i class="spm-icon-resonance"></i>
          </div>
          <div class="spm-stat-content">
            <div class="spm-stat-label">平均共鸣</div>
            <div class="spm-stat-value" id="spm-avg-resonance">74.2</div>
            <div class="spm-stat-change positive">+3.1 较上次</div>
          </div>
        </div>

        <!-- 数据完整性 -->
        <div class="spm-stat-card spm-stat-info">
          <div class="spm-stat-icon">
            <i class="spm-icon-database"></i>
          </div>
          <div class="spm-stat-content">
            <div class="spm-stat-label">数据完整性</div>
            <div class="spm-stat-value" id="spm-data-integrity">99.7%</div>
            <div class="spm-stat-change positive">+0.2% 较上周</div>
          </div>
        </div>
        
      </div>

      <!-- 主要内容区域 -->
      <div class="spm-main-cards">
        
        <!-- 实时活动流 -->
        <div class="spm-card spm-card-large">
          <div class="spm-card-header">
            <h3 class="spm-card-title">实时活动</h3>
            <div class="spm-card-actions">
              <button class="spm-btn-icon smp-btn-sm" title="刷新">
                <i class="spm-icon-refresh"></i>
              </button>
              <button class="spm-btn-icon smp-btn-sm" title="暂停">
                <i class="spm-icon-pause"></i>
              </button>
            </div>
          </div>
          <div class="spm-card-content">
            <div class="spm-activity-stream" id="spm-activity-stream">
              <!-- 实时活动项目 -->
            </div>
          </div>
        </div>

        <!-- 系统状态监控 -->
        <div class="spm-card">
          <div class="spm-card-header">
            <h3 class="spm-card-title">系统状态</h3>
          </div>
          <div class="spm-card-content">
            <div class="spm-system-metrics" id="spm-system-metrics">
              <!-- 系统指标 -->
            </div>
          </div>
        </div>

        <!-- 最近更新的角色 -->
        <div class="spm-card">
          <div class="spm-card-header">
            <h3 class="spm-card-title">最近活动角色</h3>
            <a href="#" class="spm-link" data-view="characters">查看全部</a>
          </div>
          <div class="spm-card-content">
            <div class="spm-character-list" id="spm-recent-characters">
              <!-- 角色列表 -->
            </div>
          </div>
        </div>

        <!-- 数据源状态 -->
        <div class="spm-card">
          <div class="spm-card-header">
            <h3 class="spm-card-title">数据源</h3>
          </div>
          <div class="spm-card-content">
            <div class="spm-data-sources" id="spm-data-sources">
              <!-- 数据源状态 -->
            </div>
          </div>
        </div>

        <!-- 性能趋势图 -->
        <div class="spm-card spm-card-wide">
          <div class="spm-card-header">
            <h3 class="spm-card-title">性能趋势</h3>
            <div class="spm-card-controls">
              <select class="spm-select-sm">
                <option>过去1小时</option>
                <option>过去6小时</option>
                <option>过去24小时</option>
                <option>过去7天</option>
              </select>
            </div>
          </div>
          <div class="spm-card-content">
            <div class="spm-chart-container" id="spm-performance-chart">
              <!-- 性能图表 -->
            </div>
          </div>
        </div>
        
      </div>
    </div>
  `;
}

/**
 * 现代化数据表格视图
 */
function renderModernDataTableView(container) {
  container.innerHTML = `
    <div class="spm-data-table-view">
      
      <!-- 页面标题和操作 -->
      <div class="spm-page-header">
        <div class="spm-page-title-section">
          <h1 class="spm-page-title">数据表格</h1>
          <p class="spm-page-subtitle">查看和管理所有SPM数据记录</p>
        </div>
        <div class="spm-page-actions">
          <button class="spm-btn spm-btn-outline" id="spm-btn-export">
            <i class="spm-icon-download"></i>
            导出数据
          </button>
          <button class="spm-btn spm-btn-primary" id="spm-btn-add-record">
            <i class="spm-icon-plus"></i>
            添加记录
          </button>
        </div>
      </div>

      <!-- 搜索和筛选栏 -->
      <div class="spm-table-controls">
        <div class="spm-search-section">
          <div class="spm-search-box">
            <i class="spm-icon-search"></i>
            <input type="text" class="spm-search-input" placeholder="搜索角色、人格、技巧..." id="spm-table-search">
          </div>
        </div>
        
        <div class="spm-filter-section">
          <div class="spm-filter-group">
            <label class="spm-filter-label">时间范围</label>
            <select class="spm-select" id="spm-filter-time">
              <option value="all">全部时间</option>
              <option value="today">今天</option>
              <option value="week">本周</option>
              <option value="month">本月</option>
            </select>
          </div>
          
          <div class="spm-filter-group">
            <label class="spm-filter-label">数据源</label>
            <select class="spm-select" id="spm-filter-source">
              <option value="all">全部来源</option>
              <option value="supervisor">监督层</option>
              <option value="mvu">MVU</option>
              <option value="manual">手动</option>
            </select>
          </div>
          
          <div class="spm-filter-group">
            <label class="spm-filter-label">共鸣范围</label>
            <div class="spm-range-inputs">
              <input type="number" class="spm-input-sm" placeholder="最小" id="spm-filter-res-min">
              <span>-</span>
              <input type="number" class="spm-input-sm" placeholder="最大" id="spm-filter-res-max">
            </div>
          </div>
          
          <button class="spm-btn spm-btn-outline" id="spm-btn-clear-filters">
            <i class="spm-icon-clear"></i>
            清除筛选
          </button>
        </div>
      </div>

      <!-- 数据表格 -->
      <div class="spm-table-container">
        <div class="spm-table-wrapper">
          <table class="spm-table" id="spm-data-table">
            <thead class="spm-table-header">
              <tr>
                <th class="spm-table-cell-select">
                  <input type="checkbox" class="spm-checkbox" id="spm-select-all">
                </th>
                <th class="spm-table-cell spm-sortable" data-sort="timestamp">
                  时间
                  <i class="spm-icon-sort"></i>
                </th>
                <th class="spm-table-cell spm-sortable" data-sort="character">
                  角色
                  <i class="spm-icon-sort"></i>
                </th>
                <th class="spm-table-cell spm-sortable" data-sort="persona">
                  人格
                  <i class="spm-icon-sort"></i>
                </th>
                <th class="spm-table-cell spm-sortable" data-sort="technique">
                  技巧
                  <i class="spm-icon-sort"></i>
                </th>
                <th class="spm-table-cell spm-sortable" data-sort="resonance">
                  共鸣
                  <i class="spm-icon-sort"></i>
                </th>
                <th class="spm-table-cell spm-sortable" data-sort="experience">
                  经验
                  <i class="spm-icon-sort"></i>
                </th>
                <th class="spm-table-cell">来源</th>
                <th class="spm-table-cell">操作</th>
              </tr>
            </thead>
            <tbody class="spm-table-body" id="spm-table-body">
              <!-- 表格数据行将在这里渲染 -->
            </tbody>
          </table>
        </div>
        
        <!-- 表格底部信息和分页 -->
        <div class="spm-table-footer">
          <div class="spm-table-info">
            <span class="smp-selected-count" id="spm-selected-count">已选择 0 项</span>
            <span class="spm-table-total" id="spm-table-total">共 0 条记录</span>
          </div>
          
          <div class="spm-pagination" id="spm-pagination">
            <!-- 分页控件 -->
          </div>
        </div>
      </div>

      <!-- 批量操作栏 -->
      <div class="spm-bulk-actions" id="spm-bulk-actions" style="display: none;">
        <div class="spm-bulk-actions-content">
          <span class="spm-bulk-text">已选择 <span id="spm-bulk-count">0</span> 项</span>
          <div class="spm-bulk-buttons">
            <button class="spm-btn spm-btn-outline" id="spm-btn-bulk-export">导出选中</button>
            <button class="spm-btn spm-btn-outline" id="spm-btn-bulk-edit">批量编辑</button>
            <button class="spm-btn spm-btn-danger" id="spm-btn-bulk-delete">删除选中</button>
          </div>
        </div>
      </div>
      
    </div>
  `;
}

export { createRedesignedModal, renderDashboardView, renderModernDataTableView };
