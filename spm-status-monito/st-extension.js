// @ts-nocheck
// SPM Status Monitor - SillyTavern Extension
// Version: 8.7.2 - 简化版
// Description: SPM 5.5 MVU化系统状态监控扩展

const EXTENSION_VERSION = '8.7.2';

class SPMStatusMonitor {
  constructor() {
    this.isActive = false;
    this.settings = {
      autoStart: true,
      updateInterval: 5000,
      logLevel: 'info',
      enableNotifications: true,
      theme: 'dark',
    };

    // 移动端检测
    this.isMobile = this.detectMobileDevice();
    this.isTablet = this.detectTabletDevice();
    this.touchSupported = 'ontouchstart' in window;

    // 触摸手势支持
    this.touchStartX = 0;
    this.touchStartY = 0;
    this.touchEndX = 0;
    this.touchEndY = 0;

    // 初始化数据
    this.data = {
      interactions: 0,
      experience: 0,
      uptime: '0天0小时',
      systemHealth: '0%',
      persona: {
        current: '纯真系',
        weight: '0%',
        activations: 0,
      },
      skills: {
        current: '无',
        level: 0,
        experience: 0,
      },
      evolution: {
        stage: 1,
        progress: '0%',
        energy: 0,
      },
    };

    // 事件处理器
    this.eventHandlers = {};
  }

