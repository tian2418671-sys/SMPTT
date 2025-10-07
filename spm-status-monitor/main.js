// SPM状态监控 - 数据表格版 V8.3 (SPM 5.5系统前端扩展)
// 基于SPM 6.0状态显示插件重构项目立项报告 + UI.MD现代化升级 + 完整功能套件
// 依赖: SPM 5.5 MVU化系统
$(() => {
  'use strict';

  console.log('🚀 [SPM Status Monitor] 数据表格版 V8.3 开始加载...');
  console.log('📋 [SPM Status Monitor] 等待SPM 5.5 MVU化系统就绪...');

  // 核心配置 - 集成版
  const CONFIG = {
    version: '8.3.0',
    name: 'SPM状态监控-数据表格版',
    dependsOn: 'SPM 5.5 MVU化系统', // 明确依赖关系
    debug: true,
    debugExplicit: false, // 新：需显式允许才暴露 devtools（安全）
    updateInterval: 30000,
    maxRetries: 5,
    cacheTimeout: 15000,
    dataSources: ['supervisor', 'mvu', 'fallback'],
    themes: {
      cyberpunk: {
        name: '赛博朋克',
        primary: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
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
        accent: '#f39c12',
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

        if (CONFIG.debug) console.log('[SPM55DependencyChecker] 监督层API可用');
        return true;
      } catch (error) {
        console.warn('[SPM55DependencyChecker] 检查SPM 5.5系统状态时出错:', error);
        return false;
      }
    }

    // 获取SPM 5.5系统变量
    getSPM55Variable(variableName) {
      if (!this.isSPM55Ready()) return undefined;
      try {
        const allVars = window.TavernHelper._bind._getAllVariables();
        // 简单的路径解析，例如 "persona_system.current_persona"
        return variableName
          .split('.')
          .reduce((obj, key) => (obj && obj[key] !== 'undefined' ? obj[key] : undefined), allVars);
      } catch (error) {
        console.warn(`[SPM55DependencyChecker] 获取变量 ${variableName} 失败:`, error);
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
      if (!this.isSPM55Ready()) return {};
      try {
        const vars = window.TavernHelper._bind._getAllVariables();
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
        // 新增：自动写入 8.1 数据表(MVU)
        autoRecordToMVU: true,
        // 优先使用该表格号；留空则自动检测
        mvuTableIndex: '',
        // 本地表最大保留行数
        maxMVURows: 500,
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
        rows.push(row);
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
        panel.style.width = '95vw';
        panel.style.height = '90vh';
        panel.style.maxWidth = 'none';
        panel.style.maxHeight = 'none';
      }
      const buttons = document.getElementById('spm-control-buttons');
      if (buttons) {
        buttons.style.flexDirection = 'column';
        buttons.style.gap = '5px';
      }
      const launchBtn = document.getElementById('spm-launch-button');
      if (launchBtn) {
        launchBtn.style.width = '60px';
        launchBtn.style.height = '60px';
        launchBtn.style.fontSize = '20px';
      }
    }

    adaptForTablet() {
      const panel = document.getElementById('spm-status-panel');
      if (panel) {
        panel.style.width = '85vw';
        panel.style.height = '80vh';
      }
      const launchBtn = document.getElementById('spm-launch-button');
      if (launchBtn) {
        launchBtn.style.width = '65px';
        launchBtn.style.height = '65px';
        launchBtn.style.fontSize = '23px';
      }
    }

    adaptForDesktop() {
      const panel = document.getElementById('spm-status-panel');
      if (panel) {
        panel.style.width = `${CONFIG.layout.panelWidth}px`;
        panel.style.height = `${CONFIG.layout.panelHeight}px`;
        panel.style.maxWidth = '90vw';
        panel.style.maxHeight = '85vh';
      }
      const buttons = document.getElementById('spm-control-buttons');
      if (buttons) {
        buttons.style.flexDirection = 'row';
        buttons.style.gap = '10px';
      }
      const launchBtn = document.getElementById('spm-launch-button');
      if (launchBtn) {
        launchBtn.style.width = '70px';
        launchBtn.style.height = '70px';
        launchBtn.style.fontSize = '26px';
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
      // 表格列布局（顺序/隐藏/宽度）
      this.tableLayout = {
        order: ['timestamp', 'character', 'persona', 'technique', 'resonance', 'exp', 'source'],
        hidden: [],
        widths: {},
      };
    }

    async init() {
      try {
        this.ensureThemeFallbacks();
        this.createThemeStyles();
        this.createLaunchButton();
        this.createModal();
        this.bindEvents();
        this.updateTheme(this.currentTheme);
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
}
#spm-launch-button { position:fixed; bottom:20px; right:20px; width:70px; height:70px; border-radius:50%; border:1px solid var(--spm-border); background: var(--spm-surface); color: var(--spm-text); box-shadow: var(--spm-shadow); z-index:2147483647; cursor:pointer; font-size:26px; line-height:70px; text-align:center; }
#spm-status-panel { position:fixed; bottom:100px; right:20px; width:900px; height:650px; max-width:90vw; max-height:85vh; border-radius: var(--spm-radius); background: var(--spm-surface); color: var(--spm-text); border:1px solid var(--spm-border); box-shadow: var(--spm-shadow); display:none; z-index:2147483646; opacity:1; }
#spm-status-panel .spm-header { display:flex; align-items:center; justify-content:space-between; padding:12px 16px; border-bottom:1px solid var(--spm-border); }
#spm-status-panel .spm-tabs { display:flex; gap:8px; padding:8px 16px; border-bottom:1px solid var(--spm-border); }
#spm-status-panel .spm-tab { padding:6px 12px; border:1px solid var(--spm-border); border-radius:10px; background:transparent; color:var(--spm-text); cursor:pointer; }
#spm-status-panel .spm-tab.active { background: var(--spm-accent); color:#001318; border-color: var(--spm-accent); }
#spm-status-panel .spm-content { padding:12px 16px; height: calc(100% - 110px); overflow:auto; }
.spm-table { width:100%; border-collapse: collapse; }
.spm-table th, .spm-table td { border:1px solid var(--spm-border); padding:6px 8px; }
.spm-table th { background:#101522; cursor:pointer; user-select:none; }
.spm-muted { opacity:0.7; }
.spm-code { background:#0b0f1a; padding:8px; border-radius:8px; }
/* 列管理与列宽拖拽 */
.spm-col-resizer { position:absolute; right:0; top:0; width:6px; height:100%; cursor:col-resize; }
#spm-col-manager { border:1px solid var(--spm-border); border-radius:8px; padding:8px; margin:4px 0; }
#spm-col-manager .spm-col-item { display:flex; align-items:center; gap:8px; margin:4px 0; }
#spm-col-manager .spm-col-item .spm-tab { padding:2px 6px; }
`;
      document.head.appendChild(style);
    }

    createLaunchButton() {
      if (document.getElementById('spm-launch-button')) return;
      const btn = document.createElement('div');
      btn.id = 'spm-launch-button';
      btn.title = 'SPM 状态监控';
      btn.textContent = 'SPM';
      btn.addEventListener('click', () => {
        if (this.isVisible) this.hidePanel();
        else this.showPanel();
      });
      document.body.appendChild(btn);
    }

    createModal() {
      if (document.getElementById('spm-status-panel')) return;
      const panel = document.createElement('div');
      panel.id = 'spm-status-panel';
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
					<button data-view="table" class="spm-tab">数据表格</button>
					<button data-view="settings" class="spm-tab">设置</button>
				</div>
				<div class="spm-content" id="spm-content"></div>
			`;
      document.body.appendChild(panel);
      this.panel = panel;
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

    updateTheme(themeKey) {
      try {
        const tm = CONFIG?.themes?.[themeKey];
        if (!tm) return; // 未知主题保持现状
        const root = document.documentElement;
        root.style.setProperty('--spm-surface', tm.surface);
        root.style.setProperty('--spm-text', tm.text);
        root.style.setProperty('--spm-border', tm.border);
        root.style.setProperty('--spm-accent', tm.accent);
        // 不透明/无磨砂风格保持不变：shadow/radius/font 已在基础样式中
      } catch (e) {
        window.spmStatusMonitor?.errorHandler?.handleError?.(e, 'UIRenderer.updateTheme');
      }
    }

    switchView(view) {
      if (!['overview', 'table', 'settings'].includes(view)) return;
      this.currentView = view;
      this.panel?.querySelectorAll('.spm-tab[data-view]')?.forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-view') === view);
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
      if (this.currentView === 'table') return this.renderDataTableView(container);
      if (this.currentView === 'settings') return this.renderSettingsView(container);
    }

    renderOverview(container) {
      container.innerHTML = '<div class="spm-muted">正在获取系统数据...</div>';
      this.dataManager
        .getSystemData()
        .then(data => {
          const html = `
					<div>
						<div>系统: ${escapeHtml(data.system)} | 版本: ${escapeHtml(data.version)} | 来源: ${escapeHtml(
            data.source || 'unknown',
          )}</div>
						<div>时间: ${escapeHtml(data.timestamp)}</div>
						<hr />
						<div>
							<strong>当前角色:</strong> ${escapeHtml(data.data?.interaction?.currentCharacter || 'N/A')}
							&nbsp;|&nbsp;<strong>人格:</strong> ${escapeHtml(data.data?.persona?.currentPersona || 'N/A')}
							&nbsp;|&nbsp;<strong>技巧:</strong> ${escapeHtml(data.data?.technique?.currentTechnique || 'N/A')}
						</div>
					</div>`;
          container.innerHTML = html;
        })
        .catch(e => {
          container.innerHTML = `<div class="spm-muted">获取失败: ${escapeHtml(e.message)}</div>`;
        });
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

      // 列定义与布局恢复
      const colDefs = [
        { id: 'timestamp', label: '时间' },
        { id: 'character', label: '角色' },
        { id: 'persona', label: '人格' },
        { id: 'technique', label: '技巧' },
        { id: 'resonance', label: '共鸣' },
        { id: 'exp', label: '经验' },
        { id: 'source', label: '来源' },
      ];
      try {
        if (!this._layoutRestored) {
          const saved = JSON.parse(localStorage.getItem('spm_table_layout') || 'null');
          if (saved && typeof saved === 'object') {
            if (Array.isArray(saved.order)) this.tableLayout.order = saved.order;
            if (Array.isArray(saved.hidden)) this.tableLayout.hidden = saved.hidden;
            if (saved.widths && typeof saved.widths === 'object') this.tableLayout.widths = saved.widths;
          }
          this._layoutRestored = true;
        }
      } catch {}
      const colMap = Object.fromEntries(colDefs.map(d => [d.id, d]));
      const activeCols = this.tableLayout.order
        .filter(id => colMap[id] && !this.tableLayout.hidden.includes(id))
        .map(id => ({ ...colMap[id] }));

      const thead = `
                <tr>
                  ${activeCols
                    .map(
                      c =>
                        `<th data-col="${c.id}" style="${
                          this.tableLayout.widths[c.id] ? `width:${this.tableLayout.widths[c.id]}px;` : ''
                        } position:relative;">${c.label}<span class="spm-col-resizer" data-col="${c.id}"></span></th>`,
                    )
                    .join('')}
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
          const cells = activeCols
            .map(c => {
              let val = '';
              switch (c.id) {
                case 'timestamp':
                  val = r.timestamp || '';
                  break;
                case 'character':
                  val = r.data?.interaction?.currentCharacter || '';
                  break;
                case 'persona':
                  val = r.data?.persona?.currentPersona || '';
                  break;
                case 'technique':
                  val = r.data?.technique?.currentTechnique || '';
                  break;
                case 'resonance':
                  val = res;
                  break;
                case 'exp':
                  val = exp;
                  break;
                case 'source':
                  val = r.source || '';
                  break;
              }
              return `<td>${escapeHtml(val)}</td>`;
            })
            .join('');

          return `
            <tr class="spm-row" data-id="${rid}">
              ${cells}
              <td><button class="spm-btn-detail spm-tab" data-id="${rid}">详情</button></td>
            </tr>
            <tr class="spm-detail-row" data-for="${rid}" style="display:none;">
              <td colspan="${activeCols.length + 1}">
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
                    <input id="spm-table-search" placeholder="搜索..." value="${escapeHtml(
                      this.tableManager.searchTerm || '',
                    )}" style="flex:1; min-width:180px; padding:6px 8px; border-radius:8px; border:1px solid var(--spm-border); background: transparent; color: var(--spm-text);" />
                    <div style="margin-left:auto; display:flex; gap:6px;">
                      <button id="spm-toggle-col-manager" class="spm-tab">列管理</button>
                      <button id="spm-export-json" class="spm-tab">导出JSON</button>
                      <button id="spm-export-csv" class="spm-tab">导出CSV</button>
                      <button id="spm-export-txt" class="spm-tab">导出TXT</button>
                      <button id="spm-import-hist" class="spm-tab">导入历史</button>
                    </div>
                    <div class="spm-muted">共 ${total} 条</div>
				</div>
                <div id="spm-col-manager" style="display:none;">
                  ${this.tableLayout.order
                    .map(id => {
                      const d = colMap[id];
                      if (!d) return '';
                      const hidden = this.tableLayout.hidden.includes(id);
                      return `<div class="spm-col-item" data-col="${id}">
                        <label><input type="checkbox" class="spm-col-visible" data-col="${id}" ${
                        hidden ? '' : 'checked'
                      }> ${d.label}</label>
                        <button class="spm-col-up spm-tab" data-col="${id}">↑</button>
                        <button class="spm-col-down spm-tab" data-col="${id}">↓</button>
                      </div>`;
                    })
                    .join('')}
                  <div style="margin-top:6px; display:flex; gap:6px;">
                    <button id="spm-col-reset" class="spm-tab">重置</button>
                    <button id="spm-col-save" class="spm-tab">保存</button>
                  </div>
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
      const saveLayout = () => {
        try {
          localStorage.setItem('spm_table_layout', JSON.stringify(this.tableLayout));
        } catch {}
      };
      const rerender = () => {
        saveLayout();
        this.renderDataTableView(container);
      };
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

      // 详情折叠/复制/视图切换
      container.querySelector('#spm-export-json')?.addEventListener('click', () => {
        const data = this.tableManager.getFilteredRecords();
        this.dataExporter.exportToJSON(data, `spm-data-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
      });
      container.querySelector('#spm-export-csv')?.addEventListener('click', () => {
        const data = this.tableManager.getFilteredRecords();
        this.dataExporter.exportToCSV(data, `spm-data-${new Date().toISOString().replace(/[:.]/g, '-')}.csv`);
        const renderCN = rec => {
          try {
            const mapKey = k =>
              ({
                timestamp: '时间',
                source: '来源',
                data: '数据',
                interaction: '互动',
                currentCharacter: '当前角色',
                persona: '人格',
                currentPersona: '当前人格',
                technique: '技巧',
                currentTechnique: '当前技巧',
                resonance: '共鸣',
                evolution: '演化',
                experienceTracking: '经验追踪',
                total_exp: '总经验',
                id: '记录ID',
              }[k] || k);
            const format = (obj, indent = 0) => {
              const pad = '  '.repeat(indent);
              if (obj === null || obj === undefined) return pad + 'null';
              if (Array.isArray(obj)) {
                return obj
                  .map(
                    (v, i) =>
                      pad +
                      `- ${typeof v === 'object' ? '' : String(v)}\n` +
                      (typeof v === 'object' ? format(v, indent + 1) + '\n' : ''),
                  )
                  .join('');
              }
              if (typeof obj === 'object') {
                return Object.keys(obj)
                  .map(k => {
                    const v = obj[k];
                    const keyCN = mapKey(k);
                    if (v && typeof v === 'object') {
                      return `${pad}${keyCN}:\n${format(v, indent + 1)}`;
                    }
                    return `${pad}${keyCN}: ${String(v)}`;
                  })
                  .join('\n');
              }
              return pad + String(obj);
            };
            return format(rec);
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
              const obj = JSON.parse(jsonEl.textContent || '{}');
              cnEl.textContent = renderCN(obj);
              cnEl.style.display = 'block';
              jsonEl.style.display = 'none';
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
          });
        });
      });
      container.querySelector('#spm-export-txt')?.addEventListener('click', () => {
        const data = this.tableManager.getFilteredRecords();
        // 根据当前可见视图选择复制源
        const rawEl = container.querySelector(`#spm-json-${CSS.escape(id)}`);
        const cnEl = container.querySelector(`#spm-detail-cn-${CSS.escape(id)}`);
        const el = cnEl && cnEl.style.display === 'block' ? cnEl : rawEl;
      });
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
              this.dataManager.saveHistory(merged);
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
      // 防止列宽拖拽触发排序
      container.querySelectorAll('.spm-col-resizer')?.forEach(h => {
        h.addEventListener('click', e => e.stopPropagation());
      });

      // 列管理 UI
      container.querySelector('#spm-toggle-col-manager')?.addEventListener('click', () => {
        const box = container.querySelector('#spm-col-manager');
        if (box) box.style.display = box.style.display === 'none' || box.style.display === '' ? 'block' : 'none';
      });
      container.querySelectorAll('.spm-col-visible')?.forEach(chk => {
        chk.addEventListener('change', () => {
          const id = chk.getAttribute('data-col');
          const idx = this.tableLayout.hidden.indexOf(id);
          if (chk.checked && idx >= 0) this.tableLayout.hidden.splice(idx, 1);
          if (!chk.checked && idx < 0) this.tableLayout.hidden.push(id);
          rerender();
        });
      });
      container.querySelectorAll('.spm-col-up')?.forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-col');
          const i = this.tableLayout.order.indexOf(id);
          if (i > 0) {
            const tmp = this.tableLayout.order[i - 1];
            this.tableLayout.order[i - 1] = id;
            this.tableLayout.order[i] = tmp;
            rerender();
          }
        });
      });
      container.querySelectorAll('.spm-col-down')?.forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-col');
          const i = this.tableLayout.order.indexOf(id);
          if (i >= 0 && i < this.tableLayout.order.length - 1) {
            const tmp = this.tableLayout.order[i + 1];
            this.tableLayout.order[i + 1] = id;
            this.tableLayout.order[i] = tmp;
            rerender();
          }
        });
      });
      container.querySelector('#spm-col-reset')?.addEventListener('click', () => {
        this.tableLayout = {
          order: ['timestamp', 'character', 'persona', 'technique', 'resonance', 'exp', 'source'],
          hidden: [],
          widths: {},
        };
        rerender();
      });
      container.querySelector('#spm-col-save')?.addEventListener('click', () => {
        saveLayout();
        alert('列布局已保存');
      });

      // 列宽拖拽
      const attachResize = () => {
        const resizers = container.querySelectorAll('.spm-col-resizer');
        resizers.forEach(rs => {
          let startX = 0,
            startW = 0,
            colId = '';
          const onMove = e => {
            const dx = e.clientX - startX;
            const w = Math.max(50, startW + dx);
            this.tableLayout.widths[colId] = w;
            const th = container.querySelector(`th[data-col="${CSS.escape(colId)}"]`);
            if (th) th.style.width = w + 'px';
          };
          const onUp = () => {
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
            saveLayout();
          };
          rs.addEventListener('mousedown', e => {
            e.stopPropagation();
            colId = rs.getAttribute('data-col');
            const th = container.querySelector(`th[data-col="${CSS.escape(colId)}"]`);
            startW = th ? th.getBoundingClientRect().width : this.tableLayout.widths[colId] || 120;
            startX = e.clientX;
            document.addEventListener('mousemove', onMove);
            document.addEventListener('mouseup', onUp);
          });
        });
      };
      attachResize();
      // 详情折叠/复制
      container.querySelectorAll('.spm-btn-detail')?.forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          const row = container.querySelector(`.spm-detail-row[data-for="${CSS.escape(id)}"]`);
          if (row) row.style.display = row.style.display === 'none' || row.style.display === '' ? 'table-row' : 'none';
        });
      });
      container.querySelectorAll('.spm-btn-copy')?.forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          const el = container.querySelector(`#spm-json-${CSS.escape(id)}`);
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
      const cfg = this.config.config;
      container.innerHTML = `
				<div style="display:grid; grid-template-columns: 1fr 1fr; gap: 12px;">
					<label>自动写入MVU表格 <input type="checkbox" id="spm-cfg-autoRecord" ${cfg.autoRecordToMVU ? 'checked' : ''}></label>
					<label>MVU表格号 <input type="number" min="1" id="spm-cfg-tableIndex" value="${escapeHtml(cfg.mvuTableIndex)}"></label>
					<label>MVU最大行数 <input type="number" min="50" id="spm-cfg-maxRows" value="${escapeHtml(cfg.maxMVURows)}"></label>
					<label>打开时暂停自动刷新 <input type="checkbox" id="spm-cfg-pauseOnOpen" ${cfg.pauseOnOpen ? 'checked' : ''}></label>
					<label>界面不透明度(0.5-1) <input type="number" step="0.05" min="0.5" max="1" id="spm-cfg-opacity" value="${escapeHtml(
            cfg.uiOpacity,
          )}"></label>
					<label>主题
						<select id="spm-cfg-theme">
							${Object.keys(CONFIG.themes)
                .map(
                  k =>
                    `<option value="${k}" ${k === this.currentTheme ? 'selected' : ''}>${
                      CONFIG.themes[k].name
                    }</option>`,
                )
                .join('')}
						</select>
					</label>
				</div>
				<div style="margin-top:12px; display:flex; gap:8px;">
					<button id="spm-cfg-save" class="spm-tab">保存设置</button>
					<button id="spm-cfg-clearHist" class="spm-tab">清空历史</button>
				</div>`;

      const getBool = el => !!el?.checked;
      const getNum = (el, def) => {
        const v = Number(el?.value);
        return isNaN(v) ? def : v;
      };

      container.querySelector('#spm-cfg-save')?.addEventListener('click', () => {
        this.config.set('autoRecordToMVU', getBool(container.querySelector('#spm-cfg-autoRecord')));
        this.config.set('mvuTableIndex', String(container.querySelector('#spm-cfg-tableIndex')?.value || '').trim());
        this.config.set('maxMVURows', getNum(container.querySelector('#spm-cfg-maxRows'), 500));
        this.config.set('pauseOnOpen', getBool(container.querySelector('#spm-cfg-pauseOnOpen')));
        let opacity = Number(container.querySelector('#spm-cfg-opacity')?.value || 1);
        opacity = Math.max(0.5, Math.min(1, opacity));
        this.config.set('uiOpacity', opacity);
        const theme = container.querySelector('#spm-cfg-theme')?.value || 'cyberpunk';
        this.config.set('theme', theme);
        this.currentTheme = theme;
        if (this.panel) this.panel.style.opacity = String(opacity);
        alert('已保存');
      });

      container.querySelector('#spm-cfg-clearHist')?.addEventListener('click', () => {
        if (this.dataManager.clearHistory()) {
          this.render();
          alert('历史已清空');
        }
      });
    }

    showPanel() {
      if (!this.panel) return;
      this.panel.style.display = 'block';
      this.panel.style.opacity = String(this.config.get('uiOpacity') || 1);
      this.isVisible = true;
      if (this.config.get('pauseOnOpen')) this.eventManager.pauseAutoUpdate();
      this.render();
    }

    hidePanel() {
      if (!this.panel) return;
      this.panel.style.display = 'none';
      this.isVisible = false;
      this.eventManager.resumeAutoUpdate();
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
});
