// SPM状态监控 - 数据表格版 V8.3 (SPM 5.5系统前端扩展)
// 基于SPM 6.0状态显示插件重构项目立项报告 + UI.MD现代化升级 + 完整功能套件
// 依赖: SPM 5.5 MVU化系统
(() => {
  'use strict';

  // 兼容环境：若无 jQuery，则使用原生 DOMContentLoaded
  const onReady = fn => {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn, { once: true });
    } else {
      fn();
    }
  };
  console.log('🚀 [SPM Status Monitor] 数据表格版 V8.3 开始加载...');
  console.log('📋 [SPM Status Monitor] 等待SPM 5.5 MVU化系统就绪...');

  // 核心配置 - 集成版
  const CONFIG = {
    version: '8.3.0',
    name: 'SPM状态监控-数据表格版',
    dependsOn: 'SPM 5.5 MVU化系统', // 明确依赖关系
    debug: true,
    updateInterval: 30000,
    maxRetries: 5,
    cacheTimeout: 15000,
    themes: {
      cyberpunk: {
        name: '赛博朋克',
        secondary: 'linear-gradient(135deg, #00d4ff 0%, #00ff88 100%)',
        accent: '#ff6b6b',
        background: 'rgba(0, 0, 0, 0.95)',
        text: '#ffffff',
        card: 'rgba(102, 126, 234, 0.1)',
        border: 'rgba(0, 212, 255, 0.3)',
      },
      deepspace: {
        name: '深空蓝',
        primary: 'linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)',
        secondary: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        background: 'rgba(5, 5, 15, 0.98)',
        text: '#ffffff',
        card: 'rgba(30, 60, 114, 0.15)',
        border: 'rgba(243, 156, 18, 0.3)',
      },
      aurora: {
        name: '极光绿',
        primary: 'linear-gradient(135deg, #00ff88 0%, #00d4ff 100%)',
        secondary: 'linear-gradient(135deg, #9c27b0 0%, #673ab7 100%)',
        accent: '#ff6b6b',
        background: 'rgba(0, 0, 0, 0.96)',
        text: '#ffffff',
        card: 'rgba(0, 255, 136, 0.08)',
        border: 'rgba(0, 255, 136, 0.3)',
      },
    },
    layout: {
      panelWidth: 900,
      panelHeight: 650,
    },
  };

  // 简单 HTML 转义，避免直接 innerHTML 注入（最小化保护）
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // 0. SPM 5.5系统依赖检查模块 (SPM55DependencyChecker)
  class SPM55DependencyChecker {
    constructor() {
      this.maxWaitTime = 30000; // 最大等待30秒
      this.checkInterval = 1000; // 每秒检查一次
      this.waitStartTime = Date.now();
      this._lastWarnAt = new Map(); // 变量名 -> ts，用于节流告警
      this._lastAllVarsFailAt = 0; // 上次 _getAllVariables 失败时间戳
    }

    // 检查SPM 5.5系统是否就绪
    isSPM55Ready() {
      try {
        // 检查监督层脚本是否可用（主要检查项）
        const supervisorAvailable =
          window.TavernHelper &&
          window.TavernHelper._bind &&
          typeof window.TavernHelper._bind._getAllVariables === 'function';

        if (!supervisorAvailable) {
          if (CONFIG.debug)
            console.log('[SPM55DependencyChecker] 监督层API (TavernHelper._bind._getAllVariables) 不可用');
          return false;
        }

        // 关键：尝试实际调用一次，防止内部iframe未就绪引发异常
        try {
          const vars = window.TavernHelper._bind._getAllVariables();
          if (!vars || typeof vars !== 'object') return false;
        } catch (e) {
          // 记录一次失败时间，避免短时间内反复调用
          this._lastAllVarsFailAt = Date.now();
          if (CONFIG.debug) console.log('[SPM55DependencyChecker] _getAllVariables 暂不可用，等待下一次检查...');
          return false;
        }

        if (CONFIG.debug) console.log('[SPM55DependencyChecker] 监督层API可用');
        return true;
      } catch (error) {
        console.warn('[SPM55DependencyChecker] 检查SPM 5.5系统状态时出错:', error);
        return false;
      }
    }

    // 安全获取全部变量（失败返回 null，不抛错）
    getAllVariablesSafe() {
      try {
        if (
          !(
            window.TavernHelper &&
            window.TavernHelper._bind &&
            typeof window.TavernHelper._bind._getAllVariables === 'function'
          )
        )
          return null;
        const vars = window.TavernHelper._bind._getAllVariables();
        if (!vars || typeof vars !== 'object') return null;
        return vars;
      } catch (e) {
        this._lastAllVarsFailAt = Date.now();
        return null;
      }
    }

    // 获取SPM 5.5系统变量
    getSPM55Variable(variableName) {
      // 不强制调用 isSPM55Ready（避免重复试探），直接走安全路径
      const allVars = this.getAllVariablesSafe();
      if (!allVars) return undefined;
      try {
        // 简单的路径解析，例如 "persona_system.current_persona"
        return variableName
          .split('.')
          .reduce((obj, key) => (obj && obj[key] !== undefined ? obj[key] : undefined), allVars);
      } catch (error) {
        // 节流告警，3秒内同变量名只提示一次
        const now = Date.now();
        const last = this._lastWarnAt.get(variableName) || 0;
        if (now - last > 3000) {
          console.warn(`[SPM55DependencyChecker] 获取变量 ${variableName} 失败:`, error);
          this._lastWarnAt.set(variableName, now);
        }
        return undefined;
      }
    }

    // 等待SPM 5.5系统就绪
    async waitForSPM55System() {
      return new Promise((resolve, reject) => {
        const checkReady = () => {
          if (this.isSPM55Ready()) {
            console.log('✅ [SPM55DependencyChecker] SPM 5.5 MVU化系统已就绪');
            resolve(true);
            return;
          }

          const elapsedTime = Date.now() - this.waitStartTime;
          if (elapsedTime >= this.maxWaitTime) {
            console.error('❌ [SPM55DependencyChecker] 等待SPM 5.5系统超时');
            reject(new Error('SPM 5.5系统启动超时'));
            return;
          }

          if (CONFIG.debug)
            console.log(`⏳ [SPM55DependencyChecker] 等待SPM 5.5系统就绪... (${Math.round(elapsedTime / 1000)}s)`);
          setTimeout(checkReady, this.checkInterval);
        };

        checkReady();
      });
    }

    // 获取SPM 5.5系统信息
    getSPM55SystemInfo() {
      const vars = this.getAllVariablesSafe();
      if (!vars) return { status: '未知', version: '未知', dataEngine: 'unknown', lastUpdate: null };
      try {
        return {
          status: '运行中',
          version: vars?.spm_version || vars?.system_version || '6.0',
          dataEngine: vars?.spm_data_engine || 'supervisor',
          lastUpdate: vars?.spm_supervisor_last_update || vars?.last_update || new Date().toISOString(),
        };
      } catch (e) {
        console.warn('[SPM55DependencyChecker] 获取系统信息失败:', e);
        return { status: '未知', version: '未知', dataEngine: 'unknown', lastUpdate: null };
      }
    }

    // 监督层可用性安全检查
    isSupervisorDataSafe() {
      try {
        if (!this.isSPM55Ready()) return false;
        const vars = window.TavernHelper._bind?._getAllVariables?.();
        const hasCharacter = !!(vars?.current_character || vars?.character?.id || vars?.character_id);
        const inConversation = !!(vars?.interaction_history || vars?.messages);
        return hasCharacter || inConversation;
      } catch {
        return false;
      }
    }

    // ===== SPM 6.0 监督层（正式完整版）检测 =====
    hasSPM6Supervisor() {
      try {
        return !!(window.SPMSupervisor && typeof window.SPMSupervisor.getData === 'function');
      } catch {
        return false;
      }
    }

    async waitForSPM6Supervisor() {
      const start = Date.now();
      while (Date.now() - start < this.maxWaitTime) {
        if (this.hasSPM6Supervisor()) return true;
        await new Promise(r => setTimeout(r, this.checkInterval));
      }
      return false;
    }

    getSPM6Interface() {
      return this.hasSPM6Supervisor() ? window.SPMSupervisor : null;
    }
  }

  // 1. 配置管理模块 (ConfigManager)
  class ConfigManager {
    constructor() {
      this.config = this.getDefaultConfig();
      this.observers = [];
      this.loadConfig();
    }
    getDefaultConfig() {
      return {
        updateInterval: CONFIG.updateInterval || 30000,
        position: 'bottom-right',
        theme: 'cyberpunk',
        autoUpdate: true,
        notifications: true,
        cacheTimeout: CONFIG.cacheTimeout || 15000,
        pauseOnOpen: true,
        uiOpacity: 1,
        // 详情默认视图 raw|cn
        detailDefaultView: 'raw',
        // 强制白底模式
        solidPanel: false,
        // 启动按钮吸附
        launchSnap: true,
        // 启动按钮外观
        launchBtnSize: 'md', // sm|md|lg
        launchBtnShape: 'circle', // circle|rounded|square
        launchBtnLabel: 'SPM',
        // 吸附后半隐藏
        enableHalfHide: true,
        // 长按时长（毫秒）
        longPressMs: 500,
        // 面板记忆（几何）开关
        rememberPanelGeometry: true,
        // 新增：自动写入 8.1 数据表(MVU)
        autoRecordToMVU: true,
        // 优先使用该表格号；留空则自动检测
        mvuTableIndex: '',
        // 本地表最大保留行数
        maxMVURows: 500,
        // 复制到MVU时的去重策略：off|block|update
        mvuCopyDedupMode: 'update',
        // 新增：上下文桥接（将表格摘要注入上下文）
        enableContextBridge: true,
        contextBridgeWindow: 20,
        // 新增：表格记录模式（append | upsertByCharacter）
        recordMode: 'append',
        // 新增：侧边抽屉模式（右侧 Dock）
        enableDrawer: false,
        // 新增：直写交互历史到 MVU 变量（需要 TavernHelper.insertOrAssignVariables）
        enableDirectMVUSync: false,
        directMVUSyncWindow: 50,
        // 新增：持久化趋势样本（健康/响应/内存）
        persistTrends: false,
      };
    }
    loadConfig() {
      try {
        const saved = localStorage.getItem('spm-status-config');
        if (saved) this.config = { ...this.config, ...JSON.parse(saved) };
      } catch (e) {
        console.warn('[ConfigManager] 配置加载失败，使用默认配置:', e);
      }
    }
    saveConfig() {
      try {
        localStorage.setItem('spm-status-config', JSON.stringify(this.config));
        this.notifyObservers('configChanged', this.config);
      } catch (e) {
        console.error('[ConfigManager] 配置保存失败:', e);
      }
    }
    get(key) {
      return this.config[key];
    }
    set(key, value) {
      this.config[key] = value;
      this.saveConfig();
    }
    addObserver(cb) {
      this.observers.push(cb);
    }
    notifyObservers(event, data) {
      this.observers.forEach(fn => fn(event, data));
    }
  }

  // 3. 性能优化模块 (PerformanceManager)
  class PerformanceManager {
    constructor() {
      this.debounceTimers = new Map();
      this.throttleTimers = new Map();
      this.performanceMetrics = {
        renderTime: 0,
        dataFetchTime: 0,
        memoryUsage: 0,
      };
    }

    debounce(func, delay, key = 'default') {
      return (...args) => {
        if (this.debounceTimers.has(key)) {
          clearTimeout(this.debounceTimers.get(key));
        }
        const timer = setTimeout(() => func.apply(this, args), delay);
        this.debounceTimers.set(key, timer);
      };
    }

    throttle(func, delay, key = 'default') {
      return (...args) => {
        if (!this.throttleTimers.has(key)) {
          func.apply(this, args);
          this.throttleTimers.set(
            key,
            setTimeout(() => {
              this.throttleTimers.delete(key);
            }, delay),
          );
        }
      };
    }

    measurePerformance(name, fn) {
      const start = performance.now();
      const result = fn();
      const end = performance.now();
      this.performanceMetrics[name] = end - start;
      return result;
    }

    getPerformanceMetrics() {
      return { ...this.performanceMetrics };
    }

    clearTimers() {
      this.debounceTimers.forEach(timer => clearTimeout(timer));
      this.throttleTimers.forEach(timer => clearTimeout(timer));
      this.debounceTimers.clear();
      this.throttleTimers.clear();
    }
  }

  // 4. 虚拟滚动管理器 (VirtualScrollManager)
  class VirtualScrollManager {
    constructor(container, itemHeight = 50) {
      this.container = container;
      this.itemHeight = itemHeight;
      this.visibleItems = Math.ceil(container.clientHeight / itemHeight) + 2;
      this.scrollTop = 0;
      this.data = [];
      this.setupScrollListener();
    }

    setupScrollListener() {
      // 保存引用以便移除监听
      this._onScroll = this.throttle(() => {
        this.scrollTop = this.container.scrollTop;
        this.renderVisibleItems();
      }, 16);
      this.container.addEventListener('scroll', this._onScroll);
    }

    throttle(func, delay) {
      let timeoutId;
      let lastExecTime = 0;
      return function (...args) {
        const currentTime = Date.now();
        if (currentTime - lastExecTime > delay) {
          func.apply(this, args);
          lastExecTime = currentTime;
        } else {
          clearTimeout(timeoutId);
          timeoutId = setTimeout(() => {
            func.apply(this, args);
            lastExecTime = Date.now();
          }, delay - (currentTime - lastExecTime));
        }
      };
    }

    setData(data) {
      this.data = data;
      this.updateContainerHeight();
      this.renderVisibleItems();
    }

    updateContainerHeight() {
      this.container.style.height = `${this.data.length * this.itemHeight}px`;
    }

    renderVisibleItems() {
      const startIndex = Math.floor(this.scrollTop / this.itemHeight);
      const endIndex = Math.min(startIndex + this.visibleItems, this.data.length);

      // 清空现有内容
      this.container.innerHTML = '';

      // 渲染可见项目
      for (let i = startIndex; i < endIndex; i++) {
        const item = this.createItem(this.data[i], i);
        item.style.position = 'absolute';
        item.style.top = `${i * this.itemHeight}px`;
        this.container.appendChild(item);
      }
    }

    createItem(data, index) {
      const div = document.createElement('div');
      div.className = 'virtual-scroll-item';
      div.style.height = `${this.itemHeight}px`;
      const pre = document.createElement('pre');
      // 使用 textContent 保证内容被当作文本，避免 HTML 注入
      pre.textContent = JSON.stringify(data, null, 2);
      div.appendChild(pre);
      return div;
    }

    // 释放事件监听器
    destroy() {
      if (this._onScroll && this.container) {
        this.container.removeEventListener('scroll', this._onScroll);
        this._onScroll = null;
      }
    }
  }

  // 5. 高级缓存管理器 (AdvancedCacheManager)
  class AdvancedCacheManager {
    constructor() {
      this.cache = new Map();
      this.cacheTimestamps = new Map();
      this.cacheAccessCount = new Map();
      this.maxCacheSize = 100;
      this.defaultTTL = 30000; // 30秒
      this.cleanupInterval = 60000; // 1分钟清理一次
      this.cleanupTimer = null;
      this.setupCleanupTimer();
    }

    setWithTTL(key, value, ttl = this.defaultTTL) {
      const expiry = Date.now() + ttl;

      // 如果缓存已满，删除最少使用的项
      if (this.cache.size >= this.maxCacheSize) {
        this.evictLeastUsed();
      }

      this.cache.set(key, value);
      this.cacheTimestamps.set(key, expiry);
      this.cacheAccessCount.set(key, 1);
    }

    get(key) {
      const value = this.cache.get(key);
      if (value === undefined) return null;

      const expiry = this.cacheTimestamps.get(key);
      if (Date.now() > expiry) {
        this.delete(key);
        return null;
      }

      // 更新访问计数
      const count = this.cacheAccessCount.get(key) || 0;
      this.cacheAccessCount.set(key, count + 1);

      return value;
    }

    has(key) {
      return this.get(key) !== null;
    }

    delete(key) {
      this.cache.delete(key);
      this.cacheTimestamps.delete(key);
      this.cacheAccessCount.delete(key);
    }

    clear() {
      this.cache.clear();
      this.cacheTimestamps.clear();
      this.cacheAccessCount.clear();
    }

    evictLeastUsed() {
      let leastUsedKey = null;
      let minCount = Infinity;

      for (const [key, count] of this.cacheAccessCount) {
        if (count < minCount) {
          minCount = count;
          leastUsedKey = key;
        }
      }

      if (leastUsedKey) {
        this.delete(leastUsedKey);
      }
    }

    cleanupExpired() {
      const now = Date.now();
      const expiredKeys = [];

      for (const [key, expiry] of this.cacheTimestamps) {
        if (now > expiry) {
          expiredKeys.push(key);
        }
      }

      expiredKeys.forEach(key => this.delete(key));

      if (expiredKeys.length > 0) {
        console.log(`[AdvancedCache] 清理了 ${expiredKeys.length} 个过期缓存项`);
      }
    }

    setupCleanupTimer() {
      if (this.cleanupTimer) clearInterval(this.cleanupTimer);
      this.cleanupTimer = setInterval(() => {
        this.cleanupExpired();
      }, this.cleanupInterval);
    }

    // 释放资源
    destroy() {
      if (this.cleanupTimer) {
        clearInterval(this.cleanupTimer);
        this.cleanupTimer = null;
      }
      this.clear();
    }

    getStats() {
      return {
        size: this.cache.size,
        maxSize: this.maxCacheSize,
        hitRate: this.calculateHitRate(),
        memoryUsage: this.estimateMemoryUsage(),
      };
    }

    calculateHitRate() {
      const totalAccess = Array.from(this.cacheAccessCount.values()).reduce((sum, count) => sum + count, 0);
      const cacheHits = Array.from(this.cacheAccessCount.values()).reduce(
        (sum, count) => sum + Math.max(0, count - 1),
        0,
      );
      return totalAccess > 0 ? (cacheHits / totalAccess) * 100 : 0;
    }

    estimateMemoryUsage() {
      let totalSize = 0;
      for (const [key, value] of this.cache) {
        totalSize += JSON.stringify({ key, value }).length;
      }
      return totalSize;
    }
  }

  // 6. 数据管理模块 (DataManager) - 集成SPM 5.5系统
  class DataManager {
    constructor(configManager, dependencyChecker) {
      this.config = configManager;
      this.dependencyChecker = dependencyChecker;
      this.cache = new AdvancedCacheManager();
      this.dataSources = CONFIG.dataSources;
      this.currentSource = 'unknown';
      this.retryCount = 0;
      this.dataHistory = [];
      this.maxHistorySize = 20;
    }

    // 清空历史记录（含缓存同步清理）
    clearHistory() {
      try {
        this.dataHistory = [];
        // 清理表格本地存储
        try {
          localStorage.removeItem('spm_table_records');
        } catch {}
        // 清理数据缓存
        try {
          this.cache.delete('systemData');
        } catch {}
        console.log('[DataManager] 历史记录已清空');
        return true;
      } catch (e) {
        console.warn('[DataManager] 清空历史失败:', e);
        return false;
      }
    }

    async getSystemData() {
      const cached = this.cache.get('systemData');
      if (cached) {
        console.log('[DataManager] 使用缓存数据');
        // 同步上下文桥接（缓存阶段也可触发，保证上下文及时）
        try {
          await this.bridgeContextFromTablesAndHistory();
        } catch {}
        return cached;
      }

      // 优先：SPM 6.0 正式版监督层全局接口
      try {
        if (this.dependencyChecker.hasSPM6Supervisor() || (await this.dependencyChecker.waitForSPM6Supervisor())) {
          const spm6Data = await this.getSPM6SupervisorData();
          if (spm6Data && this.validateData(spm6Data)) {
            this.currentSource = 'spm6_supervisor';
            this.retryCount = 0;
            this.cache.setWithTTL('systemData', spm6Data, this.config.get('cacheTimeout'));
            this.addToHistory(spm6Data);
            // 新增：根据配置尝试写入 MVU 表格
            try {
              await this.writeUnifiedRecordToMVUTable(spm6Data);
            } catch {}
            // 新增：上下文桥接
            try {
              await this.bridgeContextFromTablesAndHistory();
            } catch {}
            console.log('[DataManager] 从SPM 6.0监督层获取数据成功');
            return spm6Data;
          }
        }
      } catch (error) {
        console.warn('[DataManager] SPM 6.0监督层数据获取失败:', error.message);
      }

      // 次优先：SPM 5.5系统监督层
      try {
        if (this.dependencyChecker.isSPM55Ready()) {
          const spm55Data = await this.getSPM55Data();
          if (spm55Data && this.validateData(spm55Data)) {
            this.currentSource = 'spm55_supervisor';
            this.retryCount = 0;
            this.cache.setWithTTL('systemData', spm55Data, this.config.get('cacheTimeout'));
            this.addToHistory(spm55Data);
            // 新增：根据配置尝试写入 MVU 表格
            try {
              await this.writeUnifiedRecordToMVUTable(spm55Data);
            } catch {}
            // 新增：上下文桥接
            try {
              await this.bridgeContextFromTablesAndHistory();
            } catch {}
            console.log('[DataManager] 从SPM 5.5监督层获取数据成功');
            return spm55Data;
          }
        }
      } catch (error) {
        console.warn('[DataManager] SPM 5.5监督层数据获取失败:', error.message);
      }

      // 降级到其他数据源
      for (const source of this.dataSources) {
        try {
          const data = await this.getDataFromSource(source);
          if (data && this.validateData(data)) {
            this.currentSource = source;
            this.retryCount = 0;
            this.cache.setWithTTL('systemData', data, this.config.get('cacheTimeout'));
            this.addToHistory(data);
            // 新增：根据配置尝试写入 MVU 表格
            try {
              await this.writeUnifiedRecordToMVUTable(data);
            } catch {}
            // 新增：上下文桥接
            try {
              await this.bridgeContextFromTablesAndHistory();
            } catch {}
            console.log(`[DataManager] 从 ${source} 获取数据成功`);
            return data;
          }
        } catch (error) {
          console.warn(`[DataManager] 数据源 ${source} 获取失败:`, error.message);
        }
      }

      this.retryCount++;
      return this.getFallbackData();
    }

    // 诊断辅助：按角色去重 MVU 表（保留最新）
    async dedupeMVUTableByCharacter() {
      try {
        // 推断表索引
        let tableIndex = this.config.get('mvuTableIndex');
        if (tableIndex === undefined || tableIndex === null || String(tableIndex).trim() === '') {
          try {
            const vars = window.TavernHelper?._bind?._getAllVariables?.() || {};
            tableIndex = vars?.spm_system?.current_table_index ?? '';
          } catch {
            tableIndex = '';
          }
        }
        tableIndex = String(tableIndex || '').trim();
        const idx = tableIndex === '' ? 12 : Number(tableIndex);
        const idxKey = isNaN(idx) ? '12' : String(idx);
        const key = `spm_system.table_data.${idxKey}`;
        let rows = [];
        try {
          rows = JSON.parse(localStorage.getItem(key) || '[]');
        } catch {}
        if (!Array.isArray(rows) || rows.length === 0) return { changed: false, kept: 0 };
        // 依据时间字段与角色字段，保留每角色最新
        const pick = (r, ...cands) => cands.map(k => r?.[k]).find(v => v !== undefined && v !== null && v !== '');
        // 构造包含时间戳的列表
        const norm = rows.map((r, i) => ({
          i,
          r,
          character: pick(r, 'character', 'char', '角色') || 'N/A',
          ts: pick(r, 'timestamp', 'time', '时间') || '',
        }));

        const toTs = v => (v ? Date.parse(v) || 0 : 0);
        norm.sort((a, b) => toTs(b.ts) - toTs(a.ts));
        const seen = new Set();
        const deduped = [];
        for (const item of norm) {
          if (seen.has(item.character)) continue;
          seen.add(item.character);
          deduped.push(item.r);
        }
        if (deduped.length === rows.length) return { changed: false, kept: rows.length };
        localStorage.setItem(key, JSON.stringify(deduped));
        try {
          localStorage.setItem(`spm_system.table_last_sync.${idxKey}`, new Date().toISOString());
        } catch {}
        return { changed: true, kept: deduped.length };
      } catch (e) {
        console.warn('[DataManager] dedupeMVUTableByCharacter 失败:', e);
        return { changed: false, kept: 0, error: String(e?.message || e) };
      }
    }

    // 诊断辅助：重建上下文摘要
    async rebuildContextSummary() {
      try {
        const ok = await this.bridgeContextFromTablesAndHistory();
        return { ok };
      } catch (e) {
        return { ok: false, error: String(e?.message || e) };
      }
    }

    // 诊断辅助：强制触发监督层的手动刷新（若存在）
    async forceSyncContextToSupervisor() {
      try {
        const evt = new CustomEvent('spm-supervisor-refresh');
        window.dispatchEvent(evt);
        return { ok: true };
      } catch (e) {
        return { ok: false, error: String(e?.message || e) };
      }
    }

    // 诊断/增强：把最近窗口记录直写到 MVU 变量（interaction_history/system_logs）
    async directSyncToMVU() {
      try {
        if (!this.config.get('enableDirectMVUSync')) return { ok: false, error: '未启用直写开关' };
        const win = Math.max(5, Number(this.config.get('directMVUSyncWindow') || 50));
        const history = this.getHistory().slice(0, win);
        // 历史转化：保留关键信息，方便 EJS/提示流消费
        const mapped = history.map(r => ({
          ts: r.timestamp,
          system: r.system,
          source: r.source,
          character: r.data?.interaction?.currentCharacter ?? null,
          persona: r.data?.persona?.currentPersona ?? null,
          technique: r.data?.technique?.currentTechnique ?? null,
          resonance:
            typeof r.data?.resonance === 'number'
              ? r.data.resonance
              : r.data?.resonance?.value ?? r.data?.resonance?.level ?? null,
          exp: r.data?.evolution?.experienceTracking?.total_exp ?? null,
        }));
        // 系统日志样例（将错误/关键事件收集到另一数组；这里直接复用 history 以演示）
        const systemLogs = history.map(r => ({
          ts: r.timestamp,
          level: 'info',
          message: r.system || r.source || 'event',
        }));

        // 需要 TavernHelper API
        const api = window.TavernHelper?.insertOrAssignVariables;
        if (!api) return { ok: false, error: 'TavernHelper.insertOrAssignVariables 不可用' };
        const payload = {
          interaction_history: mapped,
          system_logs: systemLogs,
          spm_system: { interaction_history: mapped, system_logs: systemLogs },
        };
        await window.TavernHelper.insertOrAssignVariables(payload, { type: 'chat' });
        return { ok: true, count: mapped.length };
      } catch (e) {
        return { ok: false, error: String(e?.message || e) };
      }
    }

    // 诊断辅助：注入模拟数据，便于无实际数据时预览 UI
    async injectMockData(count = 1) {
      try {
        const now = Date.now();
        const personaList = ['探索者', '守护者', '协调者', '思考者'];
        const techList = ['链式推理', '记忆强化', '情境聚焦', '信息压缩'];
        const chars = ['Alice', 'Bob', 'Carol', 'Dave'];
        let injected = 0;
        for (let i = 0; i < Math.max(1, Number(count)); i++) {
          const ts = new Date(now - i * 60000).toISOString();
          const persona = personaList[i % personaList.length];
          const tech = techList[i % techList.length];
          const character = chars[i % chars.length];
          const resonance = Math.round(40 + Math.random() * 60);
          const exp = 1000 + i * 50;
          const mock = {
            system: 'SPM Mock',
            status: '运行中',
            version: '6.0',
            source: 'mock',
            timestamp: ts,
            data: {
              interaction: { currentCharacter: character },
              persona: { currentPersona: persona },
              technique: { currentTechnique: tech },
              resonance,
              evolution: { experienceTracking: { total_exp: exp } },
            },
            metrics: {},
          };
          this.addToHistory(mock);
          try {
            await this.writeUnifiedRecordToMVUTable(mock);
          } catch {}
          injected++;
        }
        try {
          await this.bridgeContextFromTablesAndHistory();
        } catch {}
        return { ok: true, injected };
      } catch (e) {
        return { ok: false, error: String(e?.message || e) };
      }
    }

    // 将表格数据与历史记录汇总为“可被监督层/提示层消费的上下文摘要”，写入 localStorage
    async bridgeContextFromTablesAndHistory() {
      try {
        if (!this.config?.get('enableContextBridge')) return false;
        // 收集 MVU 表格与历史统一记录
        const mvu = this.getMVUTableDataLocal();
        const mvuRecords = (mvu.rows || []).map((row, i) => this.mapMVURowToRecord(row, i, mvu.tableIndex));
        const history = this.getHistory();
        const combined = [...mvuRecords, ...history];
        if (combined.length === 0) return false;

        // 取最近 N 条，用于上下文
        const N = Math.max(5, Number(this.config.get('contextBridgeWindow') || 20));
        const recent = combined.slice(0, N);

        // 生成摘要：
        const summary = {
          schemaVersion: '1.1',
          lastN: recent.map(r => ({
            ts: r.timestamp,
            character: r.data?.interaction?.currentCharacter ?? null,
            persona: r.data?.persona?.currentPersona ?? null,
            technique: r.data?.technique?.currentTechnique ?? null,
            resonance:
              typeof r.data?.resonance === 'number'
                ? r.data?.resonance
                : r.data?.resonance?.level ?? r.data?.resonance?.value ?? null,
            exp: r.data?.evolution?.experienceTracking?.total_exp ?? null,
            source: r.source || null,
          })),
          counters: this.buildContextCounters(recent),
          // 分角色最近一条
          latestByCharacter: (() => {
            const map = Object.create(null);
            recent.forEach(item => {
              const c = item.data?.interaction?.currentCharacter ?? null;
              if (!c) return;
              if (!map[c])
                map[c] = {
                  ts: item.timestamp,
                  persona: item.data?.persona?.currentPersona ?? null,
                  technique: item.data?.technique?.currentTechnique ?? null,
                  resonance:
                    typeof item.data?.resonance === 'number'
                      ? item.data?.resonance
                      : item.data?.resonance?.level ?? item.data?.resonance?.value ?? null,
                  exp: item.data?.evolution?.experienceTracking?.total_exp ?? null,
                  source: item.source || null,
                };
            });
            return map;
          })(),
          meta: {
            windowSize: N,
            recordMode: String(this.config?.get('recordMode') || 'append'),
            scanned: combined.length,
            sourceHint: this.currentSource || 'unknown',
          },
          updatedAt: new Date().toISOString(),
        };

        // 写入 localStorage，提供统一键给监督层/EJS/提示词
        localStorage.setItem('spm_context.summary', JSON.stringify(summary));
        // 可选：最近一次核心状态（角色/人格/技巧）
        const head = summary.lastN[0] || {};
        localStorage.setItem('spm_context.latest_character', JSON.stringify(head.character ?? null));
        localStorage.setItem('spm_context.latest_persona', JSON.stringify(head.persona ?? null));
        localStorage.setItem('spm_context.latest_technique', JSON.stringify(head.technique ?? null));
        // 若启用直写MVU变量，则在桥接完成后同步一份最近窗口到 MVU 变量
        try {
          if (this.config.get('enableDirectMVUSync')) {
            await this.directSyncToMVU();
          }
        } catch {}
        return true;
      } catch (e) {
        console.warn('[DataManager] 上下文桥接失败:', e);
        return false;
      }
    }

    // 根据最近记录统计出现频次/均值等，便于提示层引用
    buildContextCounters(records) {
      try {
        const personaCount = Object.create(null);
        const techniqueCount = Object.create(null);
        let resSum = 0,
          resCnt = 0;
        records.forEach(r => {
          const p = r.data?.persona?.currentPersona;
          if (p) personaCount[p] = (personaCount[p] || 0) + 1;
          const t = r.data?.technique?.currentTechnique;
          if (t) techniqueCount[t] = (techniqueCount[t] || 0) + 1;
          const res =
            typeof r.data?.resonance === 'number'
              ? r.data?.resonance
              : r.data?.resonance?.level ?? r.data?.resonance?.value ?? null;
          const n = Number(res);
          if (!isNaN(n)) {
            resSum += n;
            resCnt += 1;
          }
        });
        const avgRes = resCnt > 0 ? Math.round((resSum / resCnt) * 100) / 100 : null;
        return { personaCount, techniqueCount, avgResonance: avgRes };
      } catch {
        return { personaCount: {}, techniqueCount: {}, avgResonance: null };
      }
    }

    // 将统一数据结构映射为 8.1 表格行，并写入 localStorage 的 spm_system.table_data.<index>
    async writeUnifiedRecordToMVUTable(unified) {
      try {
        // 配置开关
        if (!this.config?.get('autoRecordToMVU')) return false;
        // 仅在有角色/对话环境时写入，避免噪声
        if (!this.dependencyChecker?.isSupervisorDataSafe?.()) return false;

        // 选择表格号：优先配置值，否则尝试通过 MVU 集成脚本的策略
        let tableIndex = this.config.get('mvuTableIndex');
        if (tableIndex === undefined || tableIndex === null || String(tableIndex).trim() === '') {
          // 自动推测：读取 spm_system.current_table_index
          try {
            const vars = window.TavernHelper?._bind?._getAllVariables?.() || {};
            tableIndex = vars?.spm_system?.current_table_index ?? '';
          } catch {
            tableIndex = '';
          }
        }
        tableIndex = String(tableIndex || '').trim();
        // 缺省：与 8.1 约定默认使用 12 号表
        const idx = tableIndex === '' ? 12 : Number(tableIndex);
        const idxKey = isNaN(idx) ? '12' : String(idx);

        // 统一数据 -> 表格行映射
        const row = this.mapUnifiedToMVURow(unified);
        if (!row) return false;

        // 读取现有表数据
        const key = `spm_system.table_data.${idxKey}`;
        let rows = [];
        try {
          rows = JSON.parse(localStorage.getItem(key) || '[]');
        } catch {
          rows = [];
        }
        if (!Array.isArray(rows)) rows = [];

        // 追加新行并截断到最大保留行数
        const mode = String(this.config.get('recordMode') || 'append');
        if (mode === 'upsertByCharacter') {
          const character = row.character || row.char || row.角色 || 'N/A';
          // 删除已有相同角色的旧行
          rows = rows.filter(r => (r.character || r.char || r.角色 || 'N/A') !== character);
          rows.push(row);
        } else {
          rows.push(row);
        }
        const maxRows = Number(this.config.get('maxMVURows') || 500);
        if (rows.length > maxRows) rows = rows.slice(rows.length - maxRows);

        // 写回
        localStorage.setItem(key, JSON.stringify(rows));
        // 更新时间标记与基础配置（便于 8.1 脚本统计）
        try {
          localStorage.setItem(`spm_system.table_last_sync.${idxKey}`, new Date().toISOString());
        } catch {}
        return true;
      } catch (e) {
        console.warn('[DataManager] 写入 MVU 表格失败:', e);
        return false;
      }
    }

    // 统一数据结构 -> 8.1 表格记录字段的轻量映射
    mapUnifiedToMVURow(unified) {
      try {
        const d = unified?.data || {};
        const persona = d.persona?.currentPersona ?? d.persona?.dominantPersona ?? 'N/A';
        const character = d.interaction?.currentCharacter ?? d.rawVariables?.current_character ?? 'N/A';
        const technique = d.technique?.currentTechnique ?? d.resonance?.technique ?? 'N/A';
        // 共鸣强度，尽量从 spm6 的 resonance_strength 结构读取，否则尝试 5.5 变量或 0
        let resonance = null;
        const rs = d.resonance;
        if (typeof rs === 'number') resonance = rs;
        else if (rs && typeof rs === 'object') resonance = rs.level ?? rs.value ?? rs.strength ?? null;
        // 经验数
        const experience =
          Number(d.evolution?.experienceTracking?.total_exp ?? d.evolution?.experienceEvaluation?.total ?? 0) || 0;
        const timestamp = unified.timestamp || new Date().toISOString();
        return {
          timestamp,
          character,
          persona,
          technique,
          resonance,
          experience,
          source: unified.source || unified.system || 'unknown',
        };
      } catch (e) {
        console.warn('[DataManager] mapUnifiedToMVURow 失败:', e);
        return null;
      }
    }

    // ===== MVU 表格行：基础读写工具 =====
    _parseMVURecordId(recordId) {
      try {
        if (!recordId || typeof recordId !== 'string' || !recordId.startsWith('mvu_')) return null;
        const parts = recordId.split('_');
        // 形如 mvu_<index>_<rowIndex>
        const idxKey = String(parts[1] ?? '').trim();
        const rowIndex = Number(parts[2] ?? NaN);
        if (!idxKey || Number.isNaN(rowIndex)) return null;
        return { idxKey, rowIndex };
      } catch {
        return null;
      }
    }

    _getMVURowsByIndex(idxKey) {
      try {
        const key = `spm_system.table_data.${idxKey}`;
        const raw = localStorage.getItem(key);
        const rows = raw ? JSON.parse(raw) : [];
        return Array.isArray(rows) ? rows : [];
      } catch {
        return [];
      }
    }

    _setMVURowsByIndex(idxKey, rows) {
      try {
        const key = `spm_system.table_data.${idxKey}`;
        localStorage.setItem(key, JSON.stringify(rows || []));
        try {
          localStorage.setItem(`spm_system.table_last_sync.${idxKey}`, new Date().toISOString());
        } catch {}
        return true;
      } catch (e) {
        console.warn('[DataManager] 写入 MVU 行失败:', e);
        return false;
      }
    }

    async updateMVURowByRecordId(recordId, updates = {}) {
      const parsed = this._parseMVURecordId(recordId);
      if (!parsed) throw new Error('该记录不是 MVU 表行，无法编辑');
      const { idxKey, rowIndex } = parsed;
      const rows = this._getMVURowsByIndex(idxKey);
      if (!rows[rowIndex]) throw new Error('目标行不存在');
      // 仅更新我们支持的字段，避免破坏其他字段
      const patch = {};
      const setIf = (k, v) => {
        if (v !== undefined) patch[k] = v;
      };
      setIf('timestamp', updates.timestamp);
      setIf('character', updates.character);
      setIf('persona', updates.persona);
      setIf('technique', updates.technique);
      setIf('resonance', updates.resonance);
      setIf('experience', updates.experience);
      // 中文同义字段若存在则一并覆盖，尽量保持一致
      if ('character' in patch && '角色' in rows[rowIndex]) rows[rowIndex]['角色'] = patch.character;
      if ('persona' in patch && '人格' in rows[rowIndex]) rows[rowIndex]['人格'] = patch.persona;
      if ('technique' in patch && '技巧' in rows[rowIndex]) rows[rowIndex]['技巧'] = patch.technique;
      if ('resonance' in patch && '共鸣' in rows[rowIndex]) rows[rowIndex]['共鸣'] = patch.resonance;
      if ('experience' in patch && '经验' in rows[rowIndex]) rows[rowIndex]['经验'] = patch.experience;
      rows[rowIndex] = { ...rows[rowIndex], ...patch };
      this._setMVURowsByIndex(idxKey, rows);
      return true;
    }

    async deleteMVURowByRecordId(recordId) {
      const parsed = this._parseMVURecordId(recordId);
      if (!parsed) throw new Error('该记录不是 MVU 表行，无法删除');
      const { idxKey, rowIndex } = parsed;
      const rows = this._getMVURowsByIndex(idxKey);
      if (!rows[rowIndex]) throw new Error('目标行不存在');
      rows.splice(rowIndex, 1);
      this._setMVURowsByIndex(idxKey, rows);
      return true;
    }

    async addMVURow(row, idxKeyOpt) {
      // 选择表索引：优先参数 > 配置 > 当前检测
      let idxKey = String(idxKeyOpt || '').trim();
      if (!idxKey) {
        let tableIndex = this.config.get('mvuTableIndex');
        if (!tableIndex) {
          try {
            const mvu = this.getMVUTableDataLocal();
            tableIndex = mvu.tableIndex ?? '';
          } catch {}
        }
        const idx = tableIndex === '' ? 12 : Number(tableIndex);
        idxKey = String(Number.isNaN(idx) ? 12 : idx);
      }
      const rows = this._getMVURowsByIndex(idxKey);
      // 记录模式
      const mode = this.config.get('recordMode') || 'append';
      const maxRows = Number(this.config.get('maxMVURows') || 500);
      const dedupMode = this.config.get('mvuCopyDedupMode') || 'update';
      if (mode === 'upsertByCharacter') {
        const ch = row.character ?? row['角色'];
        if (ch) {
          const i = rows.findIndex(r => (r.character ?? r['角色']) === ch);
          if (i >= 0) rows.splice(i, 1);
        }
      }
      // 去重策略（复制/新增时生效）：基于 timestamp+character
      const ts = row.timestamp;
      const ch = row.character ?? row['角色'];
      if (ts && ch && dedupMode !== 'off') {
        const idx = rows.findIndex(r => r.timestamp === ts && (r.character ?? r['角色']) === ch);
        if (idx >= 0) {
          if (dedupMode === 'block') {
            // 阻止新增
            return false;
          } else {
            // update：更新原行
            rows[idx] = { ...rows[idx], ...row };
            this._setMVURowsByIndex(idxKey, rows);
            return true;
          }
        }
      }
      // 追加到头部
      rows.unshift({ ...row });
      // 截断
      if (rows.length > maxRows) rows.length = maxRows;
      this._setMVURowsByIndex(idxKey, rows);
      return true;
    }

    async getDataFromSource(source) {
      switch (source) {
        case 'supervisor':
          return await this.getSupervisorData();
        case 'mvu':
          return await this.getMVUData();
        case 'fallback':
          return this.getFallbackData();
        default:
          throw new Error(`未知数据源: ${source}`);
      }
    }

    // 新增：通过SPM 5.5系统监督层获取数据
    async getSPM55Data() {
      if (!this.dependencyChecker.isSPM55Ready()) {
        throw new Error('SPM 5.5系统未就绪');
      }

      // 关键防护：未选择角色/未进入会话时不调用监督层API，避免内部读取 id 报错
      if (!this.dependencyChecker.isSupervisorDataSafe()) {
        throw new Error('监督层数据不可用：未选择角色或未进入对话');
      }

      try {
        // 通过SPM 5.5系统的监督层获取数据
        const variables = window.TavernHelper._bind._getAllVariables();
        if (variables && typeof variables === 'object') {
          return this.processSPM55Data(variables);
        } else {
          throw new Error('SPM 5.5监督层返回数据格式错误');
        }
      } catch (error) {
        console.warn('[DataManager] SPM 5.5监督层数据获取失败:', error.message);
        throw new Error(`SPM 5.5监督层数据获取失败: ${error.message}`);
      }
    }

    // 新增：通过SPM 6.0 正式版监督层全局接口获取数据
    async getSPM6SupervisorData() {
      const sup = this.dependencyChecker.getSPM6Interface();
      if (!sup) throw new Error('SPM 6.0 监督层未就绪');
      try {
        const info =
          typeof sup.getInfo === 'function' ? sup.getInfo() : { version: '6.0', lastUpdate: new Date().toISOString() };
        const data = sup.getData();
        return this.processSPM6Data(info, data);
      } catch (e) {
        console.warn('[DataManager] 读取 SPM 6.0 监督层失败:', e);
        throw e;
      }
    }

    // 处理 SPM 6.0 数据为统一结构
    processSPM6Data(info, data) {
      return {
        system: 'SPM 6.0 Supervisor',
        status: '运行中',
        version: info?.version || '6.0',
        source: 'spm6_supervisor',
        timestamp: info?.lastUpdate || new Date().toISOString(),
        metrics: {
          totalVariables: 0,
          spmVariables: 0,
        },
        data: {
          supervisorInfo: info || {},
          persona: {
            currentPersona: data?.persona_mixing?.dominant_persona || null,
            personaMixing: data?.persona_mixing?.mixing_weights || null,
          },
          resonance: data?.resonance_strength || null,
          technique: {
            currentTechnique: data?.resonance_strength?.technique || null,
            correlation: data?.technique_correlation || null,
          },
          evolution: {
            evolutionState: data?.evolution_state || null,
            experienceEvaluation: data?.experience_evaluation || null,
          },
          situation: data?.situation_modifier || null,
          rawSupervisor: data || {},
        },
      };
    }

    // 处理SPM 5.5系统数据
    processSPM55Data(variables) {
      const spm55Info = this.dependencyChecker.getSPM55SystemInfo();

      return {
        system: 'SPM 5.5 MVU',
        status: spm55Info.status || '未知',
        version: spm55Info.version || '未知',
        source: 'spm55_supervisor',
        timestamp: new Date().toISOString(),
        systemInfo: spm55Info,
        data: {
          // 基础系统信息
          system: {
            status: spm55Info.status,
            version: spm55Info.version,
            dataEngine: spm55Info.dataEngine,
            lastUpdate: spm55Info.lastUpdate,
          },
          // 人格系统数据
          persona: this.extractPersonaData(variables),
          // 技巧系统数据
          technique: this.extractTechniqueData(variables),
          // 演化系统数据
          evolution: this.extractEvolutionData(variables),
          // 交互历史数据
          interaction: this.extractInteractionData(variables),
          // 原始变量数据
          rawVariables: variables,
        },
      };
    }

    // 提取人格系统数据
    extractPersonaData(variables) {
      return {
        currentPersona: this.dependencyChecker.getSPM55Variable('persona_system.current_persona'),
        availablePersonas: this.dependencyChecker.getSPM55Variable('persona_system.available_personas'),
        personaWeights: this.dependencyChecker.getSPM55Variable('persona_system.persona_weights'),
        personaMixing: this.dependencyChecker.getSPM55Variable('persona_system.persona_mixing'),
      };
    }

    // 提取技巧系统数据
    extractTechniqueData(variables) {
      return {
        currentTechnique: this.dependencyChecker.getSPM55Variable('technique_system.current_technique'),
        techniquePaths: this.dependencyChecker.getSPM55Variable('technique_system.technique_paths'),
        techniqueProgress: this.dependencyChecker.getSPM55Variable('technique_system.technique_progress'),
      };
    }

    // 提取演化系统数据
    extractEvolutionData(variables) {
      return {
        currentStage: this.dependencyChecker.getSPM55Variable('evolution_system.current_stage'),
        experienceTracking: this.dependencyChecker.getSPM55Variable('evolution_system.experience_tracking'),
        evolutionProgress: this.dependencyChecker.getSPM55Variable('evolution_system.evolution_progress'),
      };
    }

    // 提取交互历史数据
    extractInteractionData(variables) {
      return {
        interactionHistory: this.dependencyChecker.getSPM55Variable('interaction_history'),
        totalInteractions: this.dependencyChecker.getSPM55Variable('interaction_history.total_interactions'),
        currentCharacter: this.dependencyChecker.getSPM55Variable('current_character'),
        currentUser: this.dependencyChecker.getSPM55Variable('current_user'),
      };
    }

    async getSupervisorData() {
      // 增强API检测
      if (
        window.TavernHelper &&
        window.TavernHelper._bind &&
        typeof window.TavernHelper._bind._getAllVariables === 'function'
      ) {
        try {
          // 关键防护：未选择角色/未进入会话时不调用监督层API
          if (!this.dependencyChecker.isSupervisorDataSafe()) {
            throw new Error('监督层数据不可用：未选择角色或未进入对话');
          }
          const variables = window.TavernHelper._bind._getAllVariables();
          if (variables && typeof variables === 'object') {
            return this.processSupervisorData(variables);
          } else {
            throw new Error('监督层API返回数据格式错误');
          }
        } catch (error) {
          console.warn('[DataManager] 监督层API调用失败:', error.message);
          throw new Error(`监督层API调用失败: ${error.message}`);
        }
      }
      throw new Error('监督层API (_bind._getAllVariables) 不可用');
    }

    async getMVUData() {
      const localStorageData = this.getSPMFromStorage(localStorage);
      if (localStorageData) return this.processMVUData(localStorageData, 'localStorage');

      const sessionStorageData = this.getSPMFromStorage(sessionStorage);
      if (sessionStorageData) return this.processMVUData(sessionStorageData, 'sessionStorage');

      throw new Error('MVU数据不可用');
    }

    getSPMFromStorage(storage) {
      try {
        const keys = Object.keys(storage);
        const spmKeys = keys.filter(key =>
          ['spm', 'persona', 'mvu', 'realtime', 'plugin'].some(k => key.toLowerCase().includes(k)),
        );

        if (spmKeys.length > 0) {
          const data = {};
          spmKeys.forEach(key => {
            try {
              data[key] = JSON.parse(storage.getItem(key));
            } catch {
              data[key] = storage.getItem(key);
            }
          });
          return data;
        }
      } catch (error) {
        console.error(`[DataManager] 从 ${storage} 获取数据失败:`, error);
      }
      return null;
    }

    processSupervisorData(variables) {
      const spmData = {
        system: 'SPM监督层',
        status: '运行中',
        version: '6.0',
        data: {},
        timestamp: new Date().toLocaleString(),
        source: 'supervisor',
        metrics: {
          totalVariables: Object.keys(variables).length,
          spmVariables: 0,
        },
      };

      for (const [key, value] of Object.entries(variables)) {
        if (
          ['spm', 'personality', 'matrix', 'resonance', 'evolution', 'supervisor', 'mvu'].some(k =>
            key.toLowerCase().includes(k),
          )
        ) {
          spmData.data[key] = value;
          spmData.metrics.spmVariables++;
        }
      }
      return spmData;
    }

    processMVUData(mvuData, source) {
      return {
        system: 'SPM系统 (MVU)',
        status: '运行中',
        version: '6.0',
        data: mvuData,
        timestamp: new Date().toLocaleString(),
        source: source,
        metrics: {
          totalVariables: Object.keys(mvuData).length,
          spmVariables: Object.keys(mvuData).length,
        },
      };
    }

    getFallbackData() {
      return {
        system: 'SPM系统',
        status: '降级模式',
        version: '6.0',
        data: { 'spm.error': `数据获取失败，重试次数: ${this.retryCount}` },
        timestamp: new Date().toLocaleString(),
        source: 'fallback',
      };
    }

    validateData(data) {
      return data && data.system && data.status && data.data;
    }

    addToHistory(data) {
      this.dataHistory.unshift({ ...data, id: Date.now() });
      if (this.dataHistory.length > this.maxHistorySize) {
        this.dataHistory.pop();
      }
    }

    getHistory() {
      return this.dataHistory;
    }

    // 导入历史记录：替换当前历史（带最小校验）
    setHistory(historyArray = []) {
      try {
        if (!Array.isArray(historyArray)) throw new Error('导入格式需为数组');
        const sanitized = historyArray
          .filter(x => x && typeof x === 'object')
          .map(x => ({
            id: x.id || Date.now(),
            timestamp: x.timestamp || new Date().toISOString(),
            system: x.system || 'SPM',
            status: x.status || '未知',
            version: x.version || '6.0',
            source: x.source || 'import',
            data: x.data || {},
            metrics: x.metrics || {},
          }));
        this.dataHistory = sanitized.slice(0, this.maxHistorySize);
        return true;
      } catch (e) {
        console.warn('[DataManager] setHistory 导入失败:', e);
        return false;
      }
    }

    // ===== MVU 表格集成系统：从 MVU/存储中获取表格数据 =====
    getMVUTableDataLocal() {
      try {
        // 优先从 localStorage 扫描 spm_system.table_data.*
        const keys = Object.keys(localStorage || {});
        const tableKeys = keys.filter(k => /^spm_system\.table_data\./.test(k));
        let best = null;
        for (const k of tableKeys) {
          try {
            const v = JSON.parse(localStorage.getItem(k));
            if (Array.isArray(v) && v.length > 0) {
              const idx = Number(k.split('.').pop());
              best = { tableIndex: isNaN(idx) ? null : idx, rows: v };
              break; // 取第一个有数据的
            }
          } catch {}
        }
        // 备选：尝试从变量快照读取（若环境提供）
        if (!best) {
          try {
            const vars = window.getVariables
              ? window.getVariables()
              : window.TavernHelper?._bind?._getAllVariables?.() || {};
            const sys = vars?.spm_system?.table_data;
            if (sys && typeof sys === 'object') {
              const entries = Object.entries(sys).filter(([k, v]) => Array.isArray(v) && v.length > 0);
              if (entries.length > 0) {
                const [k, v] = entries[0];
                best = { tableIndex: Number(k) || null, rows: v };
              }
            }
          } catch {}
        }
        return best || { tableIndex: null, rows: [] };
      } catch (e) {
        console.warn('[DataManager] 读取 MVU 表格数据失败:', e);
        return { tableIndex: null, rows: [] };
      }
    }

    // 将 MVU 表格行映射为统一的记录结构，便于表格复用现有渲染逻辑
    mapMVURowToRecord(row, i, tableIndex) {
      const pick = (...cands) => cands.find(x => x !== undefined && x !== null && x !== '') ?? 'N/A';
      const ts = pick(row.timestamp, row.time, row.时间, row['timestamp']);
      const persona = pick(row.persona, row.人格, row.persona_type, row['persona']);
      const character = pick(row.character, row.char, row.角色, row['character']);
      const technique = pick(row.technique, row.技巧, row['technique']);
      const exp = pick(row.experience, row.exp, row.经验, row['exp']);
      // 新增：共鸣字段兼容
      const resonance = pick(row.resonance, row.res, row['共鸣']);
      return {
        id: `mvu_${tableIndex ?? 'X'}_${i}`,
        system: 'SPM 5.5 MVU Table',
        status: '运行中',
        version: '5.5',
        source: 'mvu_table',
        timestamp: ts || new Date().toISOString(),
        data: {
          interaction: { currentCharacter: character },
          persona: { currentPersona: persona },
          evolution: { experienceTracking: { total_exp: Number(exp) || 0 } },
          technique: { currentTechnique: technique },
          resonance: typeof resonance === 'number' ? resonance : Number(resonance) || resonance || null,
        },
        metrics: {},
      };
    }
  }

  // 6. 响应式管理器 (ResponsiveManager)
  class ResponsiveManager {
    constructor() {
      this.isMobile = window.innerWidth < 768;
      this.isTablet = window.innerWidth >= 768 && window.innerWidth < 1024;
      this.isDesktop = window.innerWidth >= 1024;
      this._onResize = this.debounce(() => this.updateLayout(), 250);
      window.addEventListener('resize', this._onResize);
      this.updateLayout();
    }

    debounce(func, delay) {
      let timeoutId;
      return (...args) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => func.apply(this, args), delay);
      };
    }

    updateLayout() {
      const wasMobile = this.isMobile;
      const wasTablet = this.isTablet;
      const wasDesktop = this.isDesktop;

      this.isMobile = window.innerWidth < 768;
      this.isTablet = window.innerWidth >= 768 && window.innerWidth < 1024;
      this.isDesktop = window.innerWidth >= 1024;

      if (wasMobile !== this.isMobile || wasTablet !== this.isTablet || wasDesktop !== this.isDesktop) {
        this.adaptLayout();
      }
    }

    adaptLayout() {
      if (this.isMobile) this.adaptForMobile();
      else if (this.isTablet) this.adaptForTablet();
      else this.adaptForDesktop();
    }

    adaptForMobile() {
      const panel = document.getElementById('spm-status-panel');
      if (panel) {
        if (!panel.classList.contains('spm-floating')) {
          panel.style.width = '95vw';
          panel.style.height = '90vh';
          panel.style.maxWidth = 'none';
          panel.style.maxHeight = 'none';
          panel.style.top = '50%';
          panel.style.left = '50%';
          panel.style.transform = 'translate(-50%, -50%)';
        }
      }
      const buttons = document.getElementById('spm-control-buttons');
      if (buttons) {
        buttons.style.flexDirection = 'column';
        buttons.style.gap = '5px';
      }
      const launchBtn = document.getElementById('spm-launch-button');
      if (launchBtn) {
        if (!launchBtn.className.match(/\bspm-btn-(sm|md|lg)\b/)) {
          launchBtn.style.width = '60px';
          launchBtn.style.height = '60px';
          launchBtn.style.fontSize = '20px';
        }
      }
    }

    adaptForTablet() {
      const panel = document.getElementById('spm-status-panel');
      if (panel) {
        if (!panel.classList.contains('spm-floating')) {
          panel.style.width = '85vw';
          panel.style.height = '80vh';
          panel.style.top = '50%';
          panel.style.left = '50%';
          panel.style.transform = 'translate(-50%, -50%)';
        }
      }
      const launchBtn = document.getElementById('spm-launch-button');
      if (launchBtn) {
        if (!launchBtn.className.match(/\bspm-btn-(sm|md|lg)\b/)) {
          launchBtn.style.width = '65px';
          launchBtn.style.height = '65px';
          launchBtn.style.fontSize = '23px';
        }
      }
    }

    adaptForDesktop() {
      const panel = document.getElementById('spm-status-panel');
      if (panel) {
        if (!panel.classList.contains('spm-floating')) {
          panel.style.width = `${CONFIG.layout.panelWidth}px`;
          panel.style.height = `${CONFIG.layout.panelHeight}px`;
          panel.style.maxWidth = '90vw';
          panel.style.maxHeight = '85vh';
          panel.style.top = '50%';
          panel.style.left = '50%';
          panel.style.transform = 'translate(-50%, -50%)';
        }
      }
      const buttons = document.getElementById('spm-control-buttons');
      if (buttons) {
        buttons.style.flexDirection = 'row';
        buttons.style.gap = '10px';
      }
      const launchBtn = document.getElementById('spm-launch-button');
      if (launchBtn) {
        if (!launchBtn.className.match(/\bspm-btn-(sm|md|lg)\b/)) {
          launchBtn.style.width = '70px';
          launchBtn.style.height = '70px';
          launchBtn.style.fontSize = '26px';
        }
      }
    }

    getDeviceType() {
      if (this.isMobile) return 'mobile';
      if (this.isTablet) return 'tablet';
      return 'desktop';
    }

    destroy() {
      if (this._onResize) {
        window.removeEventListener('resize', this._onResize);
        this._onResize = null;
      }
    }
  }

  // 7. 数据可视化模块 (DataVisualizer)
  class DataVisualizer {
    constructor() {
      this.charts = new Map();
      this.metricsHistory = [];
      this.maxHistorySize = 50;
    }

    createMetricsChart(containerId, data) {
      const container = document.getElementById(containerId);
      if (!container) return;

      const chartData = this.processMetricsData(data);
      const chartHtml = this.generateChartHTML(chartData);
      container.innerHTML = chartHtml;
    }

    processMetricsData(data) {
      const metrics = {
        totalVariables: data.metrics?.totalVariables || 0,
        spmVariables: data.metrics?.spmVariables || 0,
        timestamp: new Date().toLocaleTimeString(),
      };

      this.metricsHistory.push(metrics);
      if (this.metricsHistory.length > this.maxHistorySize) {
        this.metricsHistory.shift();
      }

      return {
        current: metrics,
        history: this.metricsHistory,
      };
    }

    generateChartHTML(data) {
      const { current, history } = data;

      return `
				<div class="spm-metrics-chart">
					<div class="spm-metric-grid">
						<div class="spm-metric-item">
							<div class="spm-metric-value">${current.totalVariables}</div>
							<div class="spm-metric-label">总变量数</div>
						</div>
						<div class="spm-metric-item">
							<div class="spm-metric-value">${current.spmVariables}</div>
							<div class="spm-metric-label">SPM变量数</div>
						</div>
						<div class="spm-metric-item">
							<div class="spm-metric-value">${this.calculateUsagePercentage(current)}%</div>
							<div class="spm-metric-label">使用率</div>
						</div>
					</div>
					<div class="spm-chart-container">
						<canvas id="spm-trend-chart" width="400" height="200"></canvas>
					</div>
				</div>
			`;
    }

    calculateUsagePercentage(metrics) {
      if (metrics.totalVariables === 0) return 0;
      return Math.round((metrics.spmVariables / metrics.totalVariables) * 100);
    }

    createSystemHealthGauge(containerId, metrics) {
      const container = document.getElementById(containerId);
      if (!container) return;

      const healthScore = this.calculateHealthScore(metrics);
      const healthColor = this.getHealthColor(healthScore);

      container.innerHTML = `
				<div class="spm-health-gauge">
					<div class="spm-gauge-circle" style="background: conic-gradient(${healthColor} 0deg ${healthScore * 3.6}deg, #e0e0e0 ${
        healthScore * 3.6
      }deg 360deg);">
						<div class="spm-gauge-inner">
							<div class="spm-gauge-value">${healthScore}</div>
							<div class="spm-gauge-label">健康度</div>
						</div>
					</div>
				</div>
			`;
    }

    calculateHealthScore(metrics) {
      let score = 100;

      // 基于变量数量调整分数
      if (metrics.totalVariables > 1000) score -= 10;
      if (metrics.spmVariables === 0) score -= 30;

      // 基于数据源状态调整分数
      if (metrics.source === 'fallback') score -= 20;

      return Math.max(0, Math.min(100, score));
    }

    getHealthColor(score) {
      if (score >= 80) return '#4caf50';
      if (score >= 60) return '#ff9800';
      return '#f44336';
    }
  }

  // 8. 搜索和过滤管理器 (SearchFilterManager)
  class SearchFilterManager {
    constructor() {
      this.searchTerm = '';
      this.filters = new Map();
      this.filteredData = [];
    }

    searchData(data, term) {
      this.searchTerm = term.toLowerCase();
      if (!this.searchTerm) {
        this.filteredData = Object.entries(data);
        return this.filteredData;
      }

      this.filteredData = Object.entries(data).filter(([key, value]) => {
        const keyMatch = key.toLowerCase().includes(this.searchTerm);
        const valueMatch = JSON.stringify(value).toLowerCase().includes(this.searchTerm);
        return keyMatch || valueMatch;
      });

      return this.filteredData;
    }

    addFilter(key, predicate) {
      this.filters.set(key, predicate);
      this.applyFilters();
    }

    removeFilter(key) {
      this.filters.delete(key);
      this.applyFilters();
    }

    applyFilters() {
      if (this.filters.size === 0) return this.filteredData;

      this.filteredData = this.filteredData.filter(([key, value]) => {
        for (const [filterKey, predicate] of this.filters) {
          if (!predicate(key, value)) return false;
        }
        return true;
      });

      return this.filteredData;
    }

    getFilteredData() {
      return this.filteredData;
    }

    clearFilters() {
      this.filters.clear();
      this.searchTerm = '';
      this.filteredData = [];
    }
  }

  // 9. 数据表格管理器 (TableManager)
  class TableManager {
    constructor() {
      this.records = [];
      this.currentPage = 1;
      this.pageSize = 20;
      this.totalRecords = 0;
      this.searchTerm = '';
      this.filters = {};
      this.sortColumn = 'timestamp';
      this.sortDirection = 'desc';
    }

    // 覆盖当前数据集（用于搜索/筛选临时视图）
    setData(recordsArray) {
      try {
        this.records = Array.isArray(recordsArray) ? [...recordsArray] : [];
        this.totalRecords = this.records.length;
        this.currentPage = 1;
      } catch (e) {
        console.warn('[TableManager] setData 失败:', e);
      }
    }

    // 添加记录
    addRecord(record) {
      const newRecord = {
        id: `record_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date().toISOString(),
        ...record,
      };
      this.records.unshift(newRecord);
      this.totalRecords = this.records.length;
      this.saveToStorage();
      return newRecord;
    }

    // 更新记录
    updateRecord(id, updates) {
      const index = this.records.findIndex(r => r.id === id);
      if (index !== -1) {
        this.records[index] = { ...this.records[index], ...updates };
        this.saveToStorage();
        return this.records[index];
      }
      return null;
    }

    // 删除记录
    deleteRecord(id) {
      const index = this.records.findIndex(r => r.id === id);
      if (index !== -1) {
        this.records.splice(index, 1);
        this.totalRecords = this.records.length;
        this.saveToStorage();
        return true;
      }
      return false;
    }

    // 获取用于排序的值（支持嵌套字段）
    getSortValue(record, column) {
      try {
        switch (column) {
          case 'timestamp':
            return record.timestamp || '';
          case 'character':
            return record.data?.interaction?.currentCharacter?.toString().toLowerCase() || '';
          case 'persona':
            return record.data?.persona?.currentPersona?.toString().toLowerCase() || '';
          case 'resonance':
            return (
              Number(
                typeof record.data?.resonance === 'number'
                  ? record.data?.resonance
                  : record.data?.resonance?.level ?? record.data?.resonance?.value ?? 0,
              ) || 0
            );
          case 'exp':
            return Number(record.data?.evolution?.experienceTracking?.total_exp || 0);
          case 'technique':
            return record.data?.technique?.currentTechnique?.toString().toLowerCase() || '';
          default:
            return record[column] ?? '';
        }
      } catch {
        return '';
      }
    }

    // 获取分页数据
    getPaginatedData() {
      let filteredRecords = this.getFilteredRecords();

      // 排序（稳健：字符串比较统一小写）
      const col = this.sortColumn;
      const dir = this.sortDirection === 'asc' ? 1 : -1;
      filteredRecords.sort((a, b) => {
        const aVal = this.getSortValue(a, col);
        const bVal = this.getSortValue(b, col);
        if (aVal === bVal) return 0;
        return aVal > bVal ? dir : -dir;
      });

      // 分页
      const startIndex = (this.currentPage - 1) * this.pageSize;
      const endIndex = startIndex + this.pageSize;
      return filteredRecords.slice(startIndex, endIndex);
    }

    // 获取筛选后的记录
    getFilteredRecords() {
      let filtered = [...this.records];

      // 搜索筛选
      if (this.searchTerm) {
        const term = this.searchTerm.toLowerCase();
        filtered = filtered.filter(record =>
          Object.values(record).some(value => String(value).toLowerCase().includes(term)),
        );
      }

      // 其他筛选器
      Object.entries(this.filters).forEach(([key, value]) => {
        if (value && value !== 'all') {
          filtered = filtered.filter(record => record[key] === value);
        }
      });

      return filtered;
    }

    // 设置搜索词
    setSearchTerm(term) {
      this.searchTerm = term;
      this.currentPage = 1; // 重置到第一页
    }

    // 设置筛选器
    setFilter(key, value) {
      this.filters[key] = value;
      this.currentPage = 1; // 重置到第一页
    }

    // 设置排序
    setSort(column, direction) {
      this.sortColumn = column;
      this.sortDirection = direction;
    }

    // 设置页码
    setPage(page) {
      this.currentPage = page;
    }

    // 获取总页数
    getTotalPages() {
      return Math.ceil(this.getFilteredRecords().length / this.pageSize);
    }

    // 保存到本地存储
    saveToStorage() {
      try {
        localStorage.setItem('spm_table_records', JSON.stringify(this.records));
      } catch (error) {
        console.warn('[TableManager] 保存数据失败:', error);
      }
    }

    // 从本地存储加载
    loadFromStorage() {
      try {
        const stored = localStorage.getItem('spm_table_records');
        if (stored) {
          this.records = JSON.parse(stored);
          this.totalRecords = this.records.length;
        }
      } catch (error) {
        console.warn('[TableManager] 加载数据失败:', error);
        this.records = [];
      }
    }

    // 清空所有记录
    clearAllRecords() {
      this.records = [];
      this.totalRecords = 0;
      this.saveToStorage();
    }

    // 获取统计信息
    getStatistics() {
      const total = this.records.length;
      const today = new Date().toDateString();
      const todayRecords = this.records.filter(r => new Date(r.timestamp).toDateString() === today).length;

      const avgResonance =
        this.records.length > 0
          ? this.records.reduce((sum, r) => sum + (r.resonance || 0), 0) / this.records.length
          : 0;

      const activeCharacters = new Set(this.records.map(r => r.characterName)).size;

      return {
        totalRecords: total,
        todayRecords: todayRecords,
        avgResonance: avgResonance.toFixed(2),
        activeCharacters: activeCharacters,
      };
    }
  }

  // 10. 数据导出模块 (DataExporter)
  class DataExporter {
    constructor() {
      this.exportFormats = ['json', 'csv', 'txt'];
    }

    exportToJSON(data, filename = 'spm-status-data.json') {
      try {
        const jsonData = JSON.stringify(data, null, 2);
        this.downloadFile(jsonData, filename, 'application/json');
        return true;
      } catch (error) {
        console.error('[DataExporter] JSON导出失败:', error);
        return false;
      }
    }

    exportToCSV(data, filename = 'spm-status-data.csv') {
      try {
        const csvData = this.convertToCSV(data);
        this.downloadFile(csvData, filename, 'text/csv');
        return true;
      } catch (error) {
        console.error('[DataExporter] CSV导出失败:', error);
        return false;
      }
    }

    exportToTXT(data, filename = 'spm-status-data.txt') {
      try {
        const txtData = this.convertToTXT(data);
        this.downloadFile(txtData, filename, 'text/plain');
        return true;
      } catch (error) {
        console.error('[DataExporter] TXT导出失败:', error);
        return false;
      }
    }

    convertToCSV(data) {
      const headers = ['Key', 'Value', 'Type', 'Timestamp'];
      const rows = [headers.join(',')];

      // 处理系统信息
      rows.push(`system,${data.system},string,${data.timestamp}`);
      rows.push(`status,${data.status},string,${data.timestamp}`);
      rows.push(`version,${data.version},string,${data.timestamp}`);
      rows.push(`source,${data.source || 'unknown'},string,${data.timestamp}`);

      // 处理指标数据
      if (data.metrics) {
        Object.entries(data.metrics).forEach(([key, value]) => {
          rows.push(`metrics.${key},${value},number,${data.timestamp}`);
        });
      }

      // 处理数据对象
      if (data.data) {
        Object.entries(data.data).forEach(([key, value]) => {
          const valueStr = typeof value === 'object' ? JSON.stringify(value) : String(value);
          rows.push(`data.${key},"${valueStr.replace(/"/g, '""')}",${typeof value},${data.timestamp}`);
        });
      }

      return rows.join('\n');
    }

    convertToTXT(data) {
      let txt = `SPM 状态监控数据报告\n`;
      txt += `生成时间: ${new Date().toLocaleString()}\n`;
      txt += `=====================================\n\n`;

      txt += `系统信息:\n`;
      txt += `  系统: ${data.system}\n`;
      txt += `  状态: ${data.status}\n`;
      txt += `  版本: ${data.version}\n`;
      txt += `  数据源: ${data.source || 'unknown'}\n`;
      txt += `  更新时间: ${data.timestamp}\n\n`;

      if (data.metrics) {
        txt += `性能指标:\n`;
        Object.entries(data.metrics).forEach(([key, value]) => {
          txt += `  ${key}: ${value}\n`;
        });
        txt += `\n`;
      }

      if (data.data) {
        txt += `数据详情:\n`;
        Object.entries(data.data).forEach(([key, value]) => {
          txt += `  ${key}:\n`;
          txt += `    ${JSON.stringify(value, null, 4).replace(/\n/g, '\n    ')}\n\n`;
        });
      }

      return txt;
    }

    downloadFile(content, filename, mimeType) {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    exportAll(data) {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const results = {
        json: this.exportToJSON(data, `spm-data-${timestamp}.json`),
        csv: this.exportToCSV(data, `spm-data-${timestamp}.csv`),
        txt: this.exportToTXT(data, `spm-data-${timestamp}.txt`),
      };
      return results;
    }
  }

  // 10. 开发者工具模块 (DevTools)
  class DevTools {
    constructor() {
      this.isDevMode = CONFIG.debug;
      this.debugLog = [];
      this.maxDebugLogSize = 200;
      this.setupDevConsole();
    }

    setupDevConsole() {
      // 仅在显式开启或本地开发时暴露
      const allowDevtools =
        this.isDevMode &&
        (location.hostname === 'localhost' || location.hostname === '127.0.0.1' || CONFIG.debugExplicit === true);
      if (allowDevtools) {
        // 将开发者工具暴露到全局
        window.spmDevTools = {
          getSystemData: () => this.getSystemData(),
          getConfig: () => this.getConfig(),
          getErrorLog: () => this.getErrorLog(),
          getDebugLog: () => this.getDebugLog(),
          clearCache: () => this.clearCache(),
          clearLogs: () => this.clearLogs(),
          exportLogs: () => this.exportLogs(),
          toggleDebugMode: () => this.toggleDebugMode(),
          getPerformanceMetrics: () => this.getPerformanceMetrics(),
          getCacheStats: () => this.getCacheStats(),
          testDataSources: () => this.testDataSources(),
          simulateError: () => this.simulateError(),
          help: () => this.showHelp(),
        };

        console.log('🔧 [SPM DevTools] 开发者工具已启用');
        console.log('💡 使用 window.spmDevTools.help() 查看可用命令');
      }
    }

    async getSystemData() {
      try {
        if (window.spmStatusMonitor?.dataManager) {
          return await window.spmStatusMonitor.dataManager.getSystemData();
        }
        return null;
      } catch (error) {
        this.log('获取系统数据失败', error);
        return null;
      }
    }

    getConfig() {
      return window.spmStatusMonitor?.configManager?.config || null;
    }

    getErrorLog() {
      return window.spmStatusMonitor?.errorHandler?.getErrorLog() || [];
    }

    getDebugLog() {
      return this.debugLog;
    }

    clearCache() {
      if (window.spmStatusMonitor?.dataManager) {
        window.spmStatusMonitor.dataManager.cache.clear();
        this.log('缓存已清空');
        return true;
      }
      return false;
    }

    clearLogs() {
      this.debugLog = [];
      if (window.spmStatusMonitor?.errorHandler) {
        window.spmStatusMonitor.errorHandler.clearErrorLog();
      }
      this.log('所有日志已清空');
      return true;
    }

    async exportLogs() {
      const logs = {
        debug: this.debugLog,
        errors: this.getErrorLog(),
        config: this.getConfig(),
        systemData: await this.getSystemData(),
        timestamp: new Date().toISOString(),
      };

      const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `spm-debug-logs-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
      a.click();
      URL.revokeObjectURL(url);

      this.log('调试日志已导出');
      return true;
    }

    toggleDebugMode() {
      this.isDevMode = !this.isDevMode;
      CONFIG.debug = this.isDevMode;
      this.log(`调试模式已${this.isDevMode ? '启用' : '禁用'}`);
      return this.isDevMode;
    }

    getPerformanceMetrics() {
      if (window.spmStatusMonitor?.performanceManager) {
        return window.spmStatusMonitor.performanceManager.getPerformanceMetrics();
      }
      return null;
    }

    getCacheStats() {
      if (window.spmStatusMonitor?.dataManager?.cache) {
        return window.spmStatusMonitor.dataManager.cache.getStats();
      }
      return null;
    }

    async testDataSources() {
      const results = {};
      const dataManager = window.spmStatusMonitor?.dataManager;

      if (dataManager) {
        for (const source of CONFIG.dataSources) {
          try {
            const data = await dataManager.getDataFromSource(source);
            results[source] = { success: true, data: data };
          } catch (error) {
            results[source] = { success: false, error: error.message };
          }
        }
      }

      this.log('数据源测试完成', results);
      return results;
    }

    simulateError() {
      const error = new Error('模拟错误 - 用于测试错误处理系统');
      if (window.spmStatusMonitor?.errorHandler) {
        window.spmStatusMonitor.errorHandler.handleError(error, 'DevTools模拟');
      }
      this.log('已模拟错误');
      return true;
    }

    showHelp() {
      const helpText = `
🔧 SPM 开发者工具命令列表:
			// 打开时可选暂停自动刷新，避免操作被重置
			if (this.config.get('pauseOnOpen')) {
				this.eventManager.pauseAutoUpdate();
			}

📊 数据相关:
	getSystemData()     - 获取当前系统数据
	getConfig()         - 获取当前配置
	clearCache()        - 清空数据缓存

📝 日志相关:
	getErrorLog()       - 获取错误日志
	getDebugLog()       - 获取调试日志
	clearLogs()         - 清空所有日志
	exportLogs()        - 导出所有日志

⚙️ 系统相关:
	toggleDebugMode()   - 切换调试模式
	getPerformanceMetrics() - 获取性能指标
	getCacheStats()     - 获取缓存统计信息
	testDataSources()   - 测试所有数据源
	simulateError()     - 模拟错误

💡 使用示例:
	spmDevTools.getSystemData()
	spmDevTools.exportLogs()
	spmDevTools.testDataSources()
			`;

      console.log(helpText);
      this.log('帮助信息已显示');
      return helpText;
    }

    log(message, data = null) {
      const logEntry = {
        timestamp: new Date().toISOString(),
        message: message,
        data: data,
      };

      this.debugLog.push(logEntry);
      if (this.debugLog.length > this.maxDebugLogSize) {
        this.debugLog.shift();
      }

      console.log(`[SPM DevTools] ${message}`, data || '');
    }
  }

  // 11. 事件管理模块 (EventManager)
  class EventManager {
    constructor() {
      this.eventBus = new EventTarget();
      this.updateInterval = null;
      this.isPaused = false;
    }

    setupAutoUpdate(interval) {
      if (this.updateInterval) clearInterval(this.updateInterval);

      // 优先使用酒馆助手事件 - 只在AI回复完成后刷新
      if (window.TavernHelper?._bind?._eventOn) {
        // 监听消息接收事件（AI回复完成）
        window.TavernHelper._bind._eventOn('messageReceived', () => {
          console.log('[EventManager] AI回复完成，触发数据刷新');
          this.handleDataChange('messageReceived');
        });

        // 监听变量变化事件
        window.TavernHelper._bind._eventOn('variableChanged', () => {
          console.log('[EventManager] 变量变化，触发数据刷新');
          this.handleDataChange('variableChanged');
        });

        console.log('[EventManager] 已设置事件驱动更新 - 仅在AI回复完成后刷新');
      } else {
        console.warn('[EventManager] 酒馆助手事件不可用，使用定时更新作为备用');
        // 只有在酒馆助手事件不可用时才使用定时更新
        this.updateInterval = setInterval(() => {
          console.log('[EventManager] 定时更新触发（备用模式）');
          this.handleDataChange('scheduledUpdate');
        }, interval);
      }
    }

    handleDataChange(eventType) {
      if (!this.isPaused) {
        this.eventBus.dispatchEvent(new CustomEvent('dataChanged', { detail: { eventType } }));
      }
    }

    pauseAutoUpdate() {
      this.isPaused = true;
      console.log('[EventManager] 自动更新已暂停');
    }

    resumeAutoUpdate() {
      this.isPaused = false;
      console.log('[EventManager] 自动更新已恢复');
    }

    destroy() {
      if (this.updateInterval) clearInterval(this.updateInterval);
    }
  }

  // 10. UI渲染模块 (UIRenderer)
  class UIRenderer {
    constructor(configManager, dataManager, eventManager) {
      this.config = configManager;
      this.dataManager = dataManager;
      this.eventManager = eventManager;
      this.dataVisualizer = new DataVisualizer();
      this.searchFilterManager = new SearchFilterManager();
      this.dataExporter = new DataExporter();
      this.tableManager = new TableManager();
      this.panel = null;
      this.isVisible = false;
      this.currentTheme = this.config.get('theme');
      this.currentView = 'overview';
      this.lastDataSignature = null;
      // 表格视图：类型与筛选器
      this.currentTableType = 'all'; // all | system | persona | technique | evolution
      this.uiFilters = { source: 'all', minRes: '' };
      // 抽屉：编辑/新增 MVU 行
      this._drawerEl = null;
      this._drawerOpen = false;
      this._drawerCtx = null; // { mode: 'create'|'edit'|'copy', recordId?, defaults }
    }

    async init() {
      try {
        this.ensureThemeFallbacks();
        this.createThemeStyles();
        this.createLaunchButton();
        this.applySavedLaunchButtonPosition();
        this.createModal();
        this.bindEvents();
        this.updateTheme(this.currentTheme);
        this.ensureDrawer();
      } catch (e) {
        window.spmStatusMonitor?.errorHandler?.handleError?.(e, 'UIRenderer.init');
      }
    }

    ensureThemeFallbacks() {
      try {
        const root = document.documentElement;
        if (!root) return;
        const style = getComputedStyle(root);
        const vars = [
          '--spm-radius',
          '--spm-shadow',
          '--spm-font',
          '--spm-surface',
          '--spm-text',
          '--spm-border',
          '--spm-accent',
        ];
        // 若变量缺失，将在 createThemeStyles 中注入默认样式
        void vars.some(v => (style.getPropertyValue(v) || '').trim() === '');
      } catch {}
    }

    createThemeStyles() {
      if (document.getElementById('spm-theme-styles')) return;
      const style = document.createElement('style');
      style.id = 'spm-theme-styles';
      style.textContent = `
:root {
  --spm-radius: 16px;
  --spm-shadow: 0 10px 40px rgba(0,0,0,0.3);
  --spm-font: -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",sans-serif;
  --spm-surface: #0c0e14;
  --spm-text: #eaf0f6;
  --spm-border: rgba(255,255,255,0.18);
  --spm-accent: #00d4ff;
  /* 视觉增强变量（兜底） */
  --spm-highlight-line: linear-gradient(90deg, rgba(255,255,255,0.18), rgba(255,255,255,0.03));
  --spm-noise: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><filter id="g"><feTurbulence baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="120" height="120" filter="url(%23g)" opacity="0.06" fill="%23000000"/></svg>');
  --spm-gloss: linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.01));
  --spm-edge-glow: 0 10px 30px rgba(96,68,156,0.12);
}
#spm-launch-button { position:fixed; bottom:20px; right:20px; width:70px; height:70px; border-radius:50%; border:1px solid var(--spm-border, rgba(255,255,255,0.18)); background: var(--spm-surface, #0c0e14); color: var(--spm-text, #eaf0f6); box-shadow: var(--spm-shadow, 0 10px 40px rgba(0,0,0,0.3)); z-index:99999; cursor: grab; font-size:26px; line-height:70px; text-align:center; user-select:none; -webkit-user-select:none; }
#spm-launch-button.spm-dragging { cursor: grabbing; }
#spm-launch-button.spm-btn-sm { width:54px; height:54px; line-height:54px; font-size:20px; }
#spm-launch-button.spm-btn-md { width:70px; height:70px; line-height:70px; font-size:26px; }
#spm-launch-button.spm-btn-lg { width:88px; height:88px; line-height:88px; font-size:30px; }
#spm-launch-button.spm-shape-circle { border-radius:50%; }
#spm-launch-button.spm-shape-rounded { border-radius:16px; }
#spm-launch-button.spm-shape-square { border-radius:6px; }
#spm-launch-button.spm-half-hide-left { transform: translateX(-60%); }
#spm-launch-button.spm-half-hide-right { transform: translateX(60%); }
#spm-launch-button.spm-half-hide-top { transform: translateY(-60%); }
#spm-launch-button.spm-half-hide-bottom { transform: translateY(60%); }
@keyframes spm-spring { 0%{ transform: scale(1);} 40%{ transform: scale(1.08);} 70%{ transform: scale(0.98);} 100%{ transform: scale(1);} }
@keyframes spm-glow { 0%{ box-shadow: 0 0 0 0 rgba(0,212,255,0.6);} 100%{ box-shadow: 0 0 0 14px rgba(0,212,255,0);} }
#spm-launch-button .spm-inner { display:inline-block; width:100%; height:100%; pointer-events:none; }
#spm-launch-button.spm-anim-spring .spm-inner { animation: spm-spring 240ms ease-out; }
#spm-launch-button.spm-anim-glow { animation: spm-glow 420ms ease-out; }
#spm-launch-button.spm-anim-shake .spm-inner { animation: spm-shake 180ms ease-in-out; }
@keyframes spm-shake { 0%{ transform: translateX(0);} 25%{ transform: translateX(-2px);} 50%{ transform: translateX(2px);} 75%{ transform: translateX(-1px);} 100%{ transform: translateX(0);} }
#spm-status-panel { position:fixed; top:50%; left:50%; transform: translate(-50%, -50%); width:900px; height:650px; max-width:90vw; max-height:85vh; border-radius: var(--spm-radius); background: var(--spm-surface, #ffffff); color: var(--spm-text, #111111); border:1px solid var(--spm-border, rgba(0,0,0,0.12)); box-shadow: var(--spm-shadow, 0 10px 40px rgba(0,0,0,0.3)); display:none; z-index:99990; opacity:1; }
#spm-status-panel.is-open { display:block; }
#spm-status-panel.spm-floating { transform:none; }
#spm-status-panel.spm-drawer { top:0; left:auto; right:0; bottom:0; height:100vh; width:520px; max-height:100vh; transform:none; border-top-left-radius: var(--spm-radius); border-bottom-left-radius: var(--spm-radius); }
#spm-status-panel .spm-resizer { position:absolute; width:14px; height:14px; right:6px; bottom:6px; cursor:nwse-resize; border-radius:4px; background: linear-gradient(135deg, rgba(255,255,255,0.25), rgba(0,0,0,0.1)); box-shadow: inset 0 0 0 1px rgba(0,0,0,0.2); }
/* 面板伪元素：高光与噪点纹理 */
#spm-status-panel { position: fixed; overflow: visible; background-repeat: no-repeat; background-clip: padding-box; }
#spm-status-panel::before { content:""; position:absolute; left:8px; right:8px; top:8px; height:10px; border-radius: calc(var(--spm-radius,16px) - 6px); background: var(--spm-highlight-line); mix-blend-mode: overlay; opacity: 0.85; pointer-events:none; transform: translateY(-6px) scaleY(.9); filter: blur(6px) contrast(.95); transition: opacity .18s ease, transform .22s ease; }
#spm-status-panel::after { content:""; position:absolute; inset:0; border-radius: inherit; background-image: var(--spm-noise); background-size: 180px 180px; opacity:0.06; pointer-events:none; mix-blend-mode: overlay; transition: opacity .25s ease; }
#spm-status-panel.is-open::before { transform: translateY(0) scaleY(1); opacity: 1; }
#spm-status-panel.is-open::after { opacity: 0.08; }
/* 强制白底不透明模式（可通过设置开关） */
#spm-status-panel.spm-solid { background:#ffffff !important; color:#111111 !important; border-color: rgba(0,0,0,0.12) !important; opacity:1 !important; }
/* 确保 jQuery UI 自动完成层能浮在面板之上 */
.ui-front { z-index: 100000 !important; }
#spm-status-panel .spm-header { display:flex; align-items:center; justify-content:space-between; padding:12px 16px; border-bottom:1px solid var(--spm-border); }
/* 顶部反射条 */
.spm-header { position: relative; z-index: 2; }
.spm-header::after { content:""; position:absolute; left:0; right:0; top:0; height:6px; background: var(--spm-gloss); opacity:0.7; pointer-events:none; border-top-left-radius: inherit; border-top-right-radius: inherit; }
#spm-status-panel .spm-tabs { display:flex; gap:8px; padding:8px 16px; border-bottom:1px solid var(--spm-border); }
#spm-status-panel .spm-tab { padding:6px 12px; border:1px solid var(--spm-border, rgba(255,255,255,0.18)); border-radius:10px; background:transparent; color:var(--spm-text, #eaf0f6); cursor:pointer; }
#spm-status-panel .spm-tab.active { background: var(--spm-accent, #00d4ff); color:#001318; border-color: var(--spm-accent, #00d4ff); }
#spm-status-panel .spm-content { padding:12px 16px; height: calc(100% - 110px); overflow:auto; }
.spm-table { width:100%; border-collapse: collapse; }
.spm-table th, .spm-table td { border:1px solid var(--spm-border, rgba(255,255,255,0.18)); padding:6px 8px; }
.spm-table th { background:#101522; cursor:pointer; user-select:none; }
.spm-muted { opacity:0.7; }
.spm-code { background:#0b0f1a; padding:8px; border-radius:8px; }
/* 美化：表格悬停、斑马纹、按钮悬停态、共鸣条样式 */
.spm-table tr:nth-child(even) { background-color: rgba(255,255,255,0.02); }
.spm-table tr:hover { background-color: rgba(0,212,255,0.08); }
.spm-tab:hover { filter: brightness(1.1); box-shadow: 0 0 0 1px var(--spm-accent) inset; transform: translateY(-2px) scale(1.01); }
.spm-tab:focus { box-shadow: 0 0 0 6px color-mix(in srgb, var(--spm-accent, #00d4ff) 20%, rgba(0,0,0,0)); outline: none; }
/* 激活标签微光 */
.spm-tab.is-active { position: relative; box-shadow: 0 8px 28px rgba(24,12,48,0.36) inset, 0 6px 30px rgba(96,68,156,0.14); background-image: linear-gradient(180deg, rgba(120,80,160,0.22), rgba(80,48,120,0.10)), var(--spm-noise); background-blend-mode: overlay, normal; background-size: auto, 160px 160px; color: #fff; transition: box-shadow .18s ease, transform .12s ease; }
.spm-tab.is-active::after { content:""; position:absolute; inset:-6px -8px auto -8px; height:10px; border-radius:10px; background: linear-gradient(90deg, rgba(255,255,255,0.06), rgba(255,255,255,0)); filter: blur(6px); opacity:0.5; pointer-events:none; }
.spm-tab.active { background: var(--spm-accent); color:#001318; border-color: var(--spm-accent); }
.spm-res { position: relative; height: 14px; background: rgba(255,255,255,0.08); border-radius: 7px; overflow: hidden; }
.spm-res-bar { position:absolute; left:0; top:0; height:100%; background: linear-gradient(90deg, #00d4ff, #00ff88); }
.spm-res-text { position: absolute; width:100%; text-align:center; font-size:12px; line-height:14px; color:#001318; mix-blend-mode: screen; }
/* 全局轻微边缘发光（叠加在原阴影上） */
#spm-status-panel { box-shadow: var(--spm-shadow, 0 18px 50px rgba(6,8,12,0.62)), var(--spm-edge-glow); }
@media (prefers-reduced-motion: reduce) { #spm-status-panel::before, #spm-status-panel::after, .spm-card::before, .spm-tab.is-active::after, .spm-pill::after { transition: none; filter: none; opacity: 0.06; } }
/* 快捷菜单 */
.spm-quick-menu { position: fixed; z-index: 100000; background: var(--spm-surface, #0c0e14); color: var(--spm-text, #eaf0f6); border:1px solid var(--spm-border, rgba(255,255,255,0.18)); border-radius:10px; box-shadow: var(--spm-shadow, 0 10px 40px rgba(0,0,0,0.3)); padding:6px; min-width:140px; }
.spm-quick-menu button { display:block; width:100%; text-align:left; background:transparent; color:inherit; border:1px solid transparent; padding:6px 8px; border-radius:8px; cursor:pointer; }
.spm-quick-menu button:hover { background: rgba(255,255,255,0.06); border-color: var(--spm-border, rgba(255,255,255,0.18)); }
/* 右侧抽屉 */
.spm-side-drawer { position: fixed; top:0; right: -420px; width: 380px; height: 100vh; background: var(--spm-surface, #0c0e14); color: var(--spm-text, #eaf0f6); border-left:1px solid var(--spm-border); box-shadow: -12px 0 40px rgba(0,0,0,0.3); z-index: 100001; transition: right .22s ease; padding: 12px; display: flex; flex-direction: column; gap: 8px; }
.spm-side-drawer.open { right: 0; }
.spm-form-row { display:flex; flex-direction: column; gap: 6px; margin-bottom: 6px; }
.spm-form-row label { font-size: 13px; opacity: .9; }
.spm-form-row input, .spm-form-row select, .spm-form-row textarea { padding: 6px 8px; border-radius: 8px; border:1px solid var(--spm-border); background: transparent; color: var(--spm-text); }
.spm-drawer-actions { display:flex; gap:8px; justify-content:flex-end; margin-top: 8px; }
`;
      document.head.appendChild(style);
    }

    ensureDrawer() {
      if (document.getElementById('spm-side-drawer')) return;
      const el = document.createElement('div');
      el.id = 'spm-side-drawer';
      el.className = 'spm-side-drawer';
      el.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div id="spm-drawer-title" style="font-weight:600;">编辑行</div>
          <button id="spm-drawer-close" class="spm-tab">关闭</button>
        </div>
        <div class="spm-form-row">
          <label>时间戳</label>
          <input id="spm-fld-timestamp" type="datetime-local" />
        </div>
        <div class="spm-form-row">
          <label>角色</label>
          <input id="spm-fld-character" list="spm-list-character" />
        </div>
        <div class="spm-form-row">
          <label>人格</label>
          <input id="spm-fld-persona" list="spm-list-persona" />
        </div>
        <div class="spm-form-row">
          <label>技巧</label>
          <input id="spm-fld-technique" list="spm-list-technique" />
        </div>
        <div class="spm-form-row">
          <label>共鸣 (0-100)</label>
          <input id="spm-fld-resonance" type="number" min="0" max="100" step="1" />
        </div>
        <div class="spm-form-row">
          <label>经验 (>=0)</label>
          <input id="spm-fld-experience" type="number" min="0" step="1" />
        </div>
        <div class="spm-form-row">
          <label>来源</label>
          <input id="spm-fld-source" list="spm-list-source" />
        </div>
        <div class="spm-drawer-actions">
          <button id="spm-drawer-submit" class="spm-tab">保存</button>
        </div>
        <datalist id="spm-list-character"></datalist>
        <datalist id="spm-list-persona"></datalist>
        <datalist id="spm-list-technique"></datalist>
        <datalist id="spm-list-source"></datalist>
      `;
      document.body.appendChild(el);
      this._drawerEl = el;
      el.querySelector('#spm-drawer-close')?.addEventListener('click', () => this.closeDrawer());
      el.querySelector('#spm-drawer-submit')?.addEventListener('click', () => this.submitDrawer());
    }

    populateDrawerSuggestions() {
      try {
        const el = this._drawerEl;
        if (!el) return;
        const history = this.dataManager.getHistory?.() || [];
        const mvu = this.dataManager.getMVUTableDataLocal?.() || { rows: [] };
        const rows = Array.isArray(mvu.rows) ? mvu.rows : [];
        const setCh = new Set();
        const setPs = new Set();
        const setTk = new Set();
        const setSrc = new Set();
        const add = (s, v) => {
          if (v === undefined || v === null) return;
          const t = String(v).trim();
          if (!t) return;
          s.add(t);
        };
        // 从历史收集
        for (const r of history) {
          add(setCh, r?.data?.interaction?.currentCharacter);
          add(setPs, r?.data?.persona?.currentPersona);
          add(setTk, r?.data?.technique?.currentTechnique);
          add(setSrc, r?.source);
        }
        // 从 MVU 表收集
        for (const r of rows) {
          add(setCh, r?.character ?? r?.['角色']);
          add(setPs, r?.persona ?? r?.['人格']);
          add(setTk, r?.technique ?? r?.['技巧']);
          add(setSrc, r?.source);
        }
        const toOpts = set => {
          const arr = Array.from(set);
          arr.sort((a, b) => a.localeCompare(b));
          const limited = arr.slice(0, 50);
          return limited.map(v => `<option value="${v.replace(/"/g, '&quot;')}"></option>`).join('');
        };
        const fill = (id, set) => {
          const dl = el.querySelector(id);
          if (dl) dl.innerHTML = toOpts(set);
        };
        fill('#spm-list-character', setCh);
        fill('#spm-list-persona', setPs);
        fill('#spm-list-technique', setTk);
        fill('#spm-list-source', setSrc);
      } catch (e) {
        console.warn('[UIRenderer] populateDrawerSuggestions 失败:', e);
      }
    }

    openDrawer(ctx) {
      this._drawerCtx = ctx || { mode: 'create' };
      const el = this._drawerEl;
      if (!el) return;
      // 设置标题
      const title = el.querySelector('#spm-drawer-title');
      title.textContent = ctx?.mode === 'edit' ? '编辑(MVU)行' : ctx?.mode === 'copy' ? '复制到MVU' : '新增(MVU)行';
      // 填充默认值
      const d = ctx?.defaults || {};
      const setVal = (sel, v) => {
        const node = el.querySelector(sel);
        if (!node) return;
        if (node.type === 'datetime-local') {
          try {
            const iso = v || new Date().toISOString();
            // datetime-local 需要 yyyy-MM-ddTHH:mm 格式
            const dt = new Date(iso);
            const pad = n => String(n).padStart(2, '0');
            const val = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(
              dt.getMinutes(),
            )}`;
            node.value = val;
          } catch {
            node.value = '';
          }
        } else node.value = v ?? '';
      };
      setVal('#spm-fld-timestamp', d.timestamp);
      setVal('#spm-fld-character', d.character ?? d['角色']);
      setVal('#spm-fld-persona', d.persona ?? d['人格']);
      setVal('#spm-fld-technique', d.technique ?? d['技巧']);
      setVal('#spm-fld-resonance', d.resonance ?? d['共鸣']);
      setVal('#spm-fld-experience', d.experience ?? d['经验']);
      setVal('#spm-fld-source', d.source);
      // 填充补全列表
      this.populateDrawerSuggestions();
      el.classList.add('open');
      this._drawerOpen = true;
    }

    closeDrawer() {
      if (!this._drawerEl) return;
      this._drawerEl.classList.remove('open');
      this._drawerOpen = false;
      this._drawerCtx = null;
    }

    submitDrawer() {
      const el = this._drawerEl;
      if (!el) return;
      const getVal = sel => el.querySelector(sel)?.value;
      // 校验
      const character = (getVal('#spm-fld-character') || '').trim();
      const persona = (getVal('#spm-fld-persona') || '').trim();
      const technique = (getVal('#spm-fld-technique') || '').trim();
      const resonanceStr = getVal('#spm-fld-resonance');
      const experienceStr = getVal('#spm-fld-experience');
      const source = (getVal('#spm-fld-source') || 'manual').trim();
      const tsInput = getVal('#spm-fld-timestamp');
      if (!character) return alert('角色不能为空');
      const rs = resonanceStr === '' ? null : Number(resonanceStr);
      if (rs !== null && (Number.isNaN(rs) || rs < 0 || rs > 100)) return alert('共鸣需在 0~100 之间');
      const ex = experienceStr === '' ? 0 : Number(experienceStr);
      if (Number.isNaN(ex) || ex < 0) return alert('经验需为 >=0 的数字');
      // 组装行
      const ts = tsInput ? new Date(tsInput).toISOString() : new Date().toISOString();
      const row = { timestamp: ts, character, persona, technique, resonance: rs, experience: ex, source };
      const ctx = this._drawerCtx || { mode: 'create' };
      const doThen = async () => {
        await this.dataManager.bridgeContextFromTablesAndHistory();
        this.renderDataTableView(document.querySelector('#spm-status-panel .spm-content'));
        this.closeDrawer();
      };
      (async () => {
        try {
          if (ctx.mode === 'edit' && ctx.recordId) {
            await this.dataManager.updateMVURowByRecordId(ctx.recordId, row);
            await doThen();
            alert('已更新');
          } else {
            await this.dataManager.addMVURow(row);
            await doThen();
            alert('已写入MVU');
          }
        } catch (e) {
          alert('保存失败: ' + (e?.message || e));
        }
      })();
    }

    createLaunchButton() {
      if (document.getElementById('spm-launch-button')) return;
      const btn = document.createElement('div');
      btn.id = 'spm-launch-button';
      btn.title = 'SPM 状态监控';
      const innerEl = document.createElement('div');
      innerEl.className = 'spm-inner';
      innerEl.textContent = this.config.get('launchBtnLabel') || 'SPM';
      btn.appendChild(innerEl);
      // 外观类
      const size = this.config.get('launchBtnSize') || 'md';
      const shape = this.config.get('launchBtnShape') || 'circle';
      btn.classList.add(`spm-btn-${size}`);
      btn.classList.add(`spm-shape-${shape}`);
      // 可访问性：作为按钮可聚焦 + 键盘触发
      btn.setAttribute('role', 'button');
      btn.setAttribute('tabindex', '0');
      btn.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (this.isVisible) this.hidePanel();
          else this.showPanel();
        }
      });
      document.body.appendChild(btn);
      // 启用拖拽
      this.enableDragForLaunchButton(btn);
      // 长按快捷菜单
      this.enableQuickMenu(btn);
    }

    // 应用已保存的按钮位置（若存在）
    applySavedLaunchButtonPosition() {
      try {
        const btn = document.getElementById('spm-launch-button');
        if (!btn) return;
        const raw = localStorage.getItem('spm_launch_pos');
        if (!raw) return;
        const pos = JSON.parse(raw);
        if (!pos || typeof pos.left !== 'number' || typeof pos.top !== 'number') return;
        // 清理右下定位，改用左上坐标
        btn.style.right = '';
        btn.style.bottom = '';
        const { left, top } = this.clampLaunchButtonPos(pos.left, pos.top, btn);
        btn.style.left = `${left}px`;
        btn.style.top = `${top}px`;
      } catch {}
    }

    // 保存按钮位置
    saveLaunchButtonPosition(left, top) {
      try {
        localStorage.setItem('spm_launch_pos', JSON.stringify({ left, top }));
      } catch {}
    }

    // 限制按钮位置在可视区域内
    clampLaunchButtonPos(left, top, btn) {
      const bw = btn?.offsetWidth || 70;
      const bh = btn?.offsetHeight || 70;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const margin = 4;
      const maxL = Math.max(margin, vw - bw - margin);
      const maxT = Math.max(margin, vh - bh - margin);
      return {
        left: Math.min(Math.max(left, margin), maxL),
        top: Math.min(Math.max(top, margin), maxT),
      };
    }

    // 吸附到边缘
    snapLaunchButton(left, top, btn) {
      const bw = btn?.offsetWidth || 70;
      const bh = btn?.offsetHeight || 70;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const pad = 12;
      const th = 28; // 吸附阈值
      // 左右
      if (left <= th) left = pad;
      if (vw - (left + bw) <= th) left = vw - bw - pad;
      // 上下
      if (top <= th) top = pad;
      if (vh - (top + bh) <= th) top = vh - bh - pad;
      return { left, top };
    }

    // 为启动按钮启用拖拽
    enableDragForLaunchButton(btn) {
      let dragging = false;
      let moved = false;
      let pressTimer = null;
      let longPressTriggered = false;
      let startX = 0,
        startY = 0,
        baseLeft = 0,
        baseTop = 0;

      const onDown = e => {
        try {
          // 左键或触控开始
          if (e.button !== undefined && e.button !== 0) return;
          dragging = true;
          moved = false;
          longPressTriggered = false;
          const rect = btn.getBoundingClientRect();
          startX = e.clientX;
          startY = e.clientY;
          baseLeft = rect.left;
          baseTop = rect.top;
          btn.classList.add('spm-dragging');
          // 切换到 left/top 定位
          btn.style.right = '';
          btn.style.bottom = '';
          btn.setPointerCapture?.(e.pointerId);
          e.preventDefault();
          // 预备长按
          clearTimeout(pressTimer);
          pressTimer = setTimeout(() => {
            if (!moved) {
              longPressTriggered = true;
              this.showQuickMenuAt(btn, baseLeft + btn.offsetWidth, baseTop + btn.offsetHeight);
            }
          }, Number(this.config.get('longPressMs') || 500));
        } catch {}
      };

      const onMove = e => {
        if (!dragging) return;
        try {
          const dx = e.clientX - startX;
          const dy = e.clientY - startY;
          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
            moved = true;
            clearTimeout(pressTimer);
          }
          let left = baseLeft + dx;
          let top = baseTop + dy;
          ({ left, top } = this.clampLaunchButtonPos(left, top, btn));
          btn.style.left = `${left}px`;
          btn.style.top = `${top}px`;
        } catch {}
      };

      const onUp = e => {
        if (!dragging) return;
        dragging = false;
        try {
          btn.classList.remove('spm-dragging');
          const rect = btn.getBoundingClientRect();
          let left = rect.left;
          let top = rect.top;
          const snapOn = this.config.get('launchSnap');
          if (snapOn === undefined || !!snapOn) {
            ({ left, top } = this.snapLaunchButton(left, top, btn));
            btn.style.left = `${left}px`;
            btn.style.top = `${top}px`;
            // 回弹动画与提示光效
            btn.classList.add('spm-anim-spring', 'spm-anim-glow', 'spm-anim-shake');
            setTimeout(() => btn.classList.remove('spm-anim-spring', 'spm-anim-glow', 'spm-anim-shake'), 500);
            // 若开启半隐藏，判断靠近哪条边
            if (this.config.get('enableHalfHide')) {
              this.applyHalfHide(btn, left, top);
            } else {
              this.clearHalfHide(btn);
            }
          }
          this.saveLaunchButtonPosition(left, top);
          btn.releasePointerCapture?.(e.pointerId);
          // 若未发生明显移动，则当作点击切换面板
          clearTimeout(pressTimer);
          if (!moved) {
            // 长按已触发：不再切换面板
            if (longPressTriggered) {
              longPressTriggered = false;
              return;
            }
            // 若处于半隐藏状态：短按仅弹出按钮
            if (
              btn.classList.contains('spm-half-hide-left') ||
              btn.classList.contains('spm-half-hide-right') ||
              btn.classList.contains('spm-half-hide-top') ||
              btn.classList.contains('spm-half-hide-bottom')
            ) {
              this.clearHalfHide(btn);
              return;
            }
            if (this.isVisible) this.hidePanel();
            else this.showPanel();
          }
        } catch {}
      };

      // 使用 Pointer Events 统一处理
      btn.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);

      // 视口尺寸变化时，校准位置
      const onResize = () => {
        try {
          const raw = localStorage.getItem('spm_launch_pos');
          if (!raw) return;
          const pos = JSON.parse(raw);
          if (!pos) return;
          const p = this.clampLaunchButtonPos(pos.left, pos.top, btn);
          btn.style.left = `${p.left}px`;
          btn.style.top = `${p.top}px`;
          this.saveLaunchButtonPosition(p.left, p.top);
          if (this.config.get('enableHalfHide')) this.applyHalfHide(btn, p.left, p.top);
        } catch {}
      };
      window.addEventListener('resize', onResize);
    }

    // 半隐藏处理：根据按钮接近的边添加对应类
    applyHalfHide(btn, left, top) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const bw = btn.offsetWidth;
      const bh = btn.offsetHeight;
      const distances = [
        { side: 'left', d: left },
        { side: 'right', d: vw - (left + bw) },
        { side: 'top', d: top },
        { side: 'bottom', d: vh - (top + bh) },
      ];
      distances.sort((a, b) => a.d - b.d);
      const nearest = distances[0]?.side;
      this.clearHalfHide(btn);
      switch (nearest) {
        case 'left':
          btn.classList.add('spm-half-hide-left');
          break;
        case 'right':
          btn.classList.add('spm-half-hide-right');
          break;
        case 'top':
          btn.classList.add('spm-half-hide-top');
          break;
        case 'bottom':
          btn.classList.add('spm-half-hide-bottom');
          break;
      }
      // 悬停或短按时取消半隐藏，移开时恢复
      const reveal = () => this.clearHalfHide(btn);
      const maybeHide = () => {
        if (this.config.get('enableHalfHide'))
          this.applyHalfHide(btn, btn.getBoundingClientRect().left, btn.getBoundingClientRect().top);
      };
      btn.addEventListener('mouseenter', reveal, { once: true });
      btn.addEventListener('mouseleave', maybeHide, { once: true });
    }

    clearHalfHide(btn) {
      btn.classList.remove('spm-half-hide-left', 'spm-half-hide-right', 'spm-half-hide-top', 'spm-half-hide-bottom');
    }

    // 简易快捷菜单
    enableQuickMenu(btn) {
      btn.addEventListener('contextmenu', e => {
        e.preventDefault();
        this.showQuickMenuAt(btn, e.clientX, e.clientY);
      });
    }

    showQuickMenuAt(btn, x, y) {
      try {
        this.removeQuickMenu();
        const menu = document.createElement('div');
        menu.className = 'spm-quick-menu';
        menu.innerHTML = `
            <button data-action="open-table">打开：数据表格</button>
            <button data-action="open-settings">打开：设置</button>
            <button data-action="toggle-pause">${this.eventManager.isPaused ? '恢复自动刷新' : '暂停自动刷新'}</button>
          `;
        document.body.appendChild(menu);
        const rect = menu.getBoundingClientRect();
        const maxX = window.innerWidth - rect.width - 8;
        const maxY = window.innerHeight - rect.height - 8;
        menu.style.left = Math.min(x, maxX) + 'px';
        menu.style.top = Math.min(y, maxY) + 'px';
        const onClick = ev => {
          const act = ev.target?.getAttribute?.('data-action');
          switch (act) {
            case 'open-table':
              this.showPanel();
              this.switchView('table');
              break;
            case 'open-settings':
              this.showPanel();
              this.switchView('settings');
              break;
            case 'toggle-pause':
              if (this.eventManager.isPaused) this.eventManager.resumeAutoUpdate();
              else this.eventManager.pauseAutoUpdate();
              this.removeQuickMenu();
              break;
          }
        };
        menu.addEventListener('click', onClick);
        const onDoc = ev => {
          if (!menu.contains(ev.target)) this.removeQuickMenu();
        };
        setTimeout(() => document.addEventListener('pointerdown', onDoc, { once: true }), 0);
        this._quickMenuEl = menu;
      } catch {}
    }

    removeQuickMenu() {
      const el = this._quickMenuEl;
      if (el && el.parentNode) el.parentNode.removeChild(el);
      this._quickMenuEl = null;
    }

    createModal() {
      if (document.getElementById('spm-status-panel')) return;
      const panel = document.createElement('div');
      panel.id = 'spm-status-panel';
      if (this.config.get('enableDrawer')) panel.classList.add('spm-drawer');
      panel.innerHTML = `
				<div class="spm-header">
					<div class="spm-title">SPM 状态监控</div>
					<div class="spm-actions">
						<button id="spm-btn-refresh" class="spm-tab">刷新</button>
						<button id="spm-btn-close" class="spm-tab">关闭</button>
					</div>
				</div>
				<div class="spm-tabs">
					<button data-view="overview" class="spm-tab active">总览</button>
          <button data-view="roles" class="spm-tab">角色</button>
					<button data-view="table" class="spm-tab">数据表格</button>
          <button data-view="diagnostics" class="spm-tab">诊断</button>
          <button data-view="settings" class="spm-tab">设置</button>
				</div>
        <div class="spm-content" id="spm-content"></div>
        <div class="spm-resizer" title="调整大小"></div>
			`;
      document.body.appendChild(panel);
      this.panel = panel;
      // 应用记忆的几何尺寸与位置
      this.applySavedPanelGeometry();
      // 启用拖拽与缩放
      this.enablePanelDrag(panel);
      this.enablePanelResize(panel);
    }

    bindEvents() {
      document.getElementById('spm-btn-close')?.addEventListener('click', () => this.hidePanel());
      document.getElementById('spm-btn-refresh')?.addEventListener('click', () => this.refreshData('manual'));
      this.panel?.querySelectorAll('.spm-tab[data-view]')?.forEach(btn => {
        btn.addEventListener('click', e => {
          const view = e.currentTarget.getAttribute('data-view');
          this.switchView(view);
        });
      });
      this._onDataChanged = ev => this.refreshData(ev?.detail?.eventType || 'event');
      this.eventManager.eventBus.addEventListener('dataChanged', this._onDataChanged);
    }

    // 读取保存的面板几何
    applySavedPanelGeometry() {
      try {
        if (!this.config.get('rememberPanelGeometry')) return;
        const raw = localStorage.getItem('spm_panel_geom');
        if (!raw) return;
        const g = JSON.parse(raw);
        const panel = this.panel;
        if (!panel) return;
        if (typeof g.width === 'number') panel.style.width = g.width + 'px';
        if (typeof g.height === 'number') panel.style.height = g.height + 'px';
        if (typeof g.left === 'number' && typeof g.top === 'number') {
          panel.classList.add('spm-floating');
          const maxL = Math.max(8, window.innerWidth - panel.offsetWidth - 8);
          const maxT = Math.max(8, window.innerHeight - panel.offsetHeight - 8);
          const l = Math.min(Math.max(g.left, 8), maxL);
          const t = Math.min(Math.max(g.top, 8), maxT);
          panel.style.left = l + 'px';
          panel.style.top = t + 'px';
          panel.style.transform = 'none';
        }
      } catch {}
    }

    savePanelGeometry() {
      try {
        if (!this.panel) return;
        const r = this.panel.getBoundingClientRect();
        const g = {
          width: Math.round(r.width),
          height: Math.round(r.height),
          left: Math.round(r.left),
          top: Math.round(r.top),
        };
        localStorage.setItem('spm_panel_geom', JSON.stringify(g));
      } catch {}
    }

    enablePanelDrag(panel) {
      let dragging = false;
      let sx = 0,
        sy = 0,
        sl = 0,
        st = 0;
      const header = panel.querySelector('.spm-header');
      if (!header) return;
      header.style.cursor = 'move';
      const onDown = e => {
        if (e.button !== undefined && e.button !== 0) return;
        dragging = true;
        const rect = panel.getBoundingClientRect();
        sx = e.clientX;
        sy = e.clientY;
        sl = rect.left;
        st = rect.top;
        panel.classList.add('spm-floating');
        e.preventDefault();
      };
      const onMove = e => {
        if (!dragging) return;
        const dx = e.clientX - sx;
        const dy = e.clientY - sy;
        const l = Math.max(8, Math.min(window.innerWidth - panel.offsetWidth - 8, sl + dx));
        const t = Math.max(8, Math.min(window.innerHeight - panel.offsetHeight - 8, st + dy));
        panel.style.left = l + 'px';
        panel.style.top = t + 'px';
        panel.style.transform = 'none';
      };
      const onUp = () => {
        if (!dragging) return;
        dragging = false;
        this.savePanelGeometry();
      };
      header.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    }

    enablePanelResize(panel) {
      const resizer = panel.querySelector('.spm-resizer');
      if (!resizer) return;
      let resizing = false;
      let sw = 0,
        sh = 0,
        sx = 0,
        sy = 0;
      const onDown = e => {
        if (e.button !== undefined && e.button !== 0) return;
        resizing = true;
        const r = panel.getBoundingClientRect();
        sw = r.width;
        sh = r.height;
        sx = e.clientX;
        sy = e.clientY;
        e.preventDefault();
      };
      const onMove = e => {
        if (!resizing) return;
        const dx = e.clientX - sx;
        const dy = e.clientY - sy;
        const w = Math.max(560, Math.min(window.innerWidth - 40, sw + dx));
        const h = Math.max(360, Math.min(window.innerHeight - 40, sh + dy));
        panel.style.width = w + 'px';
        panel.style.height = h + 'px';
      };
      const onUp = () => {
        if (!resizing) return;
        resizing = false;
        this.savePanelGeometry();
      };
      resizer.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    }

    updateTheme(themeKey) {
      try {
        const tm = CONFIG?.themes?.[themeKey];
        if (!tm) return; // 未知主题保持现状
        const root = document.documentElement;
        // 主题定义中使用 background 字段，映射到 --spm-surface
        root.style.setProperty('--spm-surface', tm.background || tm.surface || '#0c0e14');
        root.style.setProperty('--spm-text', tm.text);
        root.style.setProperty('--spm-border', tm.border);
        root.style.setProperty('--spm-accent', tm.accent);
        // 不透明/无磨砂风格保持不变：shadow/radius/font 已在基础样式中
      } catch (e) {
        window.spmStatusMonitor?.errorHandler?.handleError?.(e, 'UIRenderer.updateTheme');
      }
    }

    switchView(view) {
      if (!['overview', 'roles', 'table', 'settings', 'diagnostics'].includes(view)) return;
      this.currentView = view;
      this.panel?.querySelectorAll('.spm-tab[data-view]')?.forEach(btn => {
        const is = btn.getAttribute('data-view') === view;
        btn.classList.toggle('active', is);
        btn.classList.toggle('is-active', is);
      });
      this.render();
    }

    computeDataSignature(data) {
      try {
        return JSON.stringify({
          sys: data.system,
          ver: data.version,
          ts: data.timestamp,
          persona: data.data?.persona?.currentPersona,
          tech: data.data?.technique?.currentTechnique,
          char: data.data?.interaction?.currentCharacter,
          res:
            typeof data.data?.resonance === 'number'
              ? data.data.resonance
              : data.data?.resonance?.level ?? data.data?.resonance?.value ?? null,
        });
      } catch {
        return String(Math.random());
      }
    }

    async refreshData(trigger = 'auto') {
      try {
        const data = await this.dataManager.getSystemData();
        const sig = this.computeDataSignature(data);
        if (sig !== this.lastDataSignature || this.currentView !== 'table') {
          this.lastDataSignature = sig;
          this.render();
        }
      } catch (e) {
        window.spmStatusMonitor?.errorHandler?.handleError?.(e, `refreshData:${trigger}`);
      }
    }

    render() {
      const container = document.getElementById('spm-content');
      if (!container) return;
      if (this.currentView === 'overview') return this.renderOverview(container);
      if (this.currentView === 'roles') return this.renderRolesView(container);
      if (this.currentView === 'table') return this.renderDataTableView(container);
      if (this.currentView === 'diagnostics') return this.renderDiagnosticsView(container);
      if (this.currentView === 'settings') return this.renderSettingsView(container);
    }

    // 角色视图：按角色展示最近一次状态（人格/技巧/共鸣/来源/时间），支持筛选/排序/状态徽章
    renderRolesView(container) {
      let summary = null;
      try {
        summary = JSON.parse(localStorage.getItem('spm_context.summary') || 'null');
      } catch {}
      const latest = summary?.latestByCharacter || {};
      let names = Object.keys(latest);
      if (!names.length) {
        container.innerHTML = '<div class="spm-muted">暂无角色数据，可先在诊断页注入测试数据</div>';
        return;
      }

      // 状态：控件初值
      if (!this.rolesSort) this.rolesSort = 'time_desc';
      if (this.rolesFreshOnly === undefined) this.rolesFreshOnly = false;
      if (this.rolesSearch === undefined) this.rolesSearch = '';
      if (!this.rolesGroupBy) this.rolesGroupBy = 'none'; // none | persona | technique
      if (!this.rolesExpanded) this.rolesExpanded = new Set();
      if (!this._rolesViewRestored) {
        try {
          const saved = JSON.parse(localStorage.getItem('spm_roles_view') || 'null');
          if (saved && typeof saved === 'object') {
            if (saved.sort) this.rolesSort = saved.sort;
            if (typeof saved.freshOnly === 'boolean') this.rolesFreshOnly = saved.freshOnly;
            if (typeof saved.search === 'string') this.rolesSearch = saved.search;
            if (saved.groupBy) this.rolesGroupBy = saved.groupBy;
            if (saved.minRes !== undefined) this.rolesMinRes = saved.minRes;
            if (Array.isArray(saved.expanded)) this.rolesExpanded = new Set(saved.expanded);
          }
        } catch {}
        this._rolesViewRestored = true;
      }
      const saveView = () => {
        try {
          const data = {
            sort: this.rolesSort,
            freshOnly: !!this.rolesFreshOnly,
            search: this.rolesSearch || '',
            groupBy: this.rolesGroupBy || 'none',
            minRes: this.rolesMinRes,
            expanded: Array.from(this.rolesExpanded || []),
          };
          localStorage.setItem('spm_roles_view', JSON.stringify(data));
        } catch {}
      };

      // 过滤
      const q = String(this.rolesSearch || '')
        .toLowerCase()
        .trim();
      const minRes = Number(this.rolesMinRes);
      const hasMin = !isNaN(minRes);
      const now = Date.now();
      const isFresh = tsStr => {
        const ts = Date.parse(tsStr || '');
        if (!ts) return false;
        return (now - ts) / 60000 <= 30;
      };
      names = names.filter(name => {
        const r = latest[name] || {};
        const text = [name, r.persona, r.technique, r.source].map(v => (v || '').toString().toLowerCase()).join(' ');
        if (q && !text.includes(q)) return false;
        const res = Number(r?.resonance);
        if (hasMin && (isNaN(res) || res < minRes)) return false;
        if (this.rolesFreshOnly && !isFresh(r.ts)) return false;
        return true;
      });

      // 排序
      const toTs = v => (v ? Date.parse(v) || 0 : 0);
      names.sort((a, b) => {
        const ra = latest[a] || {};
        const rb = latest[b] || {};
        switch (this.rolesSort) {
          case 'time_asc':
            return toTs(ra.ts) - toTs(rb.ts);
          case 'res_desc':
            return (Number(rb.resonance) || -Infinity) - (Number(ra.resonance) || -Infinity);
          case 'res_asc':
            return (Number(ra.resonance) || Infinity) - (Number(rb.resonance) || Infinity);
          case 'name_desc':
            return String(b).localeCompare(String(a));
          case 'name_asc':
            return String(a).localeCompare(String(b));
          case 'time_desc':
          default:
            return toTs(rb.ts) - toTs(ra.ts);
        }
      });

      // 渐变背景/边框（根据共鸣数值映射 0 红 → 120 绿）
      const bgStyleForRes = v => {
        const n = Number(v);
        if (isNaN(n)) return '';
        const clamped = Math.max(0, Math.min(100, n));
        const hue = Math.round((clamped / 100) * 120);
        const bg = `linear-gradient(90deg, hsla(${hue},70%,40%,0.18), transparent)`;
        const border = `hsla(${hue},70%,40%,0.35)`;
        return `background:${bg}; border-color:${border};`;
      };

      // 徽章
      const safe = v => (v === undefined || v === null || v === '' ? '—' : String(v));
      const badge = (text, bg, fg = '#000') =>
        `<span style="display:inline-block; padding:2px 6px; border-radius:999px; font-size:12px; background:${bg}; color:${fg};">${text}</span>`;
      const resBadge = v => {
        const n = Number(v);
        if (isNaN(n)) return badge('共鸣 —', 'rgba(128,128,128,0.2)', 'var(--spm-text)');
        if (n >= 75) return badge(`共鸣 高 ${n}`, 'rgba(46,204,113,0.25)', '#0b5');
        if (n >= 50) return badge(`共鸣 中 ${n}`, 'rgba(241,196,15,0.25)', '#a87a00');
        return badge(`共鸣 低 ${n}`, 'rgba(231,76,60,0.22)', '#b11');
      };
      const freshBadge = tsStr => {
        const ts = Date.parse(tsStr || '');
        if (!ts) return badge('时间 未知', 'rgba(128,128,128,0.2)', 'var(--spm-text)');
        const mins = Math.round((now - ts) / 60000);
        if (mins <= 30) return badge('新', 'rgba(52,152,219,0.22)', '#1b6ea8');
        if (mins <= 60) return badge('偏旧', 'rgba(243,156,18,0.22)', '#a86a00');
        return badge('过期', 'rgba(149,165,166,0.25)', '#555');
      };

      // 控件 + 卡片（含分组）
      const controls = `
        <div class="spm-controls" style="display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:8px;">
          <input type="text" id="spm-roles-search" placeholder="搜索角色/人格/技巧..." value="${escapeHtml(
            this.rolesSearch || '',
          )}" style="min-width:180px; padding:4px 8px; border:1px solid var(--spm-border); border-radius:6px; background:var(--spm-surface); color:var(--spm-text);" />
          <label class="spm-muted">最小共鸣 <input type="number" id="spm-roles-minRes" min="0" max="100" step="1" value="${
            this.rolesMinRes ?? ''
          }" style="width:80px; padding:4px 6px; border:1px solid var(--spm-border); border-radius:6px; background:var(--spm-surface); color:var(--spm-text);" /></label>
          <label class="spm-muted"><input type="checkbox" id="spm-roles-freshOnly" ${
            this.rolesFreshOnly ? 'checked' : ''
          }/> 仅显示最近30分钟</label>
          <label class="spm-muted">分组
            <select id="spm-roles-group" style="padding:4px 6px; border:1px solid var(--spm-border); border-radius:6px; background:var(--spm-surface); color:var(--spm-text);">
              <option value="none" ${this.rolesGroupBy === 'none' ? 'selected' : ''}>不分组</option>
              <option value="persona" ${this.rolesGroupBy === 'persona' ? 'selected' : ''}>按人格</option>
              <option value="technique" ${this.rolesGroupBy === 'technique' ? 'selected' : ''}>按技巧</option>
            </select>
          </label>
          <label class="spm-muted">排序
            <select id="spm-roles-sort" style="padding:4px 6px; border:1px solid var(--spm-border); border-radius:6px; background:var(--spm-surface); color:var(--spm-text);">
              <option value="time_desc" ${this.rolesSort === 'time_desc' ? 'selected' : ''}>时间 最新优先</option>
              <option value="time_asc" ${this.rolesSort === 'time_asc' ? 'selected' : ''}>时间 最旧优先</option>
              <option value="res_desc" ${this.rolesSort === 'res_desc' ? 'selected' : ''}>共鸣 从高到低</option>
              <option value="res_asc" ${this.rolesSort === 'res_asc' ? 'selected' : ''}>共鸣 从低到高</option>
              <option value="name_asc" ${this.rolesSort === 'name_asc' ? 'selected' : ''}>角色名 A→Z</option>
              <option value="name_desc" ${this.rolesSort === 'name_desc' ? 'selected' : ''}>角色名 Z→A</option>
            </select>
          </label>
          <div style="display:flex; gap:6px;">
            <button id="spm-roles-expand-all" class="spm-tab">展开全部</button>
            <button id="spm-roles-collapse-all" class="spm-tab">折叠全部</button>
          </div>
        </div>`;

      // 单卡片（支持展开明细）
      const buildCard = (name, r) => {
        const style = bgStyleForRes(r.resonance);
        const expanded = this.rolesExpanded?.has?.(name);
        const recent = (summary?.lastN || []).filter(x => x?.character === name).slice(0, 5);
        const detail = expanded
          ? `<div class="spm-role-detail" style="margin-top:8px;">
              <div class="spm-muted" style="margin-bottom:4px;">最近记录</div>
              <ul style="margin:0; padding-left:16px;">
                ${recent
                  .map(
                    it =>
                      `<li>${escapeHtml(it.ts)} ｜ 人格：${escapeHtml(safe(it.persona))} ｜ 技巧：${escapeHtml(
                        safe(it.technique),
                      )} ｜ 共鸣：${escapeHtml(safe(it.resonance))} ｜ 来源：${escapeHtml(safe(it.source))}</li>`,
                  )
                  .join('')}
              </ul>
            </div>`
          : '';
        return `
          <div class="spm-card spm-role-card" data-role-name="${escapeHtml(
            name,
          )}" style="border:1px solid var(--spm-border); border-radius:8px; padding:10px; display:flex; gap:8px; align-items:flex-start; cursor:pointer; ${style}">
            <div style="flex:0 0 auto; width:8px; height:8px; margin-top:6px; border-radius:50%; background:var(--spm-accent);"></div>
            <div style="flex:1 1 auto;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <div style="font-weight:600;">${escapeHtml(name)}</div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">${resBadge(r.resonance)} ${freshBadge(r.ts)}</div>
              </div>
              <div class="spm-muted" style="margin-top:4px;">
                人格：${escapeHtml(safe(r.persona))} ｜ 技巧：${escapeHtml(safe(r.technique))} ｜ 共鸣：${escapeHtml(
          safe(r.resonance),
        )}
              </div>
              <div class="spm-muted" style="margin-top:2px;">来源：${escapeHtml(safe(r.source))} ｜ 时间：${escapeHtml(
          safe(r.ts),
        )}</div>
              ${detail}
            </div>
          </div>`;
      };

      const renderGrouped = () => {
        if (this.rolesGroupBy === 'none') {
          const html = names.map(n => buildCard(n, latest[n] || {})).join('');
          return `<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:10px;">${html}</div>`;
        }
        const groups = Object.create(null);
        for (const n of names) {
          const r = latest[n] || {};
          const key = this.rolesGroupBy === 'persona' ? r.persona || '未定义' : r.technique || '未定义';
          (groups[key] ||= []).push(n);
        }
        const keys = Object.keys(groups).sort((a, b) => String(a).localeCompare(String(b)));
        return keys
          .map(k => {
            const html = groups[k].map(n => buildCard(n, latest[n] || {})).join('');
            const label = this.rolesGroupBy === 'persona' ? '人格' : '技巧';
            return `<div style="margin-bottom:12px;">
              <div style="font-weight:600; margin:6px 0;">${label}：${escapeHtml(k)}（${groups[k].length}）</div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:10px;">${html}</div>
            </div>`;
          })
          .join('');
      };

      container.innerHTML = controls + renderGrouped();

      // 绑定控件事件
      container.querySelector('#spm-roles-search')?.addEventListener('input', e => {
        const val = e.target?.value || '';
        clearTimeout(this._rolesSearchTimer);
        this._rolesSearchTimer = setTimeout(() => {
          this.rolesSearch = val;
          saveView();
          this.renderRolesView(container);
        }, 200);
      });
      container.querySelector('#spm-roles-minRes')?.addEventListener('change', e => {
        const v = e.target?.value;
        this.rolesMinRes = v === '' ? undefined : Number(v);
        saveView();
        this.renderRolesView(container);
      });
      container.querySelector('#spm-roles-freshOnly')?.addEventListener('change', e => {
        this.rolesFreshOnly = !!e.target?.checked;
        saveView();
        this.renderRolesView(container);
      });
      container.querySelector('#spm-roles-sort')?.addEventListener('change', e => {
        this.rolesSort = e.target?.value || 'time_desc';
        saveView();
        this.renderRolesView(container);
      });
      container.querySelector('#spm-roles-group')?.addEventListener('change', e => {
        this.rolesGroupBy = e.target?.value || 'none';
        saveView();
        this.renderRolesView(container);
      });

      // 点击卡片展开/收起最近明细
      container.querySelectorAll('.spm-role-card')?.forEach(card => {
        card.addEventListener('click', e => {
          const name = e.currentTarget?.getAttribute?.('data-role-name');
          if (!name) return;
          if (this.rolesExpanded.has(name)) this.rolesExpanded.delete(name);
          else this.rolesExpanded.add(name);
          saveView();
          this.renderRolesView(container);
        });
      });

      container.querySelector('#spm-roles-expand-all')?.addEventListener('click', () => {
        try {
          names.forEach(n => this.rolesExpanded.add(n));
          saveView();
          this.renderRolesView(container);
        } catch {}
      });
      container.querySelector('#spm-roles-collapse-all')?.addEventListener('click', () => {
        try {
          this.rolesExpanded.clear();
          saveView();
          this.renderRolesView(container);
        } catch {}
      });
    }

    // 诊断/自检视图
    renderDiagnosticsView(container) {
      // 读取当前摘要与关键状态
      let summary = null;
      try {
        summary = JSON.parse(localStorage.getItem('spm_context.summary') || 'null');
      } catch {}
      const mvu = this.dataManager.getMVUTableDataLocal();
      const history = this.dataManager.getHistory();
      const lines = [];
      const s = v => (v === undefined || v === null ? '—' : String(v));
      const latest3 = (summary?.lastN || []).slice(0, 3);
      lines.push(`<div>上下文摘要版本：${s(summary?.schemaVersion)}  更新时间：${s(summary?.updatedAt)}</div>`);
      lines.push(
        `<div>桥接窗口：${s(summary?.meta?.windowSize)}  扫描记录：${s(summary?.meta?.scanned)}  记录模式：${s(
          summary?.meta?.recordMode,
        )}</div>`,
      );
      lines.push(
        `<div>MVU 表索引：${s(mvu.tableIndex)}  行数：${s(mvu.rows?.length || 0)}  历史条数：${s(
          history.length,
        )}</div>`,
      );
      if (latest3.length) {
        lines.push('<hr/><div><strong>最近3条：</strong></div>');
        lines.push(
          '<ol style="margin-top:6px;">' +
            latest3
              .map(
                r =>
                  `<li>${s(r.ts)} | 角色：${s(r.character)} | 人格：${s(r.persona)} | 技巧：${s(
                    r.technique,
                  )} | 共鸣：${s(r.resonance)}</li>`,
              )
              .join('') +
            '</ol>',
        );
      }

      container.innerHTML = `
          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            <button id="spm-diag-refresh" class="spm-tab">刷新诊断</button>
            <button id="spm-diag-rebuild-summary" class="spm-tab">重建摘要</button>
            <button id="spm-diag-dedupe-mvu" class="spm-tab">去重MVU（按角色保留最新）</button>
            <button id="spm-diag-clear-history" class="spm-tab">清空历史</button>
            <button id="spm-diag-force-sync" class="spm-tab">强制同步到监督层</button>
            <button id="spm-diag-inject-mock" class="spm-tab">注入测试数据</button>
            <button id="spm-diag-direct-sync" class="spm-tab">直写MVU变量</button>
            <button id="spm-diag-view-queue" class="spm-tab">查看命令队列</button>
            <button id="spm-diag-clear-queue" class="spm-tab">清空命令队列</button>
            <button id="spm-diag-clear-trends" class="spm-tab">清空趋势样本</button>
          </div>
          <div class="spm-code" style="white-space:pre-wrap;">${lines.join('\n')}</div>
        `;

      // 绑定按钮
      container
        .querySelector('#spm-diag-refresh')
        ?.addEventListener('click', () => this.renderDiagnosticsView(container));
      container.querySelector('#spm-diag-rebuild-summary')?.addEventListener('click', async () => {
        const res = await this.dataManager.rebuildContextSummary();
        alert(res.ok ? '摘要已重建' : `失败：${res.error || 'unknown'}`);
        this.renderDiagnosticsView(container);
      });
      container.querySelector('#spm-diag-dedupe-mvu')?.addEventListener('click', async () => {
        const res = await this.dataManager.dedupeMVUTableByCharacter();
        if (res.error) alert(`失败：${res.error}`);
        else alert(res.changed ? `已去重，现保留 ${res.kept} 行` : '无需变更');
        // 去重后建议重建摘要
        try {
          await this.dataManager.rebuildContextSummary();
        } catch {}
        this.renderDiagnosticsView(container);
      });
      container.querySelector('#spm-diag-clear-history')?.addEventListener('click', () => {
        if (confirm('确定清空历史记录与缓存？')) {
          const ok = this.dataManager.clearHistory();
          alert(ok ? '历史已清空' : '清空失败');
          // 清空后重建摘要
          this.dataManager.rebuildContextSummary().finally(() => this.renderDiagnosticsView(container));
        }
      });
      container.querySelector('#spm-diag-force-sync')?.addEventListener('click', async () => {
        const res = await this.dataManager.forceSyncContextToSupervisor();
        alert(res.ok ? '已触发监督层同步' : `失败：${res.error || 'unknown'}`);
      });
      container.querySelector('#spm-diag-inject-mock')?.addEventListener('click', async () => {
        const res = await this.dataManager.injectMockData(3);
        alert(res.ok ? `已注入 ${res.injected} 条测试数据` : `失败：${res.error || 'unknown'}`);
        this.renderDiagnosticsView(container);
      });
      container.querySelector('#spm-diag-direct-sync')?.addEventListener('click', async () => {
        const res = await this.dataManager.directSyncToMVU();
        alert(res.ok ? `直写完成：${res.count || 0} 条` : `失败：${res.error || 'unknown'}`);
      });
      container.querySelector('#spm-diag-clear-trends')?.addEventListener('click', () => {
        try {
          this._healthTrend = [];
          this._respTrend = [];
          this._memTrend = [];
          // 若启用了持久化，同时清理本地存储
          try {
            if (this.config?.get('persistTrends')) {
              localStorage.removeItem('spm.trend.health');
              localStorage.removeItem('spm.trend.resp');
              localStorage.removeItem('spm.trend.mem');
            }
          } catch {}
          alert('已清空趋势样本');
        } catch (e) {
          alert('操作失败');
        }
      });
      container.querySelector('#spm-diag-view-queue')?.addEventListener('click', () => {
        try {
          const key = 'spm_command.queue';
          const arr = JSON.parse(localStorage.getItem(key) || '[]');
          const head = arr.slice(-5);
          alert(
            `命令队列：共 ${arr.length} 条\n最近项：\n` +
              head.map(x => `${new Date(x.ts).toLocaleString()} · ${x.action}`).join('\n'),
          );
        } catch (e) {
          alert('读取失败');
        }
      });
      container.querySelector('#spm-diag-clear-queue')?.addEventListener('click', () => {
        if (!confirm('确定清空命令队列？')) return;
        try {
          localStorage.setItem('spm_command.queue', '[]');
          alert('已清空');
        } catch (e) {
          alert('清空失败');
        }
      });
    }

    renderOverview(container) {
      try {
        // 样式注入
        this.ensureOverviewStyles();

        const getVar = key => {
          try {
            return this.dataManager?.dependencyChecker?.getSPM55Variable?.(key);
          } catch {
            return undefined;
          }
        };

        // MVU 核心与监控
        const status = getVar('spm_system.status') || 'unknown';
        const systemActive = String(status).toLowerCase() === 'active' || status === '运行中';
        const sysVersion = getVar('spm_system.version') || '5.5';
        const uptime = getVar('system_monitoring.uptime') || 'N/A';
        const responseTime = getVar('system_monitoring.response_time');
        const memoryUsage = getVar('system_monitoring.memory_usage');
        const health = getVar('spm_system.performance.health_score');

        // 人格
        const currentPersona = getVar('persona_system.current_persona') || 'N/A';
        const personaWeights = getVar('persona_system.persona_weights') || {};
        const personaLastSwitch = getVar('persona_system.last_switch');
        const personaAvail = getVar('persona_system.available_personas') || {};
        const personaActivation = personaAvail?.[currentPersona]?.activation_count;

        // 技巧
        const currentTechnique = getVar('technique_system.current_technique') || 'N/A';
        const techniquePaths = getVar('technique_system.technique_paths') || {};
        const currentTechStats = techniquePaths?.[currentTechnique] || {};
        const techProf = this.asPercent(currentTechStats?.proficiency);
        const techSuccess = this.asPercent(currentTechStats?.success_rate);
        const techUsageCount = currentTechStats?.usage_count ?? getVar('technique_system.total_usage');
        const techLastUsed = currentTechStats?.last_used ?? getVar('technique_system.last_usage');

        // 演化
        const evoStage = getVar('evolution_system.current_stage') || 'N/A';
        const evoProgress = getVar('evolution_system.progress_percentage');
        const expTrack = getVar('evolution_system.experience_tracking') || {};
        const totalExp = expTrack.total_experience ?? '—';
        const totalInteractions = expTrack.total_interactions ?? '—';
        const avgExp = expTrack.avg_experience_per_interaction ?? '—';
        const todayGain = expTrack.today_gained ?? '—';
        const evoPath = getVar('evolution_system.evolution_path') || '';
        // 监督层演化预警（草图：evolution_state.alerts）
        const evoState = getVar('evolution_state') || {};
        const alerts = Array.isArray(evoState?.alerts) ? evoState.alerts : [];

        // 活动
        const activities = this.getRecentActivities() || [];

        // 权重Top5
        const weightsArray = Object.entries(personaWeights)
          .map(([k, v]) => ({ name: k, val: Number(v) }))
          .filter(x => !Number.isNaN(x.val))
          .sort((a, b) => b.val - a.val)
          .slice(0, 5);

        // 技巧Top
        const techArray = Object.entries(techniquePaths).map(([name, v]) => ({
          name,
          prof: this.asPercent(v?.proficiency),
          usage: v?.usage_count ?? 0,
        }));
        techArray.sort((a, b) => (b.prof ?? 0) - (a.prof ?? 0));
        const topTechList = techArray.slice(0, 6);

        const statusPill = systemActive ? '🟢 活跃' : '🟡 待机';

        container.innerHTML = `
          <div class="spm-overview-header">
            <div class="spm-title">🎯 SPM 5.5 MVU化系统控制面板 <small>v${escapeHtml(sysVersion)}</small></div>
            <div class="spm-status-pill ${systemActive ? 'ok' : 'warn'}">${statusPill}</div>
          </div>

          <div class="spm-overview-grid">
            <div class="spm-card persona">
              <div class="spm-card-title">🎭 人格系统</div>
              <div class="spm-kv"><span>当前人格</span><b>${escapeHtml(currentPersona)}</b></div>
              <div class="spm-section-sub">权重分布</div>
              <div class="spm-bars">
                ${weightsArray.map(w => this.renderBar(w.name, Math.round((w.val ?? 0) * 100))).join('')}
              </div>
              <div class="spm-list small">
                <div>• 激活次数: ${escapeHtml(personaActivation ?? '—')} 次</div>
                <div>• 最后切换: ${escapeHtml(this.formatRelativeTime(personaLastSwitch))}</div>
              </div>
              <div class="spm-actions">
                <button class="spm-btn" data-action="switch-persona" data-payload='{"persona":"成熟系"}'>切换到成熟系</button>
                <button class="spm-btn ghost" data-action="open-persona-mix">人格混合</button>
                <button class="spm-btn ghost" data-action="view-persona-history">查看历史</button>
              </div>
            </div>

            <div class="spm-card technique">
              <div class="spm-card-title">🎯 技巧系统</div>
              <div class="spm-kv"><span>当前技巧</span><b>${escapeHtml(currentTechnique)}</b></div>
              <div class="spm-section-sub">熟练度</div>
              ${this.renderProgressBlock(techProf)}
              <div class="spm-list small">
                <div>• 使用次数: ${escapeHtml(techUsageCount ?? '—')}</div>
                <div>• 成功率: ${this.formatPercent(techSuccess)}</div>
                <div>• 最后使用: ${escapeHtml(this.formatRelativeTime(techLastUsed))}</div>
              </div>
              <div class="spm-section-sub">技巧库(Top)</div>
              <div class="spm-tech-list">
                ${topTechList
                  .map(
                    t =>
                      `<span class="spm-tech-pill" title="使用 ${escapeHtml(String(t.usage))} 次">${escapeHtml(
                        t.name,
                      )} · ${this.formatPercent(t.prof)}</span>`,
                  )
                  .join('')}
              </div>
              <div class="spm-actions">
                <button class="spm-btn" data-action="use-technique" data-payload='{"technique":"玉手之艺"}'>使用玉手之艺</button>
                <button class="spm-btn ghost" data-action="show-tech-performance">技巧表现</button>
              </div>
            </div>

            <div class="spm-card evolution">
              <div class="spm-card-title">🧬 演化系统</div>
              <div class="spm-kv"><span>当前阶段</span><b>${escapeHtml(evoStage)}</b></div>
              <div class="spm-section-sub">演化进度</div>
              ${this.renderProgressBlock(evoProgress)}
              <div class="spm-list small">
                <div>• 总经验值: ${escapeHtml(totalExp)}</div>
                <div>• 总交互: ${escapeHtml(totalInteractions)}</div>
                <div>• 平均/交互: ${escapeHtml(avgExp)}</div>
                <div>• 今日获得: ${escapeHtml(todayGain)}</div>
              </div>
              ${
                evoPath
                  ? `<div class="spm-section-sub">演化路径</div><div class="spm-path">${escapeHtml(evoPath)}</div>`
                  : ''
              }
              <div class="spm-actions">
                <button class="spm-btn" data-action="accelerate-evolution">加速演化</button>
                <button class="spm-btn ghost" data-action="set-evolution-direction">设置方向</button>
              </div>
            </div>

            <div class="spm-card stats">
              <div class="spm-card-title">📊 数据统计</div>
              <div class="spm-list small">
                <div>• 运行时间: ${escapeHtml(uptime)}</div>
                <div>• 响应时间: ${responseTime != null ? `${responseTime}s` : '—'}</div>
                <div>• 内存使用: ${memoryUsage != null ? `${memoryUsage}MB` : '—'}</div>
                <div>• 系统健康度: ${health != null ? `${health}%` : '—'}</div>
              </div>
              <div class="spm-stat-viz">
                <div class="spm-health" id="spm-health-gauge"></div>
                <svg class="spm-spark" id="spm-health-spark" viewBox="0 0 160 40" preserveAspectRatio="none"></svg>
              </div>
              <div class="spm-stat-sparks">
                <div class="row">
                  <span class="lbl">响应</span>
                  <svg class="spm-spark" id="spm-resp-spark" viewBox="0 0 160 40" preserveAspectRatio="none"></svg>
                  <span class="unit">秒</span>
                </div>
                <div class="row">
                  <span class="lbl">内存</span>
                  <svg class="spm-spark" id="spm-mem-spark" viewBox="0 0 160 40" preserveAspectRatio="none"></svg>
                  <span class="unit">MB</span>
                </div>
              </div>
              <div class="spm-actions">
                <button class="spm-btn ghost" data-action="export-report">详细报告</button>
                <button class="spm-btn ghost" data-action="export-data">导出数据</button>
                <button class="spm-btn ghost" data-action="run-diagnostics">系统诊断</button>
              </div>
            </div>
          </div>

          <div class="spm-section">
            <div class="spm-section-title">🎮 系统控制中心</div>
            <div class="spm-ctrl-grid">
              ${[
                { name: '系统激活', state: systemActive ? '🟢 活跃' : '🟡 待机', action: 'toggle-activation' },
                { name: '人格混合', state: '🔵 可用', action: 'open-persona-mix' },
                { name: '高级互动', state: '🟡 待机', action: 'advanced-interaction' },
                { name: '情境分析', state: '🟢 运行', action: 'context-analysis' },
                { name: '台词生成', state: '🟢 就绪', action: 'line-gen' },
                { name: '姿势推荐', state: '🟢 就绪', action: 'pose-suggest' },
                { name: '数据查询', state: '🟢 可用', action: 'data-query' },
                { name: '系统验证', state: '🟢 正常', action: 'system-validate' },
                { name: '全局设置', state: '⚙️ 设置', action: 'global-settings' },
                { name: '恢复默认', state: '🧹 重置', action: 'restore-defaults' },
              ]
                .map(
                  m => `
                <div class="spm-ctrl-item" data-action="${m.action}">
                  <div class="name">${escapeHtml(m.name)}</div>
                  <div class="state">${escapeHtml(m.state)}</div>
                </div>`,
                )
                .join('')}
            </div>
          </div>

          <div class="spm-section">
            <div class="spm-section-title">📈 实时数据监控</div>
            <div class="spm-activity-list">
              ${
                activities.length
                  ? activities
                      .slice(0, 8)
                      .map(
                        a => `
                  <div class="spm-activity-item ${a.type || ''}">
                    <span class="ts">${escapeHtml(this.formatRelativeTime(a.timestamp))}</span>
                    <span class="desc">${escapeHtml(a.description || a.type || '')}</span>
                    ${a.details ? `<span class="details">${escapeHtml(a.details)}</span>` : ''}
                  </div>`,
                      )
                      .join('')
                  : '<div class="spm-empty">暂无活动</div>'
              }
            </div>
          </div>

          ${
            alerts.length
              ? `
          <div class="spm-section">
            <div class="spm-section-title">⚠️ 预警信息</div>
            <div class="spm-alerts">
              ${alerts.map(a => `<div class=\"spm-alert-item warn\">${escapeHtml(String(a))}</div>`).join('')}
            </div>
            <div class="spm-actions" style="margin-top:8px">
              <button class="spm-btn ghost" data-action="view-logs">查看日志</button>
              <button class="spm-btn ghost" data-action="clear-alerts">清除警告</button>
            </div>
          </div>`
              : ''
          }

          <div class="spm-section">
            <div class="spm-section-title">🎯 快速指令面板</div>
            <div class="spm-quick-groups">
              <div class="grp">
                <button class="spm-btn" data-action="spm-activate">SPM激活</button>
                <button class="spm-btn ghost" data-action="system-restart">系统重启</button>
                <button class="spm-btn ghost" data-action="data-backup">数据备份</button>
                <button class="spm-btn ghost" data-action="restore-defaults">恢复默认</button>
              </div>
              <div class="grp">
                <button class="spm-btn" data-action="switch-persona" data-payload='{"persona":"成熟系"}'>切换到成熟系</button>
                <button class="spm-btn ghost" data-action="open-persona-mix">人格混合</button>
                <button class="spm-btn ghost" data-action="reset-persona-weights">重置权重</button>
              </div>
              <div class="grp">
                <button class="spm-btn" data-action="use-technique" data-payload='{"technique":"玉手之艺"}'>使用玉手之艺</button>
                <button class="spm-btn ghost" data-action="show-tech-performance">技巧表现</button>
                <button class="spm-btn ghost" data-action="show-tech-level">查看熟练度</button>
              </div>
              <div class="grp">
                <button class="spm-btn" data-action="accelerate-evolution">加速演化</button>
                <button class="spm-btn ghost" data-action="set-evolution-direction">设置方向</button>
                <button class="spm-btn ghost" data-action="show-evo-progress">查看进度</button>
              </div>
            </div>
          </div>
        `;

        // 若启用持久化趋势样本，首次渲染时尝试从 localStorage 恢复
        try {
          if (this.config?.get('persistTrends') && !this._trendLoaded) {
            const parseArr = key => {
              try {
                const raw = localStorage.getItem(key);
                const arr = JSON.parse(raw || '[]');
                if (!Array.isArray(arr)) return [];
                return arr
                  .map(v => Number(v))
                  .filter(v => !Number.isNaN(v))
                  .slice(-30);
              } catch {
                return [];
              }
            };
            if (!Array.isArray(this._healthTrend) || this._healthTrend.length === 0) {
              this._healthTrend = parseArr('spm.trend.health');
            }
            if (!Array.isArray(this._respTrend) || this._respTrend.length === 0) {
              this._respTrend = parseArr('spm.trend.resp');
            }
            if (!Array.isArray(this._memTrend) || this._memTrend.length === 0) {
              this._memTrend = parseArr('spm.trend.mem');
            }
            this._trendLoaded = true;
          }
        } catch {}

        // 更新可视化
        const hval = Number(health);
        const hv = !isNaN(hval) ? Math.max(0, Math.min(100, hval)) : null;
        this._healthTrend = this._healthTrend || [];
        if (hv != null) {
          this._healthTrend.push(hv);
          if (this._healthTrend.length > 30) this._healthTrend.shift();
        }
        this.updateStatsVisuals(hv, this._healthTrend);

        // 额外趋势：响应时间与内存使用
        const rtNum = Number(responseTime);
        const muNum = Number(memoryUsage);
        this._respTrend = this._respTrend || [];
        this._memTrend = this._memTrend || [];
        if (!Number.isNaN(rtNum)) {
          this._respTrend.push(Math.max(0, rtNum));
          if (this._respTrend.length > 30) this._respTrend.shift();
        }
        if (!Number.isNaN(muNum)) {
          this._memTrend.push(Math.max(0, muNum));
          if (this._memTrend.length > 30) this._memTrend.shift();
        }
        this.updateSparkline('spm-resp-spark', this._respTrend, Math.max(...this._respTrend, 1), '#22d3ee');
        this.updateSparkline('spm-mem-spark', this._memTrend, Math.max(...this._memTrend, 1), '#f59e0b');

        // 将趋势样本持久化
        try {
          if (this.config?.get('persistTrends')) {
            const cap = arr => (Array.isArray(arr) ? arr.slice(-30) : []);
            localStorage.setItem('spm.trend.health', JSON.stringify(cap(this._healthTrend)));
            localStorage.setItem('spm.trend.resp', JSON.stringify(cap(this._respTrend)));
            localStorage.setItem('spm.trend.mem', JSON.stringify(cap(this._memTrend)));
          }
        } catch {}

        this.attachOverviewHandlers(container);
      } catch (e) {
        console.error('[SPM Overview] 渲染失败:', e);
        container.innerHTML = '<div class="spm-empty">概览渲染失败</div>';
      }
    }

    // === Overview helpers ===
    ensureOverviewStyles() {
      if (document.getElementById('spm-overview-styles')) return;
      const style = document.createElement('style');
      style.id = 'spm-overview-styles';
      style.textContent = `
        .spm-overview-header{display:flex;align-items:center;justify-content:space-between;margin:6px 0 10px}
        .spm-title{font-size:16px;font-weight:600}
        .spm-title small{font-weight:400;opacity:.7;margin-left:6px}
        .spm-status-pill{padding:2px 8px;border-radius:999px;font-size:12px;border:1px solid var(--spm-border,rgba(255,255,255,.15));}
        .spm-status-pill.ok{background:rgba(16,185,129,.12);border-color:rgba(16,185,129,.35)}
        .spm-status-pill.warn{background:rgba(245,158,11,.12);border-color:rgba(245,158,11,.35)}

        .spm-overview-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-bottom:12px}
        .spm-card{background:var(--spm-card-bg,rgba(255,255,255,.05));border:1px solid var(--spm-border,rgba(255,255,255,.12));border-radius:12px;padding:12px;box-shadow:0 2px 12px rgba(0,0,0,.12);transition:transform .15s ease, box-shadow .2s}
        .spm-card:hover{transform:translateY(-2px);box-shadow:0 6px 18px rgba(0,0,0,.18)}
        .spm-card-title{font-weight:600;margin-bottom:8px}
        .spm-kv{display:flex;align-items:center;justify-content:space-between;margin:4px 0 8px}
        .spm-section-sub{opacity:.8;font-size:12px;margin:6px 0}
        .spm-bars .bar{margin:6px 0}
        .spm-bars .bar .lbl{display:flex;align-items:center;justify-content:space-between;font-size:12px;margin-bottom:3px;opacity:.85}
        .spm-bars .bar .track{height:8px;background:rgba(255,255,255,.08);border-radius:999px;overflow:hidden}
        .spm-bars .bar .fill{height:100%;background:linear-gradient(90deg,#22d3ee,#a78bfa);}
        .spm-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
        .spm-btn{background:linear-gradient(135deg,#667eea 0%, #764ba2 100%);border:none;color:#fff;padding:6px 10px;border-radius:8px;font-size:12px;cursor:pointer}
        .spm-btn.ghost{background:transparent;color:inherit;border:1px solid var(--spm-border,rgba(255,255,255,.2))}
        .spm-list.small{font-size:12px;opacity:.9;display:grid;gap:3px}
        .spm-path{font-size:12px;opacity:.9}
        .spm-tech-list{display:flex;flex-wrap:wrap;gap:6px}
        .spm-tech-pill{border:1px solid var(--spm-border,rgba(255,255,255,.18));border-radius:999px;padding:3px 8px;font-size:12px;opacity:.9}

        .spm-section{margin-top:12px}
        .spm-section-title{font-weight:600;margin-bottom:8px}
        .spm-ctrl-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}
        .spm-ctrl-item{border:1px solid var(--spm-border,rgba(255,255,255,.14));border-radius:10px;padding:10px;cursor:pointer;display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,.03)}
        .spm-ctrl-item:hover{background:rgba(255,255,255,.06)}

        .spm-activity-list{display:grid;gap:6px}
        .spm-activity-item{display:flex;gap:8px;align-items:center;border:1px dashed var(--spm-border,rgba(255,255,255,.14));border-radius:8px;padding:6px 8px}
        .spm-activity-item .ts{opacity:.8;font-size:12px;width:80px}
        .spm-activity-item .desc{font-size:13px}
        .spm-activity-item .details{opacity:.8;font-size:12px;margin-left:auto}
        .spm-empty{opacity:.7;padding:12px;border:1px dashed var(--spm-border,rgba(255,255,255,.2));border-radius:10px;text-align:center}

        .spm-alerts{display:grid;gap:6px}
        .spm-alert-item{border:1px solid var(--spm-border,rgba(255,255,255,.2));border-left-width:3px;border-radius:8px;padding:8px 10px;background:rgba(245,158,11,.08)}
        .spm-alert-item.warn{border-left-color:#f59e0b}

        .spm-stat-viz{display:flex;align-items:center;gap:10px;margin-top:8px}
        .spm-health{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;border:1px solid var(--spm-border,rgba(255,255,255,.2))}
        .spm-health::after{content:attr(data-val) '%';font-size:11px;opacity:.9}
        .spm-spark{width:160px;height:40px;display:block}
  .spm-stat-sparks{display:grid;gap:6px;margin-top:6px}
  .spm-stat-sparks .row{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:6px}
  .spm-stat-sparks .lbl{opacity:.85;font-size:12px;width:36px}
  .spm-stat-sparks .unit{opacity:.7;font-size:12px;width:24px;text-align:right}

        .spm-quick-groups{display:grid;gap:8px}
        .spm-quick-groups .grp{display:flex;flex-wrap:wrap;gap:8px}
      `;
      document.head.appendChild(style);
    }

    renderBar(name, percent) {
      const p = Math.max(0, Math.min(100, Number(percent) || 0));
      return `
        <div class="bar">
          <div class="lbl"><span>${escapeHtml(name)}</span><span>${p}%</span></div>
          <div class="track"><div class="fill" style="width:${p}%"></div></div>
        </div>
      `;
    }

    renderProgressBlock(percent) {
      const p = Math.max(0, Math.min(100, Number(percent) || 0));
      return `
        <div class="spm-bars">
          <div class="bar">
            <div class="lbl"><span></span><span>${p}%</span></div>
            <div class="track"><div class="fill" style="width:${p}%"></div></div>
          </div>
        </div>
      `;
    }

    formatPercent(v) {
      if (v == null) return '—';
      const n = Number(v);
      if (Number.isNaN(n)) return '—';
      if (n <= 1 && n >= 0) return `${Math.round(n * 100)}%`;
      return `${Math.round(n)}%`;
    }

    asPercent(v) {
      if (v == null) return undefined;
      const n = Number(v);
      if (Number.isNaN(n)) return undefined;
      return n <= 1 && n >= 0 ? Math.round(n * 100) : Math.round(n);
    }

    formatRelativeTime(ts) {
      try {
        if (!ts) return '—';
        const t = typeof ts === 'number' ? ts : Date.parse(ts);
        if (!t) return String(ts);
        const diff = Date.now() - t;
        if (diff < 60_000) return `${Math.max(1, Math.floor(diff / 1000))}秒前`;
        if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}分钟前`;
        if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}小时前`;
        return `${Math.floor(diff / 86_400_000)}天前`;
      } catch {
        return String(ts);
      }
    }

    getRecentActivities() {
      try {
        const mv = this.dataManager?.dependencyChecker?.getSPM55Variable?.('activity_log.recent_activities');
        if (Array.isArray(mv) && mv.length) return mv;
      } catch {}
      const hist = this.dataManager?.getHistory?.() || [];
      return hist.slice(0, 10).map(h => ({
        timestamp: h.timestamp || Date.now(),
        type: h.source,
        description: h.system || '事件',
        details: h.status || '',
      }));
    }

    attachOverviewHandlers(container) {
      container.querySelectorAll('[data-action]').forEach(el => {
        el.addEventListener(
          'click',
          () => {
            const action = el.getAttribute('data-action');
            let payload = undefined;
            try {
              const p = el.getAttribute('data-payload');
              if (p) payload = JSON.parse(p);
            } catch {}
            // 部分动作由前端弹窗处理
            switch (action) {
              case 'open-persona-mix':
                return this.openPersonaMixDialog();
              case 'view-persona-history':
                return this.openHistoryDialog('persona');
              case 'show-tech-performance':
              case 'show-tech-level':
                return this.openTechniqueDetail();
              case 'export-data': {
                try {
                  const exp = new DataExporter();
                  exp.exportAll(this.buildQuickSnapshot());
                } catch (e) {
                  console.error(e);
                }
                return;
              }
              case 'export-report': {
                try {
                  const snap = this.buildQuickSnapshot();
                  const html = this.buildHtmlReport(snap);
                  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'spm-report.html';
                  document.body.appendChild(a);
                  a.click();
                  a.remove();
                  URL.revokeObjectURL(url);
                } catch (e) {
                  console.error(e);
                }
                return;
              }
              case 'run-diagnostics':
              case 'system-validate':
                return this.switchView('diagnostics');
              case 'data-query':
                return this.switchView('table');
              case 'global-settings':
                return this.switchView('settings');
              case 'view-logs':
                return this.switchView('diagnostics');
              case 'clear-alerts':
                // 清理监督层告警可通过指令交给后端实现；前端仅提示
                alert('已提交清除警告指令');
                return this.dispatchCommand('alerts-clear');
              case 'show-evo-progress':
                return this.openHistoryDialog('evolution');
              case 'reset-persona-weights':
                if (confirm('确定重置所有人格权重为默认值？')) this.dispatchCommand('persona-weights-reset');
                return;
              case 'set-evolution-direction': {
                const dir = prompt('设置演化方向（例如：正向/逆向/停滞/自定义）');
                if (dir) this.dispatchCommand('evolution-set-direction', { direction: dir });
                return;
              }
              case 'system-restart':
                if (confirm('确定重启系统组件？')) this.dispatchCommand('system-restart');
                return;
              case 'data-backup':
                alert('已提交备份指令');
                return this.dispatchCommand('data-backup');
              case 'restore-defaults':
                if (confirm('确定恢复默认设置？这将覆盖当前配置。')) this.dispatchCommand('restore-defaults');
                return;
              default:
                this.dispatchCommand(action, payload, el);
            }
          },
          { passive: true },
        );
      });
    }

    dispatchCommand(action, payload, targetBtn) {
      try {
        const sup = this.dataManager?.dependencyChecker?.getSPM6Interface?.();
        if (sup && typeof sup.dispatch === 'function') {
          sup.dispatch({ type: action, payload });
        } else {
          const key = 'spm_command.queue';
          const q = JSON.parse(localStorage.getItem(key) || '[]');
          q.push({ action, payload, ts: Date.now() });
          localStorage.setItem(key, JSON.stringify(q));
          window.dispatchEvent(new CustomEvent('spm:command', { detail: { action, payload } }));
        }
        if (targetBtn) {
          const txt = targetBtn.textContent;
          targetBtn.disabled = true;
          targetBtn.textContent = '已提交';
          setTimeout(() => {
            targetBtn.disabled = false;
            targetBtn.textContent = txt;
          }, 900);
        }
      } catch (e) {
        console.error('[SPM Command] 提交失败', action, e);
      }
    }

    updateStatsVisuals(healthValue, trend = []) {
      try {
        const gauge = document.getElementById('spm-health-gauge');
        const spark = document.getElementById('spm-health-spark');
        if (gauge && healthValue != null) {
          const deg = Math.round((Math.max(0, Math.min(100, healthValue)) / 100) * 360);
          const color = healthValue >= 80 ? '#10b981' : healthValue >= 60 ? '#f59e0b' : '#ef4444';
          gauge.style.background = `conic-gradient(${color} 0deg ${deg}deg, rgba(255,255,255,.1) ${deg}deg 360deg)`;
          gauge.setAttribute('data-val', String(Math.round(healthValue)));
        }
        if (spark && trend && trend.length) {
          const xs = trend.map((_, i) => i);
          const ys = trend.map(v => Math.max(0, Math.min(100, Number(v) || 0)));
          const maxX = Math.max(1, xs[xs.length - 1] || 1);
          const path = ys
            .map((y, i) => {
              const x = (i / maxX) * 160;
              const yy = 40 - (y / 100) * 40;
              return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${yy.toFixed(1)}`;
            })
            .join(' ');
          spark.innerHTML = `<path d="${path}" fill="none" stroke="var(--spm-accent,#a78bfa)" stroke-width="2" />`;
        }
      } catch {}
    }

    // 通用迷你折线图渲染（用于响应时间/内存）
    updateSparkline(svgId, series = [], yMaxOverride, stroke = '#22d3ee') {
      try {
        const svg = document.getElementById(svgId);
        if (!svg) return;
        if (!Array.isArray(series) || series.length === 0) {
          svg.innerHTML = '';
          return;
        }
        const w = Number(svg.getAttribute('viewBox')?.split(' ')?.[2]) || 160;
        const h = Number(svg.getAttribute('viewBox')?.split(' ')?.[3]) || 40;
        const min = Math.min(...series);
        const max = Math.max(typeof yMaxOverride === 'number' ? yMaxOverride : -Infinity, ...series);
        const span = max - min || 1;
        const n = series.length - 1 || 1;
        const path = series
          .map((v, i) => {
            const x = (i / n) * w;
            const norm = (v - min) / span;
            const y = h - norm * h;
            return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(' ');
        svg.innerHTML = `<path d="${path}" fill="none" stroke="${stroke}" stroke-width="2" />`;
      } catch (e) {
        console.warn('[SPM] updateSparkline 失败:', e);
      }
    }

    // —— 弹窗/对话框 ——
    ensureModalStyles() {
      if (document.getElementById('spm-modal-styles')) return;
      const style = document.createElement('style');
      style.id = 'spm-modal-styles';
      style.textContent = `
        .spm-overlay{position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:999999}
        .spm-dialog{background:var(--spm-bg,rgba(10,10,14,.96));color:inherit;border:1px solid var(--spm-border,rgba(255,255,255,.15));border-radius:12px;min-width:320px;max-width:720px;width:92vw;max-height:80vh;overflow:auto;box-shadow:0 12px 36px rgba(0,0,0,.45)}
        .spm-dialog .hd{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid var(--spm-border,rgba(255,255,255,.12));font-weight:600}
        .spm-dialog .bd{padding:12px}
        .spm-dialog .ft{padding:10px 12px;border-top:1px solid var(--spm-border,rgba(255,255,255,.12));display:flex;gap:8px;justify-content:flex-end}
        .spm-x{cursor:pointer;border:none;background:transparent;color:inherit;opacity:.75}
        .spm-row{display:grid;grid-template-columns:140px 1fr;gap:10px;align-items:center;margin:8px 0}
        .spm-slider{width:100%}
        .spm-list-grid{display:grid;gap:6px}
        .spm-timeline{display:grid;gap:8px}
        .spm-tl-item{border-left:2px solid var(--spm-border,rgba(255,255,255,.2));padding-left:8px}
        .spm-chip{display:inline-block;border:1px solid var(--spm-border,rgba(255,255,255,.25));padding:2px 8px;border-radius:999px;font-size:12px;margin-right:6px}
      `;
      document.head.appendChild(style);
    }

    createOverlay() {
      this.ensureModalStyles();
      const ov = document.createElement('div');
      ov.className = 'spm-overlay';
      ov.addEventListener('click', e => {
        if (e.target === ov) document.body.removeChild(ov);
      });
      // 键盘可访问性：ESC 关闭；Tab 捕获在弹窗内
      const onKey = e => {
        try {
          if (e.key === 'Escape') {
            document.body.removeChild(ov);
          } else if (e.key === 'Tab') {
            const dlg = ov.querySelector('.spm-dialog');
            if (!dlg) return;
            const focusables = dlg.querySelectorAll(
              'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
            );
            if (!focusables.length) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey) {
              if (document.activeElement === first) {
                last.focus();
                e.preventDefault();
              }
            } else {
              if (document.activeElement === last) {
                first.focus();
                e.preventDefault();
              }
            }
          }
        } catch {}
      };
      ov.addEventListener('keydown', onKey);
      return ov;
    }

    openPersonaMixDialog() {
      try {
        const getVar = k => this.dataManager?.dependencyChecker?.getSPM55Variable?.(k);
        const weights = { ...(getVar('persona_system.persona_weights') || {}) };
        const current = getVar('persona_system.current_persona') || '';
        const keys = Object.keys(weights);
        if (!keys.length) return alert('暂无人格数据');

        const ov = this.createOverlay();
        const dlg = document.createElement('div');
        dlg.className = 'spm-dialog';
        dlg.innerHTML = `
          <div class="hd">🎭 人格混合配置 <button class="spm-x" aria-label="close">✕</button></div>
          <div class="bd">
            <div class="spm-list-grid">
              ${keys
                .map(k => {
                  const p = this.asPercent(weights[k]);
                  return `
                  <div class="spm-row">
                    <label>${escapeHtml(k)}${k === current ? ' <span class=spm-chip>当前</span>' : ''}</label>
                    <input type="range" min="0" max="100" step="1" value="${p ?? 0}" data-key="${escapeHtml(
                    k,
                  )}" class="spm-slider"/>
                  </div>`;
                })
                .join('')}
            </div>
          </div>
          <div class="ft">
            <button class="spm-btn ghost" data-act="reset">重置</button>
            <button class="spm-btn" data-act="apply">应用配置</button>
          </div>`;
        ov.appendChild(dlg);
        document.body.appendChild(ov);
        // 初始焦点落到第一个可交互元素
        setTimeout(() => {
          try {
            const first = dlg.querySelector('input, button, select, textarea, [href], [tabindex]:not([tabindex="-1"])');
            (first || dlg).focus();
          } catch {}
        }, 0);

        const close = () => {
          try {
            document.body.removeChild(ov);
          } catch {}
        };
        dlg.querySelector('.spm-x')?.addEventListener('click', close);
        dlg.querySelector('[data-act="reset"]')?.addEventListener('click', () => {
          dlg.querySelectorAll('.spm-slider').forEach(sl => {
            sl.value = String(sl.getAttribute('data-key') === current ? 100 : 0);
          });
        });
        dlg.querySelector('[data-act="apply"]')?.addEventListener('click', () => {
          const sliders = Array.from(dlg.querySelectorAll('.spm-slider'));
          const raw = sliders.map(sl => ({ key: sl.getAttribute('data-key'), val: Number(sl.value) || 0 }));
          const sum = raw.reduce((s, x) => s + x.val, 0) || 1;
          const mapped = {};
          raw.forEach(x => {
            mapped[x.key] = Math.round((x.val / sum) * 1000) / 1000;
          });
          this.dispatchCommand('persona-mix-apply', { weights: mapped, normalized: true });
          close();
        });
      } catch (e) {
        console.error(e);
      }
    }

    openTechniqueDetail() {
      try {
        const getVar = k => this.dataManager?.dependencyChecker?.getSPM55Variable?.(k);
        const name = getVar('technique_system.current_technique') || 'N/A';
        const path = getVar('technique_system.technique_paths') || {};
        const stat = path?.[name] || {};
        const perf = this.dataManager?.dependencyChecker?.getSPM55Variable?.('technique_performance') || {};
        const prof = this.formatPercent(this.asPercent(stat?.proficiency));
        const success = this.formatPercent(this.asPercent(stat?.success_rate));
        const htmlPerf = perf?.analysis_report
          ? `<div class="spm-list-grid"><div>优势：${escapeHtml(
              (perf.analysis_report.strengths || []).join('、'),
            )}</div><div>改进：${escapeHtml((perf.analysis_report.improvements || []).join('、'))}</div></div>`
          : '';

        const ov = this.createOverlay();
        const dlg = document.createElement('div');
        dlg.className = 'spm-dialog';
        dlg.innerHTML = `
          <div class="hd">🎯 技巧详细信息 - ${escapeHtml(
            name,
          )} <button class="spm-x" aria-label="close">✕</button></div>
          <div class="bd">
            <div class="spm-list-grid">
              <div><span class="spm-chip">熟练度</span> ${prof}</div>
              <div><span class="spm-chip">使用次数</span> ${escapeHtml(stat?.usage_count ?? '—')}</div>
              <div><span class="spm-chip">成功率</span> ${success}</div>
              <div><span class="spm-chip">最后使用</span> ${escapeHtml(this.formatRelativeTime(stat?.last_used))}</div>
            </div>
            ${htmlPerf}
          </div>
          <div class="ft">
            <button class="spm-btn" data-act="use">使用技巧</button>
            <button class="spm-btn ghost" data-act="perf">技巧表现</button>
            <button class="spm-btn ghost" data-act="reset">重置数据</button>
          </div>`;
        ov.appendChild(dlg);
        document.body.appendChild(ov);
        setTimeout(() => {
          try {
            const first = dlg.querySelector('input, button, select, textarea, [href], [tabindex]:not([tabindex="-1"])');
            (first || dlg).focus();
          } catch {}
        }, 0);
        const close = () => {
          try {
            document.body.removeChild(ov);
          } catch {}
        };
        dlg.querySelector('.spm-x')?.addEventListener('click', close);
        dlg
          .querySelector('[data-act="use"]')
          ?.addEventListener('click', () => this.dispatchCommand('use-technique', { technique: name }));
        dlg
          .querySelector('[data-act="perf"]')
          ?.addEventListener('click', () => this.dispatchCommand('show-tech-performance', { technique: name }));
        dlg.querySelector('[data-act="reset"]')?.addEventListener('click', () => {
          if (confirm('确定重置该技巧的统计数据？')) this.dispatchCommand('technique-reset', { technique: name });
        });
      } catch (e) {
        console.error(e);
      }
    }

    openHistoryDialog(type = 'all') {
      try {
        const activities = this.getRecentActivities() || [];
        if (!activities.length) return alert('暂无历史记录');
        const sections = this.groupActivitiesByDay(activities);
        const ov = this.createOverlay();
        const dlg = document.createElement('div');
        dlg.className = 'spm-dialog';
        dlg.innerHTML = `
          <div class="hd">🧬 历史记录 <button class="spm-x" aria-label="close">✕</button></div>
          <div class="bd">
            ${sections
              .map(
                sec => `
              <div>
                <div style="font-weight:600;margin:6px 0">${escapeHtml(sec.title)}</div>
                <div class="spm-timeline">
                  ${sec.items
                    .map(
                      a => `
                    <div class="spm-tl-item">
                      <div style="opacity:.8;font-size:12px">${escapeHtml(
                        this.formatRelativeTime(a.timestamp),
                      )} · ${escapeHtml(a.type || '')}</div>
                      <div>${escapeHtml(a.description || '')}</div>
                      ${a.details ? `<div style=\"opacity:.85;font-size:12px\">${escapeHtml(a.details)}</div>` : ''}
                    </div>`,
                    )
                    .join('')}
                </div>
              </div>`,
              )
              .join('')}
          </div>
          <div class="ft">
            <button class="spm-btn ghost" data-act="export">导出历史</button>
            <button class="spm-btn ghost" data-act="clear">清除记录</button>
            <button class="spm-btn" data-act="close">关闭</button>
          </div>`;
        ov.appendChild(dlg);
        document.body.appendChild(ov);
        setTimeout(() => {
          try {
            const first = dlg.querySelector('input, button, select, textarea, [href], [tabindex]:not([tabindex="-1"])');
            (first || dlg).focus();
          } catch {}
        }, 0);
        const close = () => {
          try {
            document.body.removeChild(ov);
          } catch {}
        };
        dlg.querySelector('.spm-x')?.addEventListener('click', close);
        dlg.querySelector('[data-act="close"]')?.addEventListener('click', close);
        dlg.querySelector('[data-act="export"]')?.addEventListener('click', () => {
          try {
            new DataExporter().exportToJSON(activities, 'spm-history.json');
          } catch {}
        });
        dlg.querySelector('[data-act="clear"]')?.addEventListener('click', async () => {
          if (confirm('确定清除内部历史记录？')) {
            this.dataManager.clearHistory();
            close();
          }
        });
      } catch (e) {
        console.error(e);
      }
    }

    groupActivitiesByDay(list) {
      const fmtDate = ts => {
        try {
          const d = new Date(typeof ts === 'number' ? ts : Date.parse(ts));
          if (!+d) return '未知日期';
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const day = new Date(d);
          day.setHours(0, 0, 0, 0);
          const diff = (today - day) / 86400000;
          if (diff === 0) return '今天';
          if (diff === 1) return '昨天';
          return d.toLocaleDateString();
        } catch {
          return '未知日期';
        }
      };
      const map = new Map();
      list.forEach(a => {
        const k = fmtDate(a.timestamp);
        if (!map.has(k)) map.set(k, []);
        map.get(k).push(a);
      });
      return Array.from(map.entries()).map(([title, items]) => ({ title, items }));
    }

    buildQuickSnapshot() {
      const getVar = k => {
        try {
          return this.dataManager?.dependencyChecker?.getSPM55Variable?.(k);
        } catch {
          return undefined;
        }
      };
      return {
        ts: Date.now(),
        spm_system: {
          version: getVar('spm_system.version'),
          status: getVar('spm_system.status'),
          performance: { health_score: getVar('spm_system.performance.health_score') },
        },
        system_monitoring: {
          response_time: getVar('system_monitoring.response_time'),
          memory_usage: getVar('system_monitoring.memory_usage'),
          uptime: getVar('system_monitoring.uptime'),
        },
        persona_system: {
          current_persona: getVar('persona_system.current_persona'),
          persona_weights: getVar('persona_system.persona_weights'),
          last_switch: getVar('persona_system.last_switch'),
        },
        technique_system: {
          current_technique: getVar('technique_system.current_technique'),
          technique_paths: getVar('technique_system.technique_paths'),
          total_usage: getVar('technique_system.total_usage'),
          last_usage: getVar('technique_system.last_usage'),
        },
        evolution_system: {
          current_stage: getVar('evolution_system.current_stage'),
          progress_percentage: getVar('evolution_system.progress_percentage'),
          experience_tracking: getVar('evolution_system.experience_tracking'),
          evolution_path: getVar('evolution_system.evolution_path'),
        },
        activity_log: { recent_activities: this.getRecentActivities() },
        history: this.dataManager?.getHistory?.() || [],
      };
    }

    // 生成离线HTML报告（内联样式 + 简要可视化）
    buildHtmlReport(snapshot) {
      try {
        const eh = v => escapeHtml(v == null ? '' : String(v));
        const health = Number(snapshot?.spm_system?.performance?.health_score ?? 0);
        const resp = Number(snapshot?.system_monitoring?.response_time ?? 0);
        const mem = Number(snapshot?.system_monitoring?.memory_usage ?? 0);
        const persona = snapshot?.persona_system?.current_persona || '—';
        const stage = snapshot?.evolution_system?.current_stage || '—';
        const progress = this.asPercent(snapshot?.evolution_system?.progress_percentage) ?? 0;

        const healthTrend = Array.isArray(this._healthTrend) ? this._healthTrend : [];
        const respTrend = Array.isArray(this._respTrend) ? this._respTrend : [];
        const memTrend = Array.isArray(this._memTrend) ? this._memTrend : [];

        const mkPath = (series = [], w = 200, h = 60) => {
          if (!series.length) return '';
          const min = Math.min(...series);
          const max = Math.max(...series);
          const span = max - min || 1;
          const n = series.length - 1 || 1;
          return series
            .map((v, i) => {
              const x = (i / n) * w;
              const y = h - ((v - min) / span) * h;
              return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join(' ');
        };

        const gaugeDeg = Math.round((Math.max(0, Math.min(100, health)) / 100) * 360);
        const gaugeColor = health >= 80 ? '#10b981' : health >= 60 ? '#f59e0b' : '#ef4444';

        const html = `<!doctype html>
<html lang="zh-cn">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>SPM 状态报告</title>
  <style>
    :root{--card:#0b0f17;--bd:rgba(255,255,255,.15);--txt:#e6e8ee}
    body{background:#0a0d14;color:var(--txt);font:14px/1.5 system-ui,Segoe UI,Roboto,sans-serif;margin:0;padding:20px}
    h1{font-size:20px;margin:0 0 12px}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
    .card{background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:12px}
    .title{font-weight:600;margin-bottom:8px}
    .kv{display:flex;justify-content:space-between;margin:4px 0}
    .gauge{width:72px;height:72px;border-radius:50%;display:grid;place-items:center;border:1px solid var(--bd);}
    .gauge .t{font-size:12px;opacity:.9}
    .spark{width:220px;height:60px;display:block}
    .sec{margin-top:12px}
    .tbl{width:100%;border-collapse:collapse;font-size:12px}
    .tbl th,.tbl td{border:1px solid var(--bd);padding:6px 8px;text-align:left}
    .muted{opacity:.8}
    .list{display:grid;gap:6px}
    .pill{display:inline-block;border:1px solid var(--bd);border-radius:999px;padding:2px 8px;font-size:12px}
  </style>
  </head>
<body>
  <h1>SPM 状态报告 <span class="muted" style="font-size:12px">${new Date(
    snapshot?.ts || Date.now(),
  ).toLocaleString()}</span></h1>
  <div class="grid">
    <div class="card">
      <div class="title">系统概览</div>
      <div class="kv"><span>状态</span><span>${eh(snapshot?.spm_system?.status || '—')}</span></div>
      <div class="kv"><span>版本</span><span>${eh(snapshot?.spm_system?.version || '—')}</span></div>
      <div class="kv"><span>运行时间</span><span>${eh(snapshot?.system_monitoring?.uptime || '—')}</span></div>
      <div style="display:flex;align-items:center;gap:10px;margin-top:8px">
        <div class="gauge" style="background:conic-gradient(${gaugeColor} 0deg ${gaugeDeg}deg, rgba(255,255,255,.08) ${gaugeDeg}deg 360deg)"><div class="t">${Math.round(
          health,
        )}%</div></div>
        <svg class="spark" viewBox="0 0 200 60" preserveAspectRatio="none">
          <path d="${mkPath(healthTrend)}" fill="none" stroke="#a78bfa" stroke-width="2" />
        </svg>
      </div>
    </div>
    <div class="card">
      <div class="title">性能趋势</div>
      <div class="kv"><span>响应时间</span><span>${isNaN(resp) ? '—' : resp + ' ms'}</span></div>
      <svg class="spark" viewBox="0 0 200 60" preserveAspectRatio="none">
        <path d="${mkPath(respTrend)}" fill="none" stroke="#22d3ee" stroke-width="2" />
      </svg>
      <div class="kv"><span>内存占用</span><span>${isNaN(mem) ? '—' : mem + ' MB'}</span></div>
      <svg class="spark" viewBox="0 0 200 60" preserveAspectRatio="none">
        <path d="${mkPath(memTrend)}" fill="none" stroke="#f59e0b" stroke-width="2" />
      </svg>
    </div>
    <div class="card">
      <div class="title">人格 / 技巧</div>
      <div class="kv"><span>当前人格</span><span>${eh(persona)}</span></div>
      <div class="kv"><span>当前技巧</span><span>${eh(
        snapshot?.technique_system?.current_technique || '—',
      )}</span></div>
      <div class="kv"><span>技巧总使用</span><span>${eh(snapshot?.technique_system?.total_usage ?? '—')}</span></div>
    </div>
    <div class="card">
      <div class="title">演化状态</div>
      <div class="kv"><span>阶段</span><span>${eh(stage)}</span></div>
      <div class="kv"><span>总体进度</span><span>${progress}%</span></div>
      <div style="height:8px;border-radius:999px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:4px"><div style="height:100%;width:${progress}%;background:linear-gradient(90deg,#22d3ee,#a78bfa)"></div></div>
    </div>
  </div>

  <div class="sec card">
    <div class="title">最近活动</div>
    <div class="list">
      ${
        (snapshot?.activity_log?.recent_activities || [])
          .slice(0, 12)
          .map(
            a =>
              `<div><span class="muted" style="font-size:12px">${eh(
                this.formatRelativeTime(a.timestamp),
              )}</span> · ${eh(a.type || '')} · ${eh(a.description || '')}${
                a.details ? ` <span class="muted">${eh(a.details)}</span>` : ''
              }</div>`,
          )
          .join('') || '<div class="muted">暂无</div>'
      }
    </div>
  </div>

  <div class="sec card">
    <div class="title">人格权重</div>
    <table class="tbl">
      <thead><tr><th>人格</th><th>权重</th></tr></thead>
      <tbody>
        ${
          Object.entries(snapshot?.persona_system?.persona_weights || {})
            .map(([k, v]) => `<tr><td>${eh(k)}</td><td>${this.formatPercent(this.asPercent(v))}</td></tr>`)
            .join('') || '<tr><td colspan="2" class="muted">暂无</td></tr>'
        }
      </tbody>
    </table>
  </div>

</body>
</html>`;
        return html;
      } catch (e) {
        console.error('[SPM] 生成HTML报告失败:', e);
        return '<!doctype html><meta charset="utf-8"><title>SPM 报告</title><pre>报告生成失败</pre>';
      }
    }

    renderDataTableView(container) {
      // 读取筛选持久化（仅首次进入表格页时）
      try {
        if (!this._filtersRestored) {
          const saved = JSON.parse(localStorage.getItem('spm_table_filters') || 'null');
          if (saved && typeof saved === 'object') {
            this.currentTableType = saved.type || this.currentTableType;
            this.uiFilters.source = saved.source ?? this.uiFilters.source;
            this.uiFilters.minRes = saved.minRes ?? this.uiFilters.minRes;
            if (saved.searchTerm) this.tableManager.setSearchTerm(saved.searchTerm);
          }
          this._filtersRestored = true;
        }
      } catch {}

      // 汇总 + 高级筛选
      const mvu = this.dataManager.getMVUTableDataLocal();
      const mvuRecords = (mvu.rows || []).map((row, i) => this.dataManager.mapMVURowToRecord(row, i, mvu.tableIndex));
      const history = this.dataManager.getHistory();
      const combined = [...mvuRecords, ...history];
      const filtered = combined.filter(r => {
        if (!this.filterByType(r, this.currentTableType)) return false;
        if (this.uiFilters.source !== 'all') {
          const src = String(r.source || '').toLowerCase();
          if (this.uiFilters.source === 'spm6' && !src.includes('spm6')) return false;
          if (this.uiFilters.source === 'spm55' && !src.includes('spm55')) return false;
          if (this.uiFilters.source === 'mvu' && !src.includes('mvu')) return false;
        }
        if (this.uiFilters.minRes !== '' && this.uiFilters.minRes !== null) {
          const v =
            typeof r.data?.resonance === 'number'
              ? r.data.resonance
              : r.data?.resonance?.level ?? r.data?.resonance?.value ?? null;
          const num = Number(v);
          if (!isNaN(num) && num < Number(this.uiFilters.minRes)) return false;
        }
        return true;
      });
      this.tableManager.setData(filtered);

      const total = this.tableManager.getFilteredRecords().length;
      const page = this.tableManager.currentPage;
      const pages = Math.max(1, this.tableManager.getTotalPages());
      const rows = this.tableManager.getPaginatedData();
      // 记录索引，供中文视图/复制使用（避免从 HTML 再解析 JSON）
      this._recordIndex = Object.create(null);

      const thead = `
				<tr>
					<th data-col="timestamp">时间</th>
					<th data-col="character">角色</th>
					<th data-col="persona">人格</th>
					<th data-col="technique">技巧</th>
					<th data-col="resonance">共鸣</th>
					<th data-col="exp">经验</th>
					<th>来源</th>
					<th>操作</th>
				</tr>`;
      const tbody = rows
        .map(r => {
          const res =
            typeof r.data?.resonance === 'number'
              ? r.data.resonance
              : r.data?.resonance?.level ?? r.data?.resonance?.value ?? '';
          const exp = r.data?.evolution?.experienceTracking?.total_exp ?? '';
          const rid = escapeHtml(r.id || '');
          try {
            if (r && r.id) this._recordIndex[r.id] = r;
          } catch {}
          const resNum = Number(res);
          const hasRes = !isNaN(resNum);
          const resPct = hasRes ? Math.max(0, Math.min(100, Math.round(resNum))) : 0; // 0-100 取整
          return `
					<tr class="spm-row" data-id="${rid}">
						<td>${escapeHtml(r.timestamp || '')}</td>
						<td>${escapeHtml(r.data?.interaction?.currentCharacter || '')}</td>
						<td>${escapeHtml(r.data?.persona?.currentPersona || '')}</td>
						<td>${escapeHtml(r.data?.technique?.currentTechnique || '')}</td>
						<td>${
              hasRes
                ? `<div class="spm-res"><div class="spm-res-bar" style="width:${resPct}%"></div><div class="spm-res-text">${escapeHtml(
                    String(resNum),
                  )}</div></div>`
                : escapeHtml(String(res))
            }</td>
						<td>${escapeHtml(exp)}</td>
						<td>${escapeHtml(r.source || '')}</td>
						<td><button class="spm-btn-detail spm-tab" data-id="${rid}">详情</button></td>
					</tr>
          <tr class="spm-detail-row" data-for="${rid}" style="display:none;">
            <td colspan="8">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; gap:8px;">
                <div>
                  <button class="spm-btn-view-cn spm-tab" data-id="${rid}" data-target="cn">中文视图</button>
                  <button class="spm-btn-view-raw spm-tab" data-id="${rid}" data-target="raw">原始JSON</button>
                </div>
                <div>
                  <button class="spm-btn-copy spm-tab" data-id="${rid}">复制</button>
                </div>
              </div>
              <div id="spm-detail-cn-${rid}" class="spm-code" style="display:none; white-space:pre-wrap;"></div>
              <pre class="spm-code" id="spm-json-${rid}">${escapeHtml(JSON.stringify(r, null, 2))}</pre>
            </td>
          </tr>`;
        })
        .join('');

      container.innerHTML = `
				<div style="display:flex; gap:8px; align-items:center; margin-bottom:8px; flex-wrap: wrap;">
					<select id="spm-table-type" style="padding:6px 8px; border-radius:8px; background:transparent; color:var(--spm-text); border:1px solid var(--spm-border);">
						<option value="all" ${this.currentTableType === 'all' ? 'selected' : ''}>全部</option>
						<option value="system" ${this.currentTableType === 'system' ? 'selected' : ''}>系统状态</option>
						<option value="persona" ${this.currentTableType === 'persona' ? 'selected' : ''}>人格数据</option>
						<option value="technique" ${this.currentTableType === 'technique' ? 'selected' : ''}>技巧统计</option>
						<option value="evolution" ${this.currentTableType === 'evolution' ? 'selected' : ''}>演化历史</option>
					</select>
					<select id="spm-table-source" style="padding:6px 8px; border-radius:8px; background:transparent; color:var(--spm-text); border:1px solid var(--spm-border);">
						<option value="all" ${this.uiFilters.source === 'all' ? 'selected' : ''}>来源：全部</option>
						<option value="spm6" ${this.uiFilters.source === 'spm6' ? 'selected' : ''}>来源：SPM6</option>
						<option value="spm55" ${this.uiFilters.source === 'spm55' ? 'selected' : ''}>来源：SPM5.5</option>
						<option value="mvu" ${this.uiFilters.source === 'mvu' ? 'selected' : ''}>来源：MVU</option>
					</select>
					<input id="spm-filter-resonance" type="number" placeholder="最小共鸣" value="${escapeHtml(
            this.uiFilters.minRes,
          )}" style="width:110px; padding:6px 8px; border-radius:8px; border:1px solid var(--spm-border); background: transparent; color: var(--spm-text);" />
					<input id="spm-table-search" placeholder="搜索..." style="flex:1; min-width:180px; padding:6px 8px; border-radius:8px; border:1px solid var(--spm-border); background: transparent; color: var(--spm-text);" />
          <div style="display:flex; gap:6px;">
            <button id="spm-mvu-add" class="spm-tab">新增(MVU)</button>
            <button id="spm-export-json" class="spm-tab">导出JSON</button>
            <button id="spm-export-csv" class="spm-tab">导出CSV</button>
          </div>
					<div class="spm-muted">共 ${total} 条</div>
				</div>
				<table class="spm-table">
					<thead>${thead}</thead>
					<tbody>${tbody}</tbody>
				</table>
				<div style="display:flex; justify-content:space-between; align-items:center; margin-top:8px;">
					<div>第 ${page} / ${pages} 页</div>
					<div>
						<button id="spm-page-prev" class="spm-tab">上一页</button>
						<button id="spm-page-next" class="spm-tab">下一页</button>
					</div>
				</div>`;

      // 绑定交互
      const persist = () => {
        try {
          localStorage.setItem(
            'spm_table_filters',
            JSON.stringify({
              type: this.currentTableType,
              source: this.uiFilters.source,
              minRes: this.uiFilters.minRes,
              searchTerm: this.tableManager.searchTerm || '',
            }),
          );
        } catch {}
      };

      container.querySelector('#spm-table-type')?.addEventListener('change', e => {
        this.currentTableType = e.target.value;
        this.tableManager.setPage(1);
        persist();
        this.renderDataTableView(container);
      });
      container.querySelector('#spm-table-source')?.addEventListener('change', e => {
        this.uiFilters.source = e.target.value;
        this.tableManager.setPage(1);
        persist();
        this.renderDataTableView(container);
      });
      container.querySelector('#spm-filter-resonance')?.addEventListener('input', e => {
        this.uiFilters.minRes = e.target.value;
        this.tableManager.setPage(1);
        persist();
        this.renderDataTableView(container);
      });
      container.querySelector('#spm-table-search')?.addEventListener('input', e => {
        this.tableManager.setSearchTerm(e.target.value || '');
        persist();
        this.renderDataTableView(container);
      });

      // 新增(MVU) -> 打开右侧抽屉
      container.querySelector('#spm-mvu-add')?.addEventListener('click', () => {
        this.ensureDrawer();
        this.openDrawer({
          mode: 'create',
          defaults: {
            timestamp: new Date().toISOString(),
            source: 'manual',
          },
        });
      });

      // 详情折叠/复制/视图切换
      container.querySelector('#spm-export-json')?.addEventListener('click', () => {
        const data = this.tableManager.getFilteredRecords();
        this.dataExporter.exportToJSON(data, `spm-data-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
      });
      container.querySelector('#spm-export-csv')?.addEventListener('click', () => {
        const data = this.tableManager.getFilteredRecords();
        this.dataExporter.exportToCSV(data, `spm-data-${new Date().toISOString().replace(/[:.]/g, '-')}.csv`);
      });

      // 中文视图渲染器（全局绑定，避免依赖导出按钮才注册）
      const renderCN = rec => {
        try {
          const ch = v => (v === undefined || v === null || v === '' ? '—' : String(v));
          const d = rec.data || {};
          const inter = d.interaction || {};
          const persona = d.persona || {};
          const tech = d.technique || {};
          const evo = d.evolution || {};
          const res = typeof d.resonance === 'number' ? d.resonance : d.resonance?.value ?? d.resonance?.level;
          const parts = [];
          parts.push(`时间：${ch(rec.timestamp)}  来源：${ch(rec.source)}`);
          parts.push(
            `角色：${ch(inter.currentCharacter)}  人格：${ch(persona.currentPersona)}  技巧：${ch(
              tech.currentTechnique,
            )}`,
          );
          parts.push(`共鸣：${ch(res)}  总经验：${ch(evo.experienceTracking?.total_exp)}`);
          const otherKeys = Object.keys(d).filter(
            k => !['interaction', 'persona', 'technique', 'evolution', 'resonance'].includes(k),
          );
          if (otherKeys.length) parts.push(`其他：${otherKeys.join('、')}`);
          return parts.join('\n');
        } catch {
          return '（无法渲染中文视图）';
        }
      };
      container.querySelectorAll('.spm-btn-view-cn')?.forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          const jsonEl = container.querySelector(`#spm-json-${CSS.escape(id)}`);
          const cnEl = container.querySelector(`#spm-detail-cn-${CSS.escape(id)}`);
          if (!jsonEl || !cnEl) return;
          try {
            const obj = this._recordIndex?.[id] || JSON.parse(jsonEl.textContent || '{}');
            cnEl.textContent = renderCN(obj);
            cnEl.style.display = 'block';
            jsonEl.style.display = 'none';
            // 切换按钮激活态
            const cnBtn = container.querySelector(`.spm-btn-view-cn[data-id="${CSS.escape(id)}"]`);
            const rawBtn = container.querySelector(`.spm-btn-view-raw[data-id="${CSS.escape(id)}"]`);
            cnBtn?.classList.add('active', 'is-active');
            rawBtn?.classList.remove('active', 'is-active');
          } catch {}
        });
      });
      container.querySelectorAll('.spm-btn-view-raw')?.forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          const jsonEl = container.querySelector(`#spm-json-${CSS.escape(id)}`);
          const cnEl = container.querySelector(`#spm-detail-cn-${CSS.escape(id)}`);
          if (!jsonEl || !cnEl) return;
          cnEl.style.display = 'none';
          jsonEl.style.display = 'block';
          // 切换按钮激活态
          const cnBtn = container.querySelector(`.spm-btn-view-cn[data-id="${CSS.escape(id)}"]`);
          const rawBtn = container.querySelector(`.spm-btn-view-raw[data-id="${CSS.escape(id)}"]`);
          cnBtn?.classList.remove('active', 'is-active');
          rawBtn?.classList.add('active', 'is-active');
        });
      });
      // 移除有误的 TXT 导出占位逻辑（避免未定义变量）
      container.querySelector('#spm-import-hist')?.addEventListener('click', async () => {
        try {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = '.json,application/json';
          input.onchange = async () => {
            const f = input.files?.[0];
            if (!f) return;
            const txt = await f.text();
            const json = JSON.parse(txt);
            if (Array.isArray(json)) {
              // 将导入的数据追加到历史并渲染
              const hist = this.dataManager.getHistory();
              const merged = hist.concat(json);
              this.dataManager.setHistory(merged);
              this.renderDataTableView(container);
              alert('历史已导入');
            } else {
              alert('文件格式不正确，应为 JSON 数组');
            }
          };
          input.click();
        } catch (e) {
          window.spmStatusMonitor?.errorHandler?.handleError?.(e, 'ImportHistory');
          alert('导入失败');
        }
      });
      container.querySelector('#spm-page-prev')?.addEventListener('click', () => {
        if (this.tableManager.currentPage > 1) {
          this.tableManager.setPage(this.tableManager.currentPage - 1);
          this.renderDataTableView(container);
        }
      });
      container.querySelector('#spm-page-next')?.addEventListener('click', () => {
        if (this.tableManager.currentPage < pages) {
          this.tableManager.setPage(this.tableManager.currentPage + 1);
          this.renderDataTableView(container);
        }
      });
      container.querySelectorAll('th[data-col]')?.forEach(th => {
        th.addEventListener('click', () => {
          const col = th.getAttribute('data-col');
          const nextDir =
            this.tableManager.sortColumn === col && this.tableManager.sortDirection === 'asc' ? 'desc' : 'asc';
          this.tableManager.setSort(col, nextDir);
          this.renderDataTableView(container);
        });
      });
      // 详情折叠/复制
      container.querySelectorAll('.spm-btn-detail')?.forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          const row = container.querySelector(`.spm-detail-row[data-for="${CSS.escape(id)}"]`);
          if (row) {
            const opening = row.style.display === 'none' || row.style.display === '';
            row.style.display = opening ? 'table-row' : 'none';
            // 首次展开时应用默认视图（设置-详情默认视图：raw|cn）
            if (opening) {
              const def = this.config.get('detailDefaultView') || 'raw';
              const jsonEl = container.querySelector(`#spm-json-${CSS.escape(id)}`);
              const cnEl = container.querySelector(`#spm-detail-cn-${CSS.escape(id)}`);
              const cnBtn = container.querySelector(`.spm-btn-view-cn[data-id="${CSS.escape(id)}"]`);
              const rawBtn = container.querySelector(`.spm-btn-view-raw[data-id="${CSS.escape(id)}"]`);
              if (jsonEl && cnEl) {
                if (def === 'cn') {
                  try {
                    const obj = this._recordIndex?.[id] || JSON.parse(jsonEl.textContent || '{}');
                    cnEl.textContent = renderCN(obj);
                  } catch {}
                  cnEl.style.display = 'block';
                  jsonEl.style.display = 'none';
                  cnBtn?.classList.add('active');
                  rawBtn?.classList.remove('active');
                  cnBtn?.classList.add('is-active');
                  rawBtn?.classList.remove('is-active');
                } else {
                  cnEl.style.display = 'none';
                  jsonEl.style.display = 'block';
                  cnBtn?.classList.remove('active');
                  rawBtn?.classList.add('active');
                  cnBtn?.classList.remove('is-active');
                  rawBtn?.classList.add('is-active');
                }
                // 在详情区右上角补充每行操作：编辑/删除/复制到MVU（仅对 MVU 行可用）
                const actionsBar = document.createElement('div');
                actionsBar.style.display = 'flex';
                actionsBar.style.gap = '6px';
                actionsBar.style.justifyContent = 'flex-end';
                actionsBar.style.margin = '6px 0 0 0';
                const rec = this._recordIndex?.[id];
                const isMVU = typeof id === 'string' && id.startsWith('mvu_');
                const btnEdit = document.createElement('button');
                btnEdit.className = 'spm-tab';
                btnEdit.textContent = isMVU ? '编辑(MVU)' : '复制到MVU';
                const btnDelete = document.createElement('button');
                btnDelete.className = 'spm-tab';
                btnDelete.textContent = '删除(MVU)';
                // 仅对 MVU 行展示删除；非 MVU 行隐藏删除
                if (!isMVU) btnDelete.style.display = 'none';
                actionsBar.appendChild(btnEdit);
                actionsBar.appendChild(btnDelete);
                row.querySelector('td')?.appendChild(actionsBar);

                btnEdit.addEventListener('click', () => {
                  try {
                    this.ensureDrawer();
                    if (isMVU) {
                      // 打开编辑抽屉
                      this.openDrawer({
                        mode: 'edit',
                        recordId: id,
                        defaults: {
                          timestamp: rec?.timestamp || new Date().toISOString(),
                          character: rec?.data?.interaction?.currentCharacter || '',
                          persona: rec?.data?.persona?.currentPersona || '',
                          technique: rec?.data?.technique?.currentTechnique || '',
                          resonance:
                            typeof rec?.data?.resonance === 'number'
                              ? rec?.data?.resonance
                              : rec?.data?.resonance?.value ?? rec?.data?.resonance?.level ?? '',
                          experience: rec?.data?.evolution?.experienceTracking?.total_exp ?? '',
                          source: rec?.source || 'manual',
                        },
                      });
                    } else {
                      // 打开复制到 MVU 的抽屉
                      this.openDrawer({
                        mode: 'copy',
                        defaults: {
                          timestamp: rec?.timestamp || new Date().toISOString(),
                          character: rec?.data?.interaction?.currentCharacter || '',
                          persona: rec?.data?.persona?.currentPersona || '',
                          technique: rec?.data?.technique?.currentTechnique || '',
                          resonance:
                            typeof rec?.data?.resonance === 'number'
                              ? rec?.data?.resonance
                              : rec?.data?.resonance?.value ?? rec?.data?.resonance?.level ?? '',
                          experience: rec?.data?.evolution?.experienceTracking?.total_exp ?? '',
                          source: 'copy',
                        },
                      });
                    }
                  } catch (e) {
                    alert('操作失败: ' + (e?.message || e));
                  }
                });

                btnDelete.addEventListener('click', async () => {
                  if (!isMVU) return;
                  if (!confirm('确定删除此MVU行？')) return;
                  try {
                    await this.dataManager.deleteMVURowByRecordId(id);
                    await this.dataManager.bridgeContextFromTablesAndHistory();
                    this.renderDataTableView(container);
                    alert('已删除');
                  } catch (e) {
                    alert('删除失败: ' + (e?.message || e));
                  }
                });
              }
            }
          }
        });
      });
      container.querySelectorAll('.spm-btn-copy')?.forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          const rawEl = container.querySelector(`#spm-json-${CSS.escape(id)}`);
          const cnEl = container.querySelector(`#spm-detail-cn-${CSS.escape(id)}`);
          const el = cnEl && cnEl.style.display === 'block' ? cnEl : rawEl;
          const text = el ? el.textContent : '';
          try {
            await navigator.clipboard.writeText(text || '');
            alert('已复制');
          } catch {
            const ta = document.createElement('textarea');
            ta.value = text || '';
            document.body.appendChild(ta);
            ta.select();
            try {
              document.execCommand('copy');
              alert('已复制');
            } finally {
              document.body.removeChild(ta);
            }
          }
        });
      });
    }

    filterByType(record, type) {
      if (type === 'all') return true;
      const hasPersona = !!record?.data?.persona?.currentPersona;
      const hasTechnique = !!record?.data?.technique?.currentTechnique;
      const hasEvolution = !!(record?.data?.evolution || record?.data?.evolution?.experienceTracking);
      const src = String(record?.source || '').toLowerCase();
      const isSystem = src.includes('supervisor') || src === 'supervisor' || src.includes('spm');
      switch (type) {
        case 'system':
          return isSystem;
        case 'persona':
          return hasPersona;
        case 'technique':
          return hasTechnique;
        case 'evolution':
          return hasEvolution;
        default:
          return true;
      }
    }

    renderSettingsView(container) {
      // 样式注入（一次）
      if (!document.getElementById('spm-settings-styles')) {
        const st = document.createElement('style');
        st.id = 'spm-settings-styles';
        st.textContent = `
          .spm-settings-tabs{display:flex;gap:8px;margin-bottom:8px}
          .spm-settings-tabs .btn{border:1px solid var(--spm-border,rgba(255,255,255,.2));background:rgba(255,255,255,.04);padding:6px 10px;border-radius:8px;cursor:pointer}
          .spm-settings-tabs .btn.active{background:linear-gradient(135deg,#667eea 0%, #764ba2 100%);color:#fff;border-color:transparent}
          .spm-settings-pane{display:none}
          .spm-settings-pane.active{display:block}
          .spm-grid-2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
          .spm-danger{border:1px solid rgba(239,68,68,.35);background:rgba(239,68,68,.06);padding:8px;border-radius:8px}
        `;
        document.head.appendChild(st);
      }
      const cfg = this.config.config;
      const themeOptions = Object.keys(CONFIG.themes)
        .map(k => `<option value="${k}" ${k === this.currentTheme ? 'selected' : ''}>${CONFIG.themes[k].name}</option>`)
        .join('');
      container.innerHTML = `
        <div class="spm-settings-tabs">
          <button class="btn active" data-pane-to="basic">基础</button>
          <button class="btn" data-pane-to="advanced">高级</button>
          <button class="btn" data-pane-to="danger">危险</button>
        </div>

        <div class="spm-settings-pane active" data-pane="basic">
          <div class="spm-grid-2">
            <label>自动写入MVU表格 <input type="checkbox" id="spm-cfg-autoRecord" ${
              cfg.autoRecordToMVU ? 'checked' : ''
            }></label>
            <label>MVU表格号 <input type="number" min="1" id="spm-cfg-tableIndex" value="${escapeHtml(
              cfg.mvuTableIndex,
            )}"></label>
            <label>MVU最大行数 <input type="number" min="50" id="spm-cfg-maxRows" value="${escapeHtml(
              cfg.maxMVURows,
            )}"></label>
            <label>表格→上下文桥接 <input type="checkbox" id="spm-cfg-ctxBridge" ${
              cfg.enableContextBridge ? 'checked' : ''
            }></label>
            <label>持久化趋势样本（健康/响应/内存） <input type="checkbox" id="spm-cfg-persistTrends" ${
              cfg.persistTrends ? 'checked' : ''
            }></label>
            <label>直写MVU变量 <input type="checkbox" id="spm-cfg-direct" ${
              cfg.enableDirectMVUSync ? 'checked' : ''
            }></label>
            <label>直写窗口大小 <input type="number" min="5" id="spm-cfg-directWin" value="${escapeHtml(
              cfg.directMVUSyncWindow,
            )}"></label>
            <label>复制到MVU去重
              <select id="spm-cfg-dedupMode">
                <option value="off" ${cfg.mvuCopyDedupMode === 'off' ? 'selected' : ''}>关闭</option>
                <option value="block" ${cfg.mvuCopyDedupMode === 'block' ? 'selected' : ''}>发现重复则阻止</option>
                <option value="update" ${
                  cfg.mvuCopyDedupMode !== 'off' && cfg.mvuCopyDedupMode !== 'block' ? 'selected' : ''
                }>发现重复则更新原行</option>
              </select>
            </label>
            <label>桥接窗口大小 <input type="number" min="5" id="spm-cfg-ctxWindow" value="${escapeHtml(
              cfg.contextBridgeWindow,
            )}"></label>
            <label>打开时暂停自动刷新 <input type="checkbox" id="spm-cfg-pauseOnOpen" ${
              cfg.pauseOnOpen ? 'checked' : ''
            }></label>
            <label>界面不透明度(0.5-1) <input type="number" step="0.05" min="0.5" max="1" id="spm-cfg-opacity" value="${escapeHtml(
              cfg.uiOpacity,
            )}"></label>
            <label>详情默认视图
              <select id="spm-cfg-detailView">
                <option value="raw" ${cfg.detailDefaultView === 'cn' ? '' : 'selected'}>原始JSON</option>
                <option value="cn" ${cfg.detailDefaultView === 'cn' ? 'selected' : ''}>中文视图</option>
              </select>
            </label>
            <label>主题
              <select id="spm-cfg-theme">${themeOptions}</select>
            </label>
          </div>
          <div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap;">
            <button id="spm-cfg-save" class="spm-tab">保存设置</button>
            <button id="spm-cfg-clearHist" class="spm-tab">清空历史</button>
            <button id="spm-cfg-centerPanel" class="spm-tab">恢复居中</button>
          </div>
        </div>

        <div class="spm-settings-pane" data-pane="advanced">
          <div class="spm-grid-2">
            <label>强制不透明白底（防透明） <input type="checkbox" id="spm-cfg-solidPanel" ${
              cfg.solidPanel ? 'checked' : ''
            }></label>
            <label>侧边抽屉模式（右侧） <input type="checkbox" id="spm-cfg-drawer" ${
              cfg.enableDrawer ? 'checked' : ''
            }></label>
            <label>按钮拖拽吸附边缘 <input type="checkbox" id="spm-cfg-launchSnap" ${
              cfg.launchSnap ?? true ? 'checked' : ''
            }></label>
            <label>按钮半隐藏（吸附后） <input type="checkbox" id="spm-cfg-halfHide" ${
              cfg.enableHalfHide ? 'checked' : ''
            }></label>
            <label>按钮尺寸
              <select id="spm-cfg-btnSize">
                <option value="sm" ${cfg.launchBtnSize === 'sm' ? 'selected' : ''}>小</option>
                <option value="md" ${
                  cfg.launchBtnSize !== 'sm' && cfg.launchBtnSize !== 'lg' ? 'selected' : ''
                }>中</option>
                <option value="lg" ${cfg.launchBtnSize === 'lg' ? 'selected' : ''}>大</option>
              </select>
            </label>
            <label>按钮形状
              <select id="spm-cfg-btnShape">
                <option value="circle" ${cfg.launchBtnShape === 'circle' ? 'selected' : ''}>圆形</option>
                <option value="rounded" ${cfg.launchBtnShape === 'rounded' ? 'selected' : ''}>圆角</option>
                <option value="square" ${cfg.launchBtnShape === 'square' ? 'selected' : ''}>方形</option>
              </select>
            </label>
            <label>按钮文字/图标 <input type="text" id="spm-cfg-btnLabel" value="${escapeHtml(
              cfg.launchBtnLabel,
            )}" /></label>
            <label>表格记录模式
              <select id="spm-cfg-recordMode">
                <option value="append" ${cfg.recordMode === 'append' ? 'selected' : ''}>追加（每次一条）</option>
                <option value="upsertByCharacter" ${
                  cfg.recordMode === 'upsertByCharacter' ? 'selected' : ''
                }>按角色覆盖（每角色仅保留一条最新）</option>
              </select>
            </label>
            <div></div>
            <button id="spm-cfg-resetLaunchPos" class="spm-tab" style="width:max-content">重置按钮位置</button>
          </div>
        </div>

        <div class="spm-settings-pane" data-pane="danger">
          <div class="spm-danger">
            <div style="margin-bottom:8px; font-weight:600">谨慎操作</div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center">
              <button id="spm-cfg-export" class="spm-tab">导出配置</button>
              <button id="spm-cfg-import" class="spm-tab">导入配置</button>
              <input type="file" id="spm-cfg-importFile" accept="application/json" style="display:none" />
              <button id="spm-cfg-resetDefaults" class="spm-tab">恢复默认设置</button>
              <button id="spm-cfg-exportSnapshot" class="spm-tab">导出快照</button>
              <button id="spm-cfg-exportLogs" class="spm-tab">导出日志</button>
            </div>
          </div>
        </div>
      `;

      const getBool = el => !!el?.checked;
      const getNum = (el, def) => {
        const v = Number(el?.value);
        return isNaN(v) ? def : v;
      };

      // 选项卡切换
      container.querySelectorAll('.spm-settings-tabs .btn')?.forEach(btn => {
        btn.addEventListener('click', e => {
          const to = e.currentTarget.getAttribute('data-pane-to');
          container
            .querySelectorAll('.spm-settings-tabs .btn')
            .forEach(b => b.classList.toggle('active', b === e.currentTarget));
          container
            .querySelectorAll('.spm-settings-pane')
            .forEach(p => p.classList.toggle('active', p.getAttribute('data-pane') === to));
        });
      });

      container.querySelector('#spm-cfg-save')?.addEventListener('click', () => {
        this.config.set('autoRecordToMVU', getBool(container.querySelector('#spm-cfg-autoRecord')));
        this.config.set('mvuTableIndex', String(container.querySelector('#spm-cfg-tableIndex')?.value || '').trim());
        this.config.set('maxMVURows', getNum(container.querySelector('#spm-cfg-maxRows'), 500));
        this.config.set('enableContextBridge', getBool(container.querySelector('#spm-cfg-ctxBridge')));
        const prevPersist = !!this.config.get('persistTrends');
        const nextPersist = getBool(container.querySelector('#spm-cfg-persistTrends'));
        this.config.set('persistTrends', nextPersist);
        this.config.set('enableDirectMVUSync', getBool(container.querySelector('#spm-cfg-direct')));
        this.config.set('contextBridgeWindow', getNum(container.querySelector('#spm-cfg-ctxWindow'), 20));
        this.config.set('directMVUSyncWindow', getNum(container.querySelector('#spm-cfg-directWin'), 50));
        this.config.set('mvuCopyDedupMode', container.querySelector('#spm-cfg-dedupMode')?.value || 'update');
        this.config.set('pauseOnOpen', getBool(container.querySelector('#spm-cfg-pauseOnOpen')));
        let opacity = Number(container.querySelector('#spm-cfg-opacity')?.value || 1);
        opacity = Math.max(0.5, Math.min(1, opacity));
        this.config.set('uiOpacity', opacity);
        const detailView = container.querySelector('#spm-cfg-detailView')?.value || 'raw';
        this.config.set('detailDefaultView', detailView);
        this.config.set('solidPanel', getBool(container.querySelector('#spm-cfg-solidPanel')));
        this.config.set('enableDrawer', getBool(container.querySelector('#spm-cfg-drawer')));
        this.config.set('launchSnap', getBool(container.querySelector('#spm-cfg-launchSnap')));
        this.config.set('enableHalfHide', getBool(container.querySelector('#spm-cfg-halfHide')));
        this.config.set('launchBtnSize', container.querySelector('#spm-cfg-btnSize')?.value || 'md');
        this.config.set('launchBtnShape', container.querySelector('#spm-cfg-btnShape')?.value || 'circle');
        this.config.set('launchBtnLabel', (container.querySelector('#spm-cfg-btnLabel')?.value || 'SPM').slice(0, 6));
        const theme = container.querySelector('#spm-cfg-theme')?.value || 'cyberpunk';
        this.config.set('theme', theme);
        this.config.set('recordMode', container.querySelector('#spm-cfg-recordMode')?.value || 'append');
        this.currentTheme = theme;
        if (this.panel) this.panel.style.opacity = String(opacity);
        // 应用按钮外观
        const btn = document.getElementById('spm-launch-button');
        if (btn) {
          const inner = btn.querySelector('.spm-inner');
          if (inner) inner.textContent = this.config.get('launchBtnLabel') || 'SPM';
          btn.classList.remove(
            'spm-btn-sm',
            'spm-btn-md',
            'spm-btn-lg',
            'spm-shape-circle',
            'spm-shape-rounded',
            'spm-shape-square',
          );
          btn.classList.add(`spm-btn-${this.config.get('launchBtnSize') || 'md'}`);
          btn.classList.add(`spm-shape-${this.config.get('launchBtnShape') || 'circle'}`);
        }
        // 若刚从关闭切换为开启，下次渲染尝试加载历史趋势
        if (!prevPersist && nextPersist) this._trendLoaded = false;
        // 立即应用主题，避免需要重开面板才能看到效果
        try {
          this.updateTheme(this.currentTheme);
        } catch {}
        alert('已保存');
      });

      container.querySelector('#spm-cfg-clearHist')?.addEventListener('click', () => {
        if (this.dataManager.clearHistory()) {
          this.render();
          alert('历史已清空');
        }
      });

      container.querySelector('#spm-cfg-resetLaunchPos')?.addEventListener('click', () => {
        try {
          localStorage.removeItem('spm_launch_pos');
          const btn = document.getElementById('spm-launch-button');
          if (btn) {
            btn.style.left = '';
            btn.style.top = '';
            btn.style.right = '20px';
            btn.style.bottom = '20px';
          }
          alert('已重置为右下角');
        } catch {}
      });
      container.querySelector('#spm-cfg-centerPanel')?.addEventListener('click', () => {
        try {
          const p = this.panel;
          if (!p) return;
          p.classList.remove('spm-floating');
          p.style.width = `${CONFIG.layout.panelWidth}px`;
          p.style.height = `${CONFIG.layout.panelHeight}px`;
          p.style.left = '50%';
          p.style.top = '50%';
          p.style.transform = 'translate(-50%, -50%)';
          localStorage.removeItem('spm_panel_geom');
          alert('已恢复居中');
        } catch {}
      });
      // 主题选择即时预览（无需保存）
      container.querySelector('#spm-cfg-theme')?.addEventListener('change', e => {
        const v = e.target?.value || this.currentTheme;
        this.currentTheme = v;
        try {
          this.updateTheme(v);
        } catch {}
      });

      // 危险操作区
      container.querySelector('#spm-cfg-export')?.addEventListener('click', () => {
        try {
          new DataExporter().exportToJSON(this.config.config, 'spm-config.json');
        } catch (e) {
          console.error(e);
        }
      });
      container.querySelector('#spm-cfg-import')?.addEventListener('click', () => {
        container.querySelector('#spm-cfg-importFile')?.click();
      });
      container.querySelector('#spm-cfg-importFile')?.addEventListener('change', async e => {
        try {
          const file = e.target?.files?.[0];
          if (!file) return;
          const text = await file.text();
          const obj = JSON.parse(text);
          // 仅应用默认配置中存在的字段，避免注入无关键
          const defaults = this.config.getDefaultConfig();
          Object.keys(defaults).forEach(k => {
            if (Object.prototype.hasOwnProperty.call(obj, k)) this.config.set(k, obj[k]);
          });
          alert('配置已导入并保存');
          this.renderSettingsView(container);
        } catch (err) {
          alert('导入失败：' + (err?.message || err));
        }
      });
      container.querySelector('#spm-cfg-resetDefaults')?.addEventListener('click', () => {
        if (!confirm('确定恢复默认设置？这将覆盖当前配置。')) return;
        try {
          const defaults = this.config.getDefaultConfig();
          Object.keys(defaults).forEach(k => this.config.set(k, defaults[k]));
          this.currentTheme = defaults.theme || this.currentTheme;
          try {
            this.updateTheme(this.currentTheme);
          } catch {}
          alert('已恢复默认设置');
          this.renderSettingsView(container);
        } catch (e) {
          alert('操作失败');
        }
      });
      container.querySelector('#spm-cfg-exportSnapshot')?.addEventListener('click', () => {
        try {
          new DataExporter().exportToJSON(this.buildQuickSnapshot(), 'spm-snapshot.json');
        } catch {}
      });
      container.querySelector('#spm-cfg-exportLogs')?.addEventListener('click', async () => {
        try {
          await new DevTools(this).exportLogs();
        } catch {}
      });
    }

    showPanel() {
      if (!this.panel) return;
      this.panel.classList.add('is-open');
      this.panel.style.opacity = String(this.config.get('uiOpacity') || 1);
      // 根据设置应用强制白底模式
      const solid = !!this.config.get('solidPanel');
      this.panel.classList.toggle('spm-solid', solid);
      // 根据配置切换抽屉模式样式
      try {
        this.panel.classList.toggle('spm-drawer', !!this.config.get('enableDrawer'));
      } catch {}
      // 打开时根据当前主题刷新面板作用域变量，避免白字白底可读性问题
      try {
        this.updateTheme(this.currentTheme);
      } catch {}
      // body 滚动控制（预留，不强制 hidden；若需可扩展 CSS）
      document.body.classList.add('modal-open');
      this.isVisible = true;
      if (this.config.get('pauseOnOpen')) this.eventManager.pauseAutoUpdate();
      this.render();
    }

    hidePanel() {
      if (!this.panel) return;
      this.panel.classList.remove('is-open');
      this.panel.classList.remove('is-open');
      this.isVisible = false;
      this.eventManager.resumeAutoUpdate();
      document.body.classList.remove('modal-open');
    }
  }

  // Error handler to collect and expose errors
  class ErrorHandler {
    constructor() {
      this.errors = [];
    }
    handleError(error, origin = '') {
      const entry = {
        time: new Date().toISOString(),
        origin,
        message: error?.message || String(error),
        stack: error?.stack || '',
      };
      this.errors.push(entry);
      if (this.errors.length > 200) this.errors.shift();
      console.warn('[SPM Error]', origin, error);
    }
    getErrorLog() {
      return [...this.errors];
    }
    clearErrorLog() {
      this.errors = [];
    }
  }

  // Bootstrap the monitor once DOM is ready (we're already inside $(() => {}), so run async init)
  (async () => {
    try {
      const dependencyChecker = new SPM55DependencyChecker();
      try {
        await Promise.race([dependencyChecker.waitForSPM55System(), new Promise(r => setTimeout(r, 5000))]);
      } catch {}
      const configManager = new ConfigManager();
      const performanceManager = new PerformanceManager();
      const dataManager = new DataManager(configManager, dependencyChecker);
      const eventManager = new EventManager();
      const errorHandler = new ErrorHandler();
      const uiRenderer = new UIRenderer(configManager, dataManager, eventManager);
      window.spmStatusMonitor = {
        configManager,
        performanceManager,
        dataManager,
        eventManager,
        uiRenderer,
        errorHandler,
      };
      await uiRenderer.init();
      eventManager.setupAutoUpdate(configManager.get('updateInterval'));
      try {
        await dataManager.getSystemData();
      } catch (e) {
        errorHandler.handleError(e, 'bootstrap.getSystemData');
      }
      try {
        new DevTools();
      } catch {}
    } catch (e) {
      console.error('[SPM Status Monitor] 初始化失败:', e);
    }
  })();
})();