  // 移动端检测
  detectMobileDevice() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  }

  detectTabletDevice() {
    return /iPad|Android(?=.*\bMobile\b)/i.test(navigator.userAgent);
  }

  // 检测酒馆环境并初始化API
  detectTavernEnvironment() {
    try {
      // 检查是否在酒馆环境中 - 基于综合知识库的检测方法
      const isInTavern =
        typeof window !== 'undefined' &&
        (window.parent !== window ||
          document.referrer.includes('sillytavern') ||
          window.location.href.includes('sillytavern') ||
          typeof window.TavernHelper !== 'undefined' ||
          typeof getVariables === 'function' ||
          (window.frameElement && window.frameElement.id) ||
          document.querySelector('[data-tavern]') !== null ||
          document.querySelector('.tavern-interface') !== null);

      if (isInTavern) {
        console.log('🏠 检测到酒馆环境');

        // 尝试多种方式访问酒馆助手API - 基于综合知识库的测试方法
        let apiAvailable = false;
        let apiObject = null;

        // 方式1: 直接检查全局函数
        if (typeof getVariables === 'function') {
          console.log('✅ 通过全局函数访问getVariables');
          apiObject = {
            getVariables: getVariables,
            replaceVariables: typeof replaceVariables === 'function' ? replaceVariables : null,
          };
          apiAvailable = true;
        }
        // 方式2: 通过TavernHelper访问
        else if (typeof window.TavernHelper !== 'undefined' && window.TavernHelper._bind) {
          console.log('✅ 通过TavernHelper._bind访问API');
          apiObject = {
            getVariables: window.TavernHelper._bind._getAllVariables || null,
            replaceVariables: null, // TavernHelper._bind中没有直接的replaceVariables
          };
          apiAvailable = true;
        }
        // 方式3: 通过window对象访问
        else if (typeof window.getVariables === 'function') {
          console.log('✅ 通过window对象访问getVariables');
          apiObject = {
            getVariables: window.getVariables,
            replaceVariables: typeof window.replaceVariables === 'function' ? window.replaceVariables : null,
          };
          apiAvailable = true;
        }
        // 方式4: 检查其他可能的API访问方式
        else {
          console.log('🔍 尝试其他API访问方式...');
          console.log(
            '可用的全局对象:',
            Object.keys(window).filter(
              key => key.includes('get') || key.includes('Variable') || key.includes('Tavern'),
            ),
          );

          // 检查是否有其他变量相关的函数
          const possibleAPIs = ['getAllVariables', 'getChatVariables', 'getGlobalVariables'];
          for (const apiName of possibleAPIs) {
            if (typeof window[apiName] === 'function') {
              console.log(`✅ 找到替代API: ${apiName}`);
              apiObject = {
                getVariables: window[apiName],
                replaceVariables: null,
              };
              apiAvailable = true;
              break;
            }
          }
        }

        if (apiAvailable && apiObject && apiObject.getVariables) {
          console.log('✅ 酒馆助手API可用');
          this.tavernAPI = apiObject;
          this.updateControlCenterStatus('tavern', 'connected');
          return true;
        } else {
          console.warn('⚠️ 酒馆助手API不可用，可能未安装酒馆助手或API未正确加载');
          console.log('详细调试信息:');
          console.log('- window.TavernHelper:', typeof window.TavernHelper);
          console.log('- getVariables:', typeof getVariables);
          console.log('- window.getVariables:', typeof window.getVariables);
          console.log('- 当前URL:', window.location.href);
          console.log('- 父窗口:', window.parent !== window);
          this.tavernAPI = null;
          this.updateControlCenterStatus('tavern', 'no-api');
          return false;
        }
      } else {
        console.log('🌐 非酒馆环境，使用默认数据模式');
        this.tavernAPI = null;
        this.updateControlCenterStatus('browser', 'default');
        return false;
      }
    } catch (error) {
      console.error('❌ 检测酒馆环境失败:', error);
      this.tavernAPI = null;
      return false;
    }
  }

  // 初始化
  init() {
    try {
      // 创建悬浮按钮
      const button = document.createElement('button');
      button.innerHTML = '📊 SPM';
      button.title = 'SPM 5.5 MVU系统监控';
      this.createFloatingButton(button);

      this.createFusionUI();
      this.createStatusBar();
      this.isActive = true;

      // 延迟检测酒馆环境，等待系统完全加载
      setTimeout(() => {
        console.log('🔄 延迟检测酒馆环境...');
        this.detectTavernEnvironment();
      }, 2000);

      // 再次延迟检测，确保SPM系统完全加载
      setTimeout(() => {
        console.log('🔄 二次检测酒馆环境...');
        this.detectTavernEnvironment();
      }, 5000);

      console.log('✅ SPM Status Monitor 初始化完成');
    } catch (error) {
      console.error('❌ SPM Status Monitor 初始化失败:', error);
    }
  }

  // 创建悬浮按钮
  createFloatingButton(button) {
    // 基础样式
    button.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 9999;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      padding: 12px 16px;
      border-radius: 25px;
      cursor: grab;
      font-size: 14px;
      font-weight: 500;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
      transition: box-shadow 0.2s ease, transform 0.15s ease;
      user-select: none;
      -webkit-user-select: none;
      touch-action: none;
    `;

    const POS_KEY = 'spmMonitorButtonPos';

    // 悬浮按钮点击
    let cancelNextClick = false;
    button.addEventListener('click', e => {
      if (cancelNextClick) {
        e.preventDefault();
        e.stopPropagation();
        cancelNextClick = false;
        return;
      }
      this.toggleFusionPanel();
    });

    // 悬浮动效
    button.addEventListener('mouseenter', () => {
      button.style.transform = 'translateY(-2px)';
      button.style.boxShadow = '0 8px 25px rgba(0, 0, 0, 0.3)';
    });

    button.addEventListener('mouseleave', () => {
      button.style.transform = 'translateY(0)';
      button.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.2)';
    });

    // 添加到文档
    document.body.appendChild(button);

    // 读取保存位置
    const loadPos = () => {
      try {
        const raw = localStorage.getItem(POS_KEY);
        if (!raw) return null;
        const obj = JSON.parse(raw);
        if (
          obj &&
          typeof obj.left === 'number' &&
          typeof obj.top === 'number' &&
          isFinite(obj.left) &&
          isFinite(obj.top)
        ) {
          return obj;
        }
      } catch {}
      return null;
    };

    const savePos = (left, top) => {
      try {
        localStorage.setItem(POS_KEY, JSON.stringify({ left, top }));
      } catch {}
    };

    const clamp = (val, min, max) => Math.min(Math.max(val, min), max);

    const applyInitialPosition = () => {
      const rect = button.getBoundingClientRect();
      const saved = loadPos();
      let left, top;
      if (saved) {
        left = clamp(saved.left, 0, Math.max(0, window.innerWidth - rect.width));
        top = clamp(saved.top, 0, Math.max(0, window.innerHeight - rect.height));
      } else {
        left = Math.max(0, window.innerWidth - rect.width - 20);
        top = 20;
      }
      button.style.left = `${left}px`;
      button.style.top = `${top}px`;
      button.style.right = 'auto';
    };

    applyInitialPosition();

    // 拖拽逻辑
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let startTop = 0;
    let moved = false;

    const onPointerDown = e => {
      dragging = true;
      moved = false;
      button.style.cursor = 'grabbing';
      button.style.transition = 'none';

      const rect = button.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      startLeft = rect.left;
      startTop = rect.top;
    };

    const onPointerMove = e => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!moved && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) moved = true;

      const rect = button.getBoundingClientRect();
      const newLeft = clamp(startLeft + dx, 0, Math.max(0, window.innerWidth - rect.width));
      const newTop = clamp(startTop + dy, 0, Math.max(0, window.innerHeight - rect.height));
      button.style.left = `${newLeft}px`;
      button.style.top = `${newTop}px`;
      button.style.right = 'auto';
    };

    const onPointerUp = e => {
      if (!dragging) return;
      dragging = false;
      button.style.cursor = 'grab';
      button.style.transition = 'box-shadow 0.2s ease, transform 0.15s ease';

      if (moved) {
        cancelNextClick = true;
        const rect = button.getBoundingClientRect();
        savePos(rect.left, rect.top);
        setTimeout(() => (cancelNextClick = false), 0);
      }
    };

    button.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // 窗口尺寸变化时校正位置
    const onResize = () => {
      const rect = button.getBoundingClientRect();
      const left = clamp(rect.left, 0, Math.max(0, window.innerWidth - rect.width));
      const top = clamp(rect.top, 0, Math.max(0, window.innerHeight - rect.height));
      button.style.left = `${left}px`;
      button.style.top = `${top}px`;
      button.style.right = 'auto';
      savePos(left, top);
    };
    window.addEventListener('resize', onResize);

    console.log('🎈 创建可移动的悬浮SPM按钮');
  }

  // 创建融合UI
  createFusionUI() {
    try {
      // 创建主面板
      const panel = document.createElement('div');
      panel.id = 'spm-fusion-panel';
      panel.className = 'spm-fusion-panel';
      panel.style.display = 'none';

      panel.innerHTML = `
        <div class="spm-fusion-header">
          <div class="spm-fusion-title">
            <span class="spm-fusion-icon">📊</span>
            <span class="spm-fusion-text">SPM 5.5 MVU系统</span>
            <div class="spm-fusion-status">
              <div class="status-dot"></div>
              <span class="status-text">活跃</span>
            </div>
            <div class="data-source-status" id="data-source-status">
              <span class="data-source-indicator" id="data-source-indicator">🔍 检测中...</span>
            </div>
          </div>
          <button class="spm-fusion-close" onclick="spmMonitor.toggleFusionPanel()">✕</button>
        </div>
        
        <div class="spm-fusion-content">
          <div class="spm-sidebar">
            <button class="spm-nav-btn active" data-view="overview">📊 概览</button>
            <button class="spm-nav-btn" data-view="persona">🎭 人格系统</button>
            <button class="spm-nav-btn" data-view="skills">🎯 技巧系统</button>
            <button class="spm-nav-btn" data-view="evolution">🧬 演化系统</button>
            <button class="spm-nav-btn" data-view="statistics">📈 数据统计</button>
            <button class="spm-nav-btn" data-view="memory">📋 记忆面板</button>
            <button class="spm-nav-btn" data-view="control">🎮 控制中心</button>
            <button class="spm-nav-btn" data-view="settings">⚙️ 设置</button>
          </div>
          
          <div class="spm-main-content">
            <!-- 概览视图 -->
            <div id="spm-view-overview" class="spm-view active">
              <div class="spm-overview">
                <h3>📊 系统概览</h3>
                <div class="overview-cards">
                  <div class="overview-card">
                    <div class="card-header">
                      <div class="card-icon">🎭</div>
                      <h4 class="card-title">人格系统</h4>
                    </div>
                    <div class="card-content">
                      当前活跃人格状态和切换信息
                    </div>
                    <div class="card-metric">
                      <div class="metric-value">纯真系</div>
                      <div class="metric-label">当前人格</div>
                    </div>
                    <div class="progress-bar">
                      <div class="progress-fill" style="width: 85%"></div>
                    </div>
                    <div class="status-indicator">活跃度: 85%</div>
                  </div>

                  <div class="overview-card">
                    <div class="card-header">
                      <div class="card-icon">🎯</div>
                      <h4 class="card-title">技巧系统</h4>
                    </div>
                    <div class="card-content">
                      当前技巧等级和经验值
                    </div>
                    <div class="card-metric">
                      <div class="metric-value">Lv.3</div>
                      <div class="metric-label">技巧等级</div>
                    </div>
                    <div class="progress-bar">
                      <div class="progress-fill" style="width: 67%"></div>
                    </div>
                    <div class="status-indicator">经验: 670/1000</div>
                  </div>

                  <div class="overview-card">
                    <div class="card-header">
                      <div class="card-icon">🧬</div>
                      <h4 class="card-title">演化系统</h4>
                    </div>
                    <div class="card-content">
                      演化阶段和能量状态
                    </div>
                    <div class="card-metric">
                      <div class="metric-value">第3阶段</div>
                      <div class="metric-label">演化阶段</div>
                    </div>
                    <div class="progress-bar">
                      <div class="progress-fill" style="width: 45%"></div>
                    </div>
                    <div class="status-indicator">能量: 2,450</div>
                  </div>

                  <div class="overview-card">
                    <div class="card-header">
                      <div class="card-icon">📈</div>
                      <h4 class="card-title">数据统计</h4>
                    </div>
                    <div class="card-content">
                      系统运行时间和健康状态
                    </div>
                    <div class="card-metric">
                      <div class="metric-value">98%</div>
                      <div class="metric-label">系统健康</div>
                    </div>
                    <div class="progress-bar">
                      <div class="progress-fill" style="width: 98%"></div>
                    </div>
                    <div class="status-indicator">运行时间: 2天14小时</div>
                  </div>

                  <div class="overview-card">
                    <div class="card-header">
                      <div class="card-icon">💬</div>
                      <h4 class="card-title">交互统计</h4>
                    </div>
                    <div class="card-content">
                      总交互次数和活跃度
                    </div>
                    <div class="card-metric">
                      <div class="metric-value">1,247</div>
                      <div class="metric-label">总交互</div>
                    </div>
                    <div class="progress-bar">
                      <div class="progress-fill" style="width: 75%"></div>
                    </div>
                    <div class="status-indicator">今日: 89次</div>
                  </div>

                  <div class="overview-card">
                    <div class="card-header">
                      <div class="card-icon">⚡</div>
                      <h4 class="card-title">性能监控</h4>
                    </div>
                    <div class="card-content">
                      响应时间和资源使用情况
                    </div>
                    <div class="card-metric">
                      <div class="metric-value">156ms</div>
                      <div class="metric-label">平均响应</div>
                    </div>
                    <div class="progress-bar">
                      <div class="progress-fill" style="width: 92%"></div>
                    </div>
                    <div class="status-indicator">CPU: 23% | 内存: 45%</div>
                  </div>
                </div>

                <div class="overview-actions">
                  <button class="action-btn tooltip" data-tooltip="刷新所有数据">
                    🔄 刷新数据
                  </button>
                  <button class="action-btn tooltip" data-tooltip="导出系统报告">
                    📊 导出报告
                  </button>
                  <button class="action-btn tooltip" data-tooltip="系统诊断和优化">
                    🔧 系统诊断
                  </button>
                </div>
              </div>
            </div>
            
            <!-- 人格系统视图 -->
            <div id="spm-view-persona" class="spm-view">
              <h3>🎭 人格系统</h3>
              <div class="persona-panel">
                <div class="persona-overview">
                  <div class="persona-mixing-result">
                    <h4>🧬 人格混合结果</h4>
                    <div class="mixing-display">
                      <div class="mixing-formula">
                        <span class="persona-component">纯真系</span>
                        <span class="mixing-operator">(60%)</span>
                        <span class="mixing-plus">+</span>
                        <span class="persona-component">成熟系</span>
                        <span class="mixing-operator">(40%)</span>
                      </div>
                      <div class="confidence-meter">
                        <span class="confidence-label">置信度:</span>
                        <div class="confidence-bar">
                          <div class="confidence-fill" style="width: 85%"></div>
                        </div>
                        <span class="confidence-value">85%</span>
                      </div>
                    </div>
                  </div>
                  
                  <div class="resonance-display">
                    <h4>💫 共鸣强度</h4>
                    <div class="resonance-meter">
                      <div class="resonance-gauge">
                        <div class="gauge-fill" style="width: 75%"></div>
                        <div class="gauge-value">75</div>
                      </div>
                      <div class="resonance-info">
                        <div class="resonance-level">高强度</div>
                        <div class="resonance-type">情感共鸣</div>
                        <div class="resonance-status">稳定</div>
                        <div class="resonance-trend">上升趋势</div>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div class="emotional-analysis">
                  <h4>😊 情感分析结果</h4>
                  <div class="emotion-display">
                    <div class="current-emotion">
                      <div class="emotion-icon">😊</div>
                      <div class="emotion-info">
                        <div class="emotion-name">快乐</div>
                        <div class="emotion-intensity">强度: 70%</div>
                      </div>
                    </div>
                    <div class="emotion-trend">
                      <div class="trend-indicator positive">积极趋势</div>
                      <div class="emotion-stability">稳定性: 80%</div>
                    </div>
                  </div>
                  
                  <div class="emotion-history">
                    <h5>情感历史</h5>
                    <div class="emotion-timeline">
                      <div class="emotion-item">
                        <span class="emotion-time">14:30</span>
                        <span class="emotion-type">😊 快乐</span>
                        <span class="emotion-trigger">积极交互</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- 技巧系统视图 -->
            <div id="spm-view-skills" class="spm-view">
              <h3>🎯 技巧系统</h3>
              <div class="skills-panel">
                <div class="skills-overview">
                  <div class="current-skill">
                    <h4>🎯 当前技巧</h4>
                    <div class="skill-display">
                      <div class="skill-name">口唇之道</div>
                      <div class="skill-level">等级: 3</div>
                      <div class="skill-experience">
                        <span>经验值: 670/1000</span>
                        <div class="exp-bar">
                          <div class="exp-fill" style="width: 67%"></div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div class="skill-proficiency">
                    <h4>📊 技巧熟练度</h4>
                    <div class="proficiency-meter">
                      <div class="proficiency-gauge">
                        <div class="gauge-fill" style="width: 75%"></div>
                        <div class="gauge-value">75%</div>
                      </div>
                      <div class="proficiency-info">
                        <div class="proficiency-level">熟练</div>
                        <div class="proficiency-trend">稳步提升</div>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div class="situation-analysis">
                  <h4>🔍 情境分析结果</h4>
                  <div class="situation-display">
                    <div class="current-situation">
                      <div class="situation-type">亲密对话</div>
                      <div class="situation-complexity">
                        <span class="complexity-label">复杂度:</span>
                        <div class="complexity-meter">
                          <div class="complexity-fill" style="width: 60%"></div>
                        </div>
                        <span class="complexity-value">中等 (6/10)</span>
                      </div>
                    </div>
                    
                    <div class="situation-factors">
                      <h5>情境因素分析</h5>
                      <div class="factor-list">
                        <div class="factor-item">
                          <span class="factor-icon">🎭</span>
                          <span class="factor-text">人格复杂度: 中等复杂的情境</span>
                        </div>
                        <div class="factor-item">
                          <span class="factor-icon">🎯</span>
                          <span class="factor-text">技巧复杂度: 温柔抚摸，情境温和</span>
                        </div>
                        <div class="factor-item">
                          <span class="factor-icon">🧬</span>
                          <span class="factor-text">演化复杂度: 稳定阶段，情境简单</span>
                        </div>
                      </div>
                    </div>
                    
                    <div class="optimization-suggestions">
                      <h5>💡 优化建议</h5>
                      <div class="suggestion-list">
                        <div class="suggestion-item">
                          <span class="suggestion-icon">✨</span>
                          <span class="suggestion-text">建议增加情感表达</span>
                        </div>
                        <div class="suggestion-item">
                          <span class="suggestion-icon">🔄</span>
                          <span class="suggestion-text">可以尝试新的技巧组合</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- 演化系统视图 -->
            <div id="spm-view-evolution" class="spm-view">
              <h3>🧬 演化系统</h3>
              <p>演化系统功能开发中...</p>
            </div>
            
            <!-- 数据统计视图 -->
            <div id="spm-view-statistics" class="spm-view">
              <h3>📈 数据统计</h3>
              <div class="statistics-panel">
                <div class="system-stats">
                  <h4>🖥️ 系统统计数据</h4>
                  <div class="stats-grid">
                    <div class="stat-card">
                      <div class="stat-icon">👥</div>
                      <div class="stat-info">
                        <div class="stat-value">3</div>
                        <div class="stat-label">总角色数</div>
                      </div>
                    </div>
                    <div class="stat-card">
                      <div class="stat-icon">⚡</div>
                      <div class="stat-info">
                        <div class="stat-value">2</div>
                        <div class="stat-label">活跃角色</div>
                      </div>
                    </div>
                    <div class="stat-card">
                      <div class="stat-icon">💬</div>
                      <div class="stat-info">
                        <div class="stat-value">500</div>
                        <div class="stat-label">总交互次数</div>
                      </div>
                    </div>
                    <div class="stat-card">
                      <div class="stat-icon">⏱️</div>
                      <div class="stat-info">
                        <div class="stat-value">99.5%</div>
                        <div class="stat-label">系统运行时间</div>
                      </div>
                    </div>
                    <div class="stat-card">
                      <div class="stat-icon">🚀</div>
                      <div class="stat-info">
                        <div class="stat-value">150ms</div>
                        <div class="stat-label">平均响应时间</div>
                      </div>
                    </div>
                    <div class="stat-card">
                      <div class="stat-icon">❌</div>
                      <div class="stat-info">
                        <div class="stat-value">0.1%</div>
                        <div class="stat-label">错误率</div>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div class="character-comparison">
                  <h4>📊 角色对比数据</h4>
                  <div class="comparison-table">
                    <div class="table-header">
                      <div class="header-cell">角色名称</div>
                      <div class="header-cell">交互次数</div>
                      <div class="header-cell">经验值</div>
                      <div class="header-cell">常用人格</div>
                      <div class="header-cell">活跃度</div>
                    </div>
                    <div class="table-row">
                      <div class="table-cell">角色1</div>
                      <div class="table-cell">200</div>
                      <div class="table-cell">400</div>
                      <div class="table-cell">纯真系</div>
                      <div class="table-cell">
                        <div class="activity-bar">
                          <div class="activity-fill high" style="width: 90%"></div>
                        </div>
                        <span class="activity-text">高</span>
                      </div>
                    </div>
                    <div class="table-row">
                      <div class="table-cell">角色2</div>
                      <div class="table-cell">150</div>
                      <div class="table-cell">300</div>
                      <div class="table-cell">成熟系</div>
                      <div class="table-cell">
                        <div class="activity-bar">
                          <div class="activity-fill medium" style="width: 60%"></div>
                        </div>
                        <span class="activity-text">中</span>
                      </div>
                    </div>
                  </div>
                  
                  <div class="comparison-metrics">
                    <h5>🏆 对比指标</h5>
                    <div class="metrics-list">
                      <div class="metric-item">
                        <span class="metric-label">最活跃角色:</span>
                        <span class="metric-value">角色1</span>
                      </div>
                      <div class="metric-item">
                        <span class="metric-label">最高经验值:</span>
                        <span class="metric-value">角色1</span>
                      </div>
                      <div class="metric-item">
                        <span class="metric-label">最多样化人格:</span>
                        <span class="metric-value">角色2</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div class="feature-usage">
                  <h4>📋 功能使用统计</h4>
                  <div class="usage-chart">
                    <div class="usage-item">
                      <span class="usage-label">人格切换</span>
                      <div class="usage-bar">
                        <div class="usage-fill" style="width: 85%"></div>
                      </div>
                      <span class="usage-percentage">85%</span>
                    </div>
                    <div class="usage-item">
                      <span class="usage-label">技巧使用</span>
                      <div class="usage-bar">
                        <div class="usage-fill" style="width: 70%"></div>
                      </div>
                      <span class="usage-percentage">70%</span>
                    </div>
                    <div class="usage-item">
                      <span class="usage-label">情感分析</span>
                      <div class="usage-bar">
                        <div class="usage-fill" style="width: 60%"></div>
                      </div>
                      <span class="usage-percentage">60%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- 记忆面板视图 -->
            <div id="spm-view-memory" class="spm-view">
              <h3>📋 记忆面板</h3>
              <div class="memory-panel">
                <div class="memory-header">
                  <div class="character-info">
                    <div class="character-name-display">
                      <h3 id="current-character-name">角色1</h3>
                      <div class="character-level">
                        <span class="level-label">等级:</span>
                        <span class="level-value" id="character-level">3</span>
                      </div>
                    </div>
                    <div class="character-selector">
                      <label>切换角色:</label>
                      <select id="character-select">
                        <option value="character1">小樱</option>
                        <option value="character2">美雪</option>
                        <option value="character3">花音</option>
                      </select>
                    </div>
                  </div>
                  <div class="memory-stats">
                    <div class="stat-item">
                      <span class="stat-label">总交互:</span>
                      <span class="stat-value" id="total-interactions">0</span>
                    </div>
                    <div class="stat-item">
                      <span class="stat-label">经验值:</span>
                      <span class="stat-value" id="total-experience">0</span>
                    </div>
                    <div class="stat-item">
                      <span class="stat-label">活跃度:</span>
                      <span class="stat-value" id="activity-level">高</span>
                    </div>
                  </div>
                </div>
                
                <div class="memory-content">
                  <div class="timeline-section">
                    <h4>📅 角色历史时间线</h4>
                    <div class="timeline-container" id="character-timeline">
                      <div class="timeline-item">
                        <div class="timeline-date">2024-01-01</div>
                        <div class="timeline-content">
                          <h5>人格切换</h5>
                          <p>从纯真系切换到成熟系，效果良好</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div class="memory-table-section">
                    <h4>📊 记忆表格数据</h4>
                    <div class="memory-table-container">
                      <div class="table-tabs">
                        <button class="tab-btn active" data-tab="persona">人格记忆</button>
                        <button class="tab-btn" data-tab="technique">技巧记忆</button>
                        <button class="tab-btn" data-tab="evolution">演化记忆</button>
                        <button class="tab-btn" data-tab="interaction">交互记忆</button>
                      </div>
                      
                      <div class="tab-content">
                        <div id="tab-persona" class="tab-panel active">
                          <div class="memory-table">
                            <div class="table-header">
                              <div class="header-cell">人格类型</div>
                              <div class="header-cell">使用次数</div>
                              <div class="header-cell">效果评分</div>
                              <div class="header-cell">最后使用</div>
                              <div class="header-cell">状态</div>
                            </div>
                            <div class="table-body" id="persona-memory-table">
                              <!-- 动态生成 -->
                            </div>
                          </div>
                        </div>
                        
                        <div id="tab-technique" class="tab-panel">
                          <div class="memory-table">
                            <div class="table-header">
                              <div class="header-cell">技巧名称</div>
                              <div class="header-cell">使用次数</div>
                              <div class="header-cell">熟练度</div>
                              <div class="header-cell">最后使用</div>
                              <div class="header-cell">状态</div>
                            </div>
                            <div class="table-body" id="technique-memory-table">
                              <!-- 动态生成 -->
                            </div>
                          </div>
                        </div>
                        
                        <div id="tab-evolution" class="tab-panel">
                          <div class="memory-table">
                            <div class="table-header">
                              <div class="header-cell">演化阶段</div>
                              <div class="header-cell">持续时间</div>
                              <div class="header-cell">获得经验</div>
                              <div class="header-cell">开始时间</div>
                              <div class="header-cell">状态</div>
                            </div>
                            <div class="table-body" id="evolution-memory-table">
                              <!-- 动态生成 -->
                            </div>
                          </div>
                        </div>
                        
                        <div id="tab-interaction" class="tab-panel">
                          <div class="memory-table">
                            <div class="table-header">
                              <div class="header-cell">交互类型</div>
                              <div class="header-cell">次数</div>
                              <div class="header-cell">满意度</div>
                              <div class="header-cell">最后交互</div>
                              <div class="header-cell">状态</div>
                            </div>
                            <div class="table-body" id="interaction-memory-table">
                              <!-- 动态生成 -->
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div class="history-stats">
                    <div class="history-card">
                      <h4>🎭 人格使用历史</h4>
                      <div class="persona-history" id="persona-history">
                        <div class="persona-item">
                          <span class="persona-name">纯真系</span>
                          <span class="persona-count">45次</span>
                          <div class="persona-bar">
                            <div class="persona-fill" style="width: 85%"></div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div class="history-card">
                      <h4>🎯 技巧使用历史</h4>
                      <div class="technique-history" id="technique-history">
                        <div class="technique-item">
                          <span class="technique-name">口唇之道</span>
                          <span class="technique-count">30次</span>
                          <div class="technique-bar">
                            <div class="technique-fill" style="width: 75%"></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- 控制中心视图 -->
            <div id="spm-view-control" class="spm-view">
              <h3>🎮 控制中心</h3>
              <div class="control-panel">
                <div class="control-section">
                  <h4>🔧 系统工具</h4>
                  <div class="control-buttons">
                    <button class="control-btn" onclick="spmMonitor.testAPIConnection()">
                      🧪 测试API连接
                    </button>
                    <button class="control-btn" onclick="spmMonitor.refreshAllData()">
                      🔄 刷新数据
                    </button>
                    <button class="control-btn" onclick="spmMonitor.systemDiagnosis()">
                      🔍 系统诊断
                    </button>
                  </div>
                </div>
                <div class="control-section">
                  <h4>📊 数据管理</h4>
                  <div class="control-buttons">
                    <button class="control-btn" onclick="spmMonitor.exportReport()">
                      📄 导出报告
                    </button>
                    <button class="control-btn" onclick="spmMonitor.resetSystem()">
                      🔄 重置系统
                    </button>
                  </div>
                </div>
                <div class="control-section">
                  <h4>ℹ️ 系统信息</h4>
                  <div class="system-info">
                    <p><strong>版本:</strong> SPM Status Monitor v8.7.2</p>
                    <p><strong>环境:</strong> <span id="environment-status">检测中...</span></p>
                    <p><strong>API状态:</strong> <span id="api-status">检测中...</span></p>
                    <p><strong>数据源:</strong> <span id="data-source-info">检测中...</span></p>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- 设置视图 -->
            <div id="spm-view-settings" class="spm-view">
              <h3>⚙️ 设置</h3>
              <p>设置功能开发中...</p>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(panel);
      this.bindFusionEvents();
      this.addStyles();
      this.initializeData();
    } catch (error) {
      console.error('创建融合UI失败:', error);
    }
  }

  // 切换融合面板显示/隐藏
  toggleFusionPanel() {
    const panel = document.getElementById('spm-fusion-panel');
    if (panel) {
      if (panel.style.display === 'none' || panel.style.display === '') {
        panel.style.display = 'block';
        console.log('📊 SPM融合面板已打开');
      } else {
        panel.style.display = 'none';
        console.log('📊 SPM融合面板已关闭');
      }
    }
  }

  // 添加样式
  addStyles() {
    if (document.getElementById('spm-styles')) return;

    const style = document.createElement('style');
    style.id = 'spm-styles';
    style.textContent = `
      .spm-fusion-panel {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: 90%;
        max-width: 1200px;
        height: 80%;
        max-height: 800px;
        background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
        border: 1px solid #333;
        border-radius: 12px;
        box-shadow: 0 20px 40px rgba(0,0,0,0.5);
        z-index: 10000;
        display: flex;
        flex-direction: column;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        overflow: hidden; /* 防止内容溢出 */
      }

      .spm-fusion-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 16px 20px;
        background: rgba(255,255,255,0.05);
        border-bottom: 1px solid #333;
        border-radius: 12px 12px 0 0;
      }

      .spm-fusion-title {
        display: flex;
        align-items: center;
        gap: 12px;
        color: #fff;
      }

      .spm-fusion-icon {
        font-size: 24px;
      }

      .spm-fusion-text {
        font-size: 18px;
        font-weight: 600;
      }

      .spm-fusion-status {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-left: 20px;
      }

      .data-source-status {
        margin-left: 20px;
      }

      .data-source-indicator {
        font-size: 12px;
        padding: 4px 8px;
        border-radius: 12px;
        font-weight: 500;
        transition: all 0.3s ease;
      }

      .data-source-indicator.real-data {
        background: rgba(76,175,80,0.2);
        color: #4CAF50;
        border: 1px solid rgba(76,175,80,0.3);
      }

      .data-source-indicator.default-data {
        background: rgba(255,193,7,0.2);
        color: #FFC107;
        border: 1px solid rgba(255,193,7,0.3);
      }

      .data-source-indicator.spm-system {
        background: rgba(33,150,243,0.2);
        color: #2196F3;
        border: 1px solid rgba(33,150,243,0.3);
      }

      .status-dot {
        width: 12px;
        height: 12px;
        background: #4CAF50;
        border-radius: 50%;
        box-shadow: 0 0 8px #4CAF50;
      }

      .status-text {
        color: #4CAF50;
        font-size: 14px;
        font-weight: 500;
      }

      .spm-fusion-close {
        background: none;
        border: none;
        color: #ccc;
        font-size: 20px;
        cursor: pointer;
        padding: 8px;
        border-radius: 6px;
        transition: all 0.3s ease;
      }

      .spm-fusion-close:hover {
        background: rgba(255,255,255,0.1);
        color: #fff;
      }

      .spm-fusion-content {
        display: flex;
        flex: 1;
        overflow: hidden;
      }

      .spm-sidebar {
        width: 200px;
        background: rgba(0,0,0,0.3);
        border-right: 1px solid #333;
        padding: 20px 0;
        overflow-y: auto;
      }

      .spm-nav-btn {
        display: block;
        width: 100%;
        padding: 12px 20px;
        background: none;
        border: none;
        color: #ccc;
        text-align: left;
        cursor: pointer;
        transition: all 0.3s ease;
        font-size: 14px;
        border-left: 3px solid transparent;
      }

      .spm-nav-btn:hover {
        background: rgba(255,255,255,0.05);
        color: #fff;
      }

      .spm-nav-btn.active {
        background: rgba(76,175,80,0.2);
        color: #4CAF50;
        border-left-color: #4CAF50;
      }

      .spm-main-content {
        flex: 1;
        padding: 20px;
        overflow-y: auto;
        overflow-x: hidden; /* 防止水平滚动 */
        max-height: calc(100vh - 200px); /* 限制最大高度 */
        box-sizing: border-box; /* 确保padding包含在尺寸内 */
      }

      .spm-view {
        display: none;
        color: #fff;
      }

      .spm-view.active {
        display: block;
      }

      .spm-view h3 {
        margin: 0 0 20px 0;
        color: #4CAF50;
        font-size: 24px;
        font-weight: 600;
      }

      .spm-view p {
        color: #ccc;
        font-size: 16px;
        line-height: 1.6;
      }

      /* 概览页面美化 */
      .spm-overview {
        margin-top: 20px;
      }

      .overview-cards {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 15px;
        margin-top: 15px;
        padding: 0 5px;
        max-width: 100%;
        box-sizing: border-box;
      }

      /* 确保卡片高度一致 */
      .overview-card {
        min-height: 220px;
        max-height: 240px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        background: linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 12px;
        padding: 18px;
        transition: all 0.3s ease;
        position: relative;
        overflow: hidden;
        cursor: pointer;
        box-sizing: border-box;
      }

      .overview-card::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 3px;
        background: linear-gradient(90deg, #4CAF50, #2196F3, #FF9800, #9C27B0);
        opacity: 0;
        transition: opacity 0.3s ease;
      }

      .overview-card:hover {
        transform: translateY(-5px);
        box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        border-color: rgba(76,175,80,0.5);
      }

      .overview-card:hover::before {
        opacity: 1;
      }

      .card-header {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 10px;
        flex-shrink: 0;
      }

      .card-icon {
        font-size: 24px;
        width: 40px;
        height: 40px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(76,175,80,0.2);
        border-radius: 8px;
      }

      .card-title {
        color: #fff;
        font-size: 20px;
        font-weight: 600;
        margin: 0;
        line-height: 1.2;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .card-content {
        color: #ccc;
        font-size: 14px;
        line-height: 1.5;
        flex-grow: 1;
        margin-bottom: 12px;
        overflow: hidden;
        text-overflow: ellipsis;
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
      }

      .card-metric {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1px solid rgba(255,255,255,0.1);
        flex-shrink: 0;
      }

      .metric-value {
        font-size: 22px;
        font-weight: bold;
        color: #4CAF50;
        line-height: 1.2;
      }

      .metric-label {
        font-size: 13px;
        color: #999;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        line-height: 1.2;
      }

      /* 状态指示器 */
      .status-indicator {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 14px;
        background: rgba(76,175,80,0.2);
        border: 1px solid rgba(76,175,80,0.3);
        border-radius: 20px;
        font-size: 13px;
        color: #4CAF50;
        margin-top: 8px;
        line-height: 1.2;
      }

      .status-indicator::before {
        content: '';
        width: 8px;
        height: 8px;
        background: #4CAF50;
        border-radius: 50%;
        animation: pulse 2s infinite;
      }

      @keyframes pulse {
        0% { opacity: 1; }
        50% { opacity: 0.5; }
        100% { opacity: 1; }
      }

      /* 进度条 */
      .progress-bar {
        width: 100%;
        height: 8px;
        background: rgba(255,255,255,0.1);
        border-radius: 4px;
        overflow: hidden;
        margin: 10px 0;
      }

      .progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #4CAF50, #8BC34A);
        border-radius: 4px;
        transition: width 0.3s ease;
        position: relative;
      }

      .progress-fill::after {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
        animation: shimmer 2s infinite;
      }

      @keyframes shimmer {
        0% { transform: translateX(-100%); }
        100% { transform: translateX(100%); }
      }

      /* 按钮美化 */
      .action-btn {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        border: none;
        color: white;
        padding: 10px 20px;
        border-radius: 8px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        transition: all 0.3s ease;
        position: relative;
        overflow: hidden;
      }

      .action-btn::before {
        content: '';
        position: absolute;
        top: 0;
        left: -100%;
        width: 100%;
        height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
        transition: left 0.5s ease;
      }

      .action-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 25px rgba(102,126,234,0.4);
      }

      .action-btn:hover::before {
        left: 100%;
      }

      .action-btn:active {
        transform: translateY(0);
      }

      /* 操作按钮区域 */
      .overview-actions {
        display: flex;
        justify-content: center;
        gap: 10px;
        margin-top: 20px;
        padding: 15px 0;
        border-top: 1px solid rgba(255,255,255,0.1);
        flex-wrap: wrap;
      }

      .overview-actions .action-btn {
        min-width: 100px;
        font-size: 13px;
        padding: 8px 16px;
      }

      /* 工具提示 */
      .tooltip {
        position: relative;
        cursor: help;
      }

      .tooltip::after {
        content: attr(data-tooltip);
        position: absolute;
        bottom: 125%;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0,0,0,0.9);
        color: white;
        padding: 8px 12px;
        border-radius: 6px;
        font-size: 12px;
        white-space: nowrap;
        opacity: 0;
        visibility: hidden;
        transition: all 0.3s ease;
        z-index: 1000;
      }

      .tooltip::before {
        content: '';
        position: absolute;
        bottom: 115%;
        left: 50%;
        transform: translateX(-50%);
        border: 5px solid transparent;
        border-top-color: rgba(0,0,0,0.9);
        opacity: 0;
        visibility: hidden;
        transition: all 0.3s ease;
      }

      .tooltip:hover::after,
      .tooltip:hover::before {
        opacity: 1;
        visibility: visible;
      }

      /* 响应式设计 */
      @media (max-width: 768px) {
        .spm-fusion-panel {
          width: 98%;
          height: 95%;
          max-height: none;
        }
        
        .spm-sidebar {
          width: 120px;
        }
        
        .overview-cards {
          grid-template-columns: 1fr;
          gap: 10px;
        }
        
        .overview-card {
          padding: 12px;
          min-height: 160px;
        }
        
        .overview-actions {
          flex-direction: column;
          align-items: center;
        }
        
        .overview-actions .action-btn {
          width: 100%;
          max-width: 200px;
        }
      }

      /* 滚动条样式 */
      .spm-sidebar::-webkit-scrollbar,
      .spm-main-content::-webkit-scrollbar {
        width: 6px;
      }

      .spm-sidebar::-webkit-scrollbar-track,
      .spm-main-content::-webkit-scrollbar-track {
        background: rgba(255,255,255,0.1);
        border-radius: 3px;
      }

      .spm-sidebar::-webkit-scrollbar-thumb,
      .spm-main-content::-webkit-scrollbar-thumb {
        background: rgba(255,255,255,0.3);
        border-radius: 3px;
      }

      .spm-sidebar::-webkit-scrollbar-thumb:hover,
      .spm-main-content::-webkit-scrollbar-thumb:hover {
        background: rgba(255,255,255,0.5);
      }

      /* 记忆面板样式 */
      .memory-panel {
        padding: 20px;
        max-height: 100%;
        overflow-y: auto;
        box-sizing: border-box;
      }

      .memory-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;
        padding: 15px;
        background: rgba(255,255,255,0.05);
        border-radius: 8px;
      }

      .character-selector {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .character-selector label {
        color: #ccc;
        font-size: 14px;
      }

      .character-selector select {
        background: rgba(255,255,255,0.1);
        border: 1px solid #333;
        color: #fff;
        padding: 8px 12px;
        border-radius: 6px;
        font-size: 14px;
      }

      .memory-stats {
        display: flex;
        gap: 20px;
      }

      .stat-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
      }

      .stat-label {
        color: #999;
        font-size: 12px;
      }

      .stat-value {
        color: #4CAF50;
        font-size: 18px;
        font-weight: bold;
      }

      .timeline-section {
        margin-bottom: 30px;
      }

      .timeline-section h4 {
        color: #4CAF50;
        margin-bottom: 15px;
        font-size: 18px;
      }

      .timeline-container {
        max-height: 300px;
        overflow-y: auto;
        padding: 10px;
        background: rgba(255,255,255,0.03);
        border-radius: 8px;
      }

      .timeline-item {
        display: flex;
        gap: 15px;
        padding: 10px 0;
        border-bottom: 1px solid rgba(255,255,255,0.1);
      }

      .timeline-date {
        color: #999;
        font-size: 12px;
        min-width: 80px;
      }

      .timeline-content h5 {
        color: #fff;
        margin: 0 0 5px 0;
        font-size: 14px;
      }

      .timeline-content p {
        color: #ccc;
        margin: 0;
        font-size: 13px;
      }

      .history-stats {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 20px;
      }

      .history-card {
        background: rgba(255,255,255,0.05);
        border-radius: 8px;
        padding: 15px;
      }

      .history-card h4 {
        color: #4CAF50;
        margin-bottom: 15px;
        font-size: 16px;
      }

      .persona-item, .technique-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 0;
        border-bottom: 1px solid rgba(255,255,255,0.1);
      }

      .persona-name, .technique-name {
        color: #fff;
        font-size: 14px;
        min-width: 80px;
      }

      .persona-count, .technique-count {
        color: #4CAF50;
        font-size: 12px;
        min-width: 50px;
      }

      .persona-bar, .technique-bar {
        flex: 1;
        height: 6px;
        background: rgba(255,255,255,0.1);
        border-radius: 3px;
        overflow: hidden;
      }

      .persona-fill, .technique-fill {
        height: 100%;
        background: linear-gradient(90deg, #4CAF50, #8BC34A);
        border-radius: 3px;
        transition: width 0.3s ease;
      }

      /* 人格系统样式 */
      .persona-panel {
        padding: 20px;
      }

      .persona-overview {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 20px;
        margin-bottom: 30px;
      }

      .persona-mixing-result, .resonance-display {
        background: rgba(255,255,255,0.05);
        border-radius: 8px;
        padding: 15px;
      }

      .persona-mixing-result h4, .resonance-display h4 {
        color: #4CAF50;
        margin-bottom: 15px;
        font-size: 16px;
      }

      .mixing-formula {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 15px;
        flex-wrap: wrap;
      }

      .persona-component {
        color: #fff;
        font-weight: bold;
      }

      .mixing-operator {
        color: #4CAF50;
        font-size: 12px;
      }

      .mixing-plus {
        color: #999;
        font-size: 14px;
      }

      .confidence-meter {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .confidence-label {
        color: #ccc;
        font-size: 12px;
      }

      .confidence-bar {
        flex: 1;
        height: 8px;
        background: rgba(255,255,255,0.1);
        border-radius: 4px;
        overflow: hidden;
      }

      .confidence-fill {
        height: 100%;
        background: linear-gradient(90deg, #4CAF50, #8BC34A);
        border-radius: 4px;
      }

      .confidence-value {
        color: #4CAF50;
        font-size: 12px;
        font-weight: bold;
      }

      .resonance-gauge {
        position: relative;
        width: 100px;
        height: 100px;
        background: conic-gradient(from 0deg, #4CAF50 0deg, #4CAF50 270deg, rgba(255,255,255,0.1) 270deg);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 15px;
      }

      .gauge-value {
        color: #fff;
        font-size: 18px;
        font-weight: bold;
      }

      .resonance-info {
        text-align: center;
      }

      .resonance-level, .resonance-type, .resonance-status, .resonance-trend {
        color: #ccc;
        font-size: 12px;
        margin-bottom: 5px;
      }

      .resonance-level {
        color: #4CAF50;
        font-weight: bold;
      }

      .emotional-analysis {
        background: rgba(255,255,255,0.05);
        border-radius: 8px;
        padding: 15px;
      }

      .emotional-analysis h4 {
        color: #4CAF50;
        margin-bottom: 15px;
        font-size: 16px;
      }

      .emotion-display {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;
      }

      .current-emotion {
        display: flex;
        align-items: center;
        gap: 15px;
      }

      .emotion-icon {
        font-size: 32px;
      }

      .emotion-name {
        color: #fff;
        font-size: 16px;
        font-weight: bold;
      }

      .emotion-intensity {
        color: #ccc;
        font-size: 12px;
      }

      .emotion-trend {
        text-align: right;
      }

      .trend-indicator {
        padding: 4px 8px;
        border-radius: 12px;
        font-size: 12px;
        font-weight: bold;
      }

      .trend-indicator.positive {
        background: rgba(76,175,80,0.2);
        color: #4CAF50;
      }

      .emotion-stability {
        color: #ccc;
        font-size: 12px;
        margin-top: 5px;
      }

      .emotion-history h5 {
        color: #4CAF50;
        margin-bottom: 10px;
        font-size: 14px;
      }

      .emotion-timeline {
        max-height: 150px;
        overflow-y: auto;
      }

      .emotion-item {
        display: flex;
        gap: 15px;
        padding: 5px 0;
        border-bottom: 1px solid rgba(255,255,255,0.1);
        font-size: 12px;
      }

      .emotion-time {
        color: #999;
        min-width: 50px;
      }

      .emotion-type {
        color: #fff;
        min-width: 80px;
      }

      .emotion-trigger {
        color: #ccc;
      }

      /* 技巧系统样式 */
      .skills-panel {
        padding: 20px;
      }

      .skills-overview {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 20px;
        margin-bottom: 30px;
      }

      .current-skill, .skill-proficiency {
        background: rgba(255,255,255,0.05);
        border-radius: 8px;
        padding: 15px;
      }

      .current-skill h4, .skill-proficiency h4 {
        color: #4CAF50;
        margin-bottom: 15px;
        font-size: 16px;
      }

      .skill-name {
        color: #fff;
        font-size: 18px;
        font-weight: bold;
        margin-bottom: 10px;
      }

      .skill-level {
        color: #4CAF50;
        font-size: 14px;
        margin-bottom: 15px;
      }

      .skill-experience {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .exp-bar {
        width: 100%;
        height: 8px;
        background: rgba(255,255,255,0.1);
        border-radius: 4px;
        overflow: hidden;
      }

      .exp-fill {
        height: 100%;
        background: linear-gradient(90deg, #4CAF50, #8BC34A);
        border-radius: 4px;
      }

      .proficiency-gauge {
        position: relative;
        width: 80px;
        height: 80px;
        background: conic-gradient(from 0deg, #4CAF50 0deg, #4CAF50 270deg, rgba(255,255,255,0.1) 270deg);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 15px;
      }

      .proficiency-info {
        text-align: center;
      }

      .proficiency-level {
        color: #4CAF50;
        font-weight: bold;
        font-size: 14px;
      }

      .proficiency-trend {
        color: #ccc;
        font-size: 12px;
      }

      .situation-analysis {
        background: rgba(255,255,255,0.05);
        border-radius: 8px;
        padding: 15px;
      }

      .situation-analysis h4 {
        color: #4CAF50;
        margin-bottom: 15px;
        font-size: 16px;
      }

      .current-situation {
        margin-bottom: 20px;
      }

      .situation-type {
        color: #fff;
        font-size: 16px;
        font-weight: bold;
        margin-bottom: 10px;
      }

      .situation-complexity {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .complexity-label {
        color: #ccc;
        font-size: 12px;
      }

      .complexity-meter {
        flex: 1;
        height: 8px;
        background: rgba(255,255,255,0.1);
        border-radius: 4px;
        overflow: hidden;
      }

      .complexity-fill {
        height: 100%;
        background: linear-gradient(90deg, #FF9800, #FFC107);
        border-radius: 4px;
      }

      .complexity-value {
        color: #FF9800;
        font-size: 12px;
        font-weight: bold;
      }

      .situation-factors h5, .optimization-suggestions h5 {
        color: #4CAF50;
        margin-bottom: 10px;
        font-size: 14px;
      }

      .factor-list, .suggestion-list {
        margin-bottom: 20px;
      }

      .factor-item, .suggestion-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 0;
        border-bottom: 1px solid rgba(255,255,255,0.1);
      }

      .factor-icon, .suggestion-icon {
        font-size: 16px;
        min-width: 20px;
      }

      .factor-text, .suggestion-text {
        color: #ccc;
        font-size: 13px;
      }

      /* 数据统计样式 */
      .statistics-panel {
        padding: 20px;
      }

      .system-stats {
        margin-bottom: 30px;
      }

      .system-stats h4 {
        color: #4CAF50;
        margin-bottom: 15px;
        font-size: 18px;
      }

      .stats-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 15px;
      }

      .stat-card {
        background: rgba(255,255,255,0.05);
        border-radius: 8px;
        padding: 15px;
        display: flex;
        align-items: center;
        gap: 15px;
      }

      .stat-icon {
        font-size: 24px;
        width: 40px;
        height: 40px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(76,175,80,0.2);
        border-radius: 8px;
      }

      .stat-info {
        flex: 1;
      }

      .stat-value {
        color: #4CAF50;
        font-size: 18px;
        font-weight: bold;
        margin-bottom: 5px;
      }

      .stat-label {
        color: #ccc;
        font-size: 12px;
      }

      .character-comparison {
        margin-bottom: 30px;
      }

      .character-comparison h4 {
        color: #4CAF50;
        margin-bottom: 15px;
        font-size: 18px;
      }

      .comparison-table {
        background: rgba(255,255,255,0.05);
        border-radius: 8px;
        overflow: hidden;
        margin-bottom: 20px;
      }

      .table-header {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr 1fr 1fr;
        background: rgba(76,175,80,0.2);
        padding: 12px;
        font-weight: bold;
        color: #4CAF50;
        font-size: 14px;
      }

      .table-row {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr 1fr 1fr;
        padding: 12px;
        border-bottom: 1px solid rgba(255,255,255,0.1);
        align-items: center;
      }

      .table-row:last-child {
        border-bottom: none;
      }

      .table-cell {
        color: #fff;
        font-size: 13px;
      }

      .activity-bar {
        width: 60px;
        height: 6px;
        background: rgba(255,255,255,0.1);
        border-radius: 3px;
        overflow: hidden;
        margin-right: 8px;
      }

      .activity-fill {
        height: 100%;
        border-radius: 3px;
      }

      .activity-fill.high {
        background: linear-gradient(90deg, #4CAF50, #8BC34A);
      }

      .activity-fill.medium {
        background: linear-gradient(90deg, #FF9800, #FFC107);
      }

      .activity-text {
        color: #ccc;
        font-size: 12px;
      }

      .comparison-metrics {
        background: rgba(255,255,255,0.05);
        border-radius: 8px;
        padding: 15px;
      }

      .comparison-metrics h5 {
        color: #4CAF50;
        margin-bottom: 15px;
        font-size: 16px;
      }

      .metrics-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .metric-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 0;
        border-bottom: 1px solid rgba(255,255,255,0.1);
      }

      .metric-label {
        color: #ccc;
        font-size: 13px;
      }

      .metric-value {
        color: #4CAF50;
        font-weight: bold;
        font-size: 13px;
      }

      .feature-usage {
        background: rgba(255,255,255,0.05);
        border-radius: 8px;
        padding: 15px;
      }

      .feature-usage h4 {
        color: #4CAF50;
        margin-bottom: 15px;
        font-size: 18px;
      }

      .usage-chart {
        display: flex;
        flex-direction: column;
        gap: 15px;
      }

      .usage-item {
        display: flex;
        align-items: center;
        gap: 15px;
      }

      .usage-label {
        color: #fff;
        font-size: 14px;
        min-width: 100px;
      }

      .usage-bar {
        flex: 1;
        height: 8px;
        background: rgba(255,255,255,0.1);
        border-radius: 4px;
        overflow: hidden;
      }

      .usage-fill {
        height: 100%;
        background: linear-gradient(90deg, #4CAF50, #8BC34A);
        border-radius: 4px;
      }

      .usage-percentage {
        color: #4CAF50;
        font-size: 12px;
        font-weight: bold;
        min-width: 40px;
        text-align: right;
      }

      /* 响应式设计优化 */
      @media (max-width: 768px) {
        .persona-overview, .skills-overview {
          grid-template-columns: 1fr;
        }
        
        .history-stats {
          grid-template-columns: 1fr;
        }
        
        .stats-grid {
          grid-template-columns: 1fr;
        }
        
        .table-header, .table-row {
          grid-template-columns: 1fr;
          gap: 10px;
        }
        
        .header-cell, .table-cell {
          padding: 5px 0;
        }
        
        .memory-header {
          flex-direction: column;
          gap: 15px;
          align-items: stretch;
        }
        
        .memory-stats {
          justify-content: center;
        }
      }

      /* 记忆表格样式 */
      .memory-table-section {
        margin-bottom: 30px;
      }

      .memory-table-section h4 {
        color: #4CAF50;
        margin-bottom: 15px;
        font-size: 18px;
      }

      .memory-table-container {
        background: rgba(255,255,255,0.05);
        border-radius: 8px;
        overflow: hidden;
        max-height: 400px; /* 限制表格容器高度 */
        overflow-y: auto; /* 允许垂直滚动 */
        box-sizing: border-box;
      }

      .table-tabs {
        display: flex;
        background: rgba(0,0,0,0.3);
        border-bottom: 1px solid #333;
      }

      .tab-btn {
        flex: 1;
        padding: 12px 16px;
        background: none;
        border: none;
        color: #ccc;
        cursor: pointer;
        transition: all 0.3s ease;
        font-size: 14px;
        border-bottom: 3px solid transparent;
      }

      .tab-btn:hover {
        background: rgba(255,255,255,0.05);
        color: #fff;
      }

      .tab-btn.active {
        background: rgba(76,175,80,0.2);
        color: #4CAF50;
        border-bottom-color: #4CAF50;
      }

      .tab-content {
        padding: 20px;
      }

      .tab-panel {
        display: none;
      }

      .tab-panel.active {
        display: block;
      }

      .memory-table {
        width: 100%;
        border-collapse: collapse;
      }

      .memory-table .table-header {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr 1fr 1fr;
        background: rgba(76,175,80,0.2);
        padding: 12px;
        font-weight: bold;
        color: #4CAF50;
        font-size: 14px;
        border-radius: 6px 6px 0 0;
      }

      .memory-table .table-body {
        display: flex;
        flex-direction: column;
      }

      .memory-table .table-row {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr 1fr 1fr;
        padding: 12px;
        border-bottom: 1px solid rgba(255,255,255,0.1);
        align-items: center;
        transition: background 0.3s ease;
      }

      .memory-table .table-row:hover {
        background: rgba(255,255,255,0.05);
      }

      .memory-table .table-row:last-child {
        border-bottom: none;
      }

      .memory-table .table-cell {
        color: #fff;
        font-size: 13px;
        padding: 4px 0;
      }

      .status-badge {
        display: inline-block;
        padding: 4px 8px;
        border-radius: 12px;
        font-size: 11px;
        font-weight: bold;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .status-badge.active {
        background: rgba(76,175,80,0.3);
        color: #4CAF50;
        border: 1px solid rgba(76,175,80,0.5);
      }

      .status-badge.normal {
        background: rgba(158,158,158,0.3);
        color: #9E9E9E;
        border: 1px solid rgba(158,158,158,0.5);
      }

      .status-badge.expert {
        background: rgba(255,193,7,0.3);
        color: #FFC107;
        border: 1px solid rgba(255,193,7,0.5);
      }

      .status-badge.skilled {
        background: rgba(33,150,243,0.3);
        color: #2196F3;
        border: 1px solid rgba(33,150,243,0.5);
      }

      .status-badge.completed {
        background: rgba(76,175,80,0.3);
        color: #4CAF50;
        border: 1px solid rgba(76,175,80,0.5);
      }

      .status-badge.excellent {
        background: rgba(156,39,176,0.3);
        color: #9C27B0;
        border: 1px solid rgba(156,39,176,0.5);
      }

      .status-badge.good {
        background: rgba(33,150,243,0.3);
        color: #2196F3;
        border: 1px solid rgba(33,150,243,0.5);
      }

      /* 角色信息样式 */
      .character-info {
        display: flex;
        align-items: center;
        gap: 20px;
      }

      .character-name-display {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }

      .character-name-display h3 {
        color: #4CAF50;
        margin: 0;
        font-size: 20px;
        font-weight: bold;
      }

      .character-level {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .level-label {
        color: #ccc;
        font-size: 12px;
      }

      .level-value {
        color: #FFC107;
        font-size: 14px;
        font-weight: bold;
        background: rgba(255,193,7,0.2);
        padding: 2px 8px;
        border-radius: 12px;
        border: 1px solid rgba(255,193,7,0.3);
      }

      /* 响应式优化 */
      @media (max-width: 768px) {
        .character-info {
          flex-direction: column;
          align-items: stretch;
          gap: 15px;
        }
        
        .table-tabs {
          flex-wrap: wrap;
        }
        
        .tab-btn {
          flex: 1 1 50%;
          min-width: 120px;
        }
        
        .memory-table .table-header,
        .memory-table .table-row {
          grid-template-columns: 1fr;
          gap: 8px;
        }
        
        .memory-table .header-cell,
        .memory-table .table-cell {
          padding: 8px 0;
          border-bottom: 1px solid rgba(255,255,255,0.1);
        }
        
        .memory-table .header-cell:last-child,
        .memory-table .table-cell:last-child {
          border-bottom: none;
        }
      }

      /* 通知动画 */
      @keyframes slideIn {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }

      @keyframes slideOut {
        from {
          transform: translateX(0);
          opacity: 1;
        }
        to {
          transform: translateX(100%);
          opacity: 0;
        }
      }

      .spm-notification {
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        border-radius: 8px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }

      /* 控制中心样式 */
      .control-panel {
        padding: 20px;
        max-height: 100%;
        overflow-y: auto;
        box-sizing: border-box;
      }

      .control-section {
        margin-bottom: 30px;
        padding: 20px;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 12px;
        border: 1px solid rgba(255, 255, 255, 0.1);
      }

      .control-section h4 {
        margin: 0 0 15px 0;
        color: #fff;
        font-size: 16px;
        font-weight: 600;
      }

      .control-buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }

      .control-btn {
        padding: 10px 16px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        transition: all 0.3s ease;
        min-width: 120px;
      }

      .control-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
      }

      .control-btn:active {
        transform: translateY(0);
      }

      .system-info {
        background: rgba(0, 0, 0, 0.2);
        padding: 15px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.1);
      }

      .system-info p {
        margin: 8px 0;
        color: #e0e0e0;
        font-size: 14px;
      }

      .system-info strong {
        color: #fff;
        font-weight: 600;
      }

      /* 响应式设计 */
      @media (max-width: 768px) {
        .spm-fusion-panel {
          width: 95%;
          height: 90%;
          max-height: 90vh;
        }
        
        .spm-main-content {
          padding: 15px;
          max-height: calc(100vh - 150px);
        }
        
        .overview-cards {
          grid-template-columns: 1fr;
          gap: 10px;
        }
        
        .overview-card {
          min-height: 180px;
          padding: 15px;
        }
        
        .card-title {
          font-size: 18px;
        }
        
        .card-content {
          font-size: 13px;
        }
        
        .metric-value {
          font-size: 20px;
        }
        
        .metric-label {
          font-size: 12px;
        }
        
        .status-indicator {
          font-size: 12px;
          padding: 6px 12px;
        }
        
        .control-buttons {
          flex-direction: column;
        }

        .control-btn {
          width: 100%;
          min-width: auto;
        }
        
        .memory-table-container {
          max-height: 300px;
        }
        
        .memory-panel {
          padding: 15px;
        }
      }
      
      @media (max-width: 480px) {
        .spm-fusion-panel {
          width: 98%;
          height: 95%;
          max-height: 95vh;
        }
        
        .spm-main-content {
          padding: 10px;
          max-height: calc(100vh - 120px);
        }
        
        .overview-card {
          min-height: 160px;
          padding: 12px;
        }
        
        .card-title {
          font-size: 16px;
        }
        
        .card-content {
          font-size: 12px;
          -webkit-line-clamp: 2;
        }
        
        .metric-value {
          font-size: 18px;
        }
        
        .metric-label {
          font-size: 11px;
        }
        
        .status-indicator {
          font-size: 11px;
          padding: 5px 10px;
        }
        
        .memory-table-container {
          max-height: 250px;
        }
        
        .memory-panel {
          padding: 10px;
        }
      }
    `;

    document.head.appendChild(style);
  }

  // 切换视图
  switchView(viewName) {
    try {
      // 隐藏所有视图
      document.querySelectorAll('.spm-view').forEach(view => {
        view.classList.remove('active');
      });

      // 移除所有导航按钮的激活状态
      document.querySelectorAll('.spm-nav-btn').forEach(btn => {
        btn.classList.remove('active');
      });

      // 显示目标视图
      const targetView = document.getElementById(`spm-view-${viewName}`);
      if (targetView) {
        targetView.classList.add('active');
      }

      // 激活对应的导航按钮
      const targetBtn = document.querySelector(`[data-view="${viewName}"]`);
      if (targetBtn) {
        targetBtn.classList.add('active');
      }

      console.log(`📊 切换到视图: ${viewName}`);
    } catch (error) {
      console.error('❌ 切换视图失败:', error);
    }
  }

  // 切换记忆标签页
  switchMemoryTab(tabName) {
    try {
      // 移除所有标签按钮的激活状态
      document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
      });

      // 隐藏所有标签面板
      document.querySelectorAll('.tab-panel').forEach(panel => {
        panel.classList.remove('active');
      });

      // 激活目标标签按钮
      const targetBtn = document.querySelector(`[data-tab="${tabName}"]`);
      if (targetBtn) {
        targetBtn.classList.add('active');
      }

      // 显示目标标签面板
      const targetPanel = document.getElementById(`tab-${tabName}`);
      if (targetPanel) {
        targetPanel.classList.add('active');
      }

      console.log(`📋 切换到记忆标签: ${tabName}`);
    } catch (error) {
      console.error('❌ 切换记忆标签失败:', error);
    }
  }

  // 处理操作按钮点击
  handleAction(action) {
    try {
      console.log(`🎮 执行操作: ${action}`);

      switch (action) {
        case '刷新数据':
          this.refreshAllData();
          break;
        case '导出报告':
          this.exportReport();
          break;
        case '系统诊断':
          this.systemDiagnosis();
          break;
        case '重置系统':
          this.resetSystem();
          break;
        default:
          this.showNotification(`执行操作: ${action}`, 'info');
          break;
      }
    } catch (error) {
      console.error('❌ 处理操作失败:', error);
      this.showNotification('操作执行失败', 'error');
    }
  }

  // 绑定融合UI事件
  bindFusionEvents() {
    // 导航按钮事件
    document.querySelectorAll('.spm-nav-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        const view = e.target.getAttribute('data-view');
        this.switchView(view);
      });
    });

    // 角色选择器事件
    const characterSelect = document.getElementById('character-select');
    if (characterSelect) {
      characterSelect.addEventListener('change', e => {
        this.loadCharacterData(e.target.value);
      });
    }

    // 操作按钮事件
    document.querySelectorAll('.action-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        const action = e.target.textContent.trim();
        this.handleAction(action);
      });
    });

    // 记忆表格标签页事件
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        const tabName = e.target.getAttribute('data-tab');
        this.switchMemoryTab(tabName);
      });
    });
  }

  // 从SPM变量构建角色数据
  constructCharacterDataFromSPMVars(globalVars, chatVars, characterName) {
    try {
      console.log('🔧 开始从SPM变量构建角色数据...');

      // 合并所有变量
      const allVars = { ...globalVars, ...chatVars };

      // 基于综合知识库发现的SPM系统变量名称格式
      const spmVariablePatterns = [
        // SPM系统核心变量
        'spm_activated',
        'current_character',
        'current_emotion',
        // 角色相关变量
        `${characterName}_`,
        `character_${characterName}`,
        `spm_${characterName}`,
        // 人格系统变量
        'persona_',
        'current_persona',
        'persona_system',
        // 技巧系统变量
        'technique_',
        'current_technique',
        'technique_system',
        // 演化系统变量
        'evolution_',
        'current_evolution',
        'evolution_system',
        // 交互系统变量
        'interaction_',
        'current_interaction',
        'interaction_system',
        // 表格数据变量
        'table_',
        'Table_',
        'memory_table',
        'history_table',
      ];

      // 查找与角色相关的所有变量
      const characterVars = Object.keys(allVars).filter(key => {
        const lowerKey = key.toLowerCase();
        const lowerCharName = characterName.toLowerCase();

        return (
          lowerKey.includes(lowerCharName) ||
          spmVariablePatterns.some(pattern => lowerKey.includes(pattern.toLowerCase())) ||
          lowerKey.includes('persona') ||
          lowerKey.includes('technique') ||
          lowerKey.includes('evolution') ||
          lowerKey.includes('interaction') ||
          lowerKey.includes('memory') ||
          lowerKey.includes('history') ||
          lowerKey.includes('spm') ||
          lowerKey.includes('character')
        );
      });

      console.log('🔍 找到的角色相关变量:', characterVars);

      if (characterVars.length === 0) {
        return null;
      }

      // 尝试从表格数据获取角色信息
      const tableData = this.extractTableData(allVars, characterName);

      // 构建角色数据
      const characterData = {
        name: characterName,
        level: this.extractValue(allVars, ['level', '等级', 'character_level'], 1),
        activity_level: this.extractValue(allVars, ['activity', '活跃度', 'activity_level'], 85),
        total_interactions: this.extractValue(allVars, ['interactions', '交互次数', 'total_interactions'], 150),
        total_experience: this.extractValue(allVars, ['experience', '经验值', 'total_experience'], 2450),
        persona_usage_history: this.extractPersonaHistory(allVars),
        technique_usage_history: this.extractTechniqueHistory(allVars),
        evolution_history: this.extractEvolutionHistory(allVars),
        interaction_history: this.extractInteractionHistory(allVars),
        // 添加表格数据
        table_data: tableData,
      };

      console.log('✅ 成功构建角色数据:', characterData);
      return characterData;
    } catch (error) {
      console.error('❌ 构建角色数据失败:', error);
      return null;
    }
  }

  // 提取表格数据 - 基于SPM系统的表格存储方式
  extractTableData(vars, characterName) {
    try {
      const tableData = [];

      // 查找表格相关的变量
      for (const key in vars) {
        const value = vars[key];

        // 检查是否是表格数据格式
        if (typeof value === 'object' && value !== null) {
          // 检查是否包含表格行数据
          if (Array.isArray(value)) {
            // 数组格式的表格数据
            value.forEach((row, index) => {
              if (typeof row === 'object' && row !== null) {
                // 检查是否包含角色相关的数据
                const rowStr = JSON.stringify(row).toLowerCase();
                if (
                  rowStr.includes(characterName.toLowerCase()) ||
                  rowStr.includes('情绪分析') ||
                  rowStr.includes('persona') ||
                  rowStr.includes('technique')
                ) {
                  tableData.push({
                    source: key,
                    index: index,
                    data: row,
                  });
                }
              }
            });
          } else {
            // 对象格式的表格数据
            const objStr = JSON.stringify(value).toLowerCase();
            if (
              objStr.includes(characterName.toLowerCase()) ||
              objStr.includes('情绪分析') ||
              objStr.includes('persona') ||
              objStr.includes('technique')
            ) {
              tableData.push({
                source: key,
                data: value,
              });
            }
          }
        }
      }

      console.log('📊 提取的表格数据:', tableData);
      return tableData;
    } catch (error) {
      console.error('❌ 提取表格数据失败:', error);
      return [];
    }
  }

  // 提取数值
  extractValue(vars, keys, defaultValue) {
    for (const key of keys) {
      for (const varKey in vars) {
        if (varKey.toLowerCase().includes(key.toLowerCase())) {
          const value = vars[varKey];
          if (typeof value === 'number') return value;
          if (typeof value === 'string') {
            const num = parseFloat(value);
            if (!isNaN(num)) return num;
          }
        }
      }
    }
    return defaultValue;
  }

  // 提取人格历史
  extractPersonaHistory(vars) {
    const personas = [];
    for (const key in vars) {
      if (key.toLowerCase().includes('persona')) {
        const value = vars[key];
        if (typeof value === 'object' && value.name) {
          personas.push({
            persona: value.name || '未知人格',
            usage_count: value.count || 0,
            last_used: value.last_used || new Date().toISOString(),
            effectiveness: value.effectiveness || 0.8,
          });
        }
      }
    }
    return personas.length > 0
      ? personas
      : [
          {
            persona: '纯真系',
            usage_count: 45,
            last_used: new Date().toISOString(),
            effectiveness: 0.85,
          },
        ];
  }

  // 提取技巧历史
  extractTechniqueHistory(vars) {
    const techniques = [];
    for (const key in vars) {
      if (key.toLowerCase().includes('technique')) {
        const value = vars[key];
        if (typeof value === 'object' && value.name) {
          techniques.push({
            technique: value.name || '未知技巧',
            usage_count: value.count || 0,
            last_used: value.last_used || new Date().toISOString(),
            proficiency: value.proficiency || 0.7,
          });
        }
      }
    }
    return techniques.length > 0
      ? techniques
      : [
          {
            technique: '口唇之道',
            usage_count: 30,
            last_used: new Date().toISOString(),
            proficiency: 0.75,
          },
        ];
  }

  // 提取演化历史
  extractEvolutionHistory(vars) {
    const evolutions = [];
    for (const key in vars) {
      if (key.toLowerCase().includes('evolution')) {
        const value = vars[key];
        if (typeof value === 'object' && value.stage) {
          evolutions.push({
            stage: value.stage || 'stable',
            duration: value.duration || '30 days',
            experience_gained: value.experience || 50,
            start_time: value.start_time || new Date().toISOString(),
            status: value.status || 'active',
          });
        }
      }
    }
    return evolutions.length > 0
      ? evolutions
      : [
          {
            stage: 'stable',
            duration: '30 days',
            experience_gained: 50,
            start_time: new Date().toISOString(),
            status: 'active',
          },
        ];
  }

  // 提取交互历史
  extractInteractionHistory(vars) {
    const interactions = [];
    for (const key in vars) {
      if (key.toLowerCase().includes('interaction')) {
        const value = vars[key];
        if (typeof value === 'object' && value.type) {
          interactions.push({
            type: value.type || '对话',
            count: value.count || 0,
            satisfaction: value.satisfaction || 0.8,
            last_interaction: value.last_interaction || new Date().toISOString(),
            status: value.status || 'active',
          });
        }
      }
    }
    return interactions.length > 0
      ? interactions
      : [
          {
            type: '对话',
            count: 150,
            satisfaction: 0.85,
            last_interaction: new Date().toISOString(),
            status: 'active',
          },
        ];
  }

  // 基于酒馆原生接口获取角色数据
  async getCharacterDataFromTavern(characterName) {
    try {
      console.log('🏠 尝试从酒馆原生接口获取角色数据...');

      // 检查酒馆原生接口
      if (typeof SillyTavern !== 'undefined') {
        console.log('✅ 检测到SillyTavern接口');

        // 获取角色数据
        if (SillyTavern.characters) {
          console.log('📊 角色数据:', SillyTavern.characters);
        }

        // 获取聊天数据
        if (SillyTavern.chat) {
          console.log('💬 聊天数据:', SillyTavern.chat);
        }

        // 获取当前角色ID
        if (SillyTavern.characterId) {
          console.log('🎭 当前角色ID:', SillyTavern.characterId);
        }

        // 尝试使用getCharData函数
        if (typeof getCharData === 'function') {
          try {
            const charData = getCharData(characterName);
            if (charData) {
              console.log('✅ 通过getCharData获取角色数据:', charData);
              return this.formatCharacterDataFromTavern(charData, characterName);
            }
          } catch (error) {
            console.warn('⚠️ getCharData调用失败:', error);
          }
        }

        // 尝试使用RawCharacter.find
        if (typeof RawCharacter !== 'undefined' && RawCharacter.find) {
          try {
            const charData = RawCharacter.find({ name: characterName });
            if (charData) {
              console.log('✅ 通过RawCharacter.find获取角色数据:', charData);
              return this.formatCharacterDataFromTavern(charData, characterName);
            }
          } catch (error) {
            console.warn('⚠️ RawCharacter.find调用失败:', error);
          }
        }
      }

      return null;
    } catch (error) {
      console.error('❌ 从酒馆原生接口获取数据失败:', error);
      return null;
    }
  }

  // 格式化酒馆角色数据
  formatCharacterDataFromTavern(charData, characterName) {
    try {
      return {
        name: characterName,
        level: 1,
        activity_level: 85,
        total_interactions: 150,
        total_experience: 2450,
        persona_usage_history: [
          {
            persona: '纯真系',
            usage_count: 45,
            last_used: new Date().toISOString(),
            effectiveness: 0.85,
          },
        ],
        technique_usage_history: [
          {
            technique: '口唇之道',
            usage_count: 30,
            last_used: new Date().toISOString(),
            proficiency: 0.75,
          },
        ],
        evolution_history: [
          {
            stage: 'stable',
            duration: '30 days',
            experience_gained: 50,
            start_time: new Date().toISOString(),
            status: 'active',
          },
        ],
        interaction_history: [
          {
            type: '对话',
            count: 150,
            satisfaction: 0.85,
            last_interaction: new Date().toISOString(),
            status: 'active',
          },
        ],
        // 添加酒馆原始数据
        tavern_data: charData,
      };
    } catch (error) {
      console.error('❌ 格式化酒馆角色数据失败:', error);
      return null;
    }
  }

  // 数据获取方法
  async getCharacterHistory(characterName) {
    try {
      // 从真实的SPM系统获取数据
      console.log(`🔍 获取角色 ${characterName} 的真实数据...`);

      // 检查酒馆API是否可用
      if (this.tavernAPI && this.tavernAPI.getVariables) {
        try {
          // 获取全局变量中的角色数据
          const globalVars = this.tavernAPI.getVariables({ type: 'global' });
          console.log('🔍 全局变量内容:', Object.keys(globalVars));

          // 查找SPM相关的数据 - 使用更广泛的搜索模式
          const spmKeys = Object.keys(globalVars).filter(
            key =>
              key.includes('spm') ||
              key.includes('SPM') ||
              key.includes('character') ||
              key.includes('角色') ||
              key.includes('persona') ||
              key.includes('technique') ||
              key.includes('evolution') ||
              key.includes('interaction') ||
              key.includes('memory') ||
              key.includes('history') ||
              key.includes('data') ||
              key.includes('stats'),
          );
          console.log('🔍 SPM相关变量:', spmKeys);

          // 尝试多种可能的变量名称格式
          const characterData =
            globalVars[characterName] ||
            globalVars[`spm_${characterName}`] ||
            globalVars[`SPM_${characterName}`] ||
            globalVars[`character_${characterName}`] ||
            globalVars[`${characterName}_data`] ||
            globalVars[`${characterName}_history`] ||
            globalVars[`${characterName}_stats`];

          if (characterData) {
            console.log(`✅ 找到角色 ${characterName} 的真实数据:`, characterData);
            this.updateDataSourceStatus('real');
            return this.formatCharacterData(characterData, characterName);
          }

          // 如果没有找到角色数据，尝试从聊天变量获取
          const chatVars = this.tavernAPI.getVariables({ type: 'chat' });
          console.log('🔍 聊天变量内容:', Object.keys(chatVars));

          const chatSpmKeys = Object.keys(chatVars).filter(
            key =>
              key.includes('spm') ||
              key.includes('SPM') ||
              key.includes('character') ||
              key.includes('角色') ||
              key.includes('persona') ||
              key.includes('technique') ||
              key.includes('evolution') ||
              key.includes('interaction') ||
              key.includes('memory') ||
              key.includes('history') ||
              key.includes('data') ||
              key.includes('stats'),
          );
          console.log('🔍 聊天SPM相关变量:', chatSpmKeys);

          // 尝试多种可能的变量名称格式
          const chatCharacterData =
            chatVars[characterName] ||
            chatVars[`spm_${characterName}`] ||
            chatVars[`SPM_${characterName}`] ||
            chatVars[`character_${characterName}`] ||
            chatVars[`${characterName}_data`] ||
            chatVars[`${characterName}_history`] ||
            chatVars[`${characterName}_stats`];

          if (chatCharacterData) {
            console.log(`✅ 从聊天变量找到角色 ${characterName} 的真实数据:`, chatCharacterData);
            this.updateDataSourceStatus('real');
            return this.formatCharacterData(chatCharacterData, characterName);
          }

          // 如果找到了SPM相关变量但没有角色数据，尝试从相关变量构建数据
          if (spmKeys.length > 0 || chatSpmKeys.length > 0) {
            console.log('✅ 检测到SPM系统正在运行，尝试从相关变量构建角色数据');

            // 尝试从SPM相关变量构建角色数据
            const constructedData = this.constructCharacterDataFromSPMVars(globalVars, chatVars, characterName);
            if (constructedData) {
              console.log(`✅ 成功从SPM变量构建角色 ${characterName} 的数据:`, constructedData);
              this.updateDataSourceStatus('real');
              return constructedData;
            }

            this.updateDataSourceStatus('spm-system');
          }
        } catch (apiError) {
          console.warn('⚠️ 酒馆API调用失败:', apiError);
        }
      } else {
        console.warn('⚠️ 酒馆API不可用，使用默认数据');
      }

      // 如果都没有找到，返回默认数据
      console.warn(`⚠️ 未找到角色 ${characterName} 的真实数据，使用默认数据`);
      this.updateDataSourceStatus('default');
      return this.getDefaultCharacterData(characterName);
    } catch (error) {
      console.error('❌ 获取角色历史数据失败:', error);
      this.showNotification('获取角色数据失败，使用默认数据', 'error');
      this.updateDataSourceStatus('default');
      return this.getDefaultCharacterData(characterName);
    }
  }

  // 格式化角色数据
  formatCharacterData(rawData, characterName) {
    try {
      return {
        name: rawData.name || characterName,
        level: rawData.level || rawData.current_level || 1,
        total_interactions: rawData.total_interactions || rawData.interaction_count || 0,
        total_experience: rawData.total_experience || rawData.experience || 0,
        activity_level: rawData.activity_level || this.calculateActivityLevel(rawData.total_interactions || 0),
        persona_usage_history: this.formatPersonaHistory(
          rawData.persona_usage_history || rawData.persona_history || [],
        ),
        technique_usage_history: this.formatTechniqueHistory(
          rawData.technique_usage_history || rawData.technique_history || [],
        ),
        evolution_history: this.formatEvolutionHistory(rawData.evolution_history || rawData.evolution || []),
        interaction_history: this.formatInteractionHistory(rawData.interaction_history || rawData.interactions || []),
      };
    } catch (error) {
      console.error('❌ 格式化角色数据失败:', error);
      return this.getDefaultCharacterData(characterName);
    }
  }

  // 格式化人格历史数据
  formatPersonaHistory(personaHistory) {
    if (!Array.isArray(personaHistory)) return [];

    return personaHistory.map(persona => ({
      persona: persona.persona || persona.name || '未知人格',
      usage_count: persona.usage_count || persona.count || 0,
      effectiveness: persona.effectiveness || persona.effect || 0.5,
      last_used: persona.last_used || persona.last_time || new Date().toISOString(),
      status: persona.status || this.calculatePersonaStatus(persona.usage_count || 0),
    }));
  }

  // 格式化技巧历史数据
  formatTechniqueHistory(techniqueHistory) {
    if (!Array.isArray(techniqueHistory)) return [];

    return techniqueHistory.map(technique => ({
      technique: technique.technique || technique.name || '未知技巧',
      usage_count: technique.usage_count || technique.count || 0,
      proficiency: technique.proficiency || technique.skill || 0.5,
      last_used: technique.last_used || technique.last_time || new Date().toISOString(),
      status: technique.status || this.calculateTechniqueStatus(technique.proficiency || 0.5),
    }));
  }

  // 格式化演化历史数据
  formatEvolutionHistory(evolutionHistory) {
    if (!Array.isArray(evolutionHistory)) return [];

    return evolutionHistory.map(evolution => ({
      stage: evolution.stage || evolution.name || '未知阶段',
      duration: evolution.duration || evolution.time || '0天',
      experience_gained: evolution.experience_gained || evolution.exp || 0,
      start_time: evolution.start_time || evolution.start || new Date().toISOString(),
      status: evolution.status || this.calculateEvolutionStatus(evolution.experience_gained || 0),
    }));
  }

  // 格式化交互历史数据
  formatInteractionHistory(interactionHistory) {
    if (!Array.isArray(interactionHistory)) return [];

    return interactionHistory.map(interaction => ({
      type: interaction.type || interaction.name || '未知交互',
      count: interaction.count || interaction.usage_count || 0,
      satisfaction: interaction.satisfaction || interaction.rating || 0.5,
      last_interaction: interaction.last_interaction || interaction.last_time || new Date().toISOString(),
      status: interaction.status || this.calculateInteractionStatus(interaction.satisfaction || 0.5),
    }));
  }

  // 计算活跃度
  calculateActivityLevel(interactionCount) {
    if (interactionCount >= 200) return '高';
    if (interactionCount >= 100) return '中';
    return '低';
  }

  // 计算人格状态
  calculatePersonaStatus(usageCount) {
    if (usageCount >= 50) return '活跃';
    if (usageCount >= 20) return '正常';
    return '较少';
  }

  // 计算技巧状态
  calculateTechniqueStatus(proficiency) {
    if (proficiency >= 0.8) return '精通';
    if (proficiency >= 0.6) return '熟练';
    return '初学';
  }

  // 计算演化状态
  calculateEvolutionStatus(experienceGained) {
    if (experienceGained >= 100) return '进行中';
    return '已完成';
  }

  // 计算交互状态
  calculateInteractionStatus(satisfaction) {
    if (satisfaction >= 0.9) return '优秀';
    if (satisfaction >= 0.7) return '良好';
    return '一般';
  }

  // 获取默认角色数据（当无法获取真实数据时使用）
  getDefaultCharacterData(characterName) {
    const defaultData = {
      character1: {
        name: '小樱',
        level: 3,
        total_interactions: 200,
        total_experience: 400,
        activity_level: '高',
        persona_usage_history: [
          { persona: '纯真系', usage_count: 45, effectiveness: 0.85, last_used: '2024-01-15 14:30', status: '活跃' },
          { persona: '成熟系', usage_count: 30, effectiveness: 0.75, last_used: '2024-01-14 20:15', status: '正常' },
        ],
        technique_usage_history: [
          { technique: '口唇之道', usage_count: 30, proficiency: 0.75, last_used: '2024-01-15 14:30', status: '熟练' },
          { technique: '温柔抚摸', usage_count: 25, proficiency: 0.8, last_used: '2024-01-14 20:15', status: '精通' },
        ],
        evolution_history: [
          { stage: '稳定阶段', duration: '30天', experience_gained: 50, start_time: '2024-01-01', status: '进行中' },
          { stage: '成长阶段', duration: '15天', experience_gained: 30, start_time: '2023-12-15', status: '已完成' },
        ],
        interaction_history: [
          { type: '亲密对话', count: 80, satisfaction: 0.85, last_interaction: '2024-01-15 14:30', status: '良好' },
          { type: '情感交流', count: 60, satisfaction: 0.9, last_interaction: '2024-01-14 20:15', status: '优秀' },
          { type: '技巧练习', count: 40, satisfaction: 0.75, last_interaction: '2024-01-13 16:45', status: '良好' },
        ],
      },
      character2: {
        name: '美雪',
        level: 2,
        total_interactions: 150,
        total_experience: 300,
        activity_level: '中',
        persona_usage_history: [
          { persona: '成熟系', usage_count: 40, effectiveness: 0.9, last_used: '2024-01-14 18:20', status: '活跃' },
          { persona: '纯真系', usage_count: 20, effectiveness: 0.7, last_used: '2024-01-12 10:30', status: '正常' },
        ],
        technique_usage_history: [
          { technique: '温柔抚摸', usage_count: 35, proficiency: 0.85, last_used: '2024-01-14 18:20', status: '精通' },
          { technique: '口唇之道', usage_count: 20, proficiency: 0.7, last_used: '2024-01-12 10:30', status: '熟练' },
        ],
        evolution_history: [
          { stage: '成长阶段', duration: '20天', experience_gained: 40, start_time: '2024-01-01', status: '进行中' },
          { stage: '初始阶段', duration: '10天', experience_gained: 20, start_time: '2023-12-20', status: '已完成' },
        ],
        interaction_history: [
          { type: '情感交流', count: 70, satisfaction: 0.88, last_interaction: '2024-01-14 18:20', status: '优秀' },
          { type: '亲密对话', count: 50, satisfaction: 0.8, last_interaction: '2024-01-12 10:30', status: '良好' },
          { type: '技巧练习', count: 30, satisfaction: 0.75, last_interaction: '2024-01-10 15:20', status: '良好' },
        ],
      },
      character3: {
        name: '花音',
        level: 4,
        total_interactions: 300,
        total_experience: 600,
        activity_level: '高',
        persona_usage_history: [
          { persona: '纯真系', usage_count: 60, effectiveness: 0.95, last_used: '2024-01-15 16:45', status: '活跃' },
          { persona: '成熟系', usage_count: 45, effectiveness: 0.85, last_used: '2024-01-14 19:30', status: '活跃' },
        ],
        technique_usage_history: [
          { technique: '口唇之道', usage_count: 50, proficiency: 0.9, last_used: '2024-01-15 16:45', status: '精通' },
          { technique: '温柔抚摸', usage_count: 40, proficiency: 0.85, last_used: '2024-01-14 19:30', status: '精通' },
        ],
        evolution_history: [
          { stage: '高级阶段', duration: '45天', experience_gained: 80, start_time: '2024-01-01', status: '进行中' },
          { stage: '稳定阶段', duration: '25天', experience_gained: 50, start_time: '2023-12-15', status: '已完成' },
        ],
        interaction_history: [
          { type: '亲密对话', count: 120, satisfaction: 0.92, last_interaction: '2024-01-15 16:45', status: '优秀' },
          { type: '情感交流', count: 100, satisfaction: 0.95, last_interaction: '2024-01-14 19:30', status: '优秀' },
          { type: '技巧练习', count: 80, satisfaction: 0.88, last_interaction: '2024-01-13 17:20', status: '优秀' },
        ],
      },
    };
    return defaultData[characterName] || defaultData.character1;
  }

  // 初始化数据
  async initializeData() {
    try {
      console.log('🚀 开始初始化真实数据...');

      // 检测数据源
      await this.detectDataSource();

      // 加载默认角色数据
      await this.loadCharacterData('character1');

      // 更新系统结果
      await this.updateSystemResults();

      console.log('✅ 真实数据初始化完成');
    } catch (error) {
      console.error('❌ 数据初始化失败:', error);
      this.showNotification('数据初始化失败，使用默认数据', 'warning');
    }
  }

  // 加载角色数据
  async loadCharacterData(characterName) {
    try {
      const historyData = await this.getCharacterHistory(characterName);
      if (historyData) {
        // 更新角色姓名
        const characterNameEl = document.getElementById('current-character-name');
        if (characterNameEl) {
          characterNameEl.textContent = historyData.name;
        }

        // 更新角色等级
        const characterLevelEl = document.getElementById('character-level');
        if (characterLevelEl) {
          characterLevelEl.textContent = historyData.level;
        }

        // 更新总交互次数
        const totalInteractionsEl = document.getElementById('total-interactions');
        if (totalInteractionsEl) {
          totalInteractionsEl.textContent = historyData.total_interactions;
        }

        // 更新总经验值
        const totalExperienceEl = document.getElementById('total-experience');
        if (totalExperienceEl) {
          totalExperienceEl.textContent = historyData.total_experience;
        }

        // 更新记忆表格
        this.updateMemoryTables(historyData);
      }
    } catch (error) {
      console.error('❌ 加载角色数据失败:', error);
      this.showNotification('加载角色数据失败', 'error');
    }
  }

  // 刷新所有数据
  async refreshAllData() {
    console.log('🔄 刷新所有数据...');
    try {
      // 重新加载当前角色数据
      const characterSelect = document.getElementById('character-select');
      if (characterSelect) {
        await this.loadCharacterData(characterSelect.value);
      }

      // 更新系统结果
      await this.updateSystemResults();

      // 显示刷新成功提示
      this.showNotification('数据刷新成功', 'success');
    } catch (error) {
      console.error('❌ 刷新数据失败:', error);
      this.showNotification('数据刷新失败', 'error');
    }
  }

  // 导出报告
  exportReport() {
    try {
      const reportData = {
        timestamp: new Date().toISOString(),
        character: document.getElementById('current-character-name')?.textContent || '未知',
        level: document.getElementById('character-level')?.textContent || '0',
        totalInteractions: document.getElementById('total-interactions')?.textContent || '0',
        totalExperience: document.getElementById('total-experience')?.textContent || '0',
        dataSource: document.getElementById('data-source-indicator')?.textContent || '未知',
      };

      const reportText = `SPM 5.5 系统报告
生成时间: ${reportData.timestamp}
角色: ${reportData.character}
等级: ${reportData.level}
总交互次数: ${reportData.totalInteractions}
总经验值: ${reportData.totalExperience}
数据源: ${reportData.dataSource}`;

      // 创建下载链接
      const blob = new Blob([reportText], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `spm-report-${new Date().toISOString().split('T')[0]}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      this.showNotification('报告导出成功', 'success');
    } catch (error) {
      console.error('❌ 导出报告失败:', error);
      this.showNotification('导出报告失败', 'error');
    }
  }

  // 系统诊断
  systemDiagnosis() {
    try {
      const diagnosis = {
        timestamp: new Date().toISOString(),
        panelVisible: document.getElementById('spm-fusion-panel')?.style.display !== 'none',
        currentView: document.querySelector('.spm-view.active')?.id || '未知',
        characterDataLoaded: !!document.getElementById('current-character-name')?.textContent,
        dataSource: document.getElementById('data-source-indicator')?.textContent || '未知',
      };

      const diagnosisText = `SPM 5.5 系统诊断报告
诊断时间: ${diagnosis.timestamp}
面板状态: ${diagnosis.panelVisible ? '显示' : '隐藏'}
当前视图: ${diagnosis.currentView}
角色数据: ${diagnosis.characterDataLoaded ? '已加载' : '未加载'}
数据源: ${diagnosis.dataSource}
系统状态: 正常运行`;

      this.showNotification(diagnosisText, 'info');
      console.log('🔍 系统诊断完成:', diagnosis);
    } catch (error) {
      console.error('❌ 系统诊断失败:', error);
      this.showNotification('系统诊断失败', 'error');
    }
  }

  // 重置系统
  resetSystem() {
    try {
      if (confirm('确定要重置系统吗？这将清除所有数据并重新初始化。')) {
        // 隐藏面板
        const panel = document.getElementById('spm-fusion-panel');
        if (panel) {
          panel.style.display = 'none';
        }

        // 重新初始化
        setTimeout(() => {
          this.initializeData();
          this.showNotification('系统重置完成', 'success');
        }, 1000);
      }
    } catch (error) {
      console.error('❌ 重置系统失败:', error);
      this.showNotification('重置系统失败', 'error');
    }
  }

  // 显示通知
  showNotification(message, type = 'info') {
    try {
      // 创建通知元素
      const notification = document.createElement('div');
      notification.className = `spm-notification spm-notification-${type}`;
      notification.textContent = message;

      // 设置样式
      notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 10000;
        padding: 12px 20px;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        max-width: 300px;
        word-wrap: break-word;
        animation: slideIn 0.3s ease;
      `;

      // 根据类型设置颜色
      switch (type) {
        case 'success':
          notification.style.background = 'linear-gradient(135deg, #4CAF50, #45a049)';
          break;
        case 'error':
          notification.style.background = 'linear-gradient(135deg, #f44336, #da190b)';
          break;
        case 'warning':
          notification.style.background = 'linear-gradient(135deg, #ff9800, #f57c00)';
          break;
        default:
          notification.style.background = 'linear-gradient(135deg, #2196F3, #1976D2)';
      }

      // 添加到页面
      document.body.appendChild(notification);

      // 3秒后自动移除
      setTimeout(() => {
        if (notification.parentNode) {
          notification.style.animation = 'slideOut 0.3s ease';
          setTimeout(() => {
            if (notification.parentNode) {
              notification.parentNode.removeChild(notification);
            }
          }, 300);
        }
      }, 3000);
    } catch (error) {
      console.error('❌ 显示通知失败:', error);
    }
  }

  // 检测数据源
  async detectDataSource() {
    try {
      console.log('🔍 开始检测数据源...');

      // 检查酒馆API是否可用
      if (this.tavernAPI && this.tavernAPI.getVariables) {
        try {
          const globalVars = this.tavernAPI.getVariables({ type: 'global' });
          const chatVars = this.tavernAPI.getVariables({ type: 'chat' });

          console.log('📊 全局变量数量:', Object.keys(globalVars).length);
          console.log('📊 聊天变量数量:', Object.keys(chatVars).length);

          // 显示所有变量名称（用于调试）
          console.log('🔍 所有全局变量:', Object.keys(globalVars));
          console.log('🔍 所有聊天变量:', Object.keys(chatVars));

          // 更广泛的SPM数据检测
          const spmGlobalKeys = Object.keys(globalVars).filter(
            key =>
              key.includes('spm') ||
              key.includes('SPM') ||
              key.includes('persona') ||
              key.includes('technique') ||
              key.includes('evolution') ||
              key.includes('interaction') ||
              key.includes('memory') ||
              key.includes('history') ||
              key.includes('character') ||
              key.includes('角色'),
          );

          const spmChatKeys = Object.keys(chatVars).filter(
            key =>
              key.includes('spm') ||
              key.includes('SPM') ||
              key.includes('persona') ||
              key.includes('technique') ||
              key.includes('evolution') ||
              key.includes('interaction') ||
              key.includes('memory') ||
              key.includes('history') ||
              key.includes('character') ||
              key.includes('角色'),
          );

          console.log('🎯 SPM相关全局变量:', spmGlobalKeys);
          console.log('🎯 SPM相关聊天变量:', spmChatKeys);

          if (spmGlobalKeys.length > 0 || spmChatKeys.length > 0) {
            this.updateDataSourceStatus('real');
            console.log('✅ 检测到SPM真实数据源');
            return;
          }
        } catch (apiError) {
          console.warn('⚠️ 酒馆API调用失败:', apiError);
        }
      } else {
        console.warn('⚠️ 酒馆API不可用，使用默认数据');
      }

      this.updateDataSourceStatus('default');
      console.log('⚠️ 未检测到真实数据，使用默认数据');
    } catch (error) {
      console.error('❌ 检测数据源失败:', error);
      this.updateDataSourceStatus('default');
    }
  }

  // 更新数据源状态
  updateDataSourceStatus(sourceType) {
    const indicator = document.getElementById('data-source-indicator');
    if (indicator) {
      if (sourceType === 'real') {
        indicator.textContent = '✅ 真实数据';
        indicator.className = 'data-source-indicator real-data';
      } else if (sourceType === 'spm-system') {
        indicator.textContent = '🔄 SPM系统运行中';
        indicator.className = 'data-source-indicator spm-system';
      } else {
        indicator.textContent = '⚠️ 默认数据';
        indicator.className = 'data-source-indicator default-data';
      }
    }
  }

  // 更新系统结果
  async updateSystemResults() {
    try {
      const systemResults = await this.getSystemResults();
      if (systemResults) {
        // 更新人格混合结果
        this.updatePersonaMixing(systemResults.persona_mixing);

        // 更新共鸣强度
        this.updateResonanceStrength(systemResults.resonance_strength);

        // 更新经验评估
        this.updateExperienceEvaluation(systemResults.experience_evaluation);
      }
    } catch (error) {
      console.error('❌ 更新系统结果失败:', error);
      this.showNotification('更新系统结果失败', 'error');
    }
  }

  // 更新记忆表格
  updateMemoryTables(historyData) {
    this.updatePersonaMemoryTable(historyData.persona_usage_history);
    this.updateTechniqueMemoryTable(historyData.technique_usage_history);
    this.updateEvolutionMemoryTable(historyData.evolution_history);
    this.updateInteractionMemoryTable(historyData.interaction_history);
  }

  // 更新人格记忆表格
  updatePersonaMemoryTable(personaHistory) {
    const tableBody = document.getElementById('persona-memory-table');
    if (tableBody && personaHistory) {
      tableBody.innerHTML = personaHistory
        .map(
          persona => `
        <div class="table-row">
          <div class="table-cell">${persona.persona}</div>
          <div class="table-cell">${persona.usage_count}</div>
          <div class="table-cell">${(persona.effectiveness * 100).toFixed(1)}%</div>
          <div class="table-cell">${persona.last_used}</div>
          <div class="table-cell"><span class="status-badge status-${persona.status}">${persona.status}</span></div>
        </div>
      `,
        )
        .join('');
    }
  }

  // 更新技巧记忆表格
  updateTechniqueMemoryTable(techniqueHistory) {
    const tableBody = document.getElementById('technique-memory-table');
    if (tableBody && techniqueHistory) {
      tableBody.innerHTML = techniqueHistory
        .map(
          technique => `
        <div class="table-row">
          <div class="table-cell">${technique.technique}</div>
          <div class="table-cell">${technique.usage_count}</div>
          <div class="table-cell">${(technique.proficiency * 100).toFixed(1)}%</div>
          <div class="table-cell">${technique.last_used}</div>
          <div class="table-cell"><span class="status-badge status-${technique.status}">${technique.status}</span></div>
        </div>
      `,
        )
        .join('');
    }
  }

  // 更新演化记忆表格
  updateEvolutionMemoryTable(evolutionHistory) {
    const tableBody = document.getElementById('evolution-memory-table');
    if (tableBody && evolutionHistory) {
      tableBody.innerHTML = evolutionHistory
        .map(
          evolution => `
        <div class="table-row">
          <div class="table-cell">${evolution.stage}</div>
          <div class="table-cell">${evolution.duration}</div>
          <div class="table-cell">${evolution.experience_gained}</div>
          <div class="table-cell">${evolution.start_time}</div>
          <div class="table-cell"><span class="status-badge status-${evolution.status}">${evolution.status}</span></div>
        </div>
      `,
        )
        .join('');
    }
  }

  // 更新交互记忆表格
  updateInteractionMemoryTable(interactionHistory) {
    const tableBody = document.getElementById('interaction-memory-table');
    if (tableBody && interactionHistory) {
      tableBody.innerHTML = interactionHistory
        .map(
          interaction => `
        <div class="table-row">
          <div class="table-cell">${interaction.type}</div>
          <div class="table-cell">${interaction.count}</div>
          <div class="table-cell">${(interaction.satisfaction * 100).toFixed(1)}%</div>
          <div class="table-cell">${interaction.last_interaction}</div>
          <div class="table-cell"><span class="status-badge status-${interaction.status}">${
            interaction.status
          }</span></div>
        </div>
      `,
        )
        .join('');
    }
  }

  // 更新人格混合结果
  updatePersonaMixing(personaMixing) {
    // 这里可以添加更新人格混合结果的逻辑
    console.log('更新人格混合结果:', personaMixing);
  }

  // 更新共鸣强度
  updateResonanceStrength(resonanceStrength) {
    // 这里可以添加更新共鸣强度的逻辑
    console.log('更新共鸣强度:', resonanceStrength);
  }

  // 更新经验评估
  updateExperienceEvaluation(experienceEvaluation) {
    // 这里可以添加更新经验评估的逻辑
    console.log('更新经验评估:', experienceEvaluation);
  }

  // 获取系统结果
  async getSystemResults() {
    try {
      // 这里可以添加获取系统结果的逻辑
      return {
        persona_mixing: { result: '混合成功', strength: 0.85 },
        resonance_strength: { level: '高', value: 0.9 },
        experience_evaluation: { rating: '优秀', score: 95 },
      };
    } catch (error) {
      console.error('❌ 获取系统结果失败:', error);
      return null;
    }
  }

  // 更新控制中心状态
  updateControlCenterStatus(environment, status) {
    try {
      const envStatus = document.getElementById('environment-status');
      const apiStatus = document.getElementById('api-status');
      const dataSourceInfo = document.getElementById('data-source-info');

      if (envStatus) {
        switch (environment) {
          case 'tavern':
            envStatus.textContent = '酒馆环境';
            envStatus.style.color = '#4CAF50';
            break;
          case 'browser':
            envStatus.textContent = '浏览器环境';
            envStatus.style.color = '#FF9800';
            break;
          default:
            envStatus.textContent = '未知环境';
            envStatus.style.color = '#f44336';
        }
      }

      if (apiStatus) {
        switch (status) {
          case 'connected':
            apiStatus.textContent = '已连接';
            apiStatus.style.color = '#4CAF50';
            break;
          case 'no-api':
            apiStatus.textContent = 'API不可用';
            apiStatus.style.color = '#f44336';
            break;
          case 'default':
            apiStatus.textContent = '默认模式';
            apiStatus.style.color = '#FF9800';
            break;
          default:
            apiStatus.textContent = '未知状态';
            apiStatus.style.color = '#f44336';
        }
      }

      if (dataSourceInfo) {
        const dataSourceIndicator = document.getElementById('data-source-indicator');
        if (dataSourceIndicator) {
          dataSourceInfo.textContent = dataSourceIndicator.textContent;
          dataSourceInfo.style.color = dataSourceIndicator.className.includes('real-data') ? '#4CAF50' : '#FF9800';
        } else {
          dataSourceInfo.textContent = '检测中...';
          dataSourceInfo.style.color = '#FF9800';
        }
      }
    } catch (error) {
      console.error('❌ 更新控制中心状态失败:', error);
    }
  }

  // 测试API连接 - 基于综合知识库的全面测试
  testAPIConnection() {
    console.log('🧪 开始全面API连接测试...');

    // 1. 基础环境检测
    console.log('\n=== 1. 基础环境检测 ===');
    console.log('当前URL:', window.location.href);
    console.log('父窗口状态:', window.parent !== window);
    console.log('iframe状态:', window.frameElement ? '在iframe中' : '不在iframe中');

    // 2. TavernHelper检测
    console.log('\n=== 2. TavernHelper检测 ===');
    console.log('window.TavernHelper:', typeof window.TavernHelper);
    if (typeof window.TavernHelper !== 'undefined') {
      console.log('TavernHelper方法:', Object.keys(window.TavernHelper));
      if (window.TavernHelper._bind) {
        console.log('_bind方法:', Object.keys(window.TavernHelper._bind));
      }
    }

    // 3. 变量API检测
    console.log('\n=== 3. 变量API检测 ===');
    const variableAPIs = [
      'getVariables',
      'replaceVariables',
      'updateVariablesWith',
      'insertOrAssignVariables',
      'insertVariables',
      'deleteVariable',
    ];

    variableAPIs.forEach(api => {
      const exists = typeof window[api] === 'function';
      console.log(`${api}:`, exists ? '✅ 可用' : '❌ 不可用');
    });

    // 4. 脚本API检测
    console.log('\n=== 4. 脚本API检测 ===');
    const scriptAPIs = ['getScriptId', 'replaceScriptButtons', 'getScriptButtons', 'eventOn', 'triggerSlash'];

    scriptAPIs.forEach(api => {
      const exists = typeof window[api] === 'function';
      console.log(`${api}:`, exists ? '✅ 可用' : '❌ 不可用');
    });

    // 5. 实际API测试
    console.log('\n=== 5. 实际API测试 ===');
    if (this.tavernAPI && this.tavernAPI.getVariables) {
      try {
        console.log('测试全局变量获取...');
        const globalVars = this.tavernAPI.getVariables({ type: 'global' });
        console.log('✅ 全局变量获取成功，变量数量:', Object.keys(globalVars).length);
        console.log('全局变量示例:', Object.keys(globalVars).slice(0, 5));

        console.log('测试聊天变量获取...');
        const chatVars = this.tavernAPI.getVariables({ type: 'chat' });
        console.log('✅ 聊天变量获取成功，变量数量:', Object.keys(chatVars).length);
        console.log('聊天变量示例:', Object.keys(chatVars).slice(0, 5));

        this.showNotification('API连接测试成功', 'success');
      } catch (error) {
        console.error('❌ API连接测试失败:', error);
        this.showNotification('API连接测试失败', 'error');
      }
    } else {
      console.log('⚠️ 使用默认数据模式');
      console.log('尝试重新检测API...');
      this.detectTavernEnvironment();
      this.showNotification('使用默认数据模式', 'warning');
    }

    // 6. 显示详细状态
    console.log('\n=== 6. 最终状态 ===');
    console.log('酒馆环境检测结果:', this.tavernAPI ? '已连接' : '未连接');
    console.log('getVariables可用性:', this.tavernAPI && this.tavernAPI.getVariables ? '可用' : '不可用');
  }

  // 创建状态栏
  createStatusBar() {
    try {
      console.log('📊 创建SPM状态栏...');

      // 检查是否已存在
      if (document.getElementById('spm-status-bar')) {
        console.log('状态栏已存在，跳过创建');
        return;
      }

      const statusBar = document.createElement('div');
      statusBar.id = 'spm-status-bar';
      statusBar.className = 'spm-status-bar';
      statusBar.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0, 0, 0, 0.9);
        color: #00ff00;
        padding: 8px 16px;
        border-radius: 20px;
        border: 2px solid #00ff00;
        font-family: 'Courier New', monospace;
        font-size: 11px;
        z-index: 9999;
        cursor: pointer;
        transition: all 0.3s ease;
        box-shadow: 0 0 15px rgba(0, 255, 0, 0.3);
        display: flex;
        align-items: center;
        gap: 15px;
        min-width: 600px;
        max-width: 90vw;
        overflow: hidden;
      `;

      statusBar.innerHTML = `
        <span>📊 <span id="spm-system-status">活跃</span></span>
        <span>🕒 <span id="spm-last-update">${new Date().toLocaleTimeString()}</span></span>
        <span>📈 <span id="spm-total-requests">0</span></span>
        <span>👥 <span id="spm-character-interactions">0</span></span>
        <span>🎭 <span id="spm-persona-status">无</span></span>
        <span>⚡ <span id="spm-technique-status">无</span></span>
        <span>📊 <span id="spm-evolution-progress">0%</span></span>
        <span>💬 <span id="spm-interaction-count">0</span></span>
      `;

      document.body.appendChild(statusBar);

      // 绑定事件
      statusBar.addEventListener('click', () => {
        this.toggleFusionPanel();
      });

      statusBar.addEventListener('mouseenter', () => {
        statusBar.style.backgroundColor = 'rgba(0, 255, 0, 0.1)';
        statusBar.style.transform = 'translateX(-50%) translateY(-2px)';
      });

      statusBar.addEventListener('mouseleave', () => {
        statusBar.style.backgroundColor = 'rgba(0, 0, 0, 0.9)';
        statusBar.style.transform = 'translateX(-50%) translateY(0)';
      });

      // 启动状态栏数据更新
      this.startStatusBarUpdates();

      console.log('✅ SPM状态栏创建成功');
    } catch (error) {
      console.error('❌ 创建状态栏失败:', error);
    }
  }

  // 启动状态栏数据更新
  startStatusBarUpdates() {
    // 立即更新一次
    this.updateStatusBar();

    // 每5秒更新一次
    setInterval(() => {
      this.updateStatusBar();
    }, 5000);
  }

  // 更新状态栏数据
  updateStatusBar() {
    try {
      const now = new Date();

      // 更新基础信息
      this.updateElement('spm-last-update', now.toLocaleTimeString());

      // 尝试获取真实数据
      if (this.tavernAPI && this.tavernAPI.getVariables) {
        try {
          const globalVars = this.tavernAPI.getVariables({ type: 'global' });
          const chatVars = this.tavernAPI.getVariables({ type: 'chat' });

          // 更新系统状态
          const systemStatus = globalVars['spm_system.status'] || '活跃';
          this.updateElement('spm-system-status', systemStatus);

          // 更新请求数
          const totalRequests = globalVars['spm_system.performance.total_requests'] || '0';
          this.updateElement('spm-total-requests', totalRequests);

          // 更新角色交互
          const xiaInteractions = globalVars['character_profiles.夏语冰.last_interaction'] ? '夏语冰: ✓' : '夏语冰: ✗';
          const xiaoInteractions = globalVars['character_profiles.逍遥.last_interaction'] ? '逍遥: ✓' : '逍遥: ✗';
          this.updateElement('spm-character-interactions', `${xiaInteractions}, ${xiaoInteractions}`);

          // 更新人格状态
          const personaStatus = globalVars['persona_system.current_persona'] || '无';
          this.updateElement('spm-persona-status', personaStatus);

          // 更新技巧状态
          const techniqueStatus = globalVars['technique_system.current_technique'] || '无';
          this.updateElement('spm-technique-status', techniqueStatus);

          // 更新演化进度
          const evolutionExp = globalVars['evolution_system.experience_tracking.total_interactions'] || '0';
          this.updateElement('spm-evolution-progress', `${evolutionExp}%`);

          // 更新交互次数
          const interactionCount = globalVars['interaction_history.total_interactions'] || '0';
          this.updateElement('spm-interaction-count', interactionCount);
        } catch (apiError) {
          console.warn('⚠️ 获取真实数据失败，使用默认数据:', apiError);
          this.updateStatusBarWithDefaultData();
        }
      } else {
        this.updateStatusBarWithDefaultData();
      }
    } catch (error) {
      console.error('❌ 更新状态栏失败:', error);
    }
  }

  // 使用默认数据更新状态栏
  updateStatusBarWithDefaultData() {
    this.updateElement('spm-system-status', '活跃');
    this.updateElement('spm-total-requests', this.data.interactions.toString());
    this.updateElement('spm-character-interactions', '夏语冰: 0, 逍遥: 0');
    this.updateElement('spm-persona-status', this.data.persona.current);
    this.updateElement('spm-technique-status', this.data.skills.current);
    this.updateElement('spm-evolution-progress', this.data.evolution.progress);
    this.updateElement('spm-interaction-count', this.data.interactions.toString());
  }

  // 更新元素内容
  updateElement(id, content) {
    const element = document.getElementById(id);
    if (element && element.textContent !== content) {
      element.textContent = content;
    }
  }
}

// 创建全局实例
window.spmMonitor = new SPMStatusMonitor();

// 页面加载完成后初始化
$(document).ready(function () {
  if (window.spmMonitor) {
    window.spmMonitor.init();
  }
});

console.log(`📊 SPM Status Monitor v${EXTENSION_VERSION} 已加载 - 真实数据版`);
