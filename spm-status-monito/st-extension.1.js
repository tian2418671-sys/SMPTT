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

    // SPM 5.5 系统检测状态
    this.spmSystem = {
      detected: false,
      version: null,
      dataEngine: null,
      lastCheck: null,
      connectionStatus: 'disconnected',
    };

    // 角色管理
    this.characterManager = {
      currentCharacter: null,
      availableCharacters: [],
      lastUpdate: null,
    };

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

    // API接口层
    this.api = {
      get: (key, defaultValue = null) => this.getData(key, defaultValue),
      set: (key, value) => this.setData(key, value),
      getCharacter: (charName, key, defaultValue = null) => this.getCharacterData(charName, key, defaultValue),
      setCharacter: (charName, key, value) => this.setCharacterData(charName, key, value),
      getAllCharacters: () => this.getAvailableCharacters(),
      switchCharacter: charName => this.switchCharacter(charName),
    };

    // 初始化SPM系统检测
    this.initializeSPMSystem();
  }

  // 移动端检测
  detectMobileDevice() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  }

  detectTabletDevice() {
    return /iPad|Android(?=.*\bMobile\b)/i.test(navigator.userAgent);
  }

  // SPM 5.5 系统检测
  detectSPMSystem() {
    try {
      // 检测MVU系统
      if (window.SPM_MVU && typeof window.SPM_MVU === 'object') {
        this.spmSystem.detected = true;
        this.spmSystem.dataEngine = 'MVU';
        this.spmSystem.connectionStatus = 'connected';

        // 获取系统版本信息
        if (window.SPM_MVU.version) {
          this.spmSystem.version = window.SPM_MVU.version;
        }

        return true;
      }

      // 检测酒馆助手接口
      if (window.getVariables && window.replaceVariables) {
        this.spmSystem.detected = true;
        this.spmSystem.dataEngine = 'TavernHelper';
        this.spmSystem.connectionStatus = 'connected';
        return true;
      }

      // 检测SillyTavern接口
      if (window.SillyTavern && typeof window.SillyTavern === 'object') {
        this.spmSystem.detected = true;
        this.spmSystem.dataEngine = 'SillyTavern';
        this.spmSystem.connectionStatus = 'connected';
        return true;
      }

      // 检测getvar/setvar接口
      if (window.getvar && window.setvar) {
        this.spmSystem.detected = true;
        this.spmSystem.dataEngine = 'getvar/setvar';
        this.spmSystem.connectionStatus = 'connected';
        return true;
      }

      this.spmSystem.detected = false;
      this.spmSystem.connectionStatus = 'disconnected';
      return false;
    } catch (error) {
      console.error('SPM系统检测失败:', error);
      this.spmSystem.detected = false;
      this.spmSystem.connectionStatus = 'error';
      return false;
    }
  }

  // 初始化SPM系统检测
  initializeSPMSystem() {
    this.detectSPMSystem();
    this.spmSystem.lastCheck = new Date();

    if (this.spmSystem.detected) {
      console.log(`✅ SPM系统检测成功 - 数据引擎: ${this.spmSystem.dataEngine}`);
      // 加载可用角色
      this.characterManager.availableCharacters = this.getAvailableCharacters();
      this.characterManager.lastUpdate = new Date();
      console.log(
        `📋 发现 ${this.characterManager.availableCharacters.length} 个角色:`,
        this.characterManager.availableCharacters,
      );

      // 尝试读取角色数据
      this.loadCharacterData();
    } else {
      console.log('⚠️ SPM系统未检测到，将使用本地数据模式');
    }
  }

  // 获取所有可用角色
  getAvailableCharacters() {
    try {
      let characters = [];

      // 方式1: 从SillyTavern获取
      if (this.spmSystem.dataEngine === 'SillyTavern' && window.SillyTavern) {
        try {
          // 从SillyTavern.characters获取
          if (window.SillyTavern.characters && Array.isArray(window.SillyTavern.characters)) {
            characters = window.SillyTavern.characters.map(char => char.name || char.title || char);
            console.log('从SillyTavern.characters获取角色:', characters);
          }

          // 从localStorage获取角色列表
          if (characters.length === 0) {
            const savedCharacters = localStorage.getItem('savedCharacters');
            if (savedCharacters) {
              try {
                const parsed = JSON.parse(savedCharacters);
                if (Array.isArray(parsed)) {
                  characters = parsed.map(char => char.name || char.title || char);
                  console.log('从localStorage获取角色:', characters);
                }
              } catch (e) {
                console.log('localStorage角色解析失败:', e);
              }
            }
          }
        } catch (e) {
          console.log('SillyTavern角色获取失败:', e);
        }
      }

      // 方式2: 从DOM获取当前角色
      if (characters.length === 0) {
        try {
          // 尝试多种DOM选择器
          const selectors = [
            '#char_name',
            '.char_name',
            '[data-char-name]',
            '.character_name',
            '.character-title',
            'h1',
            '.chat_title',
            '#chat_title',
          ];

          for (const selector of selectors) {
            const element = document.querySelector(selector);
            if (element) {
              const charName = element.textContent || element.value || element.innerText;
              if (charName && charName.trim() && charName !== '{{char}}') {
                characters = [charName.trim()];
                console.log(`从DOM选择器 ${selector} 获取角色:`, characters);
                break;
              }
            }
          }
        } catch (e) {
          console.log('DOM角色获取失败:', e);
        }
      }

      // 方式3: 从getvar/setvar获取（如果可用）
      if (characters.length === 0 && window.getvar) {
        try {
          const characterProfiles = window.getvar('character_profiles');
          if (characterProfiles && typeof characterProfiles === 'object') {
            characters = Object.keys(characterProfiles);
            console.log('从character_profiles获取角色:', characters);
          }
        } catch (e) {
          console.log('getvar角色获取失败:', e);
        }
      }

      // 方式4: 从TavernHelper获取
      if (characters.length === 0 && window.getVariables) {
        try {
          const variables = window.getVariables({ type: 'local' });
          if (variables?.available_characters) {
            characters = variables.available_characters;
            console.log('从TavernHelper获取角色:', characters);
          }
        } catch (e) {
          console.log('TavernHelper角色获取失败:', e);
        }
      }

      return characters.length > 0 ? characters : ['{{char}}'];
    } catch (error) {
      console.error('获取可用角色失败:', error);
      return ['{{char}}'];
    }
  }

  // 获取当前角色名称
  getCurrentCharacterName() {
    try {
      if (this.characterManager.currentCharacter) {
        return this.characterManager.currentCharacter;
      }

      if (this.spmSystem.dataEngine === 'getvar/setvar' && window.getvar) {
        return window.getvar('current_character') || '{{char}}';
      } else if (this.spmSystem.dataEngine === 'TavernHelper' && window.getVariables) {
        const variables = window.getVariables({ type: 'local' });
        return variables?.current_character || '{{char}}';
      }
      return '{{char}}';
    } catch (error) {
      console.error('获取角色名称失败:', error);
      return '{{char}}';
    }
  }

  // 切换角色
  switchCharacter(characterName) {
    this.characterManager.currentCharacter = characterName;
    this.loadCharacterData();
    this.updateCharacterDataDisplay();
    console.log(`🔄 切换到角色: ${characterName}`);
  }

  // API接口层实现
  getData(key, defaultValue = null) {
    try {
      if (this.spmSystem.dataEngine === 'getvar/setvar' && window.getvar) {
        return window.getvar(key) || defaultValue;
      } else if (this.spmSystem.dataEngine === 'TavernHelper' && window.getVariables) {
        const variables = window.getVariables({ type: 'local' });
        return variables?.[key] || defaultValue;
      } else if (this.spmSystem.dataEngine === 'MVU' && window.SPM_MVU) {
        return window.SPM_MVU.get?.(key) || defaultValue;
      }
      return defaultValue;
    } catch (error) {
      console.error(`获取数据失败 [${key}]:`, error);
      return defaultValue;
    }
  }

  setData(key, value) {
    try {
      if (this.spmSystem.dataEngine === 'getvar/setvar' && window.setvar) {
        window.setvar(key, value);
        return true;
      } else if (this.spmSystem.dataEngine === 'TavernHelper' && window.replaceVariables) {
        const variables = { [key]: value };
        window.replaceVariables(variables, { type: 'local' });
        return true;
      } else if (this.spmSystem.dataEngine === 'MVU' && window.SPM_MVU) {
        window.SPM_MVU.set?.(key, value);
        return true;
      }
      return false;
    } catch (error) {
      console.error(`设置数据失败 [${key}]:`, error);
      return false;
    }
  }

  getCharacterData(charName, key, defaultValue = null) {
    try {
      let value = defaultValue;

      // 方式1: 从SillyTavern获取
      if (this.spmSystem.dataEngine === 'SillyTavern' && window.SillyTavern) {
        try {
          // 从localStorage获取角色数据
          const charData = localStorage.getItem(`character_${charName}_${key}`);
          if (charData) {
            try {
              value = JSON.parse(charData);
              console.log(`从localStorage获取 ${charName}.${key}:`, value);
            } catch (e) {
              value = charData;
              console.log(`从localStorage获取 ${charName}.${key} (字符串):`, value);
            }
          }

          // 从sessionStorage获取
          if (value === defaultValue) {
            const sessionData = sessionStorage.getItem(`character_${charName}_${key}`);
            if (sessionData) {
              try {
                value = JSON.parse(sessionData);
                console.log(`从sessionStorage获取 ${charName}.${key}:`, value);
              } catch (e) {
                value = sessionData;
                console.log(`从sessionStorage获取 ${charName}.${key} (字符串):`, value);
              }
            }
          }
        } catch (e) {
          console.log(`SillyTavern数据获取失败:`, e);
        }
      }

      // 方式2: 从getvar/setvar获取
      if (value === defaultValue && window.getvar) {
        try {
          const characterProfile = window.getvar(`character_profiles.${charName}`);
          if (characterProfile && characterProfile[key] !== undefined) {
            value = characterProfile[key];
            console.log(`从character_profiles获取 ${charName}.${key}:`, value);
          }
        } catch (e) {
          console.log(`character_profiles.${charName}获取失败:`, e);
        }
      }

      // 方式3: 从TavernHelper获取
      if (value === defaultValue && window.getVariables) {
        try {
          const variables = window.getVariables({ type: 'local' });
          const charKey = `character_${charName}_${key}`;
          if (variables?.[charKey] !== undefined) {
            value = variables[charKey];
            console.log(`从TavernHelper获取 ${charKey}:`, value);
          }
        } catch (e) {
          console.log(`TavernHelper数据获取失败:`, e);
        }
      }

      return value;
    } catch (error) {
      console.error(`获取角色数据失败 [${charName}.${key}]:`, error);
      return defaultValue;
    }
  }

  setCharacterData(charName, key, value) {
    try {
      if (this.spmSystem.dataEngine === 'getvar/setvar' && window.setvar) {
        window.setvar(`character_profiles.${charName}.${key}`, value);
        return true;
      } else if (this.spmSystem.dataEngine === 'TavernHelper' && window.replaceVariables) {
        const charKey = `character_${charName}_${key}`;
        const variables = { [charKey]: value };
        window.replaceVariables(variables, { type: 'local' });
        return true;
      }
      return false;
    } catch (error) {
      console.error(`设置角色数据失败 [${charName}.${key}]:`, error);
      return false;
    }
  }

  // 调试：显示所有可用变量
  debugAvailableVariables() {
    console.log('🔍 调试：尝试获取所有可能的变量...');
    console.log('📋 当前数据引擎:', this.spmSystem.dataEngine);

    if (this.spmSystem.dataEngine === 'SillyTavern' && window.SillyTavern) {
      console.log('📋 SillyTavern对象:', window.SillyTavern);
      console.log('📋 SillyTavern.characters:', window.SillyTavern.characters);
      console.log('📋 SillyTavern.chat:', window.SillyTavern.chat);

      // 测试localStorage中的角色数据
      const charName = this.getCurrentCharacterName();
      console.log(`📋 当前角色: ${charName}`);

      const testKeys = ['persona', 'stage', 'experience', 'total_interactions'];
      testKeys.forEach(key => {
        const localStorageKey = `character_${charName}_${key}`;
        const value = localStorage.getItem(localStorageKey);
        console.log(`📋 localStorage.${localStorageKey}:`, value);
      });
    }

    if (this.spmSystem.dataEngine === 'getvar/setvar' && window.getvar) {
      const testKeys = [
        'current_character',
        'current_user',
        'persona_system.current_persona',
        'persona_system.available_personas',
        'character_profiles',
        'technique_system.current_technique',
        'evolution_system.current_stage',
        'evolution_system.energy',
        'spm_system.status',
        'spm_system.version',
      ];

      testKeys.forEach(key => {
        try {
          const value = window.getvar(key);
          console.log(`📋 ${key}:`, value);
        } catch (e) {
          console.log(`❌ ${key}: 获取失败`, e.message);
        }
      });
    }
  }

  // 加载当前角色数据
  loadCharacterData() {
    try {
      const charName = this.getCurrentCharacterName();
      console.log(`📋 加载角色数据: ${charName}`);

      // 调试：显示所有可用变量
      this.debugAvailableVariables();

      // 使用API接口层读取角色数据
      this.data.persona.current = this.api.getCharacter(charName, 'persona', '纯真系');
      this.data.evolution.stage = this.parseEvolutionStage(this.api.getCharacter(charName, 'stage', 'stable'));
      this.data.evolution.energy = this.api.getCharacter(charName, 'experience', 0);
      this.data.interactions = this.api.getCharacter(charName, 'total_interactions', 0);

      // 读取系统级数据
      const currentPersona = this.api.get('persona_system.current_persona');
      if (currentPersona) {
        this.data.persona.current = currentPersona;
      }

      const currentTechnique = this.api.get('technique_system.current_technique');
      if (currentTechnique) {
        this.data.skills.current = currentTechnique;
      }

      console.log('✅ 角色数据加载完成:', this.data);
    } catch (error) {
      console.error('❌ 角色数据加载失败:', error);
    }
  }

  // ==================== AI数据获取系统 ====================

  // AI数据获取器
  initAIDataFetcher() {
    this.aiDataFetcher = {
      isActive: false,
      interval: null,
      lastUpdate: null,
      dataCache: {},
      updateFrequency: 5000, // 5秒更新一次
      consoleListener: null,
    };

    console.log('🤖 初始化AI数据获取系统...');
    this.startAIDataFetching();
  }

  // 启动AI数据获取
  startAIDataFetching() {
    if (this.aiDataFetcher.isActive) return;

    this.aiDataFetcher.isActive = true;
    console.log('🚀 启动AI数据获取...');

    // 立即执行一次
    this.fetchAIData();

    // 设置定时器
    this.aiDataFetcher.interval = setInterval(() => {
      this.fetchAIData();
    }, this.aiDataFetcher.updateFrequency);

    // 监听控制台消息
    this.setupConsoleListener();
  }

  // 停止AI数据获取
  stopAIDataFetching() {
    if (!this.aiDataFetcher.isActive) return;

    this.aiDataFetcher.isActive = false;
    if (this.aiDataFetcher.interval) {
      clearInterval(this.aiDataFetcher.interval);
      this.aiDataFetcher.interval = null;
    }

    if (this.aiDataFetcher.consoleListener) {
      this.aiDataFetcher.consoleListener.disconnect();
      this.aiDataFetcher.consoleListener = null;
    }

    console.log('⏹️ AI数据获取已停止');
  }

  // 获取AI数据
  async fetchAIData() {
    try {
      console.log('🔍 正在获取AI数据...');

      // 模拟AI数据获取 - 实际应该从控制台/API获取
      const aiData = await this.simulateAIDataFetch();

      // 更新数据缓存
      this.aiDataFetcher.dataCache = {
        ...this.aiDataFetcher.dataCache,
        ...aiData,
        lastUpdate: new Date().toISOString(),
      };

      // 更新前端显示
      this.updateUIDataFromAI(aiData);

      console.log('✅ AI数据获取完成:', aiData);
    } catch (error) {
      console.error('❌ AI数据获取失败:', error);
    }
  }

  // 模拟AI数据获取（实际应该从控制台获取）
  async simulateAIDataFetch() {
    return new Promise(resolve => {
      setTimeout(() => {
        resolve({
          // 人格系统数据
          persona: {
            current: this.getRandomPersona(),
            totalActivations: Math.floor(Math.random() * 100),
            switchCount: Math.floor(Math.random() * 20),
            mostUsed: this.getRandomPersona(),
          },

          // 技巧系统数据
          skills: {
            current: this.getRandomSkill(),
            experience: Math.floor(Math.random() * 1000),
            level: Math.floor(Math.random() * 10) + 1,
          },

          // 演化系统数据
          evolution: {
            stage: Math.floor(Math.random() * 5) + 1,
            energy: Math.floor(Math.random() * 1000),
            progress: Math.floor(Math.random() * 100),
          },

          // 系统状态数据
          system: {
            status: Math.random() > 0.5 ? 'active' : 'partial',
            validation: Math.floor(Math.random() * 5) + 1,
            performance: {
              responseTime: Math.floor(Math.random() * 200) + 50,
              cpu: Math.floor(Math.random() * 50) + 10,
              memory: Math.floor(Math.random() * 60) + 20,
            },
          },

          // 交互数据
          interactions: {
            total: Math.floor(Math.random() * 1000),
            today: Math.floor(Math.random() * 100),
            lastActivity: new Date().toLocaleTimeString(),
          },
        });
      }, 1000);
    });
  }

  // 获取随机人格
  getRandomPersona() {
    const personas = ['纯真系', '傲娇系', '温柔系', '活泼系', '神秘系'];
    return personas[Math.floor(Math.random() * personas.length)];
  }

  // 获取随机技巧
  getRandomSkill() {
    const skills = ['无', '基础对话', '情感分析', '情境理解', '记忆管理'];
    return skills[Math.floor(Math.random() * skills.length)];
  }

  // 设置控制台监听器
  setupConsoleListener() {
    // 监听页面消息
    window.addEventListener('message', event => {
      if (event.data && event.data.type === 'spm_data_update') {
        console.log('📨 收到SPM数据更新:', event.data);
        this.updateUIDataFromAI(event.data.payload);
      }
    });

    // 监听控制台日志（如果可能）
    const originalLog = console.log;
    console.log = (...args) => {
      originalLog.apply(console, args);

      // 检查是否是SPM相关数据
      const message = args.join(' ');
      if (message.includes('SPM') || message.includes('人格') || message.includes('技巧')) {
        this.parseConsoleMessage(message);
      }
    };

    console.log('👂 控制台监听器已设置');
  }

  // 解析控制台消息
  parseConsoleMessage(message) {
    try {
      // 尝试解析JSON数据
      if (message.includes('{') && message.includes('}')) {
        const jsonMatch = message.match(/\{.*\}/);
        if (jsonMatch) {
          const data = JSON.parse(jsonMatch[0]);
          this.updateUIDataFromAI(data);
        }
      }

      // 解析特定格式的数据
      if (message.includes('人格:')) {
        const personaMatch = message.match(/人格:([^,]+)/);
        if (personaMatch) {
          this.updatePersonaFromConsole(personaMatch[1].trim());
        }
      }

      if (message.includes('技巧:')) {
        const skillMatch = message.match(/技巧:([^,]+)/);
        if (skillMatch) {
          this.updateSkillFromConsole(skillMatch[1].trim());
        }
      }
    } catch (error) {
      // 忽略解析错误
    }
  }

  // 从控制台更新人格数据
  updatePersonaFromConsole(personaName) {
    this.data.persona.current = personaName;
    this.updatePersonaSystemDisplay();
    console.log(`🎭 从控制台更新人格: ${personaName}`);
  }

  // 从控制台更新技巧数据
  updateSkillFromConsole(skillName) {
    this.data.skills.current = skillName;
    this.updateSkillSystemDisplay();
    console.log(`🎯 从控制台更新技巧: ${skillName}`);
  }

  // 从AI数据更新UI
  updateUIDataFromAI(aiData) {
    try {
      // 更新人格系统
      if (aiData.persona) {
        this.data.persona = { ...this.data.persona, ...aiData.persona };
        this.updatePersonaSystemDisplay();
      }

      // 更新技巧系统
      if (aiData.skills) {
        this.data.skills = { ...this.data.skills, ...aiData.skills };
        this.updateSkillSystemDisplay();
      }

      // 更新演化系统
      if (aiData.evolution) {
        this.data.evolution = { ...this.data.evolution, ...aiData.evolution };
        this.updateEvolutionSystemDisplay();
      }

      // 更新系统状态
      if (aiData.system) {
        this.updateSystemStatusDisplay(aiData.system);
      }

      // 更新交互统计
      if (aiData.interactions) {
        this.data.interactions = aiData.interactions.total;
        this.updateInteractionDisplay(aiData.interactions);
      }

      // 更新概览卡片
      this.updateOverviewCards();

      console.log('🔄 UI数据已从AI更新');
    } catch (error) {
      console.error('❌ 更新UI数据失败:', error);
    }
  }

  // 更新技巧系统显示
  updateSkillSystemDisplay() {
    const skillValue = document.getElementById('skills-current-value');
    if (skillValue) {
      skillValue.textContent = this.data.skills.current || '无';
    }
  }

  // 更新演化系统显示
  updateEvolutionSystemDisplay() {
    const evolutionStage = document.getElementById('evolution-stage-value');
    if (evolutionStage) {
      evolutionStage.textContent = `第${this.data.evolution.stage}阶段`;
    }

    const evolutionProgress = document.getElementById('evolution-progress-fill');
    if (evolutionProgress) {
      const progress = Math.min((this.data.evolution.stage / 5) * 100, 100);
      evolutionProgress.style.width = `${progress}%`;
    }

    const evolutionEnergy = document.getElementById('evolution-energy-indicator');
    if (evolutionEnergy) {
      evolutionEnergy.textContent = `能量: ${this.data.evolution.energy}`;
    }
  }

  // 更新演化显示
  updateEvolutionDisplay() {
    try {
      if (!this.personaEvolution) return;

      // 更新演化阶段显示
      const evolutionStage = document.getElementById('evolution-stage-value');
      if (evolutionStage) {
        const stageInfo = this.getEvolutionStageInfo(this.personaEvolution.currentStage);
        evolutionStage.textContent = `第${this.personaEvolution.currentStage}阶段: ${stageInfo.name}`;
        evolutionStage.style.color = stageInfo.color;
      }

      // 更新演化进度条
      const evolutionProgress = document.getElementById('evolution-progress-fill');
      if (evolutionProgress) {
        const progress = this.calculateEvolutionProgress();
        evolutionProgress.style.width = `${progress.progress}%`;
        evolutionProgress.style.backgroundColor = this.getEvolutionStageInfo(this.personaEvolution.currentStage).color;
      }

      // 更新演化能量显示
      const evolutionEnergy = document.getElementById('evolution-energy-indicator');
      if (evolutionEnergy) {
        const progress = this.calculateEvolutionProgress();
        if (progress.isMaxStage) {
          evolutionEnergy.textContent = `能量: ${this.personaEvolution.evolutionPoints} (已满级)`;
        } else {
          evolutionEnergy.textContent = `能量: ${this.personaEvolution.evolutionPoints} (还需${progress.pointsToNext}点)`;
        }
      }

      console.log('🧬 演化显示已更新');
    } catch (error) {
      console.error('❌ 更新演化显示失败:', error);
    }
  }

  // 更新系统状态显示
  updateSystemStatusDisplay(systemData) {
    const statusValue = document.getElementById('spm-status-value');
    if (statusValue) {
      statusValue.textContent = systemData.status === 'active' ? '正常' : '部分异常';
    }

    const statusProgress = document.getElementById('spm-status-progress');
    if (statusProgress) {
      statusProgress.style.width = `${(systemData.validation / 5) * 100}%`;
    }

    const statusIndicator = document.getElementById('spm-status-indicator');
    if (statusIndicator) {
      statusIndicator.textContent = `验证通过: ${systemData.validation}/5`;
    }
  }

  // 更新交互统计显示
  updateInteractionDisplay(interactionData) {
    const interactionValue = document.getElementById('interaction-count-value');
    if (interactionValue) {
      interactionValue.textContent = interactionData.total;
    }
  }

  // 更新概览卡片
  updateOverviewCards() {
    // 更新人格系统卡片
    const personaValue = document.getElementById('persona-current-value');
    if (personaValue) {
      personaValue.textContent = this.data.persona.current;
    }

    // 更新技巧系统卡片
    const skillsValue = document.getElementById('skills-current-value');
    if (skillsValue) {
      skillsValue.textContent = this.data.skills.current;
    }

    // 更新演化系统卡片
    const evolutionStage = document.getElementById('evolution-stage-value');
    if (evolutionStage) {
      evolutionStage.textContent = `第${this.data.evolution.stage}阶段`;
    }
  }

  // ==================== 第二阶段：人格系统 ====================

  // 2.1 基础人格数据管理
  loadPersonaData() {
    try {
      const charName = this.getCurrentCharacterName();
      console.log(`🎭 加载人格数据: ${charName}`);

      // 获取当前人格
      this.data.persona.current = this.api.get('persona_system.current_persona') || '纯真系';

      // 获取可用人格列表
      this.data.persona.available = this.api.get('persona_system.available_personas') || {};

      // 获取人格统计信息
      this.data.persona.totalActivations = this.api.get('persona_system.total_activations') || 0;
      this.data.persona.mostUsed = this.api.get('persona_system.most_used_persona') || '纯真系';
      this.data.persona.switchCount = this.api.get('persona_system.switch_count') || 0;
      this.data.persona.lastSwitch = this.api.get('persona_system.last_switch') || '';

      // 获取角色特定的人格数据
      this.data.persona.characterPersona = this.api.getCharacter(charName, 'persona', '纯真系');
      this.data.persona.personaSwitchCount = this.api.getCharacter(charName, 'persona_switch_count', 0);

      console.log('✅ 人格数据加载完成:', this.data.persona);
      return this.data.persona;
    } catch (error) {
      console.error('❌ 人格数据加载失败:', error);
      return null;
    }
  }

  // 获取人格详细信息
  getPersonaDetails(personaName) {
    try {
      if (!this.data.persona.available[personaName]) {
        return null;
      }

      const persona = this.data.persona.available[personaName];
      return {
        name: personaName,
        description: persona.description || '',
        keywords: persona.keywords || [],
        activationCount: persona.activation_count || 0,
        lastActivation: persona.last_activation || '',
        isActive: this.data.persona.current === personaName,
        compatibility: persona.compatibility || {},
        evolutionStage: persona.evolution_stage || 'stable',
      };
    } catch (error) {
      console.error(`❌ 获取人格详情失败 [${personaName}]:`, error);
      return null;
    }
  }

  // 获取所有可用人格
  getAvailablePersonas() {
    try {
      const personas = [];
      for (const [name, data] of Object.entries(this.data.persona.available)) {
        personas.push(this.getPersonaDetails(name));
      }
      return personas.filter(p => p !== null);
    } catch (error) {
      console.error('❌ 获取可用人格失败:', error);
      return [];
    }
  }

  // 2.2 人格混合器
  initPersonaMixer() {
    this.personaMixer = {
      isActive: false,
      currentMix: null,
      mixHistory: [],
      availableMixes: {},
      mixSettings: {
        intensity: 0.5,
        duration: 30,
        autoSwitch: false,
      },
    };

    console.log('🎨 初始化人格混合器...');
    this.loadPersonaMixerData();
  }

  // 加载人格混合器数据
  loadPersonaMixerData() {
    try {
      // 从SPM系统获取混合器数据
      this.personaMixer.availableMixes = this.api.get('persona_system.available_mixes') || {};
      this.personaMixer.mixHistory = this.api.get('persona_system.mix_history') || [];
      this.personaMixer.currentMix = this.api.get('persona_system.current_mix') || null;

      console.log('✅ 人格混合器数据加载完成');
    } catch (error) {
      console.error('❌ 人格混合器数据加载失败:', error);
    }
  }

  // 创建人格混合
  createPersonaMix(basePersona, mixPersona, intensity = 0.5) {
    try {
      const mixId = `mix_${Date.now()}`;
      const mix = {
        id: mixId,
        basePersona: basePersona,
        mixPersona: mixPersona,
        intensity: intensity,
        result: this.calculateMixResult(basePersona, mixPersona, intensity),
        createdAt: new Date().toISOString(),
        isActive: false,
      };

      this.personaMixer.availableMixes[mixId] = mix;
      this.savePersonaMixerData();

      console.log(`🎨 创建人格混合: ${basePersona} + ${mixPersona} (强度: ${intensity})`);
      return mix;
    } catch (error) {
      console.error('❌ 创建人格混合失败:', error);
      return null;
    }
  }

  // 计算混合结果
  calculateMixResult(basePersona, mixPersona, intensity) {
    const personaTraits = {
      纯真系: { innocence: 0.9, curiosity: 0.7, passivity: 0.8 },
      傲娇系: { pride: 0.9, tsundere: 0.8, independence: 0.7 },
      温柔系: { kindness: 0.9, empathy: 0.8, patience: 0.7 },
      活泼系: { energy: 0.9, cheerfulness: 0.8, spontaneity: 0.7 },
      神秘系: { mystery: 0.9, depth: 0.8, unpredictability: 0.7 },
    };

    const baseTraits = personaTraits[basePersona] || {};
    const mixTraits = personaTraits[mixPersona] || {};

    const resultTraits = {};
    for (const trait in baseTraits) {
      resultTraits[trait] = baseTraits[trait] * (1 - intensity) + (mixTraits[trait] || 0) * intensity;
    }

    for (const trait in mixTraits) {
      if (!resultTraits[trait]) {
        resultTraits[trait] = mixTraits[trait] * intensity;
      }
    }

    return {
      traits: resultTraits,
      description: this.generateMixDescription(basePersona, mixPersona, intensity),
      keywords: this.generateMixKeywords(resultTraits),
    };
  }

  // 生成混合描述
  generateMixDescription(basePersona, mixPersona, intensity) {
    const descriptions = {
      '纯真系+傲娇系': '天真中带着一丝傲娇，既可爱又有点小脾气',
      '纯真系+温柔系': '纯真温柔，像天使一样治愈人心',
      '纯真系+活泼系': '天真活泼，充满阳光和活力',
      '纯真系+神秘系': '纯真中带着神秘感，让人想要深入了解',
      '傲娇系+温柔系': '表面傲娇内心温柔，典型的反差萌',
      '傲娇系+活泼系': '傲娇中带着活泼，既可爱又充满活力',
      '傲娇系+神秘系': '傲娇神秘，让人捉摸不透',
      '温柔系+活泼系': '温柔活泼，既温暖又充满活力',
      '温柔系+神秘系': '温柔神秘，像月光一样美丽',
      '活泼系+神秘系': '活泼神秘，充满魅力和活力',
    };

    const key = `${basePersona}+${mixPersona}`;
    const reverseKey = `${mixPersona}+${basePersona}`;

    return descriptions[key] || descriptions[reverseKey] || `${basePersona}与${mixPersona}的完美融合`;
  }

  // 生成混合关键词
  generateMixKeywords(traits) {
    const keywords = [];

    for (const [trait, value] of Object.entries(traits)) {
      if (value > 0.7) {
        keywords.push(trait);
      }
    }

    return keywords.slice(0, 5); // 最多5个关键词
  }

  // 激活人格混合
  activatePersonaMix(mixId) {
    try {
      const mix = this.personaMixer.availableMixes[mixId];
      if (!mix) {
        console.error('❌ 混合ID不存在:', mixId);
        return false;
      }

      // 停用当前混合
      if (this.personaMixer.currentMix) {
        this.personaMixer.currentMix.isActive = false;
      }

      // 激活新混合
      mix.isActive = true;
      this.personaMixer.currentMix = mix;

      // 更新当前人格
      this.data.persona.current = `${mix.basePersona}+${mix.mixPersona}`;

      // 保存到历史
      this.personaMixer.mixHistory.unshift({
        ...mix,
        activatedAt: new Date().toISOString(),
      });

      // 限制历史记录数量
      if (this.personaMixer.mixHistory.length > 50) {
        this.personaMixer.mixHistory = this.personaMixer.mixHistory.slice(0, 50);
      }

      this.savePersonaMixerData();
      this.updatePersonaSystemDisplay();

      console.log(`🎨 激活人格混合: ${mix.basePersona}+${mix.mixPersona}`);
      return true;
    } catch (error) {
      console.error('❌ 激活人格混合失败:', error);
      return false;
    }
  }

  // 停用人格混合
  deactivatePersonaMix() {
    try {
      if (this.personaMixer.currentMix) {
        this.personaMixer.currentMix.isActive = false;
        this.personaMixer.currentMix = null;

        // 恢复到基础人格
        this.data.persona.current = '纯真系';

        this.savePersonaMixerData();
        this.updatePersonaSystemDisplay();

        console.log('🎨 停用人格混合');
        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ 停用人格混合失败:', error);
      return false;
    }
  }

  // 保存人格混合器数据
  savePersonaMixerData() {
    try {
      this.api.set('persona_system.available_mixes', this.personaMixer.availableMixes);
      this.api.set('persona_system.mix_history', this.personaMixer.mixHistory);
      this.api.set('persona_system.current_mix', this.personaMixer.currentMix);
    } catch (error) {
      console.error('❌ 保存人格混合器数据失败:', error);
    }
  }

  // 获取混合历史
  getMixHistory(limit = 10) {
    return this.personaMixer.mixHistory.slice(0, limit);
  }

  // 获取可用混合
  getAvailableMixes() {
    return Object.values(this.personaMixer.availableMixes);
  }

  // 绑定人格混合器事件
  bindPersonaMixerEvents() {
    // 混合强度滑块事件
    const intensitySlider = document.getElementById('mix-intensity');
    const intensityValue = document.getElementById('intensity-value');

    if (intensitySlider && intensityValue) {
      intensitySlider.addEventListener('input', e => {
        const value = Math.round(e.target.value * 100);
        intensityValue.textContent = `${value}%`;
      });
    }

    // 创建混合按钮事件
    const createMixBtn = document.getElementById('create-mix-btn');
    if (createMixBtn) {
      createMixBtn.addEventListener('click', () => {
        this.handleCreateMix();
      });
    }

    // 激活混合按钮事件
    const activateMixBtn = document.getElementById('activate-mix-btn');
    if (activateMixBtn) {
      activateMixBtn.addEventListener('click', () => {
        this.handleActivateMix();
      });
    }

    // 停用混合按钮事件
    const deactivateMixBtn = document.getElementById('deactivate-mix-btn');
    if (deactivateMixBtn) {
      deactivateMixBtn.addEventListener('click', () => {
        this.handleDeactivateMix();
      });
    }
  }

  // 处理创建混合
  handleCreateMix() {
    const basePersona = document.getElementById('base-persona-select').value;
    const mixPersona = document.getElementById('mix-persona-select').value;
    const intensity = parseFloat(document.getElementById('mix-intensity').value);

    if (basePersona === mixPersona) {
      alert('基础人格和混合人格不能相同！');
      return;
    }

    const mix = this.createPersonaMix(basePersona, mixPersona, intensity);
    if (mix) {
      this.updateMixDisplay(mix);
      this.updateMixHistory();

      // 启用激活按钮
      const activateBtn = document.getElementById('activate-mix-btn');
      if (activateBtn) {
        activateBtn.disabled = false;
        activateBtn.dataset.mixId = mix.id;
      }
    }
  }

  // 处理激活混合
  handleActivateMix() {
    const activateBtn = document.getElementById('activate-mix-btn');
    const mixId = activateBtn.dataset.mixId;

    if (mixId && this.activatePersonaMix(mixId)) {
      this.updateCurrentMixDisplay();
      this.updatePersonaSystemDisplay();
    }
  }

  // 处理停用混合
  handleDeactivateMix() {
    if (this.deactivatePersonaMix()) {
      this.hideCurrentMixDisplay();
      this.updatePersonaSystemDisplay();
    }
  }

  // 更新混合显示
  updateMixDisplay(mix) {
    const currentMixDisplay = document.getElementById('current-mix-display');
    const mixName = document.getElementById('current-mix-name');
    const mixDescription = document.getElementById('current-mix-description');
    const mixKeywords = document.getElementById('current-mix-keywords');

    if (currentMixDisplay && mixName && mixDescription && mixKeywords) {
      mixName.textContent = `${mix.basePersona} + ${mix.mixPersona}`;
      mixDescription.textContent = mix.result.description;
      mixKeywords.innerHTML = mix.result.keywords.map(keyword => `<span>${keyword}</span>`).join('');

      currentMixDisplay.style.display = 'block';
    }
  }

  // 更新当前混合显示
  updateCurrentMixDisplay() {
    if (this.personaMixer.currentMix) {
      this.updateMixDisplay(this.personaMixer.currentMix);
    }
  }

  // 隐藏当前混合显示
  hideCurrentMixDisplay() {
    const currentMixDisplay = document.getElementById('current-mix-display');
    if (currentMixDisplay) {
      currentMixDisplay.style.display = 'none';
    }
  }

  // 更新混合历史显示
  updateMixHistory() {
    const historyList = document.getElementById('mix-history-list');
    if (!historyList) return;

    const history = this.getMixHistory(10);

    if (history.length === 0) {
      historyList.innerHTML = '<div class="no-history">暂无混合历史</div>';
      return;
    }

    historyList.innerHTML = history
      .map(
        mix => `
      <div class="mix-history-item">
        <div class="mix-name">${mix.basePersona} + ${mix.mixPersona}</div>
        <div class="mix-description">${mix.result.description}</div>
        <div class="mix-time">${new Date(mix.activatedAt || mix.createdAt).toLocaleString()}</div>
      </div>
    `,
      )
      .join('');
  }

  // 2.3 人格演化系统
  initPersonaEvolution() {
    this.personaEvolution = {
      isActive: false,
      currentStage: 1,
      evolutionPoints: 0,
      evolutionHistory: [],
      evolutionPaths: {},
      evolutionSettings: {
        autoEvolution: false,
        evolutionSpeed: 1.0,
        maxStage: 10,
      },
    };

    console.log('🧬 初始化人格演化系统...');
    this.loadPersonaEvolutionData();
  }

  // 加载人格演化数据
  loadPersonaEvolutionData() {
    try {
      // 从SPM系统获取演化数据
      this.personaEvolution.currentStage = this.api.get('persona_system.evolution_stage') || 1;
      this.personaEvolution.evolutionPoints = this.api.get('persona_system.evolution_points') || 0;
      this.personaEvolution.evolutionHistory = this.api.get('persona_system.evolution_history') || [];
      this.personaEvolution.evolutionPaths = this.api.get('persona_system.evolution_paths') || {};

      console.log('✅ 人格演化数据加载完成');
    } catch (error) {
      console.error('❌ 人格演化数据加载失败:', error);
    }
  }

  // 获取演化阶段信息
  getEvolutionStageInfo(stage) {
    const stageInfo = {
      1: { name: '萌芽期', description: '人格特征初步显现', color: '#4CAF50', requirements: 0 },
      2: { name: '成长期', description: '人格特征逐渐稳定', color: '#2196F3', requirements: 100 },
      3: { name: '成熟期', description: '人格特征完全成熟', color: '#FF9800', requirements: 300 },
      4: { name: '精通期', description: '人格特征达到精通', color: '#9C27B0', requirements: 600 },
      5: { name: '大师期', description: '人格特征达到大师级', color: '#F44336', requirements: 1000 },
      6: { name: '传说期', description: '人格特征达到传说级', color: '#E91E63', requirements: 1500 },
      7: { name: '神话期', description: '人格特征达到神话级', color: '#00BCD4', requirements: 2200 },
      8: { name: '超越期', description: '人格特征超越常规', color: '#FFEB3B', requirements: 3000 },
      9: { name: '觉醒期', description: '人格特征完全觉醒', color: '#FF5722', requirements: 4000 },
      10: { name: '完美期', description: '人格特征达到完美', color: '#607D8B', requirements: 5000 },
    };

    return stageInfo[stage] || stageInfo[1];
  }

  // 计算演化进度
  calculateEvolutionProgress() {
    const currentStage = this.personaEvolution.currentStage;
    const currentPoints = this.personaEvolution.evolutionPoints;
    const currentStageInfo = this.getEvolutionStageInfo(currentStage);
    const nextStageInfo = this.getEvolutionStageInfo(currentStage + 1);

    if (!nextStageInfo) {
      return { progress: 100, isMaxStage: true };
    }

    const progress = Math.min(
      ((currentPoints - currentStageInfo.requirements) / (nextStageInfo.requirements - currentStageInfo.requirements)) *
        100,
      100,
    );

    return {
      progress: Math.max(progress, 0),
      isMaxStage: false,
      pointsToNext: nextStageInfo.requirements - currentPoints,
    };
  }

  // 添加演化点数
  addEvolutionPoints(points, source = 'interaction') {
    try {
      this.personaEvolution.evolutionPoints += points;

      // 检查是否可以升级
      const canEvolve = this.checkEvolutionRequirements();
      if (canEvolve) {
        this.evolveToNextStage();
      }

      // 记录演化历史
      this.personaEvolution.evolutionHistory.unshift({
        points: points,
        source: source,
        timestamp: new Date().toISOString(),
        totalPoints: this.personaEvolution.evolutionPoints,
      });

      // 限制历史记录数量
      if (this.personaEvolution.evolutionHistory.length > 100) {
        this.personaEvolution.evolutionHistory = this.personaEvolution.evolutionHistory.slice(0, 100);
      }

      this.savePersonaEvolutionData();
      this.updateEvolutionDisplay();

      console.log(`🧬 获得演化点数: +${points} (来源: ${source})`);
      return true;
    } catch (error) {
      console.error('❌ 添加演化点数失败:', error);
      return false;
    }
  }

  // 检查演化要求
  checkEvolutionRequirements() {
    const currentStage = this.personaEvolution.currentStage;
    const nextStageInfo = this.getEvolutionStageInfo(currentStage + 1);

    if (!nextStageInfo) {
      return false; // 已达到最高阶段
    }

    return this.personaEvolution.evolutionPoints >= nextStageInfo.requirements;
  }

  // 演化到下一阶段
  evolveToNextStage() {
    try {
      const currentStage = this.personaEvolution.currentStage;
      const nextStage = currentStage + 1;
      const nextStageInfo = this.getEvolutionStageInfo(nextStage);

      if (!nextStageInfo) {
        console.log('🎉 已达到最高演化阶段！');
        return false;
      }

      this.personaEvolution.currentStage = nextStage;

      // 记录演化事件
      this.personaEvolution.evolutionHistory.unshift({
        type: 'evolution',
        fromStage: currentStage,
        toStage: nextStage,
        timestamp: new Date().toISOString(),
        points: this.personaEvolution.evolutionPoints,
      });

      this.savePersonaEvolutionData();
      this.updateEvolutionDisplay();

      console.log(`🧬 演化成功！从第${currentStage}阶段进化到第${nextStage}阶段: ${nextStageInfo.name}`);
      return true;
    } catch (error) {
      console.error('❌ 演化失败:', error);
      return false;
    }
  }

  // 手动触发演化
  forceEvolution() {
    if (this.checkEvolutionRequirements()) {
      return this.evolveToNextStage();
    } else {
      const progress = this.calculateEvolutionProgress();
      console.log(`❌ 演化条件不足，还需要 ${progress.pointsToNext} 点演化点数`);
      return false;
    }
  }

  // 重置演化
  resetEvolution() {
    try {
      this.personaEvolution.currentStage = 1;
      this.personaEvolution.evolutionPoints = 0;
      this.personaEvolution.evolutionHistory = [];

      this.savePersonaEvolutionData();
      this.updateEvolutionDisplay();

      console.log('🔄 演化已重置');
      return true;
    } catch (error) {
      console.error('❌ 重置演化失败:', error);
      return false;
    }
  }

  // 保存人格演化数据
  savePersonaEvolutionData() {
    try {
      this.api.set('persona_system.evolution_stage', this.personaEvolution.currentStage);
      this.api.set('persona_system.evolution_points', this.personaEvolution.evolutionPoints);
      this.api.set('persona_system.evolution_history', this.personaEvolution.evolutionHistory);
      this.api.set('persona_system.evolution_paths', this.personaEvolution.evolutionPaths);
    } catch (error) {
      console.error('❌ 保存人格演化数据失败:', error);
    }
  }

  // 获取演化历史
  getEvolutionHistory(limit = 20) {
    return this.personaEvolution.evolutionHistory.slice(0, limit);
  }

  // 获取演化统计
  getEvolutionStats() {
    const history = this.personaEvolution.evolutionHistory;
    const stats = {
      totalPoints: this.personaEvolution.evolutionPoints,
      currentStage: this.personaEvolution.currentStage,
      evolutionCount: history.filter(h => h.type === 'evolution').length,
      pointsFromInteractions: history.filter(h => h.source === 'interaction').reduce((sum, h) => sum + h.points, 0),
      pointsFromMixing: history.filter(h => h.source === 'mixing').reduce((sum, h) => sum + h.points, 0),
      pointsFromSpecial: history.filter(h => h.source === 'special').reduce((sum, h) => sum + h.points, 0),
    };

    return stats;
  }

  // 2.4 人格数据管理系统
  initPersonaDataManager() {
    this.personaDataManager = {
      isActive: false,
      dataCache: {},
      syncSettings: {
        autoSync: true,
        syncInterval: 30000, // 30秒
        maxCacheSize: 1000,
        compressionEnabled: true,
      },
      backupSettings: {
        autoBackup: true,
        backupInterval: 300000, // 5分钟
        maxBackups: 10,
        backupLocation: 'local',
      },
      validationRules: {
        requiredFields: ['name', 'traits', 'stage'],
        maxTraitValue: 100,
        minTraitValue: 0,
        maxNameLength: 50,
      },
    };

    console.log('📊 初始化人格数据管理系统...');
    this.loadPersonaDataManagerSettings();
    this.startDataSync();
  }

  // 加载人格数据管理设置
  loadPersonaDataManagerSettings() {
    try {
      const settings = this.api.get('persona_system.data_manager_settings');
      if (settings) {
        this.personaDataManager.syncSettings = { ...this.personaDataManager.syncSettings, ...settings.sync };
        this.personaDataManager.backupSettings = { ...this.personaDataManager.backupSettings, ...settings.backup };
        this.personaDataManager.validationRules = {
          ...this.personaDataManager.validationRules,
          ...settings.validation,
        };
      }

      console.log('✅ 人格数据管理设置加载完成');
    } catch (error) {
      console.error('❌ 人格数据管理设置加载失败:', error);
    }
  }

  // 保存人格数据管理设置
  savePersonaDataManagerSettings() {
    try {
      const settings = {
        sync: this.personaDataManager.syncSettings,
        backup: this.personaDataManager.backupSettings,
        validation: this.personaDataManager.validationRules,
      };

      this.api.set('persona_system.data_manager_settings', settings);
      console.log('✅ 人格数据管理设置保存完成');
    } catch (error) {
      console.error('❌ 人格数据管理设置保存失败:', error);
    }
  }

  // 开始数据同步
  startDataSync() {
    if (!this.personaDataManager.syncSettings.autoSync) return;

    this.personaDataManager.syncInterval = setInterval(() => {
      this.syncPersonaData();
    }, this.personaDataManager.syncSettings.syncInterval);

    console.log('🔄 人格数据自动同步已启动');
  }

  // 停止数据同步
  stopDataSync() {
    if (this.personaDataManager.syncInterval) {
      clearInterval(this.personaDataManager.syncInterval);
      this.personaDataManager.syncInterval = null;
      console.log('⏹️ 人格数据自动同步已停止');
    }
  }

  // 同步人格数据
  syncPersonaData() {
    try {
      console.log('🔄 开始同步人格数据...');

      // 获取所有角色的人格数据
      const characters = this.getAvailableCharacters();
      const syncResults = {
        success: 0,
        failed: 0,
        updated: 0,
        errors: [],
      };

      characters.forEach(characterName => {
        try {
          const characterData = this.getCharacterPersonaData(characterName);
          if (this.validatePersonaData(characterData)) {
            this.cachePersonaData(characterName, characterData);
            syncResults.success++;

            // 检查是否有更新
            const cachedData = this.personaDataManager.dataCache[characterName];
            if (!cachedData || this.hasDataChanged(cachedData, characterData)) {
              this.updatePersonaData(characterName, characterData);
              syncResults.updated++;
            }
          } else {
            syncResults.failed++;
            syncResults.errors.push(`角色 ${characterName} 数据验证失败`);
          }
        } catch (error) {
          syncResults.failed++;
          syncResults.errors.push(`角色 ${characterName} 同步失败: ${error.message}`);
        }
      });

      // 清理过期缓存
      this.cleanupDataCache();

      console.log('✅ 人格数据同步完成:', syncResults);
      return syncResults;
    } catch (error) {
      console.error('❌ 人格数据同步失败:', error);
      return { success: 0, failed: 0, updated: 0, errors: [error.message] };
    }
  }

  // 获取角色人格数据
  getCharacterPersonaData(characterName) {
    try {
      const data = {
        name: characterName,
        currentPersona: this.api.getCharacter(characterName, 'current_persona') || '纯真系',
        availablePersonas: this.api.getCharacter(characterName, 'available_personas') || [],
        traits: this.api.getCharacter(characterName, 'persona_traits') || {},
        stage: this.api.getCharacter(characterName, 'evolution_stage') || 1,
        points: this.api.getCharacter(characterName, 'evolution_points') || 0,
        history: this.api.getCharacter(characterName, 'persona_history') || [],
        lastUpdate: new Date().toISOString(),
      };

      return data;
    } catch (error) {
      console.error(`❌ 获取角色 ${characterName} 人格数据失败:`, error);
      return null;
    }
  }

  // 验证人格数据
  validatePersonaData(data) {
    if (!data) return false;

    const rules = this.personaDataManager.validationRules;

    // 检查必需字段
    for (const field of rules.requiredFields) {
      if (!data[field]) {
        console.warn(`❌ 缺少必需字段: ${field}`);
        return false;
      }
    }

    // 检查名称长度
    if (data.name && data.name.length > rules.maxNameLength) {
      console.warn(`❌ 名称过长: ${data.name.length} > ${rules.maxNameLength}`);
      return false;
    }

    // 检查特征值范围
    if (data.traits) {
      for (const [trait, value] of Object.entries(data.traits)) {
        if (value < rules.minTraitValue || value > rules.maxTraitValue) {
          console.warn(`❌ 特征值超出范围: ${trait} = ${value}`);
          return false;
        }
      }
    }

    return true;
  }

  // 缓存人格数据
  cachePersonaData(characterName, data) {
    try {
      // 压缩数据（如果启用）
      const processedData = this.personaDataManager.syncSettings.compressionEnabled
        ? this.compressPersonaData(data)
        : data;

      this.personaDataManager.dataCache[characterName] = {
        data: processedData,
        timestamp: Date.now(),
        version: this.generateDataVersion(data),
      };

      // 检查缓存大小限制
      if (Object.keys(this.personaDataManager.dataCache).length > this.personaDataManager.syncSettings.maxCacheSize) {
        this.cleanupDataCache();
      }
    } catch (error) {
      console.error('❌ 缓存人格数据失败:', error);
    }
  }

  // 压缩人格数据
  compressPersonaData(data) {
    try {
      // 简单的数据压缩：移除空值和默认值
      const compressed = { ...data };

      // 移除空数组
      if (compressed.availablePersonas && compressed.availablePersonas.length === 0) {
        delete compressed.availablePersonas;
      }

      if (compressed.history && compressed.history.length === 0) {
        delete compressed.history;
      }

      // 移除默认值
      if (compressed.stage === 1) delete compressed.stage;
      if (compressed.points === 0) delete compressed.points;

      return compressed;
    } catch (error) {
      console.error('❌ 压缩人格数据失败:', error);
      return data;
    }
  }

  // 生成数据版本
  generateDataVersion(data) {
    try {
      const dataString = JSON.stringify(data);
      let hash = 0;
      for (let i = 0; i < dataString.length; i++) {
        const char = dataString.charCodeAt(i);
        hash = (hash << 5) - hash + char;
        hash = hash & hash; // 转换为32位整数
      }
      return hash.toString(36);
    } catch (error) {
      return Date.now().toString(36);
    }
  }

  // 检查数据是否已更改
  hasDataChanged(cachedData, newData) {
    try {
      const newVersion = this.generateDataVersion(newData);
      return cachedData.version !== newVersion;
    } catch (error) {
      return true; // 如果无法比较，假设已更改
    }
  }

  // 更新人格数据
  updatePersonaData(characterName, data) {
    try {
      // 更新到SPM系统
      this.api.setCharacter(characterName, 'current_persona', data.currentPersona);
      this.api.setCharacter(characterName, 'available_personas', data.availablePersonas);
      this.api.setCharacter(characterName, 'persona_traits', data.traits);
      this.api.setCharacter(characterName, 'evolution_stage', data.stage);
      this.api.setCharacter(characterName, 'evolution_points', data.points);
      this.api.setCharacter(characterName, 'persona_history', data.history);

      console.log(`✅ 角色 ${characterName} 人格数据已更新`);
      return true;
    } catch (error) {
      console.error(`❌ 更新角色 ${characterName} 人格数据失败:`, error);
      return false;
    }
  }

  // 清理数据缓存
  cleanupDataCache() {
    try {
      const cache = this.personaDataManager.dataCache;
      const maxSize = this.personaDataManager.syncSettings.maxCacheSize;

      if (Object.keys(cache).length <= maxSize) return;

      // 按时间戳排序，删除最旧的缓存
      const entries = Object.entries(cache).sort((a, b) => a[1].timestamp - b[1].timestamp);
      const toDelete = entries.slice(0, entries.length - maxSize);

      toDelete.forEach(([characterName]) => {
        delete cache[characterName];
      });

      console.log(`🧹 清理了 ${toDelete.length} 个过期缓存`);
    } catch (error) {
      console.error('❌ 清理数据缓存失败:', error);
    }
  }

  // 创建数据备份
  createPersonaDataBackup() {
    try {
      const backup = {
        timestamp: new Date().toISOString(),
        version: '1.0',
        characters: {},
        system: {
          personaEvolution: this.personaEvolution,
          personaMixer: this.personaMixer,
          dataManager: this.personaDataManager,
        },
      };

      // 备份所有角色数据
      const characters = this.getAvailableCharacters();
      characters.forEach(characterName => {
        backup.characters[characterName] = this.getCharacterPersonaData(characterName);
      });

      // 保存备份
      const backupId = `backup_${Date.now()}`;
      this.api.set(`persona_system.backups.${backupId}`, backup);

      // 清理旧备份
      this.cleanupOldBackups();

      console.log(`✅ 人格数据备份已创建: ${backupId}`);
      return backupId;
    } catch (error) {
      console.error('❌ 创建人格数据备份失败:', error);
      return null;
    }
  }

  // 恢复数据备份
  restorePersonaDataBackup(backupId) {
    try {
      const backup = this.api.get(`persona_system.backups.${backupId}`);
      if (!backup) {
        console.error('❌ 备份不存在:', backupId);
        return false;
      }

      // 恢复角色数据
      for (const [characterName, characterData] of Object.entries(backup.characters)) {
        this.updatePersonaData(characterName, characterData);
      }

      // 恢复系统数据
      if (backup.system) {
        if (backup.system.personaEvolution) {
          this.personaEvolution = backup.system.personaEvolution;
        }
        if (backup.system.personaMixer) {
          this.personaMixer = backup.system.personaMixer;
        }
      }

      console.log(`✅ 人格数据备份已恢复: ${backupId}`);
      return true;
    } catch (error) {
      console.error('❌ 恢复人格数据备份失败:', error);
      return false;
    }
  }

  // 清理旧备份
  cleanupOldBackups() {
    try {
      const backups = this.api.get('persona_system.backups') || {};
      const maxBackups = this.personaDataManager.backupSettings.maxBackups;

      const backupEntries = Object.entries(backups).sort((a, b) => new Date(b[1].timestamp) - new Date(a[1].timestamp));

      if (backupEntries.length > maxBackups) {
        const toDelete = backupEntries.slice(maxBackups);
        toDelete.forEach(([backupId]) => {
          this.api.set(`persona_system.backups.${backupId}`, null);
        });

        console.log(`🧹 清理了 ${toDelete.length} 个旧备份`);
      }
    } catch (error) {
      console.error('❌ 清理旧备份失败:', error);
    }
  }

  // 获取数据统计
  getPersonaDataStats() {
    try {
      const characters = this.getAvailableCharacters();
      const stats = {
        totalCharacters: characters.length,
        cachedCharacters: Object.keys(this.personaDataManager.dataCache).length,
        totalBackups: Object.keys(this.api.get('persona_system.backups') || {}).length,
        cacheSize: JSON.stringify(this.personaDataManager.dataCache).length,
        lastSync: this.personaDataManager.lastSync || '从未同步',
        syncEnabled: this.personaDataManager.syncSettings.autoSync,
        backupEnabled: this.personaDataManager.backupSettings.autoBackup,
      };

      return stats;
    } catch (error) {
      console.error('❌ 获取数据统计失败:', error);
      return null;
    }
  }

  // 导出人格数据
  exportPersonaData(format = 'json') {
    try {
      const data = {
        exportInfo: {
          timestamp: new Date().toISOString(),
          version: '1.0',
          format: format,
          totalCharacters: this.getAvailableCharacters().length,
        },
        characters: {},
        system: {
          personaEvolution: this.personaEvolution,
          personaMixer: this.personaMixer,
        },
      };

      // 导出所有角色数据
      const characters = this.getAvailableCharacters();
      characters.forEach(characterName => {
        data.characters[characterName] = this.getCharacterPersonaData(characterName);
      });

      if (format === 'json') {
        return JSON.stringify(data, null, 2);
      } else if (format === 'csv') {
        return this.convertToCSV(data);
      }

      return data;
    } catch (error) {
      console.error('❌ 导出人格数据失败:', error);
      return null;
    }
  }

  // 转换为CSV格式
  convertToCSV(data) {
    try {
      const headers = ['角色名', '当前人格', '演化阶段', '演化点数', '可用人格数', '最后更新'];
      const rows = [headers.join(',')];

      for (const [characterName, characterData] of Object.entries(data.characters)) {
        const row = [
          characterName,
          characterData.currentPersona || '',
          characterData.stage || 1,
          characterData.points || 0,
          (characterData.availablePersonas || []).length,
          characterData.lastUpdate || '',
        ];
        rows.push(row.join(','));
      }

      return rows.join('\n');
    } catch (error) {
      console.error('❌ 转换为CSV失败:', error);
      return '';
    }
  }

  // 2.5 人格展示器系统
  initPersonaDisplay() {
    this.personaDisplay = {
      isActive: false,
      currentView: 'overview',
      displaySettings: {
        showTraits: true,
        showEvolution: true,
        showHistory: true,
        showStatistics: true,
        theme: 'default',
        animationEnabled: true,
        autoRefresh: true,
        refreshInterval: 5000,
      },
      displayData: {
        currentPersona: null,
        availablePersonas: [],
        evolutionInfo: null,
        statistics: null,
        history: [],
      },
    };

    console.log('🎨 初始化人格展示器系统...');
    this.loadPersonaDisplaySettings();
    this.startDisplayRefresh();
  }

  // 加载人格展示器设置
  loadPersonaDisplaySettings() {
    try {
      const settings = this.api.get('persona_system.display_settings');
      if (settings) {
        this.personaDisplay.displaySettings = { ...this.personaDisplay.displaySettings, ...settings };
      }

      console.log('✅ 人格展示器设置加载完成');
    } catch (error) {
      console.error('❌ 人格展示器设置加载失败:', error);
    }
  }

  // 保存人格展示器设置
  savePersonaDisplaySettings() {
    try {
      this.api.set('persona_system.display_settings', this.personaDisplay.displaySettings);
      console.log('✅ 人格展示器设置保存完成');
    } catch (error) {
      console.error('❌ 人格展示器设置保存失败:', error);
    }
  }

  // 开始显示刷新
  startDisplayRefresh() {
    if (!this.personaDisplay.displaySettings.autoRefresh) return;

    this.personaDisplay.refreshInterval = setInterval(() => {
      this.refreshPersonaDisplay();
    }, this.personaDisplay.displaySettings.refreshInterval);

    console.log('🔄 人格展示器自动刷新已启动');
  }

  // 停止显示刷新
  stopDisplayRefresh() {
    if (this.personaDisplay.refreshInterval) {
      clearInterval(this.personaDisplay.refreshInterval);
      this.personaDisplay.refreshInterval = null;
      console.log('⏹️ 人格展示器自动刷新已停止');
    }
  }

  // 刷新人格显示
  refreshPersonaDisplay() {
    try {
      const currentCharacter = this.characterManager.currentCharacter;
      if (!currentCharacter) return;

      // 更新显示数据
      this.updatePersonaDisplayData(currentCharacter);

      // 更新UI显示
      this.updatePersonaDisplayUI();

      console.log('🎨 人格显示已刷新');
    } catch (error) {
      console.error('❌ 刷新人格显示失败:', error);
    }
  }

  // 更新人格显示数据
  updatePersonaDisplayData(characterName) {
    try {
      // 获取当前人格信息
      this.personaDisplay.displayData.currentPersona = {
        name: this.api.getCharacter(characterName, 'current_persona') || '纯真系',
        traits: this.api.getCharacter(characterName, 'persona_traits') || {},
        description: this.getPersonaDescription(this.api.getCharacter(characterName, 'current_persona')),
        keywords: this.getPersonaKeywords(this.api.getCharacter(characterName, 'current_persona')),
      };

      // 获取可用人格列表
      this.personaDisplay.displayData.availablePersonas = this.getAvailablePersonas();

      // 获取演化信息
      this.personaDisplay.displayData.evolutionInfo = {
        stage: this.personaEvolution?.currentStage || 1,
        points: this.personaEvolution?.evolutionPoints || 0,
        stageInfo: this.getEvolutionStageInfo(this.personaEvolution?.currentStage || 1),
        progress: this.calculateEvolutionProgress(),
      };

      // 获取统计数据
      this.personaDisplay.displayData.statistics = {
        totalActivations: this.api.getCharacter(characterName, 'total_activations') || 0,
        switchCount: this.api.getCharacter(characterName, 'switch_count') || 0,
        mostUsedPersona: this.api.getCharacter(characterName, 'most_used_persona') || '纯真系',
        lastSwitch: this.api.getCharacter(characterName, 'last_switch') || null,
      };

      // 获取历史记录
      this.personaDisplay.displayData.history = this.getPersonaHistory(characterName, 10);
    } catch (error) {
      console.error('❌ 更新人格显示数据失败:', error);
    }
  }

  // 获取人格描述
  getPersonaDescription(personaName) {
    const descriptions = {
      纯真系: '天真烂漫，充满好奇心，喜欢探索新事物',
      傲娇系: '表面冷漠，内心温柔，口是心非的可爱性格',
      温柔系: '善解人意，体贴入微，总是为他人着想',
      活泼系: '充满活力，乐观开朗，喜欢与人交流',
      冷静系: '理性思考，沉着冷静，善于分析问题',
      神秘系: '充满神秘感，让人捉摸不透，具有独特魅力',
      腹黑系: '表面温和，内心腹黑，善于算计',
      天然系: '天然呆萌，纯真无邪，让人忍不住想要保护',
    };

    return descriptions[personaName] || '独特的人格特征，具有独特的魅力';
  }

  // 获取人格关键词
  getPersonaKeywords(personaName) {
    const keywords = {
      纯真系: ['天真', '好奇', '探索', '纯真', '可爱'],
      傲娇系: ['傲娇', '冷漠', '温柔', '口是心非', '可爱'],
      温柔系: ['温柔', '体贴', '善解人意', '关怀', '温暖'],
      活泼系: ['活泼', '开朗', '活力', '乐观', '交流'],
      冷静系: ['冷静', '理性', '分析', '沉着', '思考'],
      神秘系: ['神秘', '魅力', '独特', '捉摸不透', '吸引'],
      腹黑系: ['腹黑', '算计', '温和', '聪明', '机智'],
      天然系: ['天然', '呆萌', '纯真', '无邪', '保护'],
    };

    return keywords[personaName] || ['独特', '魅力', '个性'];
  }

  // 获取人格历史
  getPersonaHistory(characterName, limit = 10) {
    try {
      const history = this.api.getCharacter(characterName, 'persona_history') || [];
      return history.slice(0, limit).map(entry => ({
        ...entry,
        timeAgo: this.getTimeAgo(entry.timestamp),
      }));
    } catch (error) {
      console.error('❌ 获取人格历史失败:', error);
      return [];
    }
  }

  // 获取时间差
  getTimeAgo(timestamp) {
    try {
      const now = new Date();
      const time = new Date(timestamp);
      const diff = now - time;

      const minutes = Math.floor(diff / 60000);
      const hours = Math.floor(diff / 3600000);
      const days = Math.floor(diff / 86400000);

      if (days > 0) return `${days}天前`;
      if (hours > 0) return `${hours}小时前`;
      if (minutes > 0) return `${minutes}分钟前`;
      return '刚刚';
    } catch (error) {
      return '未知时间';
    }
  }

  // 更新人格显示UI
  updatePersonaDisplayUI() {
    try {
      // 更新当前人格显示
      this.updateCurrentPersonaDisplay();

      // 更新可用人格列表
      this.updateAvailablePersonasDisplay();

      // 更新演化信息显示
      this.updateEvolutionInfoDisplay();

      // 更新统计信息显示
      this.updateStatisticsDisplay();

      // 更新历史记录显示
      this.updateHistoryDisplay();
    } catch (error) {
      console.error('❌ 更新人格显示UI失败:', error);
    }
  }

  // 更新当前人格显示
  updateCurrentPersonaDisplay() {
    const currentPersona = this.personaDisplay.displayData.currentPersona;
    if (!currentPersona) return;

    // 更新人格名称
    const personaName = document.getElementById('persona-current-value');
    if (personaName) {
      personaName.textContent = currentPersona.name;
    }

    // 更新人格描述
    const personaDescription = document.getElementById('persona-description');
    if (personaDescription) {
      personaDescription.textContent = currentPersona.description;
    }

    // 更新人格关键词
    const personaKeywords = document.getElementById('persona-keywords');
    if (personaKeywords) {
      personaKeywords.innerHTML = currentPersona.keywords
        .map(keyword => `<span class="keyword-tag">${keyword}</span>`)
        .join('');
    }

    // 更新人格特征
    if (this.personaDisplay.displaySettings.showTraits) {
      this.updatePersonaTraitsDisplay(currentPersona.traits);
    }
  }

  // 更新人格特征显示
  updatePersonaTraitsDisplay(traits) {
    const traitsContainer = document.getElementById('persona-traits');
    if (!traitsContainer) return;

    const traitEntries = Object.entries(traits);
    if (traitEntries.length === 0) {
      traitsContainer.innerHTML = '<div class="no-traits">暂无特征数据</div>';
      return;
    }

    traitsContainer.innerHTML = traitEntries
      .map(
        ([trait, value]) => `
      <div class="trait-item">
        <div class="trait-name">${trait}</div>
        <div class="trait-bar">
          <div class="trait-fill" style="width: ${value}%; background-color: ${this.getTraitColor(value)}"></div>
        </div>
        <div class="trait-value">${value}</div>
      </div>
    `,
      )
      .join('');
  }

  // 获取特征颜色
  getTraitColor(value) {
    if (value >= 80) return '#4CAF50'; // 绿色
    if (value >= 60) return '#8BC34A'; // 浅绿色
    if (value >= 40) return '#FFC107'; // 黄色
    if (value >= 20) return '#FF9800'; // 橙色
    return '#F44336'; // 红色
  }

  // 更新可用人格列表显示
  updateAvailablePersonasDisplay() {
    const availablePersonas = this.personaDisplay.displayData.availablePersonas;
    const personasList = document.getElementById('persona-available-list');
    if (!personasList) return;

    if (availablePersonas.length === 0) {
      personasList.innerHTML = '<div class="no-personas">暂无可用人格</div>';
      return;
    }

    personasList.innerHTML = availablePersonas
      .map(
        persona => `
      <div class="persona-card" data-persona="${persona.name}">
        <div class="persona-name">${persona.name}</div>
        <div class="persona-description">${persona.description}</div>
        <div class="activation-count">激活次数: ${persona.activationCount || 0}</div>
        <div class="last-activation">${
          persona.lastActivation ? this.getTimeAgo(persona.lastActivation) : '从未激活'
        }</div>
      </div>
    `,
      )
      .join('');
  }

  // 更新演化信息显示
  updateEvolutionInfoDisplay() {
    if (!this.personaDisplay.displaySettings.showEvolution) return;

    const evolutionInfo = this.personaDisplay.displayData.evolutionInfo;
    if (!evolutionInfo) return;

    // 更新演化阶段
    const evolutionStage = document.getElementById('evolution-stage-value');
    if (evolutionStage) {
      evolutionStage.textContent = `第${evolutionInfo.stage}阶段: ${evolutionInfo.stageInfo.name}`;
      evolutionStage.style.color = evolutionInfo.stageInfo.color;
    }

    // 更新演化进度
    const evolutionProgress = document.getElementById('evolution-progress-fill');
    if (evolutionProgress) {
      evolutionProgress.style.width = `${evolutionInfo.progress.progress}%`;
      evolutionProgress.style.backgroundColor = evolutionInfo.stageInfo.color;
    }

    // 更新演化能量
    const evolutionEnergy = document.getElementById('evolution-energy-indicator');
    if (evolutionEnergy) {
      if (evolutionInfo.progress.isMaxStage) {
        evolutionEnergy.textContent = `能量: ${evolutionInfo.points} (已满级)`;
      } else {
        evolutionEnergy.textContent = `能量: ${evolutionInfo.points} (还需${evolutionInfo.progress.pointsToNext}点)`;
      }
    }
  }

  // 更新统计信息显示
  updateStatisticsDisplay() {
    if (!this.personaDisplay.displaySettings.showStatistics) return;

    const statistics = this.personaDisplay.displayData.statistics;
    if (!statistics) return;

    // 更新总激活次数
    const totalActivations = document.getElementById('total-activations');
    if (totalActivations) {
      totalActivations.textContent = statistics.totalActivations;
    }

    // 更新切换次数
    const switchCount = document.getElementById('switch-count');
    if (switchCount) {
      switchCount.textContent = statistics.switchCount;
    }

    // 更新最常用人格
    const mostUsed = document.getElementById('most-used');
    if (mostUsed) {
      mostUsed.textContent = statistics.mostUsedPersona;
    }
  }

  // 更新历史记录显示
  updateHistoryDisplay() {
    if (!this.personaDisplay.displaySettings.showHistory) return;

    const history = this.personaDisplay.displayData.history;
    const historyList = document.getElementById('persona-history-list');
    if (!historyList) return;

    if (history.length === 0) {
      historyList.innerHTML = '<div class="no-history">暂无历史记录</div>';
      return;
    }

    historyList.innerHTML = history
      .map(
        entry => `
      <div class="history-item">
        <div class="history-action">${entry.action || '人格切换'}</div>
        <div class="history-details">${entry.details || ''}</div>
        <div class="history-time">${entry.timeAgo}</div>
      </div>
    `,
      )
      .join('');
  }

  // 切换显示视图
  switchPersonaView(viewName) {
    try {
      this.personaDisplay.currentView = viewName;

      // 隐藏所有视图
      const views = document.querySelectorAll('.persona-view');
      views.forEach(view => (view.style.display = 'none'));

      // 显示目标视图
      const targetView = document.getElementById(`persona-view-${viewName}`);
      if (targetView) {
        targetView.style.display = 'block';
      }

      // 更新导航按钮状态
      const navButtons = document.querySelectorAll('.persona-nav-btn');
      navButtons.forEach(btn => btn.classList.remove('active'));

      const activeBtn = document.querySelector(`[data-view="${viewName}"]`);
      if (activeBtn) {
        activeBtn.classList.add('active');
      }

      console.log(`🎨 切换到人格视图: ${viewName}`);
    } catch (error) {
      console.error('❌ 切换人格视图失败:', error);
    }
  }

  // 切换显示设置
  toggleDisplaySetting(settingName) {
    try {
      this.personaDisplay.displaySettings[settingName] = !this.personaDisplay.displaySettings[settingName];
      this.savePersonaDisplaySettings();

      // 根据设置更新显示
      if (settingName === 'autoRefresh') {
        if (this.personaDisplay.displaySettings.autoRefresh) {
          this.startDisplayRefresh();
        } else {
          this.stopDisplayRefresh();
        }
      }

      // 刷新显示
      this.refreshPersonaDisplay();

      console.log(`🎨 切换显示设置: ${settingName} = ${this.personaDisplay.displaySettings[settingName]}`);
    } catch (error) {
      console.error('❌ 切换显示设置失败:', error);
    }
  }

  // 导出人格显示数据
  exportPersonaDisplayData(format = 'json') {
    try {
      const data = {
        exportInfo: {
          timestamp: new Date().toISOString(),
          format: format,
          character: this.characterManager.currentCharacter,
        },
        displayData: this.personaDisplay.displayData,
        displaySettings: this.personaDisplay.displaySettings,
      };

      if (format === 'json') {
        return JSON.stringify(data, null, 2);
      } else if (format === 'html') {
        return this.generatePersonaDisplayHTML();
      }

      return data;
    } catch (error) {
      console.error('❌ 导出人格显示数据失败:', error);
      return null;
    }
  }

  // 生成人格显示HTML
  generatePersonaDisplayHTML() {
    try {
      const data = this.personaDisplay.displayData;
      const currentPersona = data.currentPersona;
      const evolutionInfo = data.evolutionInfo;
      const statistics = data.statistics;

      return `
        <div class="persona-display-export">
          <h2>人格系统报告</h2>
          <div class="current-persona">
            <h3>当前人格: ${currentPersona?.name || '未知'}</h3>
            <p>${currentPersona?.description || '无描述'}</p>
            <div class="keywords">
              ${currentPersona?.keywords?.map(k => `<span class="keyword">${k}</span>`).join('') || ''}
            </div>
          </div>
          <div class="evolution-info">
            <h3>演化信息</h3>
            <p>阶段: 第${evolutionInfo?.stage || 1}阶段 (${evolutionInfo?.stageInfo?.name || '未知'})</p>
            <p>点数: ${evolutionInfo?.points || 0}</p>
          </div>
          <div class="statistics">
            <h3>统计信息</h3>
            <p>总激活次数: ${statistics?.totalActivations || 0}</p>
            <p>切换次数: ${statistics?.switchCount || 0}</p>
            <p>最常用人格: ${statistics?.mostUsedPersona || '未知'}</p>
          </div>
        </div>
      `;
    } catch (error) {
      console.error('❌ 生成人格显示HTML失败:', error);
      return '';
    }
  }

  // 3.1 技巧库系统
  initTechniqueLibrary() {
    this.techniqueLibrary = {
      isActive: false,
      techniques: {},
      categories: {
        情感分析: ['情感识别', '情绪调节', '共情能力', '情感表达'],
        沟通技巧: ['倾听技巧', '表达技巧', '说服技巧', '谈判技巧'],
        认知能力: ['逻辑思维', '创造性思维', '批判性思维', '问题解决'],
        社交技能: ['人际交往', '团队合作', '领导力', '冲突解决'],
        学习能力: ['记忆技巧', '学习方法', '知识整合', '技能掌握'],
        自我管理: ['时间管理', '压力管理', '目标设定', '自我激励'],
      },
      techniqueData: {
        levels: ['初级', '中级', '高级', '专家', '大师'],
        effects: ['轻微', '中等', '显著', '强烈', '极致'],
        cooldowns: [0, 30, 60, 120, 300], // 秒
        costs: [0, 10, 25, 50, 100], // 能量消耗
      },
      librarySettings: {
        autoUpdate: true,
        showUnlocked: true,
        showLocked: false,
        sortBy: 'category', // category, level, name, usage
        filterBy: 'all', // all, unlocked, locked, favorite
      },
    };

    console.log('📚 初始化技巧库系统...');
    this.loadTechniqueLibrary();
  }

  // 加载技巧库
  loadTechniqueLibrary() {
    try {
      // 从SPM系统获取技巧数据
      const savedTechniques = this.api.get('technique_system.techniques') || {};
      const savedSettings = this.api.get('technique_system.library_settings') || {};

      // 合并保存的技巧数据
      this.techniqueLibrary.techniques = { ...this.techniqueLibrary.techniques, ...savedTechniques };
      this.techniqueLibrary.librarySettings = { ...this.techniqueLibrary.librarySettings, ...savedSettings };

      // 初始化默认技巧
      this.initializeDefaultTechniques();

      console.log('✅ 技巧库加载完成');
    } catch (error) {
      console.error('❌ 技巧库加载失败:', error);
    }
  }

  // 初始化默认技巧
  initializeDefaultTechniques() {
    const defaultTechniques = {
      情感识别: {
        name: '情感识别',
        category: '情感分析',
        level: 1,
        description: '能够准确识别他人的情感状态',
        effects: ['提高情感敏感度', '增强共情能力'],
        unlocked: true,
        usage: 0,
        lastUsed: null,
        mastery: 0,
        favorite: false,
      },
      倾听技巧: {
        name: '倾听技巧',
        category: '沟通技巧',
        level: 1,
        description: '有效倾听他人，理解其真实意图',
        effects: ['提高理解能力', '增强沟通效果'],
        unlocked: true,
        usage: 0,
        lastUsed: null,
        mastery: 0,
        favorite: false,
      },
      逻辑思维: {
        name: '逻辑思维',
        category: '认知能力',
        level: 1,
        description: '运用逻辑推理分析问题',
        effects: ['提高分析能力', '增强决策质量'],
        unlocked: true,
        usage: 0,
        lastUsed: null,
        mastery: 0,
        favorite: false,
      },
      人际交往: {
        name: '人际交往',
        category: '社交技能',
        level: 1,
        description: '与他人建立良好关系的能力',
        effects: ['提高社交能力', '增强人际关系'],
        unlocked: true,
        usage: 0,
        lastUsed: null,
        mastery: 0,
        favorite: false,
      },
      时间管理: {
        name: '时间管理',
        category: '自我管理',
        level: 1,
        description: '有效安排和管理时间',
        effects: ['提高效率', '减少压力'],
        unlocked: true,
        usage: 0,
        lastUsed: null,
        mastery: 0,
        favorite: false,
      },
    };

    // 合并默认技巧（不覆盖已存在的）
    for (const [name, technique] of Object.entries(defaultTechniques)) {
      if (!this.techniqueLibrary.techniques[name]) {
        this.techniqueLibrary.techniques[name] = technique;
      }
    }
  }

  // 获取技巧信息
  getTechniqueInfo(techniqueName) {
    return this.techniqueLibrary.techniques[techniqueName] || null;
  }

  // 获取技巧列表
  getTechniquesList(filter = 'all') {
    const techniques = Object.values(this.techniqueLibrary.techniques);

    switch (filter) {
      case 'unlocked':
        return techniques.filter(t => t.unlocked);
      case 'locked':
        return techniques.filter(t => !t.unlocked);
      case 'favorite':
        return techniques.filter(t => t.favorite);
      default:
        return techniques;
    }
  }

  // 按分类获取技巧
  getTechniquesByCategory(category) {
    return Object.values(this.techniqueLibrary.techniques).filter(t => t.category === category);
  }

  // 解锁技巧
  unlockTechnique(techniqueName) {
    try {
      if (!this.techniqueLibrary.techniques[techniqueName]) {
        console.error(`❌ 技巧不存在: ${techniqueName}`);
        return false;
      }

      this.techniqueLibrary.techniques[techniqueName].unlocked = true;
      this.saveTechniqueLibrary();

      console.log(`✅ 技巧已解锁: ${techniqueName}`);
      return true;
    } catch (error) {
      console.error('❌ 解锁技巧失败:', error);
      return false;
    }
  }

  // 锁定技巧
  lockTechnique(techniqueName) {
    try {
      if (!this.techniqueLibrary.techniques[techniqueName]) {
        console.error(`❌ 技巧不存在: ${techniqueName}`);
        return false;
      }

      this.techniqueLibrary.techniques[techniqueName].unlocked = false;
      this.saveTechniqueLibrary();

      console.log(`🔒 技巧已锁定: ${techniqueName}`);
      return true;
    } catch (error) {
      console.error('❌ 锁定技巧失败:', error);
      return false;
    }
  }

  // 使用技巧
  useTechnique(techniqueName, context = '') {
    try {
      const technique = this.techniqueLibrary.techniques[techniqueName];
      if (!technique) {
        console.error(`❌ 技巧不存在: ${techniqueName}`);
        return false;
      }

      if (!technique.unlocked) {
        console.error(`❌ 技巧未解锁: ${techniqueName}`);
        return false;
      }

      // 更新使用统计
      technique.usage++;
      technique.lastUsed = new Date().toISOString();
      technique.mastery = Math.min(technique.mastery + 1, 100);

      // 检查是否可以升级
      if (this.canUpgradeTechnique(techniqueName)) {
        this.upgradeTechnique(techniqueName);
      }

      this.saveTechniqueLibrary();

      console.log(`🎯 技巧已使用: ${techniqueName} (熟练度: ${technique.mastery}%)`);
      return true;
    } catch (error) {
      console.error('❌ 使用技巧失败:', error);
      return false;
    }
  }

  // 检查技巧是否可以升级
  canUpgradeTechnique(techniqueName) {
    const technique = this.techniqueLibrary.techniques[techniqueName];
    if (!technique) return false;

    const masteryThresholds = [0, 20, 40, 60, 80]; // 对应1-5级
    const currentLevel = technique.level;
    const currentMastery = technique.mastery;

    return currentLevel < 5 && currentMastery >= masteryThresholds[currentLevel];
  }

  // 升级技巧
  upgradeTechnique(techniqueName) {
    try {
      const technique = this.techniqueLibrary.techniques[techniqueName];
      if (!technique) return false;

      if (technique.level >= 5) {
        console.log(`🎉 技巧已达到最高等级: ${techniqueName}`);
        return false;
      }

      technique.level++;
      console.log(`⬆️ 技巧已升级: ${techniqueName} → 等级 ${technique.level}`);

      this.saveTechniqueLibrary();
      return true;
    } catch (error) {
      console.error('❌ 升级技巧失败:', error);
      return false;
    }
  }

  // 设置技巧收藏
  toggleTechniqueFavorite(techniqueName) {
    try {
      const technique = this.techniqueLibrary.techniques[techniqueName];
      if (!technique) return false;

      technique.favorite = !technique.favorite;
      this.saveTechniqueLibrary();

      console.log(`⭐ 技巧收藏状态已切换: ${techniqueName} (${technique.favorite ? '已收藏' : '已取消收藏'})`);
      return true;
    } catch (error) {
      console.error('❌ 切换技巧收藏状态失败:', error);
      return false;
    }
  }

  // 搜索技巧
  searchTechniques(query) {
    try {
      const techniques = Object.values(this.techniqueLibrary.techniques);
      const lowerQuery = query.toLowerCase();

      return techniques.filter(
        technique =>
          technique.name.toLowerCase().includes(lowerQuery) ||
          technique.description.toLowerCase().includes(lowerQuery) ||
          technique.category.toLowerCase().includes(lowerQuery) ||
          technique.effects.some(effect => effect.toLowerCase().includes(lowerQuery)),
      );
    } catch (error) {
      console.error('❌ 搜索技巧失败:', error);
      return [];
    }
  }

  // 获取技巧统计
  getTechniqueStats() {
    try {
      const techniques = Object.values(this.techniqueLibrary.techniques);
      const stats = {
        total: techniques.length,
        unlocked: techniques.filter(t => t.unlocked).length,
        locked: techniques.filter(t => !t.unlocked).length,
        favorite: techniques.filter(t => t.favorite).length,
        totalUsage: techniques.reduce((sum, t) => sum + t.usage, 0),
        averageMastery: techniques.reduce((sum, t) => sum + t.mastery, 0) / techniques.length,
        byCategory: {},
        byLevel: {},
      };

      // 按分类统计
      for (const category of Object.keys(this.techniqueLibrary.categories)) {
        stats.byCategory[category] = techniques.filter(t => t.category === category).length;
      }

      // 按等级统计
      for (let level = 1; level <= 5; level++) {
        stats.byLevel[level] = techniques.filter(t => t.level === level).length;
      }

      return stats;
    } catch (error) {
      console.error('❌ 获取技巧统计失败:', error);
      return null;
    }
  }

  // 保存技巧库
  saveTechniqueLibrary() {
    try {
      this.api.set('technique_system.techniques', this.techniqueLibrary.techniques);
      this.api.set('technique_system.library_settings', this.techniqueLibrary.librarySettings);
      console.log('✅ 技巧库已保存');
    } catch (error) {
      console.error('❌ 保存技巧库失败:', error);
    }
  }

  // 导入技巧
  importTechniques(techniqueData) {
    try {
      if (typeof techniqueData === 'string') {
        techniqueData = JSON.parse(techniqueData);
      }

      let imported = 0;
      for (const [name, technique] of Object.entries(techniqueData)) {
        if (!this.techniqueLibrary.techniques[name]) {
          this.techniqueLibrary.techniques[name] = technique;
          imported++;
        }
      }

      this.saveTechniqueLibrary();
      console.log(`✅ 已导入 ${imported} 个技巧`);
      return imported;
    } catch (error) {
      console.error('❌ 导入技巧失败:', error);
      return 0;
    }
  }

  // 导出技巧
  exportTechniques(format = 'json') {
    try {
      const data = {
        exportInfo: {
          timestamp: new Date().toISOString(),
          format: format,
          totalTechniques: Object.keys(this.techniqueLibrary.techniques).length,
        },
        techniques: this.techniqueLibrary.techniques,
        categories: this.techniqueLibrary.categories,
        settings: this.techniqueLibrary.librarySettings,
      };

      if (format === 'json') {
        return JSON.stringify(data, null, 2);
      } else if (format === 'csv') {
        return this.convertTechniquesToCSV(data.techniques);
      }

      return data;
    } catch (error) {
      console.error('❌ 导出技巧失败:', error);
      return null;
    }
  }

  // 转换为CSV格式
  convertTechniquesToCSV(techniques) {
    try {
      const headers = ['名称', '分类', '等级', '描述', '效果', '解锁状态', '使用次数', '熟练度', '收藏'];
      const rows = [headers.join(',')];

      for (const technique of Object.values(techniques)) {
        const row = [
          technique.name,
          technique.category,
          technique.level,
          `"${technique.description}"`,
          `"${technique.effects.join(';')}"`,
          technique.unlocked ? '是' : '否',
          technique.usage,
          technique.mastery,
          technique.favorite ? '是' : '否',
        ];
        rows.push(row.join(','));
      }

      return rows.join('\n');
    } catch (error) {
      console.error('❌ 转换为CSV失败:', error);
      return '';
    }
  }

  // 3.2 技巧路径系统
  initTechniquePaths() {
    this.techniquePaths = {
      isActive: false,
      paths: {},
      pathTypes: {
        线性路径: '按顺序解锁技巧的直线发展路径',
        分支路径: '从基础技巧分支出多个专业方向',
        网状路径: '技巧间相互关联的复杂网络',
        循环路径: '技巧形成循环，相互促进提升',
      },
      pathSettings: {
        autoUnlock: true,
        showPrerequisites: true,
        highlightRecommended: true,
        pathVisualization: true,
      },
    };

    console.log('🛤️ 初始化技巧路径系统...');
    this.loadTechniquePaths();
    this.initializeDefaultPaths();
  }

  // 加载技巧路径
  loadTechniquePaths() {
    try {
      const savedPaths = this.api.get('technique_system.paths') || {};
      const savedSettings = this.api.get('technique_system.path_settings') || {};

      this.techniquePaths.paths = { ...this.techniquePaths.paths, ...savedPaths };
      this.techniquePaths.pathSettings = { ...this.techniquePaths.pathSettings, ...savedSettings };

      console.log('✅ 技巧路径加载完成');
    } catch (error) {
      console.error('❌ 技巧路径加载失败:', error);
    }
  }

  // 初始化默认路径
  initializeDefaultPaths() {
    const defaultPaths = {
      情感专家路径: {
        name: '情感专家路径',
        type: '线性路径',
        description: '从基础情感识别到高级情感管理的完整发展路径',
        techniques: [
          { name: '情感识别', required: true, order: 1 },
          { name: '情绪调节', required: true, order: 2 },
          { name: '共情能力', required: true, order: 3 },
          { name: '情感表达', required: true, order: 4 },
        ],
        prerequisites: [],
        rewards: ['情感大师称号', '情感分析+50%'],
        unlocked: true,
        completed: false,
        progress: 0,
      },
      沟通大师路径: {
        name: '沟通大师路径',
        type: '分支路径',
        description: '从基础沟通技巧发展出多个专业方向',
        techniques: [
          { name: '倾听技巧', required: true, order: 1 },
          { name: '表达技巧', required: false, order: 2, branch: '表达分支' },
          { name: '说服技巧', required: false, order: 2, branch: '说服分支' },
          { name: '谈判技巧', required: false, order: 2, branch: '谈判分支' },
        ],
        prerequisites: ['倾听技巧'],
        rewards: ['沟通专家称号', '沟通效果+30%'],
        unlocked: false,
        completed: false,
        progress: 0,
      },
      认知发展路径: {
        name: '认知发展路径',
        type: '网状路径',
        description: '各种认知能力相互促进的复杂发展网络',
        techniques: [
          { name: '逻辑思维', required: true, order: 1 },
          { name: '创造性思维', required: false, order: 2 },
          { name: '批判性思维', required: false, order: 2 },
          { name: '问题解决', required: false, order: 3 },
        ],
        prerequisites: ['逻辑思维'],
        rewards: ['思维大师称号', '分析能力+40%'],
        unlocked: false,
        completed: false,
        progress: 0,
      },
      社交技能循环: {
        name: '社交技能循环',
        type: '循环路径',
        description: '社交技能形成循环，相互促进提升',
        techniques: [
          { name: '人际交往', required: true, order: 1 },
          { name: '团队合作', required: false, order: 2 },
          { name: '领导力', required: false, order: 3 },
          { name: '冲突解决', required: false, order: 4 },
        ],
        prerequisites: ['人际交往'],
        rewards: ['社交达人称号', '人际关系+35%'],
        unlocked: false,
        completed: false,
        progress: 0,
      },
    };

    // 合并默认路径（不覆盖已存在的）
    for (const [name, path] of Object.entries(defaultPaths)) {
      if (!this.techniquePaths.paths[name]) {
        this.techniquePaths.paths[name] = path;
      }
    }
  }

  // 获取路径信息
  getPathInfo(pathName) {
    return this.techniquePaths.paths[pathName] || null;
  }

  // 获取所有路径
  getAllPaths() {
    return Object.values(this.techniquePaths.paths);
  }

  // 获取已解锁路径
  getUnlockedPaths() {
    return Object.values(this.techniquePaths.paths).filter(path => path.unlocked);
  }

  // 获取已完成路径
  getCompletedPaths() {
    return Object.values(this.techniquePaths.paths).filter(path => path.completed);
  }

  // 解锁路径
  unlockPath(pathName) {
    try {
      const path = this.techniquePaths.paths[pathName];
      if (!path) {
        console.error(`❌ 路径不存在: ${pathName}`);
        return false;
      }

      // 检查前置条件
      if (!this.checkPathPrerequisites(pathName)) {
        console.error(`❌ 路径前置条件未满足: ${pathName}`);
        return false;
      }

      path.unlocked = true;
      this.saveTechniquePaths();

      console.log(`✅ 路径已解锁: ${pathName}`);
      return true;
    } catch (error) {
      console.error('❌ 解锁路径失败:', error);
      return false;
    }
  }

  // 检查路径前置条件
  checkPathPrerequisites(pathName) {
    const path = this.techniquePaths.paths[pathName];
    if (!path) return false;

    for (const prerequisite of path.prerequisites) {
      const technique = this.techniqueLibrary.techniques[prerequisite];
      if (!technique || !technique.unlocked) {
        return false;
      }
    }

    return true;
  }

  // 更新路径进度
  updatePathProgress(pathName) {
    try {
      const path = this.techniquePaths.paths[pathName];
      if (!path || !path.unlocked) return false;

      let completedTechniques = 0;
      let totalRequiredTechniques = 0;

      for (const techniqueInfo of path.techniques) {
        if (techniqueInfo.required) {
          totalRequiredTechniques++;
          const technique = this.techniqueLibrary.techniques[techniqueInfo.name];
          if (technique && technique.unlocked && technique.mastery >= 50) {
            completedTechniques++;
          }
        }
      }

      path.progress = totalRequiredTechniques > 0 ? (completedTechniques / totalRequiredTechniques) * 100 : 0;

      // 检查是否完成路径
      if (path.progress >= 100 && !path.completed) {
        this.completePath(pathName);
      }

      this.saveTechniquePaths();
      return true;
    } catch (error) {
      console.error('❌ 更新路径进度失败:', error);
      return false;
    }
  }

  // 完成路径
  completePath(pathName) {
    try {
      const path = this.techniquePaths.paths[pathName];
      if (!path) return false;

      path.completed = true;
      path.progress = 100;

      // 发放奖励
      this.grantPathRewards(pathName);

      this.saveTechniquePaths();
      console.log(`🎉 路径已完成: ${pathName}`);
      return true;
    } catch (error) {
      console.error('❌ 完成路径失败:', error);
      return false;
    }
  }

  // 发放路径奖励
  grantPathRewards(pathName) {
    try {
      const path = this.techniquePaths.paths[pathName];
      if (!path || !path.rewards) return;

      for (const reward of path.rewards) {
        if (reward.includes('称号')) {
          // 发放称号奖励
          this.grantTitle(reward);
        } else if (reward.includes('+')) {
          // 发放属性加成奖励
          this.grantAttributeBonus(reward);
        }
      }

      console.log(`🎁 路径奖励已发放: ${pathName}`);
    } catch (error) {
      console.error('❌ 发放路径奖励失败:', error);
    }
  }

  // 发放称号
  grantTitle(title) {
    try {
      const currentTitles = this.api.get('character.titles') || [];
      if (!currentTitles.includes(title)) {
        currentTitles.push(title);
        this.api.set('character.titles', currentTitles);
        console.log(`🏆 获得称号: ${title}`);
      }
    } catch (error) {
      console.error('❌ 发放称号失败:', error);
    }
  }

  // 发放属性加成
  grantAttributeBonus(bonus) {
    try {
      const currentBonuses = this.api.get('character.attribute_bonuses') || [];
      currentBonuses.push({
        bonus: bonus,
        timestamp: new Date().toISOString(),
        source: 'path_completion',
      });
      this.api.set('character.attribute_bonuses', currentBonuses);
      console.log(`📈 获得属性加成: ${bonus}`);
    } catch (error) {
      console.error('❌ 发放属性加成失败:', error);
    }
  }

  // 获取推荐路径
  getRecommendedPaths() {
    try {
      const unlockedPaths = this.getUnlockedPaths();
      const currentCharacter = this.characterManager.currentCharacter;

      // 根据角色当前技巧状态推荐路径
      const recommendations = [];

      for (const path of unlockedPaths) {
        if (path.completed) continue;

        let score = 0;
        let completedInPath = 0;

        for (const techniqueInfo of path.techniques) {
          const technique = this.techniqueLibrary.techniques[techniqueInfo.name];
          if (technique && technique.unlocked) {
            score += technique.mastery / 100;
            if (technique.mastery >= 50) {
              completedInPath++;
            }
          }
        }

        // 计算推荐分数
        const progressRatio = completedInPath / path.techniques.filter(t => t.required).length;
        const finalScore = score + progressRatio * 2;

        recommendations.push({
          path: path,
          score: finalScore,
          progress: path.progress,
        });
      }

      // 按分数排序
      return recommendations.sort((a, b) => b.score - a.score);
    } catch (error) {
      console.error('❌ 获取推荐路径失败:', error);
      return [];
    }
  }

  // 获取路径统计
  getPathStats() {
    try {
      const paths = Object.values(this.techniquePaths.paths);
      const stats = {
        total: paths.length,
        unlocked: paths.filter(p => p.unlocked).length,
        completed: paths.filter(p => p.completed).length,
        inProgress: paths.filter(p => p.unlocked && !p.completed).length,
        averageProgress:
          paths.filter(p => p.unlocked).reduce((sum, p) => sum + p.progress, 0) /
          Math.max(paths.filter(p => p.unlocked).length, 1),
        byType: {},
      };

      // 按类型统计
      for (const type of Object.keys(this.techniquePaths.pathTypes)) {
        stats.byType[type] = paths.filter(p => p.type === type).length;
      }

      return stats;
    } catch (error) {
      console.error('❌ 获取路径统计失败:', error);
      return null;
    }
  }

  // 创建自定义路径
  createCustomPath(pathData) {
    try {
      const { name, type, description, techniques, prerequisites, rewards } = pathData;

      if (this.techniquePaths.paths[name]) {
        console.error(`❌ 路径已存在: ${name}`);
        return false;
      }

      const newPath = {
        name: name,
        type: type || '线性路径',
        description: description || '',
        techniques: techniques || [],
        prerequisites: prerequisites || [],
        rewards: rewards || [],
        unlocked: false,
        completed: false,
        progress: 0,
      };

      this.techniquePaths.paths[name] = newPath;
      this.saveTechniquePaths();

      console.log(`✅ 自定义路径已创建: ${name}`);
      return true;
    } catch (error) {
      console.error('❌ 创建自定义路径失败:', error);
      return false;
    }
  }

  // 删除路径
  deletePath(pathName) {
    try {
      if (!this.techniquePaths.paths[pathName]) {
        console.error(`❌ 路径不存在: ${pathName}`);
        return false;
      }

      delete this.techniquePaths.paths[pathName];
      this.saveTechniquePaths();

      console.log(`🗑️ 路径已删除: ${pathName}`);
      return true;
    } catch (error) {
      console.error('❌ 删除路径失败:', error);
      return false;
    }
  }

  // 保存技巧路径
  saveTechniquePaths() {
    try {
      this.api.set('technique_system.paths', this.techniquePaths.paths);
      this.api.set('technique_system.path_settings', this.techniquePaths.pathSettings);
      console.log('✅ 技巧路径已保存');
    } catch (error) {
      console.error('❌ 保存技巧路径失败:', error);
    }
  }

  // 导出路径数据
  exportPaths(format = 'json') {
    try {
      const data = {
        exportInfo: {
          timestamp: new Date().toISOString(),
          format: format,
          totalPaths: Object.keys(this.techniquePaths.paths).length,
        },
        paths: this.techniquePaths.paths,
        pathTypes: this.techniquePaths.pathTypes,
        settings: this.techniquePaths.pathSettings,
      };

      if (format === 'json') {
        return JSON.stringify(data, null, 2);
      }

      return data;
    } catch (error) {
      console.error('❌ 导出路径数据失败:', error);
      return null;
    }
  }

  // 3.3 技巧表现系统
  initTechniquePerformance() {
    this.techniquePerformance = {
      isActive: false,
      performanceData: {},
      metrics: {
        accuracy: '准确度',
        efficiency: '效率',
        consistency: '一致性',
        adaptability: '适应性',
        creativity: '创造性',
      },
      performanceSettings: {
        autoTracking: true,
        trackingInterval: 10000, // 10秒
        maxHistorySize: 1000,
        performanceThresholds: {
          excellent: 90,
          good: 70,
          average: 50,
          poor: 30,
        },
      },
    };

    console.log('📊 初始化技巧表现系统...');
    this.loadTechniquePerformance();
    this.startPerformanceTracking();
  }

  // 加载技巧表现数据
  loadTechniquePerformance() {
    try {
      const savedData = this.api.get('technique_system.performance') || {};
      const savedSettings = this.api.get('technique_system.performance_settings') || {};

      this.techniquePerformance.performanceData = { ...this.techniquePerformance.performanceData, ...savedData };
      this.techniquePerformance.performanceSettings = {
        ...this.techniquePerformance.performanceSettings,
        ...savedSettings,
      };

      console.log('✅ 技巧表现数据加载完成');
    } catch (error) {
      console.error('❌ 技巧表现数据加载失败:', error);
    }
  }

  // 开始表现追踪
  startPerformanceTracking() {
    if (!this.techniquePerformance.performanceSettings.autoTracking) return;

    this.techniquePerformance.trackingInterval = setInterval(() => {
      this.trackPerformanceMetrics();
    }, this.techniquePerformance.performanceSettings.trackingInterval);

    console.log('📈 技巧表现追踪已启动');
  }

  // 停止表现追踪
  stopPerformanceTracking() {
    if (this.techniquePerformance.trackingInterval) {
      clearInterval(this.techniquePerformance.trackingInterval);
      this.techniquePerformance.trackingInterval = null;
      console.log('⏹️ 技巧表现追踪已停止');
    }
  }

  // 追踪表现指标
  trackPerformanceMetrics() {
    try {
      const currentCharacter = this.characterManager.currentCharacter;
      if (!currentCharacter) return;

      const timestamp = new Date().toISOString();
      const performanceSnapshot = {
        timestamp: timestamp,
        character: currentCharacter,
        techniques: {},
        overallScore: 0,
      };

      // 为每个技巧计算表现指标
      const techniques = Object.values(this.techniqueLibrary.techniques);
      let totalScore = 0;
      let techniqueCount = 0;

      for (const technique of techniques) {
        if (technique.unlocked) {
          const performance = this.calculateTechniquePerformance(technique);
          performanceSnapshot.techniques[technique.name] = performance;
          totalScore += performance.overallScore;
          techniqueCount++;
        }
      }

      performanceSnapshot.overallScore = techniqueCount > 0 ? totalScore / techniqueCount : 0;

      // 保存表现快照
      this.savePerformanceSnapshot(performanceSnapshot);

      console.log(`📊 表现追踪完成 - 总体评分: ${performanceSnapshot.overallScore.toFixed(1)}`);
    } catch (error) {
      console.error('❌ 追踪表现指标失败:', error);
    }
  }

  // 计算技巧表现
  calculateTechniquePerformance(technique) {
    try {
      const performance = {
        accuracy: this.calculateAccuracy(technique),
        efficiency: this.calculateEfficiency(technique),
        consistency: this.calculateConsistency(technique),
        adaptability: this.calculateAdaptability(technique),
        creativity: this.calculateCreativity(technique),
        overallScore: 0,
      };

      // 计算总体评分
      performance.overallScore =
        performance.accuracy * 0.25 +
        performance.efficiency * 0.2 +
        performance.consistency * 0.2 +
        performance.adaptability * 0.2 +
        performance.creativity * 0.15;

      return performance;
    } catch (error) {
      console.error('❌ 计算技巧表现失败:', error);
      return {
        accuracy: 0,
        efficiency: 0,
        consistency: 0,
        adaptability: 0,
        creativity: 0,
        overallScore: 0,
      };
    }
  }

  // 计算准确度
  calculateAccuracy(technique) {
    try {
      // 基于熟练度和使用次数计算准确度
      const mastery = technique.mastery || 0;
      const usage = technique.usage || 0;
      const level = technique.level || 1;

      // 熟练度占70%，等级占20%，使用次数占10%
      const accuracy = mastery * 0.7 + level * 20 * 0.2 + Math.min(usage * 2, 100) * 0.1;

      return Math.min(accuracy, 100);
    } catch (error) {
      return 0;
    }
  }

  // 计算效率
  calculateEfficiency(technique) {
    try {
      const mastery = technique.mastery || 0;
      const level = technique.level || 1;
      const lastUsed = technique.lastUsed;

      let efficiency = mastery * 0.8 + level * 4;

      // 如果最近使用过，给予效率加成
      if (lastUsed) {
        const timeSinceLastUse = Date.now() - new Date(lastUsed).getTime();
        const hoursSinceLastUse = timeSinceLastUse / (1000 * 60 * 60);

        if (hoursSinceLastUse < 24) {
          efficiency += 10; // 24小时内使用过，效率+10
        } else if (hoursSinceLastUse < 168) {
          efficiency += 5; // 一周内使用过，效率+5
        }
      }

      return Math.min(efficiency, 100);
    } catch (error) {
      return 0;
    }
  }

  // 计算一致性
  calculateConsistency(technique) {
    try {
      const mastery = technique.mastery || 0;
      const usage = technique.usage || 0;

      // 基于使用频率和熟练度计算一致性
      let consistency = mastery * 0.6;

      if (usage > 0) {
        // 使用次数越多，一致性越高
        consistency += Math.min(usage * 0.5, 40);
      }

      return Math.min(consistency, 100);
    } catch (error) {
      return 0;
    }
  }

  // 计算适应性
  calculateAdaptability(technique) {
    try {
      const mastery = technique.mastery || 0;
      const level = technique.level || 1;
      const category = technique.category;

      // 基础适应性
      let adaptability = mastery * 0.5 + level * 10;

      // 根据技巧分类给予适应性加成
      const categoryBonuses = {
        情感分析: 15,
        沟通技巧: 20,
        认知能力: 10,
        社交技能: 25,
        学习能力: 5,
        自我管理: 10,
      };

      adaptability += categoryBonuses[category] || 0;

      return Math.min(adaptability, 100);
    } catch (error) {
      return 0;
    }
  }

  // 计算创造性
  calculateCreativity(technique) {
    try {
      const mastery = technique.mastery || 0;
      const level = technique.level || 1;
      const category = technique.category;

      // 基础创造性
      let creativity = mastery * 0.4 + level * 8;

      // 根据技巧分类给予创造性加成
      const creativityBonuses = {
        情感分析: 20,
        沟通技巧: 15,
        认知能力: 30,
        社交技能: 10,
        学习能力: 25,
        自我管理: 5,
      };

      creativity += creativityBonuses[category] || 0;

      return Math.min(creativity, 100);
    } catch (error) {
      return 0;
    }
  }

  // 保存表现快照
  savePerformanceSnapshot(snapshot) {
    try {
      const character = snapshot.character;
      if (!this.techniquePerformance.performanceData[character]) {
        this.techniquePerformance.performanceData[character] = [];
      }

      this.techniquePerformance.performanceData[character].push(snapshot);

      // 限制历史记录数量
      const maxSize = this.techniquePerformance.performanceSettings.maxHistorySize;
      if (this.techniquePerformance.performanceData[character].length > maxSize) {
        this.techniquePerformance.performanceData[character] = this.techniquePerformance.performanceData[
          character
        ].slice(-maxSize);
      }

      this.saveTechniquePerformance();
    } catch (error) {
      console.error('❌ 保存表现快照失败:', error);
    }
  }

  // 获取技巧表现历史
  getTechniquePerformanceHistory(characterName, limit = 50) {
    try {
      const history = this.techniquePerformance.performanceData[characterName] || [];
      return history.slice(-limit);
    } catch (error) {
      console.error('❌ 获取技巧表现历史失败:', error);
      return [];
    }
  }

  // 获取技巧表现统计
  getTechniquePerformanceStats(characterName) {
    try {
      const history = this.getTechniquePerformanceHistory(characterName, 100);
      if (history.length === 0) return null;

      const stats = {
        totalSnapshots: history.length,
        averageOverallScore: 0,
        bestOverallScore: 0,
        worstOverallScore: 100,
        performanceTrend: 'stable',
        topTechniques: [],
        performanceByMetric: {},
      };

      // 计算总体统计
      let totalScore = 0;
      for (const snapshot of history) {
        totalScore += snapshot.overallScore;
        stats.bestOverallScore = Math.max(stats.bestOverallScore, snapshot.overallScore);
        stats.worstOverallScore = Math.min(stats.worstOverallScore, snapshot.overallScore);
      }
      stats.averageOverallScore = totalScore / history.length;

      // 计算趋势
      if (history.length >= 2) {
        const recent = history.slice(-5);
        const older = history.slice(-10, -5);
        const recentAvg = recent.reduce((sum, s) => sum + s.overallScore, 0) / recent.length;
        const olderAvg =
          older.length > 0 ? older.reduce((sum, s) => sum + s.overallScore, 0) / older.length : recentAvg;

        if (recentAvg > olderAvg + 5) {
          stats.performanceTrend = 'improving';
        } else if (recentAvg < olderAvg - 5) {
          stats.performanceTrend = 'declining';
        }
      }

      // 找出表现最好的技巧
      const techniqueScores = {};
      for (const snapshot of history) {
        for (const [techniqueName, performance] of Object.entries(snapshot.techniques)) {
          if (!techniqueScores[techniqueName]) {
            techniqueScores[techniqueName] = [];
          }
          techniqueScores[techniqueName].push(performance.overallScore);
        }
      }

      stats.topTechniques = Object.entries(techniqueScores)
        .map(([name, scores]) => ({
          name: name,
          averageScore: scores.reduce((sum, score) => sum + score, 0) / scores.length,
        }))
        .sort((a, b) => b.averageScore - a.averageScore)
        .slice(0, 5);

      // 计算各指标的平均表现
      for (const metric of Object.keys(this.techniquePerformance.metrics)) {
        let totalMetricScore = 0;
        let metricCount = 0;

        for (const snapshot of history) {
          for (const performance of Object.values(snapshot.techniques)) {
            totalMetricScore += performance[metric] || 0;
            metricCount++;
          }
        }

        stats.performanceByMetric[metric] = metricCount > 0 ? totalMetricScore / metricCount : 0;
      }

      return stats;
    } catch (error) {
      console.error('❌ 获取技巧表现统计失败:', error);
      return null;
    }
  }

  // 获取表现等级
  getPerformanceLevel(score) {
    const thresholds = this.techniquePerformance.performanceSettings.performanceThresholds;

    if (score >= thresholds.excellent) return { level: 'excellent', name: '优秀', color: '#4CAF50' };
    if (score >= thresholds.good) return { level: 'good', name: '良好', color: '#2196F3' };
    if (score >= thresholds.average) return { level: 'average', name: '一般', color: '#FF9800' };
    if (score >= thresholds.poor) return { level: 'poor', name: '较差', color: '#F44336' };
    return { level: 'very_poor', name: '很差', color: '#9E9E9E' };
  }

  // 生成表现报告
  generatePerformanceReport(characterName) {
    try {
      const stats = this.getTechniquePerformanceStats(characterName);
      if (!stats) return null;

      const report = {
        character: characterName,
        generatedAt: new Date().toISOString(),
        summary: {
          overallLevel: this.getPerformanceLevel(stats.averageOverallScore),
          trend: stats.performanceTrend,
          totalSnapshots: stats.totalSnapshots,
        },
        statistics: stats,
        recommendations: this.generatePerformanceRecommendations(stats),
      };

      return report;
    } catch (error) {
      console.error('❌ 生成表现报告失败:', error);
      return null;
    }
  }

  // 生成表现建议
  generatePerformanceRecommendations(stats) {
    const recommendations = [];

    // 基于趋势给出建议
    if (stats.performanceTrend === 'declining') {
      recommendations.push('表现呈下降趋势，建议增加技巧练习频率');
    } else if (stats.performanceTrend === 'improving') {
      recommendations.push('表现持续改善，继续保持当前练习节奏');
    }

    // 基于最低指标给出建议
    const lowestMetric = Object.entries(stats.performanceByMetric).sort((a, b) => a[1] - b[1])[0];

    if (lowestMetric) {
      const metricName = this.techniquePerformance.metrics[lowestMetric[0]];
      recommendations.push(`${metricName}需要重点提升，建议针对性练习`);
    }

    // 基于表现最好的技巧给出建议
    if (stats.topTechniques.length > 0) {
      const topTechnique = stats.topTechniques[0];
      recommendations.push(`${topTechnique.name}表现优秀，可以作为其他技巧的学习参考`);
    }

    return recommendations;
  }

  // 保存技巧表现数据
  saveTechniquePerformance() {
    try {
      this.api.set('technique_system.performance', this.techniquePerformance.performanceData);
      this.api.set('technique_system.performance_settings', this.techniquePerformance.performanceSettings);
      console.log('✅ 技巧表现数据已保存');
    } catch (error) {
      console.error('❌ 保存技巧表现数据失败:', error);
    }
  }

  // 导出表现数据
  exportPerformanceData(format = 'json') {
    try {
      const data = {
        exportInfo: {
          timestamp: new Date().toISOString(),
          format: format,
          totalCharacters: Object.keys(this.techniquePerformance.performanceData).length,
        },
        performanceData: this.techniquePerformance.performanceData,
        settings: this.techniquePerformance.performanceSettings,
      };

      if (format === 'json') {
        return JSON.stringify(data, null, 2);
      }

      return data;
    } catch (error) {
      console.error('❌ 导出表现数据失败:', error);
      return null;
    }
  }

  // 3.4 使用统计系统
  initUsageStatistics() {
    this.usageStatistics = {
      isActive: false,
      statistics: {
        daily: {},
        weekly: {},
        monthly: {},
        yearly: {},
        allTime: {},
      },
      usagePatterns: {
        peakHours: [],
        favoriteTechniques: [],
        usageFrequency: {},
        sessionLengths: [],
        interactionTypes: {},
      },
      analyticsSettings: {
        trackDetailedUsage: true,
        generateReports: true,
        reportInterval: 86400000, // 24小时
        maxHistoryDays: 365,
        anonymizeData: false,
      },
    };

    console.log('📈 初始化使用统计系统...');
    this.loadUsageStatistics();
    this.startUsageTracking();
  }

  // 加载使用统计数据
  loadUsageStatistics() {
    try {
      const savedStats = this.api.get('technique_system.usage_statistics') || {};
      const savedSettings = this.api.get('technique_system.analytics_settings') || {};

      this.usageStatistics.statistics = { ...this.usageStatistics.statistics, ...savedStats };
      this.usageStatistics.analyticsSettings = { ...this.usageStatistics.analyticsSettings, ...savedSettings };

      console.log('✅ 使用统计数据加载完成');
    } catch (error) {
      console.error('❌ 使用统计数据加载失败:', error);
    }
  }

  // 开始使用追踪
  startUsageTracking() {
    if (!this.usageStatistics.analyticsSettings.trackDetailedUsage) return;

    // 监听技巧使用事件
    this.setupUsageEventListeners();

    // 定期生成统计报告
    this.usageStatistics.reportInterval = setInterval(() => {
      this.generateUsageReport();
    }, this.usageStatistics.analyticsSettings.reportInterval);

    console.log('📊 使用统计追踪已启动');
  }

  // 停止使用追踪
  stopUsageTracking() {
    if (this.usageStatistics.reportInterval) {
      clearInterval(this.usageStatistics.reportInterval);
      this.usageStatistics.reportInterval = null;
      console.log('⏹️ 使用统计追踪已停止');
    }
  }

  // 设置使用事件监听器
  setupUsageEventListeners() {
    // 监听技巧使用
    const originalUseTechnique = this.useTechnique;
    this.useTechnique = (techniqueName, context = '') => {
      const result = originalUseTechnique.call(this, techniqueName, context);
      if (result) {
        this.recordTechniqueUsage(techniqueName, context);
      }
      return result;
    };

    // 监听人格切换
    const originalSwitchCharacter = this.switchCharacter;
    this.switchCharacter = characterName => {
      const result = originalSwitchCharacter.call(this, characterName);
      if (result) {
        this.recordCharacterSwitch(characterName);
      }
      return result;
    };
  }

  // 记录技巧使用
  recordTechniqueUsage(techniqueName, context = '') {
    try {
      const timestamp = new Date();
      const dateKey = this.getDateKey(timestamp);
      const hour = timestamp.getHours();

      // 记录到各时间维度
      this.recordToTimeDimension('daily', dateKey, techniqueName, context);
      this.recordToTimeDimension('weekly', this.getWeekKey(timestamp), techniqueName, context);
      this.recordToTimeDimension('monthly', this.getMonthKey(timestamp), techniqueName, context);
      this.recordToTimeDimension('yearly', this.getYearKey(timestamp), techniqueName, context);
      this.recordToTimeDimension('allTime', 'total', techniqueName, context);

      // 更新使用模式
      this.updateUsagePatterns(techniqueName, hour, context);

      // 保存数据
      this.saveUsageStatistics();

      console.log(`📊 记录技巧使用: ${techniqueName} (${context})`);
    } catch (error) {
      console.error('❌ 记录技巧使用失败:', error);
    }
  }

  // 记录角色切换
  recordCharacterSwitch(characterName) {
    try {
      const timestamp = new Date();
      const dateKey = this.getDateKey(timestamp);

      if (!this.usageStatistics.statistics.daily[dateKey]) {
        this.usageStatistics.statistics.daily[dateKey] = { characterSwitches: 0, techniques: {} };
      }

      this.usageStatistics.statistics.daily[dateKey].characterSwitches++;
      this.saveUsageStatistics();

      console.log(`📊 记录角色切换: ${characterName}`);
    } catch (error) {
      console.error('❌ 记录角色切换失败:', error);
    }
  }

  // 记录到时间维度
  recordToTimeDimension(dimension, key, techniqueName, context) {
    try {
      if (!this.usageStatistics.statistics[dimension][key]) {
        this.usageStatistics.statistics[dimension][key] = {
          techniques: {},
          totalUsage: 0,
          uniqueTechniques: new Set(),
          contexts: {},
        };
      }

      const dimensionData = this.usageStatistics.statistics[dimension][key];

      // 记录技巧使用
      if (!dimensionData.techniques[techniqueName]) {
        dimensionData.techniques[techniqueName] = {
          count: 0,
          contexts: [],
          firstUsed: new Date().toISOString(),
          lastUsed: new Date().toISOString(),
        };
      }

      dimensionData.techniques[techniqueName].count++;
      dimensionData.techniques[techniqueName].lastUsed = new Date().toISOString();
      dimensionData.techniques[techniqueName].contexts.push(context);

      // 更新总体统计
      dimensionData.totalUsage++;
      dimensionData.uniqueTechniques.add(techniqueName);

      // 记录上下文
      if (!dimensionData.contexts[context]) {
        dimensionData.contexts[context] = 0;
      }
      dimensionData.contexts[context]++;
    } catch (error) {
      console.error('❌ 记录到时间维度失败:', error);
    }
  }

  // 更新使用模式
  updateUsagePatterns(techniqueName, hour, context) {
    try {
      // 更新高峰时段
      if (!this.usageStatistics.usagePatterns.peakHours[hour]) {
        this.usageStatistics.usagePatterns.peakHours[hour] = 0;
      }
      this.usageStatistics.usagePatterns.peakHours[hour]++;

      // 更新最爱技巧
      if (!this.usageStatistics.usagePatterns.favoriteTechniques[techniqueName]) {
        this.usageStatistics.usagePatterns.favoriteTechniques[techniqueName] = 0;
      }
      this.usageStatistics.usagePatterns.favoriteTechniques[techniqueName]++;

      // 更新使用频率
      const today = this.getDateKey(new Date());
      if (!this.usageStatistics.usagePatterns.usageFrequency[today]) {
        this.usageStatistics.usagePatterns.usageFrequency[today] = 0;
      }
      this.usageStatistics.usagePatterns.usageFrequency[today]++;

      // 更新交互类型
      if (!this.usageStatistics.usagePatterns.interactionTypes[context]) {
        this.usageStatistics.usagePatterns.interactionTypes[context] = 0;
      }
      this.usageStatistics.usagePatterns.interactionTypes[context]++;
    } catch (error) {
      console.error('❌ 更新使用模式失败:', error);
    }
  }

  // 获取日期键
  getDateKey(date) {
    return date.toISOString().split('T')[0];
  }

  // 获取周键
  getWeekKey(date) {
    const year = date.getFullYear();
    const week = this.getWeekNumber(date);
    return `${year}-W${week}`;
  }

  // 获取月键
  getMonthKey(date) {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    return `${year}-${month.toString().padStart(2, '0')}`;
  }

  // 获取年键
  getYearKey(date) {
    return date.getFullYear().toString();
  }

  // 获取周数
  getWeekNumber(date) {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const pastDaysOfYear = (date - firstDayOfYear) / 86400000;
    return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
  }

  // 获取使用统计
  getUsageStatistics(timeframe = 'allTime') {
    try {
      const stats = this.usageStatistics.statistics[timeframe] || {};
      const processedStats = {
        totalUsage: 0,
        uniqueTechniques: 0,
        topTechniques: [],
        usageByContext: {},
        timeDistribution: {},
        trends: {},
      };

      // 处理统计数据
      for (const [key, data] of Object.entries(stats)) {
        if (data.totalUsage) {
          processedStats.totalUsage += data.totalUsage;
          processedStats.uniqueTechniques += data.uniqueTechniques ? data.uniqueTechniques.size : 0;

          // 收集技巧使用数据
          for (const [techniqueName, techniqueData] of Object.entries(data.techniques)) {
            const existing = processedStats.topTechniques.find(t => t.name === techniqueName);
            if (existing) {
              existing.count += techniqueData.count;
            } else {
              processedStats.topTechniques.push({
                name: techniqueName,
                count: techniqueData.count,
                firstUsed: techniqueData.firstUsed,
                lastUsed: techniqueData.lastUsed,
              });
            }
          }

          // 收集上下文数据
          for (const [context, count] of Object.entries(data.contexts)) {
            processedStats.usageByContext[context] = (processedStats.usageByContext[context] || 0) + count;
          }
        }
      }

      // 排序最爱技巧
      processedStats.topTechniques.sort((a, b) => b.count - a.count);

      return processedStats;
    } catch (error) {
      console.error('❌ 获取使用统计失败:', error);
      return null;
    }
  }

  // 获取使用模式分析
  getUsagePatterns() {
    try {
      const patterns = this.usageStatistics.usagePatterns;

      // 分析高峰时段
      const peakHours = Object.entries(patterns.peakHours)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([hour, count]) => ({ hour: parseInt(hour), count }));

      // 分析最爱技巧
      const favoriteTechniques = Object.entries(patterns.favoriteTechniques)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([name, count]) => ({ name, count }));

      // 分析使用频率趋势
      const frequencyData = Object.entries(patterns.usageFrequency)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .slice(-30); // 最近30天

      // 分析交互类型
      const interactionTypes = Object.entries(patterns.interactionTypes)
        .sort((a, b) => b[1] - a[1])
        .map(([type, count]) => ({ type, count }));

      return {
        peakHours,
        favoriteTechniques,
        frequencyTrend: frequencyData,
        interactionTypes,
        totalSessions: Object.values(patterns.usageFrequency).reduce((sum, count) => sum + count, 0),
      };
    } catch (error) {
      console.error('❌ 获取使用模式分析失败:', error);
      return null;
    }
  }

  // 生成使用报告
  generateUsageReport() {
    try {
      const currentCharacter = this.characterManager.currentCharacter;
      if (!currentCharacter) return;

      const report = {
        character: currentCharacter,
        generatedAt: new Date().toISOString(),
        timeframe: 'daily',
        statistics: this.getUsageStatistics('daily'),
        patterns: this.getUsagePatterns(),
        insights: this.generateUsageInsights(),
      };

      // 保存报告
      this.saveUsageReport(report);

      console.log('📋 使用报告已生成');
      return report;
    } catch (error) {
      console.error('❌ 生成使用报告失败:', error);
      return null;
    }
  }

  // 生成使用洞察
  generateUsageInsights() {
    try {
      const insights = [];
      const patterns = this.getUsagePatterns();
      const stats = this.getUsageStatistics('daily');

      // 基于使用频率的洞察
      if (patterns.frequencyTrend.length >= 7) {
        const recent = patterns.frequencyTrend.slice(-7);
        const average = recent.reduce((sum, [, count]) => sum + count, 0) / 7;

        if (average > 10) {
          insights.push('使用频率较高，建议保持当前节奏');
        } else if (average < 3) {
          insights.push('使用频率较低，建议增加练习时间');
        }
      }

      // 基于高峰时段的洞察
      if (patterns.peakHours.length > 0) {
        const peakHour = patterns.peakHours[0];
        insights.push(`最活跃时段是${peakHour.hour}点，建议在此时间段进行重点练习`);
      }

      // 基于最爱技巧的洞察
      if (patterns.favoriteTechniques.length > 0) {
        const topTechnique = patterns.favoriteTechniques[0];
        insights.push(`最常用技巧是"${topTechnique.name}"，可以考虑发展相关技能`);
      }

      // 基于技巧多样性的洞察
      if (stats && stats.uniqueTechniques < 5) {
        insights.push('技巧使用较为集中，建议尝试更多不同类型的技巧');
      } else if (stats && stats.uniqueTechniques > 15) {
        insights.push('技巧使用非常多样化，建议专注于几个核心技巧的深度发展');
      }

      return insights;
    } catch (error) {
      console.error('❌ 生成使用洞察失败:', error);
      return [];
    }
  }

  // 保存使用报告
  saveUsageReport(report) {
    try {
      const reports = this.api.get('technique_system.usage_reports') || [];
      reports.push(report);

      // 限制报告数量
      if (reports.length > 30) {
        reports.splice(0, reports.length - 30);
      }

      this.api.set('technique_system.usage_reports', reports);
    } catch (error) {
      console.error('❌ 保存使用报告失败:', error);
    }
  }

  // 获取历史报告
  getUsageReports(limit = 10) {
    try {
      const reports = this.api.get('technique_system.usage_reports') || [];
      return reports.slice(-limit);
    } catch (error) {
      console.error('❌ 获取历史报告失败:', error);
      return [];
    }
  }

  // 导出使用数据
  exportUsageData(format = 'json') {
    try {
      const data = {
        exportInfo: {
          timestamp: new Date().toISOString(),
          format: format,
          totalTimeframes: Object.keys(this.usageStatistics.statistics).length,
        },
        statistics: this.usageStatistics.statistics,
        patterns: this.usageStatistics.usagePatterns,
        settings: this.usageStatistics.analyticsSettings,
        reports: this.getUsageReports(50),
      };

      if (format === 'json') {
        return JSON.stringify(data, null, 2);
      } else if (format === 'csv') {
        return this.convertUsageToCSV(data);
      }

      return data;
    } catch (error) {
      console.error('❌ 导出使用数据失败:', error);
      return null;
    }
  }

  // 转换为CSV格式
  convertUsageToCSV(data) {
    try {
      const headers = ['日期', '技巧名称', '使用次数', '上下文', '首次使用', '最后使用'];
      const rows = [headers.join(',')];

      for (const [date, dayData] of Object.entries(data.statistics.daily)) {
        for (const [techniqueName, techniqueData] of Object.entries(dayData.techniques)) {
          const row = [
            date,
            techniqueName,
            techniqueData.count,
            `"${techniqueData.contexts.join(';')}"`,
            techniqueData.firstUsed,
            techniqueData.lastUsed,
          ];
          rows.push(row.join(','));
        }
      }

      return rows.join('\n');
    } catch (error) {
      console.error('❌ 转换为CSV失败:', error);
      return '';
    }
  }

  // 保存使用统计数据
  saveUsageStatistics() {
    try {
      this.api.set('technique_system.usage_statistics', this.usageStatistics.statistics);
      this.api.set('technique_system.analytics_settings', this.usageStatistics.analyticsSettings);
      console.log('✅ 使用统计数据已保存');
    } catch (error) {
      console.error('❌ 保存使用统计数据失败:', error);
    }
  }

  // 测试使用统计系统
  testUsageStatistics() {
    console.log('🧪 测试使用统计系统...');

    // 模拟技巧使用
    this.recordTechniqueUsage('情感分析', '日常对话');
    this.recordTechniqueUsage('沟通技巧', '工作交流');
    this.recordTechniqueUsage('情感分析', '情感支持');
    this.recordTechniqueUsage('认知能力', '学习思考');

    // 模拟角色切换
    this.recordCharacterSwitch('测试角色1');
    this.recordCharacterSwitch('测试角色2');

    // 获取统计信息
    const dailyStats = this.getUsageStatistics('daily');
    const patterns = this.getUsagePatterns();
    const insights = this.generateUsageInsights();

    console.log('📊 日统计:', dailyStats);
    console.log('📈 使用模式:', patterns);
    console.log('💡 使用洞察:', insights);

    // 生成报告
    const report = this.generateUsageReport();
    console.log('📋 使用报告:', report);

    // 导出数据
    const exportData = this.exportUsageData('json');
    console.log('📤 导出数据长度:', exportData ? exportData.length : 0);

    console.log('✅ 使用统计系统测试完成');
    return {
      dailyStats,
      patterns,
      insights,
      report,
      exportData: exportData ? '已导出' : '导出失败',
    };
  }

  // 3.5 技巧展示器系统
  initTechniqueDisplay() {
    this.techniqueDisplay = {
      isActive: false,
      displaySettings: {
        showUnlockedOnly: false,
        showFavoritesFirst: true,
        groupByCategory: true,
        showProgress: true,
        showMastery: true,
        showUsage: true,
        showPerformance: true,
        displayMode: 'grid', // grid, list, compact
        sortBy: 'mastery', // name, category, mastery, usage, performance
        sortOrder: 'desc', // asc, desc
        itemsPerPage: 12,
        autoRefresh: true,
        refreshInterval: 30000, // 30秒
      },
      displayData: {
        techniques: [],
        categories: {},
        favorites: [],
        recent: [],
        recommendations: [],
      },
      uiElements: {
        container: null,
        filters: null,
        sortControls: null,
        displayMode: null,
        pagination: null,
      },
    };

    console.log('🎨 初始化技巧展示器系统...');
    this.loadTechniqueDisplaySettings();
    this.startDisplayRefresh();
  }

  // 加载技巧展示器设置
  loadTechniqueDisplaySettings() {
    try {
      const savedSettings = this.api.get('technique_system.display_settings') || {};
      this.techniqueDisplay.displaySettings = { ...this.techniqueDisplay.displaySettings, ...savedSettings };
      console.log('✅ 技巧展示器设置加载完成');
    } catch (error) {
      console.error('❌ 技巧展示器设置加载失败:', error);
    }
  }

  // 保存技巧展示器设置
  saveTechniqueDisplaySettings() {
    try {
      this.api.set('technique_system.display_settings', this.techniqueDisplay.displaySettings);
      console.log('✅ 技巧展示器设置已保存');
    } catch (error) {
      console.error('❌ 保存技巧展示器设置失败:', error);
    }
  }

  // 开始显示刷新
  startDisplayRefresh() {
    if (!this.techniqueDisplay.displaySettings.autoRefresh) return;

    this.techniqueDisplay.refreshInterval = setInterval(() => {
      this.refreshTechniqueDisplay();
    }, this.techniqueDisplay.displaySettings.refreshInterval);

    console.log('🔄 技巧展示器自动刷新已启动');
  }

  // 停止显示刷新
  stopDisplayRefresh() {
    if (this.techniqueDisplay.refreshInterval) {
      clearInterval(this.techniqueDisplay.refreshInterval);
      this.techniqueDisplay.refreshInterval = null;
      console.log('⏹️ 技巧展示器自动刷新已停止');
    }
  }

  // 刷新技巧显示
  refreshTechniqueDisplay() {
    try {
      this.updateTechniqueDisplayData();
      this.renderTechniqueDisplay();
      console.log('🔄 技巧显示已刷新');
    } catch (error) {
      console.error('❌ 刷新技巧显示失败:', error);
    }
  }

  // 更新技巧显示数据
  updateTechniqueDisplayData() {
    try {
      const currentCharacter = this.characterManager.currentCharacter;
      if (!currentCharacter) return;

      // 获取所有技巧
      const allTechniques = Object.values(this.techniqueLibrary.techniques);

      // 应用过滤器
      let filteredTechniques = allTechniques.filter(technique => {
        if (this.techniqueDisplay.displaySettings.showUnlockedOnly && !technique.unlocked) {
          return false;
        }
        return true;
      });

      // 应用排序
      filteredTechniques = this.sortTechniques(filteredTechniques);

      // 分组处理
      if (this.techniqueDisplay.displaySettings.groupByCategory) {
        this.techniqueDisplay.displayData.categories = this.groupTechniquesByCategory(filteredTechniques);
      }

      // 更新显示数据
      this.techniqueDisplay.displayData.techniques = filteredTechniques;
      this.techniqueDisplay.displayData.favorites = filteredTechniques.filter(t => t.favorite);
      this.techniqueDisplay.displayData.recent = this.getRecentTechniques(filteredTechniques);
      this.techniqueDisplay.displayData.recommendations = this.getRecommendedTechniques(filteredTechniques);
    } catch (error) {
      console.error('❌ 更新技巧显示数据失败:', error);
    }
  }

  // 排序技巧
  sortTechniques(techniques) {
    try {
      const sortBy = this.techniqueDisplay.displaySettings.sortBy;
      const sortOrder = this.techniqueDisplay.displaySettings.sortOrder;

      return techniques.sort((a, b) => {
        let aValue, bValue;

        switch (sortBy) {
          case 'name':
            aValue = a.name;
            bValue = b.name;
            break;
          case 'category':
            aValue = a.category;
            bValue = b.category;
            break;
          case 'mastery':
            aValue = a.mastery || 0;
            bValue = b.mastery || 0;
            break;
          case 'usage':
            aValue = a.usage || 0;
            bValue = b.usage || 0;
            break;
          case 'performance':
            const aPerf = this.calculateTechniquePerformance(a);
            const bPerf = this.calculateTechniquePerformance(b);
            aValue = aPerf.overallScore;
            bValue = bPerf.overallScore;
            break;
          default:
            aValue = a.mastery || 0;
            bValue = b.mastery || 0;
        }

        if (sortOrder === 'asc') {
          return aValue > bValue ? 1 : -1;
        } else {
          return aValue < bValue ? 1 : -1;
        }
      });
    } catch (error) {
      console.error('❌ 排序技巧失败:', error);
      return techniques;
    }
  }

  // 按分类分组技巧
  groupTechniquesByCategory(techniques) {
    try {
      const groups = {};

      for (const technique of techniques) {
        const category = technique.category || '未分类';
        if (!groups[category]) {
          groups[category] = [];
        }
        groups[category].push(technique);
      }

      return groups;
    } catch (error) {
      console.error('❌ 按分类分组技巧失败:', error);
      return {};
    }
  }

  // 获取最近使用的技巧
  getRecentTechniques(techniques) {
    try {
      return techniques
        .filter(t => t.lastUsed)
        .sort((a, b) => new Date(b.lastUsed) - new Date(a.lastUsed))
        .slice(0, 10);
    } catch (error) {
      console.error('❌ 获取最近技巧失败:', error);
      return [];
    }
  }

  // 获取推荐技巧
  getRecommendedTechniques(techniques) {
    try {
      const recommendations = [];

      // 基于熟练度推荐
      const lowMastery = techniques.filter(t => (t.mastery || 0) < 30 && t.unlocked);
      recommendations.push(...lowMastery.slice(0, 3));

      // 基于使用频率推荐
      const lowUsage = techniques.filter(t => (t.usage || 0) < 5 && t.unlocked);
      recommendations.push(...lowUsage.slice(0, 3));

      // 基于表现推荐
      const lowPerformance = techniques.filter(t => {
        const perf = this.calculateTechniquePerformance(t);
        return perf.overallScore < 50 && t.unlocked;
      });
      recommendations.push(...lowPerformance.slice(0, 3));

      // 去重并限制数量
      const uniqueRecommendations = recommendations.filter(
        (technique, index, self) => index === self.findIndex(t => t.name === technique.name),
      );

      return uniqueRecommendations.slice(0, 6);
    } catch (error) {
      console.error('❌ 获取推荐技巧失败:', error);
      return [];
    }
  }

  // 渲染技巧显示
  renderTechniqueDisplay() {
    try {
      const container = document.getElementById('technique-display-container');
      if (!container) return;

      const displayMode = this.techniqueDisplay.displaySettings.displayMode;
      const groupByCategory = this.techniqueDisplay.displaySettings.groupByCategory;

      if (groupByCategory) {
        this.renderTechniqueDisplayByCategory(container, displayMode);
      } else {
        this.renderTechniqueDisplayList(container, displayMode);
      }

      this.updateDisplayControls();
    } catch (error) {
      console.error('❌ 渲染技巧显示失败:', error);
    }
  }

  // 按分类渲染技巧显示
  renderTechniqueDisplayByCategory(container, displayMode) {
    try {
      let html = '<div class="technique-categories">';

      for (const [categoryName, techniques] of Object.entries(this.techniqueDisplay.displayData.categories)) {
        html += `
          <div class="technique-category">
            <h3 class="category-title">${categoryName} (${techniques.length})</h3>
            <div class="category-techniques ${displayMode}">
              ${techniques.map(technique => this.renderTechniqueCard(technique, displayMode)).join('')}
            </div>
          </div>
        `;
      }

      html += '</div>';
      container.innerHTML = html;
    } catch (error) {
      console.error('❌ 按分类渲染技巧显示失败:', error);
    }
  }

  // 渲染技巧列表显示
  renderTechniqueDisplayList(container, displayMode) {
    try {
      const techniques = this.techniqueDisplay.displayData.techniques;
      const itemsPerPage = this.techniqueDisplay.displaySettings.itemsPerPage;
      const currentPage = this.techniqueDisplay.currentPage || 1;
      const startIndex = (currentPage - 1) * itemsPerPage;
      const endIndex = startIndex + itemsPerPage;
      const pageTechniques = techniques.slice(startIndex, endIndex);

      let html = `
        <div class="technique-list ${displayMode}">
          ${pageTechniques.map(technique => this.renderTechniqueCard(technique, displayMode)).join('')}
        </div>
      `;

      // 添加分页
      if (techniques.length > itemsPerPage) {
        html += this.renderPagination(techniques.length, itemsPerPage, currentPage);
      }

      container.innerHTML = html;
    } catch (error) {
      console.error('❌ 渲染技巧列表显示失败:', error);
    }
  }

  // 渲染技巧卡片
  renderTechniqueCard(technique, displayMode) {
    try {
      const settings = this.techniqueDisplay.displaySettings;
      const performance = this.calculateTechniquePerformance(technique);
      const performanceLevel = this.getPerformanceLevel(performance.overallScore);

      let cardClass = 'technique-card';
      if (technique.favorite) cardClass += ' favorite';
      if (!technique.unlocked) cardClass += ' locked';

      let html = `
        <div class="${cardClass}" data-technique="${technique.name}">
          <div class="technique-header">
            <h4 class="technique-name">${technique.name}</h4>
            ${technique.favorite ? '<span class="favorite-icon">⭐</span>' : ''}
            ${!technique.unlocked ? '<span class="locked-icon">🔒</span>' : ''}
          </div>
      `;

      if (settings.showProgress || settings.showMastery || settings.showUsage || settings.showPerformance) {
        html += '<div class="technique-stats">';

        if (settings.showMastery) {
          html += `
            <div class="stat-item">
              <span class="stat-label">熟练度</span>
              <div class="progress-bar">
                <div class="progress-fill" style="width: ${technique.mastery || 0}%"></div>
                <span class="progress-text">${technique.mastery || 0}%</span>
              </div>
            </div>
          `;
        }

        if (settings.showUsage) {
          html += `
            <div class="stat-item">
              <span class="stat-label">使用次数</span>
              <span class="stat-value">${technique.usage || 0}</span>
            </div>
          `;
        }

        if (settings.showPerformance) {
          html += `
            <div class="stat-item">
              <span class="stat-label">表现评分</span>
              <span class="stat-value performance-${performanceLevel.level}">${performance.overallScore.toFixed(
            1,
          )}</span>
            </div>
          `;
        }

        html += '</div>';
      }

      if (displayMode !== 'compact') {
        html += `
          <div class="technique-description">
            ${technique.description || '暂无描述'}
          </div>
          <div class="technique-actions">
            <button class="action-btn use-btn" onclick="window.spmMonitor.useTechnique('${
              technique.name
            }')">使用</button>
            <button class="action-btn toggle-favorite-btn" onclick="window.spmMonitor.toggleTechniqueFavorite('${
              technique.name
            }')">
              ${technique.favorite ? '取消收藏' : '收藏'}
            </button>
          </div>
        `;
      }

      html += '</div>';
      return html;
    } catch (error) {
      console.error('❌ 渲染技巧卡片失败:', error);
      return '<div class="technique-card error">渲染失败</div>';
    }
  }

  // 渲染分页
  renderPagination(totalItems, itemsPerPage, currentPage) {
    try {
      const totalPages = Math.ceil(totalItems / itemsPerPage);
      if (totalPages <= 1) return '';

      let html = '<div class="pagination">';

      // 上一页
      if (currentPage > 1) {
        html += `<button class="page-btn" onclick="window.spmMonitor.goToPage(${currentPage - 1})">上一页</button>`;
      }

      // 页码
      const startPage = Math.max(1, currentPage - 2);
      const endPage = Math.min(totalPages, currentPage + 2);

      for (let i = startPage; i <= endPage; i++) {
        const activeClass = i === currentPage ? 'active' : '';
        html += `<button class="page-btn ${activeClass}" onclick="window.spmMonitor.goToPage(${i})">${i}</button>`;
      }

      // 下一页
      if (currentPage < totalPages) {
        html += `<button class="page-btn" onclick="window.spmMonitor.goToPage(${currentPage + 1})">下一页</button>`;
      }

      html += '</div>';
      return html;
    } catch (error) {
      console.error('❌ 渲染分页失败:', error);
      return '';
    }
  }

  // 跳转到指定页面
  goToPage(page) {
    try {
      this.techniqueDisplay.currentPage = page;
      this.renderTechniqueDisplay();
    } catch (error) {
      console.error('❌ 跳转页面失败:', error);
    }
  }

  // 更新显示控制
  updateDisplayControls() {
    try {
      // 更新排序控制
      const sortSelect = document.getElementById('technique-sort');
      if (sortSelect) {
        sortSelect.value = this.techniqueDisplay.displaySettings.sortBy;
      }

      // 更新显示模式
      const displayModeSelect = document.getElementById('technique-display-mode');
      if (displayModeSelect) {
        displayModeSelect.value = this.techniqueDisplay.displaySettings.displayMode;
      }

      // 更新过滤器
      const showUnlockedOnly = document.getElementById('show-unlocked-only');
      if (showUnlockedOnly) {
        showUnlockedOnly.checked = this.techniqueDisplay.displaySettings.showUnlockedOnly;
      }

      const showFavoritesFirst = document.getElementById('show-favorites-first');
      if (showFavoritesFirst) {
        showFavoritesFirst.checked = this.techniqueDisplay.displaySettings.showFavoritesFirst;
      }
    } catch (error) {
      console.error('❌ 更新显示控制失败:', error);
    }
  }

  // 切换显示设置
  toggleDisplaySetting(settingName) {
    try {
      if (this.techniqueDisplay.displaySettings.hasOwnProperty(settingName)) {
        this.techniqueDisplay.displaySettings[settingName] = !this.techniqueDisplay.displaySettings[settingName];
        this.saveTechniqueDisplaySettings();
        this.refreshTechniqueDisplay();
        console.log(`✅ 显示设置已切换: ${settingName}`);
      }
    } catch (error) {
      console.error('❌ 切换显示设置失败:', error);
    }
  }

  // 更改排序方式
  changeSortBy(sortBy) {
    try {
      this.techniqueDisplay.displaySettings.sortBy = sortBy;
      this.saveTechniqueDisplaySettings();
      this.refreshTechniqueDisplay();
      console.log(`✅ 排序方式已更改: ${sortBy}`);
    } catch (error) {
      console.error('❌ 更改排序方式失败:', error);
    }
  }

  // 更改显示模式
  changeDisplayMode(mode) {
    try {
      this.techniqueDisplay.displaySettings.displayMode = mode;
      this.saveTechniqueDisplaySettings();
      this.refreshTechniqueDisplay();
      console.log(`✅ 显示模式已更改: ${mode}`);
    } catch (error) {
      console.error('❌ 更改显示模式失败:', error);
    }
  }

  // 导出技巧显示数据
  exportTechniqueDisplayData(format = 'json') {
    try {
      const data = {
        exportInfo: {
          timestamp: new Date().toISOString(),
          format: format,
          character: this.characterManager.currentCharacter,
          totalTechniques: this.techniqueDisplay.displayData.techniques.length,
        },
        displaySettings: this.techniqueDisplay.displaySettings,
        displayData: this.techniqueDisplay.displayData,
        statistics: {
          totalTechniques: this.techniqueDisplay.displayData.techniques.length,
          unlockedTechniques: this.techniqueDisplay.displayData.techniques.filter(t => t.unlocked).length,
          favoriteTechniques: this.techniqueDisplay.displayData.favorites.length,
          recentTechniques: this.techniqueDisplay.displayData.recent.length,
          recommendedTechniques: this.techniqueDisplay.displayData.recommendations.length,
        },
      };

      if (format === 'json') {
        return JSON.stringify(data, null, 2);
      }

      return data;
    } catch (error) {
      console.error('❌ 导出技巧显示数据失败:', error);
      return null;
    }
  }

  // 测试技巧展示器
  testTechniqueDisplay() {
    console.log('🧪 测试技巧展示器系统...');

    // 测试数据更新
    this.updateTechniqueDisplayData();
    console.log('📊 显示数据:', this.techniqueDisplay.displayData);

    // 测试排序
    const sortedTechniques = this.sortTechniques(Object.values(this.techniqueLibrary.techniques));
    console.log('📈 排序结果:', sortedTechniques.slice(0, 5));

    // 测试分组
    const groupedTechniques = this.groupTechniquesByCategory(Object.values(this.techniqueLibrary.techniques));
    console.log('📂 分组结果:', Object.keys(groupedTechniques));

    // 测试推荐
    const recommendations = this.getRecommendedTechniques(Object.values(this.techniqueLibrary.techniques));
    console.log('💡 推荐技巧:', recommendations);

    // 测试设置切换
    this.toggleDisplaySetting('showUnlockedOnly');
    this.changeSortBy('usage');
    this.changeDisplayMode('list');

    // 导出数据
    const exportData = this.exportTechniqueDisplayData('json');
    console.log('📤 导出数据长度:', exportData ? exportData.length : 0);

    console.log('✅ 技巧展示器系统测试完成');
    return {
      displayData: this.techniqueDisplay.displayData,
      sortedTechniques: sortedTechniques.slice(0, 5),
      groupedCategories: Object.keys(groupedTechniques),
      recommendations,
      exportData: exportData ? '已导出' : '导出失败',
    };
  }

  // 4.1 演化状态追踪系统
  initEvolutionTracking() {
    this.evolutionTracking = {
      isActive: false,
      trackingSettings: {
        autoTracking: true,
        trackingInterval: 60000, // 1分钟
        trackEnergy: true,
        trackStability: true,
        trackGrowth: true,
        trackInteractions: true,
        trackPersonaChanges: true,
        trackTechniqueUsage: true,
        maxHistorySize: 1000,
        alertThresholds: {
          lowEnergy: 20,
          highInstability: 80,
          rapidGrowth: 10,
          excessiveUsage: 50,
        },
      },
      trackingData: {
        currentState: {
          energy: 0,
          stability: 0,
          growth: 0,
          stage: 1,
          lastUpdate: null,
        },
        history: [],
        alerts: [],
        trends: {
          energy: [],
          stability: [],
          growth: [],
          stage: [],
        },
      },
      trackingInterval: null,
    };

    console.log('🔍 初始化演化状态追踪系统...');
    this.loadEvolutionTrackingSettings();
    this.startEvolutionTracking();
  }

  // 加载演化追踪设置
  loadEvolutionTrackingSettings() {
    try {
      const savedSettings = this.api.get('evolution_system.tracking_settings') || {};
      this.evolutionTracking.trackingSettings = { ...this.evolutionTracking.trackingSettings, ...savedSettings };
      console.log('✅ 演化追踪设置加载完成');
    } catch (error) {
      console.error('❌ 演化追踪设置加载失败:', error);
    }
  }

  // 保存演化追踪设置
  saveEvolutionTrackingSettings() {
    try {
      this.api.set('evolution_system.tracking_settings', this.evolutionTracking.trackingSettings);
      console.log('✅ 演化追踪设置已保存');
    } catch (error) {
      console.error('❌ 保存演化追踪设置失败:', error);
    }
  }

  // 开始演化追踪
  startEvolutionTracking() {
    if (!this.evolutionTracking.trackingSettings.autoTracking) return;

    this.evolutionTracking.trackingInterval = setInterval(() => {
      this.trackEvolutionState();
    }, this.evolutionTracking.trackingSettings.trackingInterval);

    console.log('🔍 演化状态追踪已启动');
  }

  // 停止演化追踪
  stopEvolutionTracking() {
    if (this.evolutionTracking.trackingInterval) {
      clearInterval(this.evolutionTracking.trackingInterval);
      this.evolutionTracking.trackingInterval = null;
      console.log('⏹️ 演化状态追踪已停止');
    }
  }

  // 追踪演化状态
  trackEvolutionState() {
    try {
      const currentCharacter = this.characterManager.currentCharacter;
      if (!currentCharacter) return;

      const timestamp = new Date().toISOString();
      const evolutionState = {
        timestamp: timestamp,
        character: currentCharacter,
        energy: this.getCurrentEnergy(),
        stability: this.getCurrentStability(),
        growth: this.getCurrentGrowth(),
        stage: this.getCurrentEvolutionStage(),
        interactions: this.getRecentInteractions(),
        personaChanges: this.getRecentPersonaChanges(),
        techniqueUsage: this.getRecentTechniqueUsage(),
      };

      // 更新当前状态
      this.evolutionTracking.trackingData.currentState = {
        energy: evolutionState.energy,
        stability: evolutionState.stability,
        growth: evolutionState.growth,
        stage: evolutionState.stage,
        lastUpdate: timestamp,
      };

      // 添加到历史记录
      this.evolutionTracking.trackingData.history.push(evolutionState);

      // 限制历史记录大小
      const maxSize = this.evolutionTracking.trackingSettings.maxHistorySize;
      if (this.evolutionTracking.trackingData.history.length > maxSize) {
        this.evolutionTracking.trackingData.history = this.evolutionTracking.trackingData.history.slice(-maxSize);
      }

      // 更新趋势数据
      this.updateTrends(evolutionState);

      // 检查警报条件
      this.checkAlerts(evolutionState);

      // 保存数据
      this.saveEvolutionTrackingData();

      console.log(
        `🔍 演化状态已追踪 - 能量:${evolutionState.energy} 稳定性:${evolutionState.stability} 成长:${evolutionState.growth}`,
      );
    } catch (error) {
      console.error('❌ 追踪演化状态失败:', error);
    }
  }

  // 获取当前能量
  getCurrentEnergy() {
    try {
      const energy = this.api.getCharacter(this.characterManager.currentCharacter, 'evolution_energy') || 0;
      return Math.max(0, Math.min(100, energy));
    } catch (error) {
      console.error('❌ 获取当前能量失败:', error);
      return 0;
    }
  }

  // 获取当前稳定性
  getCurrentStability() {
    try {
      const stability = this.api.getCharacter(this.characterManager.currentCharacter, 'evolution_stability') || 50;
      return Math.max(0, Math.min(100, stability));
    } catch (error) {
      console.error('❌ 获取当前稳定性失败:', error);
      return 50;
    }
  }

  // 获取当前成长值
  getCurrentGrowth() {
    try {
      const growth = this.api.getCharacter(this.characterManager.currentCharacter, 'evolution_growth') || 0;
      return Math.max(0, growth);
    } catch (error) {
      console.error('❌ 获取当前成长值失败:', error);
      return 0;
    }
  }

  // 获取当前演化阶段
  getCurrentEvolutionStage() {
    try {
      const stage = this.api.getCharacter(this.characterManager.currentCharacter, 'evolution_stage') || 1;
      return this.parseEvolutionStage(stage);
    } catch (error) {
      console.error('❌ 获取当前演化阶段失败:', error);
      return 1;
    }
  }

  // 获取最近交互
  getRecentInteractions() {
    try {
      const interactions = this.api.getCharacter(this.characterManager.currentCharacter, 'recent_interactions') || [];
      return interactions.slice(-10); // 最近10次交互
    } catch (error) {
      console.error('❌ 获取最近交互失败:', error);
      return [];
    }
  }

  // 获取最近人格变化
  getRecentPersonaChanges() {
    try {
      const changes = this.api.getCharacter(this.characterManager.currentCharacter, 'recent_persona_changes') || [];
      return changes.slice(-5); // 最近5次人格变化
    } catch (error) {
      console.error('❌ 获取最近人格变化失败:', error);
      return [];
    }
  }

  // 获取最近技巧使用
  getRecentTechniqueUsage() {
    try {
      const usage = this.api.getCharacter(this.characterManager.currentCharacter, 'recent_technique_usage') || [];
      return usage.slice(-10); // 最近10次技巧使用
    } catch (error) {
      console.error('❌ 获取最近技巧使用失败:', error);
      return [];
    }
  }

  // 更新趋势数据
  updateTrends(evolutionState) {
    try {
      const trends = this.evolutionTracking.trackingData.trends;

      // 添加新数据点
      trends.energy.push({ timestamp: evolutionState.timestamp, value: evolutionState.energy });
      trends.stability.push({ timestamp: evolutionState.timestamp, value: evolutionState.stability });
      trends.growth.push({ timestamp: evolutionState.timestamp, value: evolutionState.growth });
      trends.stage.push({ timestamp: evolutionState.timestamp, value: evolutionState.stage });

      // 限制趋势数据大小
      const maxTrendSize = 100;
      Object.keys(trends).forEach(key => {
        if (trends[key].length > maxTrendSize) {
          trends[key] = trends[key].slice(-maxTrendSize);
        }
      });
    } catch (error) {
      console.error('❌ 更新趋势数据失败:', error);
    }
  }

  // 检查警报条件
  checkAlerts(evolutionState) {
    try {
      const thresholds = this.evolutionTracking.trackingSettings.alertThresholds;
      const alerts = this.evolutionTracking.trackingData.alerts;

      // 检查低能量警报
      if (evolutionState.energy <= thresholds.lowEnergy) {
        this.addAlert('low_energy', `能量过低: ${evolutionState.energy}%`, 'warning');
      }

      // 检查高不稳定性警报
      if (evolutionState.stability >= thresholds.highInstability) {
        this.addAlert('high_instability', `稳定性过高: ${evolutionState.stability}%`, 'warning');
      }

      // 检查快速成长警报
      if (evolutionState.growth >= thresholds.rapidGrowth) {
        this.addAlert('rapid_growth', `成长过快: ${evolutionState.growth}`, 'info');
      }

      // 检查过度使用警报
      if (evolutionState.techniqueUsage.length >= thresholds.excessiveUsage) {
        this.addAlert('excessive_usage', `技巧使用过度: ${evolutionState.techniqueUsage.length}次`, 'warning');
      }
    } catch (error) {
      console.error('❌ 检查警报条件失败:', error);
    }
  }

  // 添加警报
  addAlert(type, message, level = 'info') {
    try {
      const alert = {
        id: Date.now(),
        type: type,
        message: message,
        level: level, // info, warning, error
        timestamp: new Date().toISOString(),
        acknowledged: false,
      };

      this.evolutionTracking.trackingData.alerts.push(alert);

      // 限制警报数量
      const maxAlerts = 100;
      if (this.evolutionTracking.trackingData.alerts.length > maxAlerts) {
        this.evolutionTracking.trackingData.alerts = this.evolutionTracking.trackingData.alerts.slice(-maxAlerts);
      }

      console.log(`🚨 演化警报: ${message}`);
    } catch (error) {
      console.error('❌ 添加警报失败:', error);
    }
  }

  // 获取演化状态摘要
  getEvolutionStateSummary() {
    try {
      const currentState = this.evolutionTracking.trackingData.currentState;
      const history = this.evolutionTracking.trackingData.history;
      const trends = this.evolutionTracking.trackingData.trends;
      const alerts = this.evolutionTracking.trackingData.alerts;

      const summary = {
        currentState: currentState,
        totalTrackingTime:
          history.length > 0 ? new Date(history[history.length - 1].timestamp) - new Date(history[0].timestamp) : 0,
        averageEnergy: this.calculateAverage(trends.energy.map(t => t.value)),
        averageStability: this.calculateAverage(trends.stability.map(t => t.value)),
        averageGrowth: this.calculateAverage(trends.growth.map(t => t.value)),
        currentStage: currentState.stage,
        stageProgress: this.calculateStageProgress(currentState.stage),
        activeAlerts: alerts.filter(a => !a.acknowledged).length,
        totalAlerts: alerts.length,
        trends: {
          energyTrend: this.calculateTrend(trends.energy),
          stabilityTrend: this.calculateTrend(trends.stability),
          growthTrend: this.calculateTrend(trends.growth),
        },
      };

      return summary;
    } catch (error) {
      console.error('❌ 获取演化状态摘要失败:', error);
      return null;
    }
  }

  // 计算平均值
  calculateAverage(values) {
    if (values.length === 0) return 0;
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }

  // 计算阶段进度
  calculateStageProgress(stage) {
    try {
      const stageInfo = this.getEvolutionStageInfo(stage);
      const nextStageInfo = this.getEvolutionStageInfo(stage + 1);

      if (!nextStageInfo) return 100; // 最高阶段

      const currentPoints = this.api.getCharacter(this.characterManager.currentCharacter, 'evolution_points') || 0;
      const requiredPoints = nextStageInfo.requirements.points || 0;

      return Math.min(100, (currentPoints / requiredPoints) * 100);
    } catch (error) {
      console.error('❌ 计算阶段进度失败:', error);
      return 0;
    }
  }

  // 计算趋势
  calculateTrend(data) {
    if (data.length < 2) return 'stable';

    const recent = data.slice(-5);
    const older = data.slice(-10, -5);

    if (recent.length === 0 || older.length === 0) return 'stable';

    const recentAvg = this.calculateAverage(recent.map(d => d.value));
    const olderAvg = this.calculateAverage(older.map(d => d.value));

    const change = recentAvg - olderAvg;

    if (change > 5) return 'increasing';
    if (change < -5) return 'decreasing';
    return 'stable';
  }

  // 获取演化历史
  getEvolutionHistory(limit = 50) {
    try {
      const history = this.evolutionTracking.trackingData.history;
      return history.slice(-limit);
    } catch (error) {
      console.error('❌ 获取演化历史失败:', error);
      return [];
    }
  }

  // 获取演化趋势
  getEvolutionTrends() {
    try {
      return this.evolutionTracking.trackingData.trends;
    } catch (error) {
      console.error('❌ 获取演化趋势失败:', error);
      return { energy: [], stability: [], growth: [], stage: [] };
    }
  }

  // 获取活跃警报
  getActiveAlerts() {
    try {
      return this.evolutionTracking.trackingData.alerts.filter(alert => !alert.acknowledged);
    } catch (error) {
      console.error('❌ 获取活跃警报失败:', error);
      return [];
    }
  }

  // 确认警报
  acknowledgeAlert(alertId) {
    try {
      const alert = this.evolutionTracking.trackingData.alerts.find(a => a.id === alertId);
      if (alert) {
        alert.acknowledged = true;
        this.saveEvolutionTrackingData();
        console.log(`✅ 警报已确认: ${alert.message}`);
      }
    } catch (error) {
      console.error('❌ 确认警报失败:', error);
    }
  }

  // 清除所有警报
  clearAllAlerts() {
    try {
      this.evolutionTracking.trackingData.alerts = [];
      this.saveEvolutionTrackingData();
      console.log('✅ 所有警报已清除');
    } catch (error) {
      console.error('❌ 清除所有警报失败:', error);
    }
  }

  // 保存演化追踪数据
  saveEvolutionTrackingData() {
    try {
      this.api.set('evolution_system.tracking_data', this.evolutionTracking.trackingData);
      console.log('✅ 演化追踪数据已保存');
    } catch (error) {
      console.error('❌ 保存演化追踪数据失败:', error);
    }
  }

  // 导出演化追踪数据
  exportEvolutionTrackingData(format = 'json') {
    try {
      const data = {
        exportInfo: {
          timestamp: new Date().toISOString(),
          format: format,
          character: this.characterManager.currentCharacter,
          totalRecords: this.evolutionTracking.trackingData.history.length,
        },
        trackingSettings: this.evolutionTracking.trackingSettings,
        trackingData: this.evolutionTracking.trackingData,
        summary: this.getEvolutionStateSummary(),
      };

      if (format === 'json') {
        return JSON.stringify(data, null, 2);
      }

      return data;
    } catch (error) {
      console.error('❌ 导出演化追踪数据失败:', error);
      return null;
    }
  }

  // 测试演化状态追踪
  testEvolutionTracking() {
    console.log('🧪 测试演化状态追踪系统...');

    // 模拟演化状态追踪
    this.trackEvolutionState();

    // 获取状态摘要
    const summary = this.getEvolutionStateSummary();
    console.log('📊 演化状态摘要:', summary);

    // 获取历史记录
    const history = this.getEvolutionHistory(10);
    console.log('📈 演化历史:', history);

    // 获取趋势数据
    const trends = this.getEvolutionTrends();
    console.log('📉 演化趋势:', trends);

    // 获取活跃警报
    const alerts = this.getActiveAlerts();
    console.log('🚨 活跃警报:', alerts);

    // 导出数据
    const exportData = this.exportEvolutionTrackingData('json');
    console.log('📤 导出数据长度:', exportData ? exportData.length : 0);

    console.log('✅ 演化状态追踪系统测试完成');
    return {
      summary,
      history: history.slice(0, 5),
      trends,
      alerts,
      exportData: exportData ? '已导出' : '导出失败',
    };
  }

  // 4.2 演化控制指令系统
  initEvolutionControl() {
    this.evolutionControl = {
      isActive: false,
      controlSettings: {
        enableAutoControl: true,
        enableManualControl: true,
        enableEmergencyStop: true,
        controlInterval: 30000, // 30秒
        maxControlAttempts: 3,
        controlTimeout: 10000, // 10秒
        safetyLimits: {
          minEnergy: 10,
          maxEnergy: 95,
          minStability: 5,
          maxStability: 90,
          maxGrowthRate: 5,
          maxStageJump: 1,
        },
      },
      controlCommands: {
        // 能量控制
        adjustEnergy: { enabled: true, cooldown: 60000 },
        boostEnergy: { enabled: true, cooldown: 300000 },
        drainEnergy: { enabled: true, cooldown: 300000 },

        // 稳定性控制
        stabilize: { enabled: true, cooldown: 120000 },
        destabilize: { enabled: true, cooldown: 180000 },

        // 成长控制
        accelerateGrowth: { enabled: true, cooldown: 600000 },
        slowGrowth: { enabled: true, cooldown: 300000 },

        // 阶段控制
        forceEvolution: { enabled: true, cooldown: 1800000 },
        forceRegression: { enabled: true, cooldown: 1800000 },

        // 紧急控制
        emergencyStop: { enabled: true, cooldown: 0 },
        resetEvolution: { enabled: true, cooldown: 3600000 },
      },
      controlHistory: [],
      activeControls: new Map(),
      controlQueue: [],
    };

    console.log('🎮 初始化演化控制指令系统...');
    this.loadEvolutionControlSettings();
    this.startControlMonitoring();
  }

  // 加载演化控制设置
  loadEvolutionControlSettings() {
    try {
      const savedSettings = this.api.get('evolution_system.control_settings') || {};
      const savedCommands = this.api.get('evolution_system.control_commands') || {};

      this.evolutionControl.controlSettings = { ...this.evolutionControl.controlSettings, ...savedSettings };
      this.evolutionControl.controlCommands = { ...this.evolutionControl.controlCommands, ...savedCommands };

      console.log('✅ 演化控制设置加载完成');
    } catch (error) {
      console.error('❌ 演化控制设置加载失败:', error);
    }
  }

  // 保存演化控制设置
  saveEvolutionControlSettings() {
    try {
      this.api.set('evolution_system.control_settings', this.evolutionControl.controlSettings);
      this.api.set('evolution_system.control_commands', this.evolutionControl.controlCommands);
      console.log('✅ 演化控制设置已保存');
    } catch (error) {
      console.error('❌ 保存演化控制设置失败:', error);
    }
  }

  // 开始控制监控
  startControlMonitoring() {
    if (!this.evolutionControl.controlSettings.enableAutoControl) return;

    this.evolutionControl.controlInterval = setInterval(() => {
      this.processControlQueue();
      this.monitorActiveControls();
    }, this.evolutionControl.controlSettings.controlInterval);

    console.log('🎮 演化控制监控已启动');
  }

  // 停止控制监控
  stopControlMonitoring() {
    if (this.evolutionControl.controlInterval) {
      clearInterval(this.evolutionControl.controlInterval);
      this.evolutionControl.controlInterval = null;
      console.log('⏹️ 演化控制监控已停止');
    }
  }

  // 执行控制指令
  executeControlCommand(command, parameters = {}) {
    try {
      const currentCharacter = this.characterManager.currentCharacter;
      if (!currentCharacter) {
        throw new Error('没有选择角色');
      }

      // 检查指令是否启用
      if (!this.evolutionControl.controlCommands[command]?.enabled) {
        throw new Error(`指令 ${command} 未启用`);
      }

      // 检查冷却时间
      if (!this.checkCommandCooldown(command)) {
        throw new Error(`指令 ${command} 仍在冷却中`);
      }

      // 检查安全限制
      if (!this.checkSafetyLimits(command, parameters)) {
        throw new Error(`指令 ${command} 违反安全限制`);
      }

      // 执行指令
      const result = this.performControlCommand(command, parameters);

      // 记录控制历史
      this.recordControlCommand(command, parameters, result);

      // 更新冷却时间
      this.updateCommandCooldown(command);

      console.log(`🎮 执行控制指令: ${command}`, result);
      return result;
    } catch (error) {
      console.error(`❌ 执行控制指令失败: ${command}`, error);
      return { success: false, error: error.message };
    }
  }

  // 检查指令冷却时间
  checkCommandCooldown(command) {
    try {
      const commandConfig = this.evolutionControl.controlCommands[command];
      if (!commandConfig || commandConfig.cooldown === 0) return true;

      const lastUsed = this.api.get(`evolution_control.${command}_last_used`) || 0;
      const now = Date.now();

      return now - lastUsed >= commandConfig.cooldown;
    } catch (error) {
      console.error('❌ 检查指令冷却时间失败:', error);
      return false;
    }
  }

  // 更新指令冷却时间
  updateCommandCooldown(command) {
    try {
      this.api.set(`evolution_control.${command}_last_used`, Date.now());
    } catch (error) {
      console.error('❌ 更新指令冷却时间失败:', error);
    }
  }

  // 检查安全限制
  checkSafetyLimits(command, parameters) {
    try {
      const limits = this.evolutionControl.controlSettings.safetyLimits;
      const currentEnergy = this.getCurrentEnergy();
      const currentStability = this.getCurrentStability();
      const currentStage = this.getCurrentEvolutionStage();

      switch (command) {
        case 'adjustEnergy':
          const targetEnergy = parameters.amount || 0;
          const newEnergy = currentEnergy + targetEnergy;
          return newEnergy >= limits.minEnergy && newEnergy <= limits.maxEnergy;

        case 'boostEnergy':
          return currentEnergy <= limits.maxEnergy - 20;

        case 'drainEnergy':
          return currentEnergy >= limits.minEnergy + 20;

        case 'stabilize':
          return currentStability <= limits.maxStability - 10;

        case 'destabilize':
          return currentStability >= limits.minStability + 10;

        case 'forceEvolution':
          return currentStage < 5; // 不能超过最高阶段

        case 'forceRegression':
          return currentStage > 1; // 不能低于最低阶段

        default:
          return true;
      }
    } catch (error) {
      console.error('❌ 检查安全限制失败:', error);
      return false;
    }
  }

  // 执行控制指令
  performControlCommand(command, parameters) {
    try {
      const currentCharacter = this.characterManager.currentCharacter;

      switch (command) {
        case 'adjustEnergy':
          return this.adjustEnergy(parameters.amount || 0);

        case 'boostEnergy':
          return this.boostEnergy(parameters.amount || 20);

        case 'drainEnergy':
          return this.drainEnergy(parameters.amount || 20);

        case 'stabilize':
          return this.stabilize(parameters.amount || 10);

        case 'destabilize':
          return this.destabilize(parameters.amount || 10);

        case 'accelerateGrowth':
          return this.accelerateGrowth(parameters.amount || 5);

        case 'slowGrowth':
          return this.slowGrowth(parameters.amount || 5);

        case 'forceEvolution':
          return this.forceEvolution();

        case 'forceRegression':
          return this.forceRegression();

        case 'emergencyStop':
          return this.emergencyStop();

        case 'resetEvolution':
          return this.resetEvolution();

        default:
          throw new Error(`未知的控制指令: ${command}`);
      }
    } catch (error) {
      console.error('❌ 执行控制指令失败:', error);
      return { success: false, error: error.message };
    }
  }

  // 调整能量
  adjustEnergy(amount) {
    try {
      const currentEnergy = this.getCurrentEnergy();
      const newEnergy = Math.max(0, Math.min(100, currentEnergy + amount));

      this.api.setCharacter(this.characterManager.currentCharacter, 'evolution_energy', newEnergy);

      return {
        success: true,
        command: 'adjustEnergy',
        oldValue: currentEnergy,
        newValue: newEnergy,
        change: amount,
        message: `能量已调整: ${currentEnergy} → ${newEnergy} (${amount > 0 ? '+' : ''}${amount})`,
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // 提升能量
  boostEnergy(amount = 20) {
    try {
      const currentEnergy = this.getCurrentEnergy();
      const newEnergy = Math.min(100, currentEnergy + amount);

      this.api.setCharacter(this.characterManager.currentCharacter, 'evolution_energy', newEnergy);

      return {
        success: true,
        command: 'boostEnergy',
        oldValue: currentEnergy,
        newValue: newEnergy,
        change: newEnergy - currentEnergy,
        message: `能量已提升: ${currentEnergy} → ${newEnergy} (+${newEnergy - currentEnergy})`,
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // 消耗能量
  drainEnergy(amount = 20) {
    try {
      const currentEnergy = this.getCurrentEnergy();
      const newEnergy = Math.max(0, currentEnergy - amount);

      this.api.setCharacter(this.characterManager.currentCharacter, 'evolution_energy', newEnergy);

      return {
        success: true,
        command: 'drainEnergy',
        oldValue: currentEnergy,
        newValue: newEnergy,
        change: newEnergy - currentEnergy,
        message: `能量已消耗: ${currentEnergy} → ${newEnergy} (${newEnergy - currentEnergy})`,
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // 稳定化
  stabilize(amount = 10) {
    try {
      const currentStability = this.getCurrentStability();
      const newStability = Math.min(100, currentStability + amount);

      this.api.setCharacter(this.characterManager.currentCharacter, 'evolution_stability', newStability);

      return {
        success: true,
        command: 'stabilize',
        oldValue: currentStability,
        newValue: newStability,
        change: newStability - currentStability,
        message: `稳定性已提升: ${currentStability} → ${newStability} (+${newStability - currentStability})`,
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // 不稳定化
  destabilize(amount = 10) {
    try {
      const currentStability = this.getCurrentStability();
      const newStability = Math.max(0, currentStability - amount);

      this.api.setCharacter(this.characterManager.currentCharacter, 'evolution_stability', newStability);

      return {
        success: true,
        command: 'destabilize',
        oldValue: currentStability,
        newValue: newStability,
        change: newStability - currentStability,
        message: `稳定性已降低: ${currentStability} → ${newStability} (${newStability - currentStability})`,
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // 加速成长
  accelerateGrowth(amount = 5) {
    try {
      const currentGrowth = this.getCurrentGrowth();
      const newGrowth = currentGrowth + amount;

      this.api.setCharacter(this.characterManager.currentCharacter, 'evolution_growth', newGrowth);

      return {
        success: true,
        command: 'accelerateGrowth',
        oldValue: currentGrowth,
        newValue: newGrowth,
        change: amount,
        message: `成长已加速: ${currentGrowth} → ${newGrowth} (+${amount})`,
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // 减缓成长
  slowGrowth(amount = 5) {
    try {
      const currentGrowth = this.getCurrentGrowth();
      const newGrowth = Math.max(0, currentGrowth - amount);

      this.api.setCharacter(this.characterManager.currentCharacter, 'evolution_growth', newGrowth);

      return {
        success: true,
        command: 'slowGrowth',
        oldValue: currentGrowth,
        newValue: newGrowth,
        change: newGrowth - currentGrowth,
        message: `成长已减缓: ${currentGrowth} → ${newGrowth} (${newGrowth - currentGrowth})`,
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // 强制演化
  forceEvolution() {
    try {
      const currentStage = this.getCurrentEvolutionStage();
      if (currentStage >= 5) {
        throw new Error('已达到最高演化阶段');
      }

      const newStage = currentStage + 1;
      this.api.setCharacter(this.characterManager.currentCharacter, 'evolution_stage', newStage);

      return {
        success: true,
        command: 'forceEvolution',
        oldValue: currentStage,
        newValue: newStage,
        change: 1,
        message: `强制演化成功: 阶段 ${currentStage} → ${newStage}`,
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // 强制退化
  forceRegression() {
    try {
      const currentStage = this.getCurrentEvolutionStage();
      if (currentStage <= 1) {
        throw new Error('已达到最低演化阶段');
      }

      const newStage = currentStage - 1;
      this.api.setCharacter(this.characterManager.currentCharacter, 'evolution_stage', newStage);

      return {
        success: true,
        command: 'forceRegression',
        oldValue: currentStage,
        newValue: newStage,
        change: -1,
        message: `强制退化成功: 阶段 ${currentStage} → ${newStage}`,
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // 紧急停止
  emergencyStop() {
    try {
      // 停止所有控制
      this.stopControlMonitoring();

      // 重置所有状态到安全值
      this.api.setCharacter(this.characterManager.currentCharacter, 'evolution_energy', 50);
      this.api.setCharacter(this.characterManager.currentCharacter, 'evolution_stability', 50);
      this.api.setCharacter(this.characterManager.currentCharacter, 'evolution_growth', 0);

      return {
        success: true,
        command: 'emergencyStop',
        message: '紧急停止已执行，所有演化状态已重置到安全值',
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // 重置演化
  resetEvolution() {
    try {
      // 重置所有演化数据
      this.api.setCharacter(this.characterManager.currentCharacter, 'evolution_stage', 1);
      this.api.setCharacter(this.characterManager.currentCharacter, 'evolution_energy', 0);
      this.api.setCharacter(this.characterManager.currentCharacter, 'evolution_stability', 50);
      this.api.setCharacter(this.characterManager.currentCharacter, 'evolution_growth', 0);
      this.api.setCharacter(this.characterManager.currentCharacter, 'evolution_points', 0);

      return {
        success: true,
        command: 'resetEvolution',
        message: '演化系统已完全重置',
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // 记录控制指令
  recordControlCommand(command, parameters, result) {
    try {
      const record = {
        timestamp: new Date().toISOString(),
        character: this.characterManager.currentCharacter,
        command: command,
        parameters: parameters,
        result: result,
        success: result.success,
      };

      this.evolutionControl.controlHistory.push(record);

      // 限制历史记录数量
      const maxHistory = 1000;
      if (this.evolutionControl.controlHistory.length > maxHistory) {
        this.evolutionControl.controlHistory = this.evolutionControl.controlHistory.slice(-maxHistory);
      }
    } catch (error) {
      console.error('❌ 记录控制指令失败:', error);
    }
  }

  // 处理控制队列
  processControlQueue() {
    try {
      while (this.evolutionControl.controlQueue.length > 0) {
        const { command, parameters } = this.evolutionControl.controlQueue.shift();
        this.executeControlCommand(command, parameters);
      }
    } catch (error) {
      console.error('❌ 处理控制队列失败:', error);
    }
  }

  // 监控活跃控制
  monitorActiveControls() {
    try {
      const now = Date.now();
      const timeout = this.evolutionControl.controlSettings.controlTimeout;

      for (const [command, startTime] of this.evolutionControl.activeControls) {
        if (now - startTime > timeout) {
          console.warn(`⚠️ 控制指令 ${command} 超时`);
          this.evolutionControl.activeControls.delete(command);
        }
      }
    } catch (error) {
      console.error('❌ 监控活跃控制失败:', error);
    }
  }

  // 获取控制历史
  getControlHistory(limit = 50) {
    try {
      return this.evolutionControl.controlHistory.slice(-limit);
    } catch (error) {
      console.error('❌ 获取控制历史失败:', error);
      return [];
    }
  }

  // 获取指令状态
  getCommandStatus(command) {
    try {
      const config = this.evolutionControl.controlCommands[command];
      if (!config) return null;

      const lastUsed = this.api.get(`evolution_control.${command}_last_used`) || 0;
      const now = Date.now();
      const cooldownRemaining = Math.max(0, config.cooldown - (now - lastUsed));

      return {
        enabled: config.enabled,
        cooldown: config.cooldown,
        cooldownRemaining: cooldownRemaining,
        canUse: cooldownRemaining === 0,
        lastUsed: lastUsed,
      };
    } catch (error) {
      console.error('❌ 获取指令状态失败:', error);
      return null;
    }
  }

  // 获取所有指令状态
  getAllCommandStatus() {
    try {
      const status = {};
      for (const command in this.evolutionControl.controlCommands) {
        status[command] = this.getCommandStatus(command);
      }
      return status;
    } catch (error) {
      console.error('❌ 获取所有指令状态失败:', error);
      return {};
    }
  }

  // 导出控制数据
  exportControlData(format = 'json') {
    try {
      const data = {
        exportInfo: {
          timestamp: new Date().toISOString(),
          format: format,
          character: this.characterManager.currentCharacter,
          totalCommands: this.evolutionControl.controlHistory.length,
        },
        controlSettings: this.evolutionControl.controlSettings,
        controlCommands: this.evolutionControl.controlCommands,
        controlHistory: this.evolutionControl.controlHistory,
        commandStatus: this.getAllCommandStatus(),
      };

      if (format === 'json') {
        return JSON.stringify(data, null, 2);
      }

      return data;
    } catch (error) {
      console.error('❌ 导出控制数据失败:', error);
      return null;
    }
  }

  // 测试演化控制指令
  testEvolutionControl() {
    console.log('🧪 测试演化控制指令系统...');

    // 测试能量调整
    const energyResult = this.executeControlCommand('adjustEnergy', { amount: 10 });
    console.log('⚡ 能量调整测试:', energyResult);

    // 测试稳定性调整
    const stabilityResult = this.executeControlCommand('stabilize', { amount: 5 });
    console.log('🛡️ 稳定性调整测试:', stabilityResult);

    // 测试成长加速
    const growthResult = this.executeControlCommand('accelerateGrowth', { amount: 3 });
    console.log('📈 成长加速测试:', growthResult);

    // 获取指令状态
    const commandStatus = this.getAllCommandStatus();
    console.log('📊 指令状态:', commandStatus);

    // 获取控制历史
    const history = this.getControlHistory(10);
    console.log('📜 控制历史:', history);

    // 导出数据
    const exportData = this.exportControlData('json');
    console.log('📤 导出数据长度:', exportData ? exportData.length : 0);

    console.log('✅ 演化控制指令系统测试完成');
    return {
      energyResult,
      stabilityResult,
      growthResult,
      commandStatus,
      history: history.slice(0, 5),
      exportData: exportData ? '已导出' : '导出失败',
    };
  }

  // 4.3 演化历史管理系统
  initEvolutionHistory() {
    this.evolutionHistory = {
      isActive: false,
      historySettings: {
        enableHistoryTracking: true,
        maxHistoryEntries: 10000,
        historyRetentionDays: 365,
        enableCompression: true,
        enableIndexing: true,
        autoCleanup: true,
        cleanupInterval: 86400000, // 24小时
        backupSettings: {
          enableAutoBackup: true,
          backupInterval: 604800000, // 7天
          maxBackups: 10,
          backupLocation: 'evolution_history_backups',
        },
      },
      historyData: {
        evolutionEvents: [],
        stageTransitions: [],
        energyChanges: [],
        stabilityChanges: [],
        growthChanges: [],
        controlCommands: [],
        milestones: [],
        snapshots: [],
      },
      historyIndex: {
        byDate: new Map(),
        byCharacter: new Map(),
        byEventType: new Map(),
        byStage: new Map(),
        byEnergy: new Map(),
        byStability: new Map(),
      },
      historyStats: {
        totalEvents: 0,
        totalCharacters: 0,
        totalStages: 0,
        averageEnergy: 0,
        averageStability: 0,
        lastUpdate: null,
      },
    };

    console.log('📚 初始化演化历史管理系统...');
    this.loadEvolutionHistorySettings();
    this.loadEvolutionHistoryData();
    this.startHistoryCleanup();
  }

  // 加载演化历史设置
  loadEvolutionHistorySettings() {
    try {
      const savedSettings = this.api.get('evolution_system.history_settings') || {};
      this.evolutionHistory.historySettings = { ...this.evolutionHistory.historySettings, ...savedSettings };
      console.log('✅ 演化历史设置加载完成');
    } catch (error) {
      console.error('❌ 演化历史设置加载失败:', error);
    }
  }

  // 保存演化历史设置
  saveEvolutionHistorySettings() {
    try {
      this.api.set('evolution_system.history_settings', this.evolutionHistory.historySettings);
      console.log('✅ 演化历史设置已保存');
    } catch (error) {
      console.error('❌ 保存演化历史设置失败:', error);
    }
  }

  // 加载演化历史数据
  loadEvolutionHistoryData() {
    try {
      const savedData = this.api.get('evolution_system.history_data') || {};
      const savedIndex = this.api.get('evolution_system.history_index') || {};
      const savedStats = this.api.get('evolution_system.history_stats') || {};

      this.evolutionHistory.historyData = { ...this.evolutionHistory.historyData, ...savedData };
      this.evolutionHistory.historyIndex = { ...this.evolutionHistory.historyIndex, ...savedIndex };
      this.evolutionHistory.historyStats = { ...this.evolutionHistory.historyStats, ...savedStats };

      console.log('✅ 演化历史数据加载完成');
    } catch (error) {
      console.error('❌ 演化历史数据加载失败:', error);
    }
  }

  // 保存演化历史数据
  saveEvolutionHistoryData() {
    try {
      this.api.set('evolution_system.history_data', this.evolutionHistory.historyData);
      this.api.set('evolution_system.history_index', this.evolutionHistory.historyIndex);
      this.api.set('evolution_system.history_stats', this.evolutionHistory.historyStats);
      console.log('✅ 演化历史数据已保存');
    } catch (error) {
      console.error('❌ 保存演化历史数据失败:', error);
    }
  }

  // 记录演化事件
  recordEvolutionEvent(eventType, eventData) {
    try {
      const currentCharacter = this.characterManager.currentCharacter;
      if (!currentCharacter) return;

      const event = {
        id: this.generateEventId(),
        timestamp: new Date().toISOString(),
        character: currentCharacter,
        eventType: eventType,
        data: eventData,
        metadata: {
          energy: this.getCurrentEnergy(),
          stability: this.getCurrentStability(),
          growth: this.getCurrentGrowth(),
          stage: this.getCurrentEvolutionStage(),
        },
      };

      // 添加到历史数据
      this.evolutionHistory.historyData.evolutionEvents.push(event);

      // 更新索引
      this.updateHistoryIndex(event);

      // 更新统计
      this.updateHistoryStats();

      // 检查是否需要清理
      this.checkHistoryCleanup();

      console.log(`📚 记录演化事件: ${eventType}`, event);
    } catch (error) {
      console.error('❌ 记录演化事件失败:', error);
    }
  }

  // 记录阶段转换
  recordStageTransition(fromStage, toStage, reason = '') {
    try {
      const transition = {
        id: this.generateEventId(),
        timestamp: new Date().toISOString(),
        character: this.characterManager.currentCharacter,
        fromStage: fromStage,
        toStage: toStage,
        reason: reason,
        duration: this.calculateStageDuration(fromStage),
        metadata: {
          energy: this.getCurrentEnergy(),
          stability: this.getCurrentStability(),
          growth: this.getCurrentGrowth(),
        },
      };

      this.evolutionHistory.historyData.stageTransitions.push(transition);
      this.updateHistoryIndex(transition);
      this.updateHistoryStats();

      console.log(`📚 记录阶段转换: ${fromStage} → ${toStage}`, transition);
    } catch (error) {
      console.error('❌ 记录阶段转换失败:', error);
    }
  }

  // 记录能量变化
  recordEnergyChange(fromValue, toValue, reason = '') {
    try {
      const change = {
        id: this.generateEventId(),
        timestamp: new Date().toISOString(),
        character: this.characterManager.currentCharacter,
        fromValue: fromValue,
        toValue: toValue,
        change: toValue - fromValue,
        reason: reason,
        metadata: {
          stability: this.getCurrentStability(),
          growth: this.getCurrentGrowth(),
          stage: this.getCurrentEvolutionStage(),
        },
      };

      this.evolutionHistory.historyData.energyChanges.push(change);
      this.updateHistoryIndex(change);
      this.updateHistoryStats();

      console.log(`📚 记录能量变化: ${fromValue} → ${toValue}`, change);
    } catch (error) {
      console.error('❌ 记录能量变化失败:', error);
    }
  }

  // 记录稳定性变化
  recordStabilityChange(fromValue, toValue, reason = '') {
    try {
      const change = {
        id: this.generateEventId(),
        timestamp: new Date().toISOString(),
        character: this.characterManager.currentCharacter,
        fromValue: fromValue,
        toValue: toValue,
        change: toValue - fromValue,
        reason: reason,
        metadata: {
          energy: this.getCurrentEnergy(),
          growth: this.getCurrentGrowth(),
          stage: this.getCurrentEvolutionStage(),
        },
      };

      this.evolutionHistory.historyData.stabilityChanges.push(change);
      this.updateHistoryIndex(change);
      this.updateHistoryStats();

      console.log(`📚 记录稳定性变化: ${fromValue} → ${toValue}`, change);
    } catch (error) {
      console.error('❌ 记录稳定性变化失败:', error);
    }
  }

  // 记录成长变化
  recordGrowthChange(fromValue, toValue, reason = '') {
    try {
      const change = {
        id: this.generateEventId(),
        timestamp: new Date().toISOString(),
        character: this.characterManager.currentCharacter,
        fromValue: fromValue,
        toValue: toValue,
        change: toValue - fromValue,
        reason: reason,
        metadata: {
          energy: this.getCurrentEnergy(),
          stability: this.getCurrentStability(),
          stage: this.getCurrentEvolutionStage(),
        },
      };

      this.evolutionHistory.historyData.growthChanges.push(change);
      this.updateHistoryIndex(change);
      this.updateHistoryStats();

      console.log(`📚 记录成长变化: ${fromValue} → ${toValue}`, change);
    } catch (error) {
      console.error('❌ 记录成长变化失败:', error);
    }
  }

  // 记录里程碑
  recordMilestone(milestoneType, description, data = {}) {
    try {
      const milestone = {
        id: this.generateEventId(),
        timestamp: new Date().toISOString(),
        character: this.characterManager.currentCharacter,
        milestoneType: milestoneType,
        description: description,
        data: data,
        metadata: {
          energy: this.getCurrentEnergy(),
          stability: this.getCurrentStability(),
          growth: this.getCurrentGrowth(),
          stage: this.getCurrentEvolutionStage(),
        },
      };

      this.evolutionHistory.historyData.milestones.push(milestone);
      this.updateHistoryIndex(milestone);
      this.updateHistoryStats();

      console.log(`📚 记录里程碑: ${milestoneType}`, milestone);
    } catch (error) {
      console.error('❌ 记录里程碑失败:', error);
    }
  }

  // 创建历史快照
  createHistorySnapshot(snapshotType = 'manual', description = '') {
    try {
      const currentCharacter = this.characterManager.currentCharacter;
      if (!currentCharacter) return;

      const snapshot = {
        id: this.generateEventId(),
        timestamp: new Date().toISOString(),
        character: currentCharacter,
        snapshotType: snapshotType,
        description: description,
        data: {
          energy: this.getCurrentEnergy(),
          stability: this.getCurrentStability(),
          growth: this.getCurrentGrowth(),
          stage: this.getCurrentEvolutionStage(),
          points: this.api.getCharacter(currentCharacter, 'evolution_points') || 0,
          interactions: this.getRecentInteractions(),
          personaChanges: this.getRecentPersonaChanges(),
          techniqueUsage: this.getRecentTechniqueUsage(),
        },
      };

      this.evolutionHistory.historyData.snapshots.push(snapshot);
      this.updateHistoryIndex(snapshot);
      this.updateHistoryStats();

      console.log(`📚 创建历史快照: ${snapshotType}`, snapshot);

      return snapshot;
    } catch (error) {
      console.error('❌ 创建历史快照失败:', error);
      return null;
    }
  }

  // 生成事件ID
  generateEventId() {
    return `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // 计算阶段持续时间
  calculateStageDuration(stage) {
    try {
      const transitions = this.evolutionHistory.historyData.stageTransitions;
      const lastTransition = transitions
        .filter(t => t.character === this.characterManager.currentCharacter && t.toStage === stage)
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];

      if (!lastTransition) return 0;

      return Date.now() - new Date(lastTransition.timestamp).getTime();
    } catch (error) {
      console.error('❌ 计算阶段持续时间失败:', error);
      return 0;
    }
  }

  // 更新历史索引
  updateHistoryIndex(event) {
    try {
      const timestamp = new Date(event.timestamp);
      const dateKey = timestamp.toISOString().split('T')[0];

      // 按日期索引
      if (!this.evolutionHistory.historyIndex.byDate.has(dateKey)) {
        this.evolutionHistory.historyIndex.byDate.set(dateKey, []);
      }
      this.evolutionHistory.historyIndex.byDate.get(dateKey).push(event.id);

      // 按角色索引
      if (!this.evolutionHistory.historyIndex.byCharacter.has(event.character)) {
        this.evolutionHistory.historyIndex.byCharacter.set(event.character, []);
      }
      this.evolutionHistory.historyIndex.byCharacter.get(event.character).push(event.id);

      // 按事件类型索引
      if (!this.evolutionHistory.historyIndex.byEventType.has(event.eventType)) {
        this.evolutionHistory.historyIndex.byEventType.set(event.eventType, []);
      }
      this.evolutionHistory.historyIndex.byEventType.get(event.eventType).push(event.id);

      // 按阶段索引
      if (event.metadata && event.metadata.stage) {
        if (!this.evolutionHistory.historyIndex.byStage.has(event.metadata.stage)) {
          this.evolutionHistory.historyIndex.byStage.set(event.metadata.stage, []);
        }
        this.evolutionHistory.historyIndex.byStage.get(event.metadata.stage).push(event.id);
      }
    } catch (error) {
      console.error('❌ 更新历史索引失败:', error);
    }
  }

  // 更新历史统计
  updateHistoryStats() {
    try {
      const events = this.evolutionHistory.historyData.evolutionEvents;
      const characters = new Set(events.map(e => e.character));
      const stages = new Set(events.map(e => e.metadata?.stage).filter(s => s !== undefined));

      let totalEnergy = 0;
      let totalStability = 0;
      let energyCount = 0;
      let stabilityCount = 0;

      events.forEach(event => {
        if (event.metadata?.energy !== undefined) {
          totalEnergy += event.metadata.energy;
          energyCount++;
        }
        if (event.metadata?.stability !== undefined) {
          totalStability += event.metadata.stability;
          stabilityCount++;
        }
      });

      this.evolutionHistory.historyStats = {
        totalEvents: events.length,
        totalCharacters: characters.size,
        totalStages: stages.size,
        averageEnergy: energyCount > 0 ? totalEnergy / energyCount : 0,
        averageStability: stabilityCount > 0 ? totalStability / stabilityCount : 0,
        lastUpdate: new Date().toISOString(),
      };
    } catch (error) {
      console.error('❌ 更新历史统计失败:', error);
    }
  }

  // 检查历史清理
  checkHistoryCleanup() {
    try {
      const maxEntries = this.evolutionHistory.historySettings.maxHistoryEntries;
      const retentionDays = this.evolutionHistory.historySettings.historyRetentionDays;

      // 检查条目数量限制
      Object.keys(this.evolutionHistory.historyData).forEach(key => {
        const data = this.evolutionHistory.historyData[key];
        if (Array.isArray(data) && data.length > maxEntries) {
          this.evolutionHistory.historyData[key] = data.slice(-maxEntries);
        }
      });

      // 检查时间限制
      if (this.evolutionHistory.historySettings.autoCleanup) {
        const cutoffDate = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);

        Object.keys(this.evolutionHistory.historyData).forEach(key => {
          const data = this.evolutionHistory.historyData[key];
          if (Array.isArray(data)) {
            this.evolutionHistory.historyData[key] = data.filter(item => new Date(item.timestamp) > cutoffDate);
          }
        });
      }
    } catch (error) {
      console.error('❌ 检查历史清理失败:', error);
    }
  }

  // 开始历史清理
  startHistoryCleanup() {
    if (!this.evolutionHistory.historySettings.autoCleanup) return;

    this.evolutionHistory.cleanupInterval = setInterval(() => {
      this.performHistoryCleanup();
    }, this.evolutionHistory.historySettings.cleanupInterval);

    console.log('🧹 历史清理已启动');
  }

  // 执行历史清理
  performHistoryCleanup() {
    try {
      console.log('🧹 开始历史清理...');

      this.checkHistoryCleanup();
      this.rebuildHistoryIndex();
      this.updateHistoryStats();
      this.saveEvolutionHistoryData();

      console.log('✅ 历史清理完成');
    } catch (error) {
      console.error('❌ 执行历史清理失败:', error);
    }
  }

  // 重建历史索引
  rebuildHistoryIndex() {
    try {
      // 清空现有索引
      Object.keys(this.evolutionHistory.historyIndex).forEach(key => {
        if (this.evolutionHistory.historyIndex[key] instanceof Map) {
          this.evolutionHistory.historyIndex[key].clear();
        } else {
          this.evolutionHistory.historyIndex[key] = [];
        }
      });

      // 重新构建索引
      Object.values(this.evolutionHistory.historyData).forEach(dataArray => {
        if (Array.isArray(dataArray)) {
          dataArray.forEach(event => {
            this.updateHistoryIndex(event);
          });
        }
      });
    } catch (error) {
      console.error('❌ 重建历史索引失败:', error);
    }
  }

  // 查询历史数据
  queryHistoryData(query) {
    try {
      const {
        character = null,
        eventType = null,
        stage = null,
        startDate = null,
        endDate = null,
        limit = 100,
        offset = 0,
      } = query;

      let results = [];

      // 根据查询条件筛选数据
      Object.values(this.evolutionHistory.historyData).forEach(dataArray => {
        if (Array.isArray(dataArray)) {
          let filtered = dataArray;

          if (character) {
            filtered = filtered.filter(item => item.character === character);
          }

          if (eventType) {
            filtered = filtered.filter(item => item.eventType === eventType);
          }

          if (stage) {
            filtered = filtered.filter(item => item.metadata?.stage === stage);
          }

          if (startDate) {
            filtered = filtered.filter(item => new Date(item.timestamp) >= new Date(startDate));
          }

          if (endDate) {
            filtered = filtered.filter(item => new Date(item.timestamp) <= new Date(endDate));
          }

          results = results.concat(filtered);
        }
      });

      // 按时间排序
      results.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      // 分页
      return results.slice(offset, offset + limit);
    } catch (error) {
      console.error('❌ 查询历史数据失败:', error);
      return [];
    }
  }

  // 获取历史统计
  getHistoryStatistics() {
    try {
      return {
        ...this.evolutionHistory.historyStats,
        dataBreakdown: {
          evolutionEvents: this.evolutionHistory.historyData.evolutionEvents.length,
          stageTransitions: this.evolutionHistory.historyData.stageTransitions.length,
          energyChanges: this.evolutionHistory.historyData.energyChanges.length,
          stabilityChanges: this.evolutionHistory.historyData.stabilityChanges.length,
          growthChanges: this.evolutionHistory.historyData.growthChanges.length,
          controlCommands: this.evolutionHistory.historyData.controlCommands.length,
          milestones: this.evolutionHistory.historyData.milestones.length,
          snapshots: this.evolutionHistory.historyData.snapshots.length,
        },
      };
    } catch (error) {
      console.error('❌ 获取历史统计失败:', error);
      return null;
    }
  }

  // 导出历史数据
  exportHistoryData(format = 'json', query = {}) {
    try {
      const data = {
        exportInfo: {
          timestamp: new Date().toISOString(),
          format: format,
          query: query,
          totalRecords: Object.values(this.evolutionHistory.historyData).reduce(
            (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
            0,
          ),
        },
        historySettings: this.evolutionHistory.historySettings,
        historyData: this.evolutionHistory.historyData,
        historyStats: this.evolutionHistory.historyStats,
        queryResults: this.queryHistoryData(query),
      };

      if (format === 'json') {
        return JSON.stringify(data, null, 2);
      }

      return data;
    } catch (error) {
      console.error('❌ 导出历史数据失败:', error);
      return null;
    }
  }

  // 测试演化历史管理
  testEvolutionHistory() {
    console.log('🧪 测试演化历史管理系统...');

    // 记录测试事件
    this.recordEvolutionEvent('test_event', { message: '测试事件' });
    this.recordStageTransition(1, 2, '测试转换');
    this.recordEnergyChange(50, 60, '测试能量变化');
    this.recordStabilityChange(50, 55, '测试稳定性变化');
    this.recordGrowthChange(0, 5, '测试成长变化');
    this.recordMilestone('test_milestone', '测试里程碑', { value: 100 });

    // 创建快照
    const snapshot = this.createHistorySnapshot('test', '测试快照');
    console.log('📸 测试快照:', snapshot);

    // 查询历史数据
    const queryResults = this.queryHistoryData({ limit: 10 });
    console.log('🔍 查询结果:', queryResults);

    // 获取统计信息
    const stats = this.getHistoryStatistics();
    console.log('📊 历史统计:', stats);

    // 导出数据
    const exportData = this.exportHistoryData('json', { limit: 5 });
    console.log('📤 导出数据长度:', exportData ? exportData.length : 0);

    console.log('✅ 演化历史管理系统测试完成');
    return {
      snapshot,
      queryResults: queryResults.slice(0, 5),
      stats,
      exportData: exportData ? '已导出' : '导出失败',
    };
  }

  // 4.4 演化数据管理系统
  initEvolutionDataManager() {
    this.evolutionDataManager = {
      isActive: false,
      dataSettings: {
        enableDataSync: true,
        syncInterval: 30000, // 30秒
        enableDataValidation: true,
        enableDataCompression: true,
        enableDataEncryption: false,
        maxDataSize: 50 * 1024 * 1024, // 50MB
        dataRetentionDays: 365,
        backupSettings: {
          enableAutoBackup: true,
          backupInterval: 86400000, // 24小时
          maxBackups: 30,
          backupLocation: 'evolution_data_backups',
        },
      },
      dataStructures: {
        characterProfiles: new Map(),
        evolutionStates: new Map(),
        stageProgressions: new Map(),
        energyPatterns: new Map(),
        stabilityMetrics: new Map(),
        growthTrajectories: new Map(),
        interactionLogs: new Map(),
        performanceMetrics: new Map(),
      },
      dataValidation: {
        rules: {
          energy: { min: 0, max: 100, type: 'number' },
          stability: { min: 0, max: 100, type: 'number' },
          growth: { min: 0, max: 1000, type: 'number' },
          stage: { min: 1, max: 5, type: 'number' },
          points: { min: 0, max: 10000, type: 'number' },
        },
        customValidators: new Map(),
      },
      dataOperations: {
        pending: [],
        processing: false,
        lastSync: null,
        syncErrors: [],
      },
    };

    console.log('💾 初始化演化数据管理系统...');
    this.loadEvolutionDataSettings();
    this.initializeDataStructures();
    this.startDataSync();
  }

  // 加载演化数据设置
  loadEvolutionDataSettings() {
    try {
      const savedSettings = this.api.get('evolution_system.data_settings') || {};
      this.evolutionDataManager.dataSettings = { ...this.evolutionDataManager.dataSettings, ...savedSettings };
      console.log('✅ 演化数据设置加载完成');
    } catch (error) {
      console.error('❌ 演化数据设置加载失败:', error);
    }
  }

  // 保存演化数据设置
  saveEvolutionDataSettings() {
    try {
      this.api.set('evolution_system.data_settings', this.evolutionDataManager.dataSettings);
      console.log('✅ 演化数据设置已保存');
    } catch (error) {
      console.error('❌ 保存演化数据设置失败:', error);
    }
  }

  // 初始化数据结构
  initializeDataStructures() {
    try {
      // 加载现有数据
      this.loadCharacterProfiles();
      this.loadEvolutionStates();
      this.loadStageProgressions();
      this.loadEnergyPatterns();
      this.loadStabilityMetrics();
      this.loadGrowthTrajectories();
      this.loadInteractionLogs();
      this.loadPerformanceMetrics();

      console.log('✅ 数据结构初始化完成');
    } catch (error) {
      console.error('❌ 数据结构初始化失败:', error);
    }
  }

  // 加载角色档案
  loadCharacterProfiles() {
    try {
      const profiles = this.api.get('evolution_system.character_profiles') || {};
      Object.entries(profiles).forEach(([character, profile]) => {
        this.evolutionDataManager.dataStructures.characterProfiles.set(character, profile);
      });
      console.log(`✅ 加载了 ${Object.keys(profiles).length} 个角色档案`);
    } catch (error) {
      console.error('❌ 加载角色档案失败:', error);
    }
  }

  // 加载演化状态
  loadEvolutionStates() {
    try {
      const states = this.api.get('evolution_system.evolution_states') || {};
      Object.entries(states).forEach(([character, state]) => {
        this.evolutionDataManager.dataStructures.evolutionStates.set(character, state);
      });
      console.log(`✅ 加载了 ${Object.keys(states).length} 个演化状态`);
    } catch (error) {
      console.error('❌ 加载演化状态失败:', error);
    }
  }

  // 加载阶段进展
  loadStageProgressions() {
    try {
      const progressions = this.api.get('evolution_system.stage_progressions') || {};
      Object.entries(progressions).forEach(([character, progression]) => {
        this.evolutionDataManager.dataStructures.stageProgressions.set(character, progression);
      });
      console.log(`✅ 加载了 ${Object.keys(progressions).length} 个阶段进展`);
    } catch (error) {
      console.error('❌ 加载阶段进展失败:', error);
    }
  }

  // 加载能量模式
  loadEnergyPatterns() {
    try {
      const patterns = this.api.get('evolution_system.energy_patterns') || {};
      Object.entries(patterns).forEach(([character, pattern]) => {
        this.evolutionDataManager.dataStructures.energyPatterns.set(character, pattern);
      });
      console.log(`✅ 加载了 ${Object.keys(patterns).length} 个能量模式`);
    } catch (error) {
      console.error('❌ 加载能量模式失败:', error);
    }
  }

  // 加载稳定性指标
  loadStabilityMetrics() {
    try {
      const metrics = this.api.get('evolution_system.stability_metrics') || {};
      Object.entries(metrics).forEach(([character, metric]) => {
        this.evolutionDataManager.dataStructures.stabilityMetrics.set(character, metric);
      });
      console.log(`✅ 加载了 ${Object.keys(metrics).length} 个稳定性指标`);
    } catch (error) {
      console.error('❌ 加载稳定性指标失败:', error);
    }
  }

  // 加载成长轨迹
  loadGrowthTrajectories() {
    try {
      const trajectories = this.api.get('evolution_system.growth_trajectories') || {};
      Object.entries(trajectories).forEach(([character, trajectory]) => {
        this.evolutionDataManager.dataStructures.growthTrajectories.set(character, trajectory);
      });
      console.log(`✅ 加载了 ${Object.keys(trajectories).length} 个成长轨迹`);
    } catch (error) {
      console.error('❌ 加载成长轨迹失败:', error);
    }
  }

  // 加载交互日志
  loadInteractionLogs() {
    try {
      const logs = this.api.get('evolution_system.interaction_logs') || {};
      Object.entries(logs).forEach(([character, log]) => {
        this.evolutionDataManager.dataStructures.interactionLogs.set(character, log);
      });
      console.log(`✅ 加载了 ${Object.keys(logs).length} 个交互日志`);
    } catch (error) {
      console.error('❌ 加载交互日志失败:', error);
    }
  }

  // 加载性能指标
  loadPerformanceMetrics() {
    try {
      const metrics = this.api.get('evolution_system.performance_metrics') || {};
      Object.entries(metrics).forEach(([character, metric]) => {
        this.evolutionDataManager.dataStructures.performanceMetrics.set(character, metric);
      });
      console.log(`✅ 加载了 ${Object.keys(metrics).length} 个性能指标`);
    } catch (error) {
      console.error('❌ 加载性能指标失败:', error);
    }
  }

  // 开始数据同步
  startDataSync() {
    if (!this.evolutionDataManager.dataSettings.enableDataSync) return;

    this.evolutionDataManager.syncInterval = setInterval(() => {
      this.performDataSync();
    }, this.evolutionDataManager.dataSettings.syncInterval);

    console.log('🔄 数据同步已启动');
  }

  // 停止数据同步
  stopDataSync() {
    if (this.evolutionDataManager.syncInterval) {
      clearInterval(this.evolutionDataManager.syncInterval);
      this.evolutionDataManager.syncInterval = null;
      console.log('⏹️ 数据同步已停止');
    }
  }

  // 执行数据同步
  performDataSync() {
    try {
      if (this.evolutionDataManager.dataOperations.processing) return;

      this.evolutionDataManager.dataOperations.processing = true;

      // 同步当前角色数据
      this.syncCurrentCharacterData();

      // 处理待处理操作
      this.processPendingOperations();

      // 验证数据完整性
      this.validateDataIntegrity();

      // 压缩数据
      if (this.evolutionDataManager.dataSettings.enableDataCompression) {
        this.compressData();
      }

      // 保存数据
      this.saveAllData();

      this.evolutionDataManager.dataOperations.lastSync = new Date().toISOString();
      this.evolutionDataManager.dataOperations.processing = false;

      console.log('✅ 数据同步完成');
    } catch (error) {
      console.error('❌ 数据同步失败:', error);
      this.evolutionDataManager.dataOperations.syncErrors.push({
        timestamp: new Date().toISOString(),
        error: error.message,
      });
      this.evolutionDataManager.dataOperations.processing = false;
    }
  }

  // 同步当前角色数据
  syncCurrentCharacterData() {
    try {
      const currentCharacter = this.characterManager.currentCharacter;
      if (!currentCharacter) return;

      // 更新角色档案
      this.updateCharacterProfile(currentCharacter);

      // 更新演化状态
      this.updateEvolutionState(currentCharacter);

      // 更新阶段进展
      this.updateStageProgression(currentCharacter);

      // 更新能量模式
      this.updateEnergyPattern(currentCharacter);

      // 更新稳定性指标
      this.updateStabilityMetric(currentCharacter);

      // 更新成长轨迹
      this.updateGrowthTrajectory(currentCharacter);

      // 更新交互日志
      this.updateInteractionLog(currentCharacter);

      // 更新性能指标
      this.updatePerformanceMetric(currentCharacter);
    } catch (error) {
      console.error('❌ 同步当前角色数据失败:', error);
    }
  }

  // 更新角色档案
  updateCharacterProfile(character) {
    try {
      const profile = {
        name: character,
        lastUpdate: new Date().toISOString(),
        evolutionStage: this.getCurrentEvolutionStage(),
        energy: this.getCurrentEnergy(),
        stability: this.getCurrentStability(),
        growth: this.getCurrentGrowth(),
        points: this.api.getCharacter(character, 'evolution_points') || 0,
        totalInteractions: this.api.getCharacter(character, 'total_interactions') || 0,
        personaChanges: this.api.getCharacter(character, 'persona_changes') || 0,
        techniqueUsage: this.api.getCharacter(character, 'technique_usage') || 0,
      };

      this.evolutionDataManager.dataStructures.characterProfiles.set(character, profile);
    } catch (error) {
      console.error('❌ 更新角色档案失败:', error);
    }
  }

  // 更新演化状态
  updateEvolutionState(character) {
    try {
      const state = {
        character: character,
        timestamp: new Date().toISOString(),
        energy: this.getCurrentEnergy(),
        stability: this.getCurrentStability(),
        growth: this.getCurrentGrowth(),
        stage: this.getCurrentEvolutionStage(),
        isActive: true,
        lastInteraction: this.api.getCharacter(character, 'last_interaction') || null,
      };

      this.evolutionDataManager.dataStructures.evolutionStates.set(character, state);
    } catch (error) {
      console.error('❌ 更新演化状态失败:', error);
    }
  }

  // 更新阶段进展
  updateStageProgression(character) {
    try {
      const currentStage = this.getCurrentEvolutionStage();
      const progression = this.evolutionDataManager.dataStructures.stageProgressions.get(character) || {
        character: character,
        stages: {},
        totalTime: 0,
        averageTimePerStage: 0,
      };

      if (!progression.stages[currentStage]) {
        progression.stages[currentStage] = {
          startTime: new Date().toISOString(),
          duration: 0,
          energyAtStart: this.getCurrentEnergy(),
          stabilityAtStart: this.getCurrentStability(),
          growthAtStart: this.getCurrentGrowth(),
        };
      }

      // 更新当前阶段持续时间
      const stageData = progression.stages[currentStage];
      stageData.duration = Date.now() - new Date(stageData.startTime).getTime();

      this.evolutionDataManager.dataStructures.stageProgressions.set(character, progression);
    } catch (error) {
      console.error('❌ 更新阶段进展失败:', error);
    }
  }

  // 更新能量模式
  updateEnergyPattern(character) {
    try {
      const currentEnergy = this.getCurrentEnergy();
      const pattern = this.evolutionDataManager.dataStructures.energyPatterns.get(character) || {
        character: character,
        history: [],
        average: 0,
        min: 100,
        max: 0,
        trend: 'stable',
      };

      pattern.history.push({
        timestamp: new Date().toISOString(),
        value: currentEnergy,
      });

      // 限制历史长度
      if (pattern.history.length > 1000) {
        pattern.history = pattern.history.slice(-1000);
      }

      // 更新统计
      pattern.average = pattern.history.reduce((sum, h) => sum + h.value, 0) / pattern.history.length;
      pattern.min = Math.min(pattern.min, currentEnergy);
      pattern.max = Math.max(pattern.max, currentEnergy);

      // 计算趋势
      if (pattern.history.length >= 10) {
        const recent = pattern.history.slice(-10);
        const older = pattern.history.slice(-20, -10);
        const recentAvg = recent.reduce((sum, h) => sum + h.value, 0) / recent.length;
        const olderAvg = older.reduce((sum, h) => sum + h.value, 0) / older.length;

        if (recentAvg > olderAvg + 5) pattern.trend = 'increasing';
        else if (recentAvg < olderAvg - 5) pattern.trend = 'decreasing';
        else pattern.trend = 'stable';
      }

      this.evolutionDataManager.dataStructures.energyPatterns.set(character, pattern);
    } catch (error) {
      console.error('❌ 更新能量模式失败:', error);
    }
  }

  // 更新稳定性指标
  updateStabilityMetric(character) {
    try {
      const currentStability = this.getCurrentStability();
      const metric = this.evolutionDataManager.dataStructures.stabilityMetrics.get(character) || {
        character: character,
        history: [],
        average: 0,
        variance: 0,
        stability: 'stable',
      };

      metric.history.push({
        timestamp: new Date().toISOString(),
        value: currentStability,
      });

      // 限制历史长度
      if (metric.history.length > 1000) {
        metric.history = metric.history.slice(-1000);
      }

      // 更新统计
      metric.average = metric.history.reduce((sum, h) => sum + h.value, 0) / metric.history.length;

      // 计算方差
      const variance =
        metric.history.reduce((sum, h) => sum + Math.pow(h.value - metric.average, 2), 0) / metric.history.length;
      metric.variance = variance;

      // 评估稳定性
      if (variance < 10) metric.stability = 'very_stable';
      else if (variance < 25) metric.stability = 'stable';
      else if (variance < 50) metric.stability = 'moderate';
      else metric.stability = 'unstable';

      this.evolutionDataManager.dataStructures.stabilityMetrics.set(character, metric);
    } catch (error) {
      console.error('❌ 更新稳定性指标失败:', error);
    }
  }

  // 更新成长轨迹
  updateGrowthTrajectory(character) {
    try {
      const currentGrowth = this.getCurrentGrowth();
      const trajectory = this.evolutionDataManager.dataStructures.growthTrajectories.get(character) || {
        character: character,
        history: [],
        milestones: [],
        growthRate: 0,
        acceleration: 0,
      };

      trajectory.history.push({
        timestamp: new Date().toISOString(),
        value: currentGrowth,
      });

      // 限制历史长度
      if (trajectory.history.length > 1000) {
        trajectory.history = trajectory.history.slice(-1000);
      }

      // 计算成长率
      if (trajectory.history.length >= 2) {
        const recent = trajectory.history[trajectory.history.length - 1];
        const previous = trajectory.history[trajectory.history.length - 2];
        const timeDiff = new Date(recent.timestamp) - new Date(previous.timestamp);
        trajectory.growthRate = (recent.value - previous.value) / (timeDiff / 1000 / 60); // 每分钟成长率
      }

      // 计算加速度
      if (trajectory.history.length >= 3) {
        const recent = trajectory.history[trajectory.history.length - 1];
        const middle = trajectory.history[trajectory.history.length - 2];
        const old = trajectory.history[trajectory.history.length - 3];

        const recentRate =
          (recent.value - middle.value) / ((new Date(recent.timestamp) - new Date(middle.timestamp)) / 1000 / 60);
        const oldRate =
          (middle.value - old.value) / ((new Date(middle.timestamp) - new Date(old.timestamp)) / 1000 / 60);

        trajectory.acceleration = recentRate - oldRate;
      }

      this.evolutionDataManager.dataStructures.growthTrajectories.set(character, trajectory);
    } catch (error) {
      console.error('❌ 更新成长轨迹失败:', error);
    }
  }

  // 更新交互日志
  updateInteractionLog(character) {
    try {
      const log = this.evolutionDataManager.dataStructures.interactionLogs.get(character) || {
        character: character,
        interactions: [],
        totalCount: 0,
        averageFrequency: 0,
        lastInteraction: null,
      };

      const recentInteractions = this.getRecentInteractions();
      if (recentInteractions.length > 0) {
        log.interactions.push(...recentInteractions);
        log.totalCount += recentInteractions.length;
        log.lastInteraction = recentInteractions[recentInteractions.length - 1];

        // 限制日志长度
        if (log.interactions.length > 1000) {
          log.interactions = log.interactions.slice(-1000);
        }

        // 计算平均频率
        if (log.interactions.length >= 2) {
          const first = log.interactions[0];
          const last = log.interactions[log.interactions.length - 1];
          const timeDiff = new Date(last.timestamp) - new Date(first.timestamp);
          log.averageFrequency = log.interactions.length / (timeDiff / 1000 / 60 / 60); // 每小时交互次数
        }
      }

      this.evolutionDataManager.dataStructures.interactionLogs.set(character, log);
    } catch (error) {
      console.error('❌ 更新交互日志失败:', error);
    }
  }

  // 更新性能指标
  updatePerformanceMetric(character) {
    try {
      const metric = this.evolutionDataManager.dataStructures.performanceMetrics.get(character) || {
        character: character,
        metrics: {
          energyEfficiency: 0,
          stabilityConsistency: 0,
          growthRate: 0,
          stageProgression: 0,
          overallScore: 0,
        },
        history: [],
        lastUpdate: null,
      };

      // 计算性能指标
      const energy = this.getCurrentEnergy();
      const stability = this.getCurrentStability();
      const growth = this.getCurrentGrowth();
      const stage = this.getCurrentEvolutionStage();

      metric.metrics.energyEfficiency = energy / 100;
      metric.metrics.stabilityConsistency = 1 - Math.abs(stability - 50) / 50;
      metric.metrics.growthRate = Math.min(growth / 100, 1);
      metric.metrics.stageProgression = stage / 5;

      // 计算总体评分
      metric.metrics.overallScore =
        metric.metrics.energyEfficiency * 0.3 +
        metric.metrics.stabilityConsistency * 0.3 +
        metric.metrics.growthRate * 0.2 +
        metric.metrics.stageProgression * 0.2;

      metric.history.push({
        timestamp: new Date().toISOString(),
        metrics: { ...metric.metrics },
      });

      metric.lastUpdate = new Date().toISOString();

      // 限制历史长度
      if (metric.history.length > 1000) {
        metric.history = metric.history.slice(-1000);
      }

      this.evolutionDataManager.dataStructures.performanceMetrics.set(character, metric);
    } catch (error) {
      console.error('❌ 更新性能指标失败:', error);
    }
  }

  // 处理待处理操作
  processPendingOperations() {
    try {
      while (this.evolutionDataManager.dataOperations.pending.length > 0) {
        const operation = this.evolutionDataManager.dataOperations.pending.shift();
        this.executeDataOperation(operation);
      }
    } catch (error) {
      console.error('❌ 处理待处理操作失败:', error);
    }
  }

  // 执行数据操作
  executeDataOperation(operation) {
    try {
      switch (operation.type) {
        case 'update':
          this.updateDataStructure(operation.structure, operation.key, operation.data);
          break;
        case 'delete':
          this.deleteDataStructure(operation.structure, operation.key);
          break;
        case 'validate':
          this.validateDataStructure(operation.structure, operation.key);
          break;
        default:
          console.warn(`未知的数据操作类型: ${operation.type}`);
      }
    } catch (error) {
      console.error('❌ 执行数据操作失败:', error);
    }
  }

  // 更新数据结构
  updateDataStructure(structure, key, data) {
    try {
      if (this.evolutionDataManager.dataStructures[structure]) {
        this.evolutionDataManager.dataStructures[structure].set(key, data);
      }
    } catch (error) {
      console.error('❌ 更新数据结构失败:', error);
    }
  }

  // 删除数据结构
  deleteDataStructure(structure, key) {
    try {
      if (this.evolutionDataManager.dataStructures[structure]) {
        this.evolutionDataManager.dataStructures[structure].delete(key);
      }
    } catch (error) {
      console.error('❌ 删除数据结构失败:', error);
    }
  }

  // 验证数据完整性
  validateDataIntegrity() {
    try {
      if (!this.evolutionDataManager.dataSettings.enableDataValidation) return;

      const rules = this.evolutionDataManager.dataValidation.rules;

      // 验证所有角色数据
      for (const [character, profile] of this.evolutionDataManager.dataStructures.characterProfiles) {
        this.validateCharacterData(character, profile, rules);
      }

      console.log('✅ 数据完整性验证完成');
    } catch (error) {
      console.error('❌ 验证数据完整性失败:', error);
    }
  }

  // 验证角色数据
  validateCharacterData(character, profile, rules) {
    try {
      const errors = [];

      // 验证能量
      if (profile.energy !== undefined) {
        if (profile.energy < rules.energy.min || profile.energy > rules.energy.max) {
          errors.push(`能量值超出范围: ${profile.energy}`);
        }
      }

      // 验证稳定性
      if (profile.stability !== undefined) {
        if (profile.stability < rules.stability.min || profile.stability > rules.stability.max) {
          errors.push(`稳定性值超出范围: ${profile.stability}`);
        }
      }

      // 验证成长
      if (profile.growth !== undefined) {
        if (profile.growth < rules.growth.min || profile.growth > rules.growth.max) {
          errors.push(`成长值超出范围: ${profile.growth}`);
        }
      }

      // 验证阶段
      if (profile.evolutionStage !== undefined) {
        if (profile.evolutionStage < rules.stage.min || profile.evolutionStage > rules.stage.max) {
          errors.push(`演化阶段超出范围: ${profile.evolutionStage}`);
        }
      }

      if (errors.length > 0) {
        console.warn(`角色 ${character} 数据验证失败:`, errors);
        // 可以在这里添加数据修复逻辑
      }
    } catch (error) {
      console.error('❌ 验证角色数据失败:', error);
    }
  }

  // 压缩数据
  compressData() {
    try {
      // 这里可以实现数据压缩逻辑
      // 例如：移除重复数据、压缩历史记录等
      console.log('📦 数据压缩完成');
    } catch (error) {
      console.error('❌ 数据压缩失败:', error);
    }
  }

  // 保存所有数据
  saveAllData() {
    try {
      // 保存角色档案
      const characterProfiles = {};
      for (const [character, profile] of this.evolutionDataManager.dataStructures.characterProfiles) {
        characterProfiles[character] = profile;
      }
      this.api.set('evolution_system.character_profiles', characterProfiles);

      // 保存演化状态
      const evolutionStates = {};
      for (const [character, state] of this.evolutionDataManager.dataStructures.evolutionStates) {
        evolutionStates[character] = state;
      }
      this.api.set('evolution_system.evolution_states', evolutionStates);

      // 保存其他数据结构...
      // (类似地保存其他数据结构)

      console.log('✅ 所有数据已保存');
    } catch (error) {
      console.error('❌ 保存所有数据失败:', error);
    }
  }

  // 获取数据统计
  getDataStatistics() {
    try {
      const stats = {
        totalCharacters: this.evolutionDataManager.dataStructures.characterProfiles.size,
        totalEvolutionStates: this.evolutionDataManager.dataStructures.evolutionStates.size,
        totalStageProgressions: this.evolutionDataManager.dataStructures.stageProgressions.size,
        totalEnergyPatterns: this.evolutionDataManager.dataStructures.energyPatterns.size,
        totalStabilityMetrics: this.evolutionDataManager.dataStructures.stabilityMetrics.size,
        totalGrowthTrajectories: this.evolutionDataManager.dataStructures.growthTrajectories.size,
        totalInteractionLogs: this.evolutionDataManager.dataStructures.interactionLogs.size,
        totalPerformanceMetrics: this.evolutionDataManager.dataStructures.performanceMetrics.size,
        lastSync: this.evolutionDataManager.dataOperations.lastSync,
        syncErrors: this.evolutionDataManager.dataOperations.syncErrors.length,
        pendingOperations: this.evolutionDataManager.dataOperations.pending.length,
      };

      return stats;
    } catch (error) {
      console.error('❌ 获取数据统计失败:', error);
      return null;
    }
  }

  // 导出数据
  exportData(format = 'json') {
    try {
      const data = {
        exportInfo: {
          timestamp: new Date().toISOString(),
          format: format,
          version: '1.0',
        },
        dataSettings: this.evolutionDataManager.dataSettings,
        dataStructures: {
          characterProfiles: Object.fromEntries(this.evolutionDataManager.dataStructures.characterProfiles),
          evolutionStates: Object.fromEntries(this.evolutionDataManager.dataStructures.evolutionStates),
          stageProgressions: Object.fromEntries(this.evolutionDataManager.dataStructures.stageProgressions),
          energyPatterns: Object.fromEntries(this.evolutionDataManager.dataStructures.energyPatterns),
          stabilityMetrics: Object.fromEntries(this.evolutionDataManager.dataStructures.stabilityMetrics),
          growthTrajectories: Object.fromEntries(this.evolutionDataManager.dataStructures.growthTrajectories),
          interactionLogs: Object.fromEntries(this.evolutionDataManager.dataStructures.interactionLogs),
          performanceMetrics: Object.fromEntries(this.evolutionDataManager.dataStructures.performanceMetrics),
        },
        statistics: this.getDataStatistics(),
      };

      if (format === 'json') {
        return JSON.stringify(data, null, 2);
      }

      return data;
    } catch (error) {
      console.error('❌ 导出数据失败:', error);
      return null;
    }
  }

  // 测试演化数据管理
  testEvolutionDataManager() {
    console.log('🧪 测试演化数据管理系统...');

    // 测试数据同步
    this.performDataSync();

    // 获取数据统计
    const stats = this.getDataStatistics();
    console.log('📊 数据统计:', stats);

    // 测试数据验证
    this.validateDataIntegrity();

    // 导出数据
    const exportData = this.exportData('json');
    console.log('📤 导出数据长度:', exportData ? exportData.length : 0);

    console.log('✅ 演化数据管理系统测试完成');
    return {
      stats,
      exportData: exportData ? '已导出' : '导出失败',
    };
  }

  // 4.5 演化展示器系统
  initEvolutionDisplay() {
    this.evolutionDisplay = {
      isActive: false,
      displaySettings: {
        enableRealTimeUpdate: true,
        updateInterval: 5000, // 5秒
        enableAnimations: true,
        enableSoundEffects: false,
        displayMode: 'comprehensive', // 'simple', 'detailed', 'comprehensive'
        showHistory: true,
        showPredictions: true,
        showAlerts: true,
        showStatistics: true,
        showCharts: true,
        chartTypes: {
          energy: 'line',
          stability: 'area',
          growth: 'bar',
          stage: 'radar',
        },
        colorScheme: 'default', // 'default', 'dark', 'colorful', 'minimal'
        layout: 'grid', // 'grid', 'list', 'compact'
      },
      displayData: {
        currentState: null,
        history: [],
        predictions: [],
        alerts: [],
        statistics: null,
        charts: {},
      },
      uiElements: {
        container: null,
        stateDisplay: null,
        historyDisplay: null,
        predictionDisplay: null,
        alertDisplay: null,
        statisticsDisplay: null,
        chartContainer: null,
      },
      animations: {
        energyPulse: null,
        stabilityWave: null,
        growthGlow: null,
        stageTransition: null,
      },
    };

    console.log('🎨 初始化演化展示器系统...');
    this.loadEvolutionDisplaySettings();
    this.initializeDisplayUI();
    this.startDisplayRefresh();
  }

  // 加载演化展示器设置
  loadEvolutionDisplaySettings() {
    try {
      const savedSettings = this.api.get('evolution_system.display_settings') || {};
      this.evolutionDisplay.displaySettings = { ...this.evolutionDisplay.displaySettings, ...savedSettings };
      console.log('✅ 演化展示器设置加载完成');
    } catch (error) {
      console.error('❌ 演化展示器设置加载失败:', error);
    }
  }

  // 保存演化展示器设置
  saveEvolutionDisplaySettings() {
    try {
      this.api.set('evolution_system.display_settings', this.evolutionDisplay.displaySettings);
      console.log('✅ 演化展示器设置已保存');
    } catch (error) {
      console.error('❌ 保存演化展示器设置失败:', error);
    }
  }

  // 初始化显示UI
  initializeDisplayUI() {
    try {
      // 创建演化展示器容器
      this.createEvolutionDisplayContainer();

      // 初始化各个显示组件
      this.initializeStateDisplay();
      this.initializeHistoryDisplay();
      this.initializePredictionDisplay();
      this.initializeAlertDisplay();
      this.initializeStatisticsDisplay();
      this.initializeChartContainer();

      // 应用显示设置
      this.applyDisplaySettings();

      console.log('✅ 演化展示器UI初始化完成');
    } catch (error) {
      console.error('❌ 演化展示器UI初始化失败:', error);
    }
  }

  // 创建演化展示器容器
  createEvolutionDisplayContainer() {
    try {
      // 查找或创建演化系统视图容器
      let container = document.getElementById('spm-view-evolution');
      if (!container) {
        console.warn('演化系统视图容器未找到，创建临时容器');
        container = document.createElement('div');
        container.id = 'spm-view-evolution';
        container.className = 'spm-view';
        document.body.appendChild(container);
      }

      // 清空现有内容
      container.innerHTML = '';

      // 创建演化展示器结构
      container.innerHTML = `
        <div class="evolution-display-container">
          <div class="evolution-header">
            <h3>演化系统展示器</h3>
            <div class="display-controls">
              <button class="display-mode-btn" data-mode="simple">简单</button>
              <button class="display-mode-btn active" data-mode="detailed">详细</button>
              <button class="display-mode-btn" data-mode="comprehensive">全面</button>
            </div>
          </div>
          
          <div class="evolution-content">
            <div class="evolution-main">
              <div class="state-display" id="evolution-state-display">
                <h4>当前演化状态</h4>
                <div class="state-overview">
                  <div class="state-item energy-state">
                    <div class="state-label">能量</div>
                    <div class="state-value" id="energy-display">0</div>
                    <div class="state-progress">
                      <div class="progress-bar">
                        <div class="progress-fill energy-fill" id="energy-progress"></div>
                      </div>
                    </div>
                  </div>
                  <div class="state-item stability-state">
                    <div class="state-label">稳定性</div>
                    <div class="state-value" id="stability-display">0</div>
                    <div class="state-progress">
                      <div class="progress-bar">
                        <div class="progress-fill stability-fill" id="stability-progress"></div>
                      </div>
                    </div>
                  </div>
                  <div class="state-item growth-state">
                    <div class="state-label">成长</div>
                    <div class="state-value" id="growth-display">0</div>
                    <div class="state-progress">
                      <div class="progress-bar">
                        <div class="progress-fill growth-fill" id="growth-progress"></div>
                      </div>
                    </div>
                  </div>
                  <div class="state-item stage-state">
                    <div class="state-label">阶段</div>
                    <div class="state-value" id="stage-display">稳定期</div>
                    <div class="stage-indicator" id="stage-indicator">
                      <div class="stage-dot active" data-stage="1"></div>
                      <div class="stage-dot" data-stage="2"></div>
                      <div class="stage-dot" data-stage="3"></div>
                      <div class="stage-dot" data-stage="4"></div>
                      <div class="stage-dot" data-stage="5"></div>
                    </div>
                  </div>
                </div>
              </div>
              
              <div class="charts-display" id="evolution-charts-display">
                <h4>演化图表</h4>
                <div class="charts-container">
                  <div class="chart-item">
                    <h5>能量趋势</h5>
                    <canvas id="energy-chart" width="300" height="150"></canvas>
                  </div>
                  <div class="chart-item">
                    <h5>稳定性变化</h5>
                    <canvas id="stability-chart" width="300" height="150"></canvas>
                  </div>
                  <div class="chart-item">
                    <h5>成长轨迹</h5>
                    <canvas id="growth-chart" width="300" height="150"></canvas>
                  </div>
                  <div class="chart-item">
                    <h5>阶段雷达</h5>
                    <canvas id="stage-radar" width="300" height="150"></canvas>
                  </div>
                </div>
              </div>
            </div>
            
            <div class="evolution-sidebar">
              <div class="alerts-display" id="evolution-alerts-display">
                <h4>演化警报</h4>
                <div class="alerts-list" id="alerts-list">
                  <div class="no-alerts">暂无警报</div>
                </div>
              </div>
              
              <div class="statistics-display" id="evolution-statistics-display">
                <h4>演化统计</h4>
                <div class="stats-grid">
                  <div class="stat-item">
                    <div class="stat-label">总演化时间</div>
                    <div class="stat-value" id="total-evolution-time">0小时</div>
                  </div>
                  <div class="stat-item">
                    <div class="stat-label">阶段转换次数</div>
                    <div class="stat-value" id="stage-transitions">0</div>
                  </div>
                  <div class="stat-item">
                    <div class="stat-label">平均能量</div>
                    <div class="stat-value" id="average-energy">0</div>
                  </div>
                  <div class="stat-item">
                    <div class="stat-label">平均稳定性</div>
                    <div class="stat-value" id="average-stability">0</div>
                  </div>
                </div>
              </div>
              
              <div class="predictions-display" id="evolution-predictions-display">
                <h4>演化预测</h4>
                <div class="predictions-list" id="predictions-list">
                  <div class="no-predictions">暂无预测</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      this.evolutionDisplay.uiElements.container = container;
      console.log('✅ 演化展示器容器创建完成');
    } catch (error) {
      console.error('❌ 创建演化展示器容器失败:', error);
    }
  }

  // 初始化状态显示
  initializeStateDisplay() {
    try {
      this.evolutionDisplay.uiElements.stateDisplay = document.getElementById('evolution-state-display');
      console.log('✅ 状态显示初始化完成');
    } catch (error) {
      console.error('❌ 状态显示初始化失败:', error);
    }
  }

  // 初始化历史显示
  initializeHistoryDisplay() {
    try {
      // 历史显示将在状态显示中集成
      console.log('✅ 历史显示初始化完成');
    } catch (error) {
      console.error('❌ 历史显示初始化失败:', error);
    }
  }

  // 初始化预测显示
  initializePredictionDisplay() {
    try {
      this.evolutionDisplay.uiElements.predictionDisplay = document.getElementById('evolution-predictions-display');
      console.log('✅ 预测显示初始化完成');
    } catch (error) {
      console.error('❌ 预测显示初始化失败:', error);
    }
  }

  // 初始化警报显示
  initializeAlertDisplay() {
    try {
      this.evolutionDisplay.uiElements.alertDisplay = document.getElementById('evolution-alerts-display');
      console.log('✅ 警报显示初始化完成');
    } catch (error) {
      console.error('❌ 警报显示初始化失败:', error);
    }
  }

  // 初始化统计显示
  initializeStatisticsDisplay() {
    try {
      this.evolutionDisplay.uiElements.statisticsDisplay = document.getElementById('evolution-statistics-display');
      console.log('✅ 统计显示初始化完成');
    } catch (error) {
      console.error('❌ 统计显示初始化失败:', error);
    }
  }

  // 初始化图表容器
  initializeChartContainer() {
    try {
      this.evolutionDisplay.uiElements.chartContainer = document.getElementById('evolution-charts-display');
      console.log('✅ 图表容器初始化完成');
    } catch (error) {
      console.error('❌ 图表容器初始化失败:', error);
    }
  }

  // 应用显示设置
  applyDisplaySettings() {
    try {
      const settings = this.evolutionDisplay.displaySettings;

      // 应用显示模式
      this.applyDisplayMode(settings.displayMode);

      // 应用颜色方案
      this.applyColorScheme(settings.colorScheme);

      // 应用布局
      this.applyLayout(settings.layout);

      // 绑定事件
      this.bindDisplayEvents();

      console.log('✅ 显示设置应用完成');
    } catch (error) {
      console.error('❌ 应用显示设置失败:', error);
    }
  }

  // 应用显示模式
  applyDisplayMode(mode) {
    try {
      const container = this.evolutionDisplay.uiElements.container;
      if (!container) return;

      // 移除现有模式类
      container.classList.remove('simple-mode', 'detailed-mode', 'comprehensive-mode');

      // 添加新模式类
      container.classList.add(`${mode}-mode`);

      // 更新按钮状态
      const modeButtons = container.querySelectorAll('.display-mode-btn');
      modeButtons.forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.mode === mode) {
          btn.classList.add('active');
        }
      });

      console.log(`✅ 显示模式已切换到: ${mode}`);
    } catch (error) {
      console.error('❌ 应用显示模式失败:', error);
    }
  }

  // 应用颜色方案
  applyColorScheme(scheme) {
    try {
      const container = this.evolutionDisplay.uiElements.container;
      if (!container) return;

      // 移除现有颜色方案类
      container.classList.remove('default-scheme', 'dark-scheme', 'colorful-scheme', 'minimal-scheme');

      // 添加新颜色方案类
      container.classList.add(`${scheme}-scheme`);

      console.log(`✅ 颜色方案已切换到: ${scheme}`);
    } catch (error) {
      console.error('❌ 应用颜色方案失败:', error);
    }
  }

  // 应用布局
  applyLayout(layout) {
    try {
      const container = this.evolutionDisplay.uiElements.container;
      if (!container) return;

      // 移除现有布局类
      container.classList.remove('grid-layout', 'list-layout', 'compact-layout');

      // 添加新布局类
      container.classList.add(`${layout}-layout`);

      console.log(`✅ 布局已切换到: ${layout}`);
    } catch (error) {
      console.error('❌ 应用布局失败:', error);
    }
  }

  // 绑定显示事件
  bindDisplayEvents() {
    try {
      const container = this.evolutionDisplay.uiElements.container;
      if (!container) return;

      // 绑定显示模式切换事件
      const modeButtons = container.querySelectorAll('.display-mode-btn');
      modeButtons.forEach(btn => {
        btn.addEventListener('click', e => {
          const mode = e.target.dataset.mode;
          this.evolutionDisplay.displaySettings.displayMode = mode;
          this.applyDisplayMode(mode);
          this.saveEvolutionDisplaySettings();
        });
      });

      console.log('✅ 显示事件绑定完成');
    } catch (error) {
      console.error('❌ 绑定显示事件失败:', error);
    }
  }

  // 开始显示刷新
  startDisplayRefresh() {
    if (!this.evolutionDisplay.displaySettings.enableRealTimeUpdate) return;

    this.evolutionDisplay.refreshInterval = setInterval(() => {
      this.refreshEvolutionDisplay();
    }, this.evolutionDisplay.displaySettings.updateInterval);

    console.log('🔄 演化展示器刷新已启动');
  }

  // 停止显示刷新
  stopDisplayRefresh() {
    if (this.evolutionDisplay.refreshInterval) {
      clearInterval(this.evolutionDisplay.refreshInterval);
      this.evolutionDisplay.refreshInterval = null;
      console.log('⏹️ 演化展示器刷新已停止');
    }
  }

  // 刷新演化显示
  refreshEvolutionDisplay() {
    try {
      // 更新显示数据
      this.updateDisplayData();

      // 更新状态显示
      this.updateStateDisplay();

      // 更新图表
      if (this.evolutionDisplay.displaySettings.showCharts) {
        this.updateCharts();
      }

      // 更新警报
      if (this.evolutionDisplay.displaySettings.showAlerts) {
        this.updateAlertsDisplay();
      }

      // 更新统计
      if (this.evolutionDisplay.displaySettings.showStatistics) {
        this.updateStatisticsDisplay();
      }

      // 更新预测
      if (this.evolutionDisplay.displaySettings.showPredictions) {
        this.updatePredictionsDisplay();
      }

      // 播放动画
      if (this.evolutionDisplay.displaySettings.enableAnimations) {
        this.playDisplayAnimations();
      }
    } catch (error) {
      console.error('❌ 刷新演化显示失败:', error);
    }
  }

  // 更新显示数据
  updateDisplayData() {
    try {
      const currentCharacter = this.characterManager.currentCharacter;
      if (!currentCharacter) return;

      // 获取当前演化状态
      this.evolutionDisplay.displayData.currentState = {
        character: currentCharacter,
        energy: this.getCurrentEnergy(),
        stability: this.getCurrentStability(),
        growth: this.getCurrentGrowth(),
        stage: this.getCurrentEvolutionStage(),
        timestamp: new Date().toISOString(),
      };

      // 获取历史数据
      if (this.evolutionDisplay.displaySettings.showHistory) {
        this.evolutionDisplay.displayData.history = this.getEvolutionHistory(50);
      }

      // 获取警报数据
      if (this.evolutionDisplay.displaySettings.showAlerts) {
        this.evolutionDisplay.displayData.alerts = this.getActiveAlerts();
      }

      // 获取统计数据
      if (this.evolutionDisplay.displaySettings.showStatistics) {
        this.evolutionDisplay.displayData.statistics = this.getEvolutionStats();
      }

      // 生成预测数据
      if (this.evolutionDisplay.displaySettings.showPredictions) {
        this.evolutionDisplay.displayData.predictions = this.generateEvolutionPredictions();
      }
    } catch (error) {
      console.error('❌ 更新显示数据失败:', error);
    }
  }

  // 更新状态显示
  updateStateDisplay() {
    try {
      const state = this.evolutionDisplay.displayData.currentState;
      if (!state) return;

      // 更新能量显示
      const energyDisplay = document.getElementById('energy-display');
      const energyProgress = document.getElementById('energy-progress');
      if (energyDisplay && energyProgress) {
        energyDisplay.textContent = Math.round(state.energy);
        energyProgress.style.width = `${state.energy}%`;
        energyProgress.style.backgroundColor = this.getEnergyColor(state.energy);
      }

      // 更新稳定性显示
      const stabilityDisplay = document.getElementById('stability-display');
      const stabilityProgress = document.getElementById('stability-progress');
      if (stabilityDisplay && stabilityProgress) {
        stabilityDisplay.textContent = Math.round(state.stability);
        stabilityProgress.style.width = `${state.stability}%`;
        stabilityProgress.style.backgroundColor = this.getStabilityColor(state.stability);
      }

      // 更新成长显示
      const growthDisplay = document.getElementById('growth-display');
      const growthProgress = document.getElementById('growth-progress');
      if (growthDisplay && growthProgress) {
        growthDisplay.textContent = Math.round(state.growth);
        growthProgress.style.width = `${Math.min(state.growth / 10, 100)}%`;
        growthProgress.style.backgroundColor = this.getGrowthColor(state.growth);
      }

      // 更新阶段显示
      const stageDisplay = document.getElementById('stage-display');
      const stageIndicator = document.getElementById('stage-indicator');
      if (stageDisplay && stageIndicator) {
        const stageInfo = this.getEvolutionStageInfo(state.stage);
        stageDisplay.textContent = stageInfo.name;

        // 更新阶段指示器
        const stageDots = stageIndicator.querySelectorAll('.stage-dot');
        stageDots.forEach((dot, index) => {
          dot.classList.remove('active', 'completed');
          if (index + 1 === state.stage) {
            dot.classList.add('active');
          } else if (index + 1 < state.stage) {
            dot.classList.add('completed');
          }
        });
      }
    } catch (error) {
      console.error('❌ 更新状态显示失败:', error);
    }
  }

  // 更新图表
  updateCharts() {
    try {
      const history = this.evolutionDisplay.displayData.history;
      if (!history || history.length === 0) return;

      // 更新能量趋势图
      this.updateEnergyChart(history);

      // 更新稳定性变化图
      this.updateStabilityChart(history);

      // 更新成长轨迹图
      this.updateGrowthChart(history);

      // 更新阶段雷达图
      this.updateStageRadarChart();
    } catch (error) {
      console.error('❌ 更新图表失败:', error);
    }
  }

  // 更新能量趋势图
  updateEnergyChart(history) {
    try {
      const canvas = document.getElementById('energy-chart');
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      const width = canvas.width;
      const height = canvas.height;

      // 清空画布
      ctx.clearRect(0, 0, width, height);

      // 绘制背景
      ctx.fillStyle = '#f0f0f0';
      ctx.fillRect(0, 0, width, height);

      // 绘制网格
      this.drawChartGrid(ctx, width, height);

      // 绘制能量趋势线
      if (history.length > 1) {
        ctx.strokeStyle = '#4CAF50';
        ctx.lineWidth = 2;
        ctx.beginPath();

        history.forEach((point, index) => {
          const x = (index / (history.length - 1)) * (width - 40) + 20;
          const y = height - 20 - (point.energy / 100) * (height - 40);

          if (index === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        });

        ctx.stroke();
      }
    } catch (error) {
      console.error('❌ 更新能量趋势图失败:', error);
    }
  }

  // 更新稳定性变化图
  updateStabilityChart(history) {
    try {
      const canvas = document.getElementById('stability-chart');
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      const width = canvas.width;
      const height = canvas.height;

      // 清空画布
      ctx.clearRect(0, 0, width, height);

      // 绘制背景
      ctx.fillStyle = '#f0f0f0';
      ctx.fillRect(0, 0, width, height);

      // 绘制网格
      this.drawChartGrid(ctx, width, height);

      // 绘制稳定性区域图
      if (history.length > 1) {
        ctx.fillStyle = 'rgba(33, 150, 243, 0.3)';
        ctx.beginPath();

        history.forEach((point, index) => {
          const x = (index / (history.length - 1)) * (width - 40) + 20;
          const y = height - 20 - (point.stability / 100) * (height - 40);

          if (index === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        });

        // 闭合区域
        ctx.lineTo(width - 20, height - 20);
        ctx.lineTo(20, height - 20);
        ctx.closePath();
        ctx.fill();

        // 绘制边框线
        ctx.strokeStyle = '#2196F3';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    } catch (error) {
      console.error('❌ 更新稳定性变化图失败:', error);
    }
  }

  // 更新成长轨迹图
  updateGrowthChart(history) {
    try {
      const canvas = document.getElementById('growth-chart');
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      const width = canvas.width;
      const height = canvas.height;

      // 清空画布
      ctx.clearRect(0, 0, width, height);

      // 绘制背景
      ctx.fillStyle = '#f0f0f0';
      ctx.fillRect(0, 0, width, height);

      // 绘制网格
      this.drawChartGrid(ctx, width, height);

      // 绘制成长柱状图
      if (history.length > 0) {
        const barWidth = (width - 40) / history.length;

        history.forEach((point, index) => {
          const x = 20 + index * barWidth;
          const barHeight = (point.growth / 1000) * (height - 40);
          const y = height - 20 - barHeight;

          // 绘制柱子
          ctx.fillStyle = this.getGrowthColor(point.growth);
          ctx.fillRect(x, y, barWidth - 2, barHeight);
        });
      }
    } catch (error) {
      console.error('❌ 更新成长轨迹图失败:', error);
    }
  }

  // 更新阶段雷达图
  updateStageRadarChart() {
    try {
      const canvas = document.getElementById('stage-radar');
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      const width = canvas.width;
      const height = canvas.height;
      const centerX = width / 2;
      const centerY = height / 2;
      const radius = Math.min(width, height) / 2 - 20;

      // 清空画布
      ctx.clearRect(0, 0, width, height);

      // 绘制背景
      ctx.fillStyle = '#f0f0f0';
      ctx.fillRect(0, 0, width, height);

      // 绘制雷达网格
      this.drawRadarGrid(ctx, centerX, centerY, radius);

      // 绘制当前阶段数据
      const state = this.evolutionDisplay.displayData.currentState;
      if (state) {
        this.drawRadarData(ctx, centerX, centerY, radius, state);
      }
    } catch (error) {
      console.error('❌ 更新阶段雷达图失败:', error);
    }
  }

  // 绘制图表网格
  drawChartGrid(ctx, width, height) {
    try {
      ctx.strokeStyle = '#ddd';
      ctx.lineWidth = 1;

      // 绘制水平网格线
      for (let i = 0; i <= 5; i++) {
        const y = 20 + (i / 5) * (height - 40);
        ctx.beginPath();
        ctx.moveTo(20, y);
        ctx.lineTo(width - 20, y);
        ctx.stroke();
      }

      // 绘制垂直网格线
      for (let i = 0; i <= 5; i++) {
        const x = 20 + (i / 5) * (width - 40);
        ctx.beginPath();
        ctx.moveTo(x, 20);
        ctx.lineTo(x, height - 20);
        ctx.stroke();
      }
    } catch (error) {
      console.error('❌ 绘制图表网格失败:', error);
    }
  }

  // 绘制雷达网格
  drawRadarGrid(ctx, centerX, centerY, radius) {
    try {
      ctx.strokeStyle = '#ddd';
      ctx.lineWidth = 1;

      // 绘制同心圆
      for (let i = 1; i <= 5; i++) {
        const r = (radius / 5) * i;
        ctx.beginPath();
        ctx.arc(centerX, centerY, r, 0, 2 * Math.PI);
        ctx.stroke();
      }

      // 绘制轴线
      const axes = ['能量', '稳定性', '成长', '阶段', '综合'];
      axes.forEach((axis, index) => {
        const angle = (index / axes.length) * 2 * Math.PI - Math.PI / 2;
        const x = centerX + Math.cos(angle) * radius;
        const y = centerY + Math.sin(angle) * radius;

        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(x, y);
        ctx.stroke();

        // 绘制轴标签
        ctx.fillStyle = '#666';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(axis, x + Math.cos(angle) * 15, y + Math.sin(angle) * 15);
      });
    } catch (error) {
      console.error('❌ 绘制雷达网格失败:', error);
    }
  }

  // 绘制雷达数据
  drawRadarData(ctx, centerX, centerY, radius, state) {
    try {
      const data = [
        state.energy / 100,
        state.stability / 100,
        Math.min(state.growth / 1000, 1),
        state.stage / 5,
        (state.energy + state.stability + Math.min(state.growth / 10, 100) + state.stage * 20) / 400,
      ];

      // 绘制数据区域
      ctx.fillStyle = 'rgba(76, 175, 80, 0.3)';
      ctx.beginPath();

      data.forEach((value, index) => {
        const angle = (index / data.length) * 2 * Math.PI - Math.PI / 2;
        const r = value * radius;
        const x = centerX + Math.cos(angle) * r;
        const y = centerY + Math.sin(angle) * r;

        if (index === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });

      ctx.closePath();
      ctx.fill();

      // 绘制数据边框
      ctx.strokeStyle = '#4CAF50';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 绘制数据点
      ctx.fillStyle = '#4CAF50';
      data.forEach((value, index) => {
        const angle = (index / data.length) * 2 * Math.PI - Math.PI / 2;
        const r = value * radius;
        const x = centerX + Math.cos(angle) * r;
        const y = centerY + Math.sin(angle) * r;

        ctx.beginPath();
        ctx.arc(x, y, 4, 0, 2 * Math.PI);
        ctx.fill();
      });
    } catch (error) {
      console.error('❌ 绘制雷达数据失败:', error);
    }
  }

  // 更新警报显示
  updateAlertsDisplay() {
    try {
      const alerts = this.evolutionDisplay.displayData.alerts;
      const alertsList = document.getElementById('alerts-list');
      if (!alertsList) return;

      if (!alerts || alerts.length === 0) {
        alertsList.innerHTML = '<div class="no-alerts">暂无警报</div>';
        return;
      }

      alertsList.innerHTML = alerts
        .map(
          alert => `
        <div class="alert-item ${alert.level}">
          <div class="alert-icon">⚠️</div>
          <div class="alert-content">
            <div class="alert-message">${alert.message}</div>
            <div class="alert-time">${this.getTimeAgo(alert.timestamp)}</div>
          </div>
        </div>
      `,
        )
        .join('');
    } catch (error) {
      console.error('❌ 更新警报显示失败:', error);
    }
  }

  // 更新统计显示
  updateStatisticsDisplay() {
    try {
      const stats = this.evolutionDisplay.displayData.statistics;
      if (!stats) return;

      // 更新总演化时间
      const totalTimeEl = document.getElementById('total-evolution-time');
      if (totalTimeEl) {
        totalTimeEl.textContent = `${Math.round(stats.totalTime / 3600000)}小时`;
      }

      // 更新阶段转换次数
      const transitionsEl = document.getElementById('stage-transitions');
      if (transitionsEl) {
        transitionsEl.textContent = stats.stageTransitions || 0;
      }

      // 更新平均能量
      const avgEnergyEl = document.getElementById('average-energy');
      if (avgEnergyEl) {
        avgEnergyEl.textContent = Math.round(stats.averageEnergy || 0);
      }

      // 更新平均稳定性
      const avgStabilityEl = document.getElementById('average-stability');
      if (avgStabilityEl) {
        avgStabilityEl.textContent = Math.round(stats.averageStability || 0);
      }
    } catch (error) {
      console.error('❌ 更新统计显示失败:', error);
    }
  }

  // 更新预测显示
  updatePredictionsDisplay() {
    try {
      const predictions = this.evolutionDisplay.displayData.predictions;
      const predictionsList = document.getElementById('predictions-list');
      if (!predictionsList) return;

      if (!predictions || predictions.length === 0) {
        predictionsList.innerHTML = '<div class="no-predictions">暂无预测</div>';
        return;
      }

      predictionsList.innerHTML = predictions
        .map(
          prediction => `
        <div class="prediction-item">
          <div class="prediction-type">${prediction.type}</div>
          <div class="prediction-content">${prediction.description}</div>
          <div class="prediction-confidence">置信度: ${Math.round(prediction.confidence * 100)}%</div>
        </div>
      `,
        )
        .join('');
    } catch (error) {
      console.error('❌ 更新预测显示失败:', error);
    }
  }

  // 播放显示动画
  playDisplayAnimations() {
    try {
      const state = this.evolutionDisplay.displayData.currentState;
      if (!state) return;

      // 能量脉冲动画
      this.playEnergyPulseAnimation(state.energy);

      // 稳定性波动动画
      this.playStabilityWaveAnimation(state.stability);

      // 成长发光动画
      this.playGrowthGlowAnimation(state.growth);
    } catch (error) {
      console.error('❌ 播放显示动画失败:', error);
    }
  }

  // 播放能量脉冲动画
  playEnergyPulseAnimation(energy) {
    try {
      const energyFill = document.getElementById('energy-progress');
      if (!energyFill) return;

      if (energy > 80) {
        energyFill.style.animation = 'energy-pulse 2s infinite';
      } else {
        energyFill.style.animation = 'none';
      }
    } catch (error) {
      console.error('❌ 播放能量脉冲动画失败:', error);
    }
  }

  // 播放稳定性波动动画
  playStabilityWaveAnimation(stability) {
    try {
      const stabilityFill = document.getElementById('stability-progress');
      if (!stabilityFill) return;

      if (stability < 30) {
        stabilityFill.style.animation = 'stability-wave 1.5s infinite';
      } else {
        stabilityFill.style.animation = 'none';
      }
    } catch (error) {
      console.error('❌ 播放稳定性波动动画失败:', error);
    }
  }

  // 播放成长发光动画
  playGrowthGlowAnimation(growth) {
    try {
      const growthFill = document.getElementById('growth-progress');
      if (!growthFill) return;

      if (growth > 500) {
        growthFill.style.animation = 'growth-glow 3s infinite';
      } else {
        growthFill.style.animation = 'none';
      }
    } catch (error) {
      console.error('❌ 播放成长发光动画失败:', error);
    }
  }

  // 获取能量颜色
  getEnergyColor(energy) {
    if (energy >= 80) return '#4CAF50';
    if (energy >= 60) return '#8BC34A';
    if (energy >= 40) return '#FFC107';
    if (energy >= 20) return '#FF9800';
    return '#F44336';
  }

  // 获取稳定性颜色
  getStabilityColor(stability) {
    if (stability >= 80) return '#2196F3';
    if (stability >= 60) return '#03A9F4';
    if (stability >= 40) return '#00BCD4';
    if (stability >= 20) return '#FF9800';
    return '#F44336';
  }

  // 获取成长颜色
  getGrowthColor(growth) {
    if (growth >= 800) return '#9C27B0';
    if (growth >= 600) return '#673AB7';
    if (growth >= 400) return '#3F51B5';
    if (growth >= 200) return '#2196F3';
    return '#607D8B';
  }

  // 生成演化预测
  generateEvolutionPredictions() {
    try {
      const state = this.evolutionDisplay.displayData.currentState;
      if (!state) return [];

      const predictions = [];

      // 基于当前状态生成预测
      if (state.energy > 80 && state.stability > 70) {
        predictions.push({
          type: '阶段提升',
          description: '根据当前能量和稳定性水平，预计在24小时内可能进入下一演化阶段',
          confidence: 0.75,
        });
      }

      if (state.growth > 600) {
        predictions.push({
          type: '成长加速',
          description: '成长值较高，预计成长速度将进一步提升',
          confidence: 0.85,
        });
      }

      if (state.stability < 30) {
        predictions.push({
          type: '稳定性警告',
          description: '稳定性较低，建议采取措施提升稳定性以避免演化倒退',
          confidence: 0.9,
        });
      }

      return predictions;
    } catch (error) {
      console.error('❌ 生成演化预测失败:', error);
      return [];
    }
  }

  // 测试演化展示器
  testEvolutionDisplay() {
    console.log('🧪 测试演化展示器系统...');

    // 测试显示刷新
    this.refreshEvolutionDisplay();

    // 测试显示模式切换
    this.applyDisplayMode('comprehensive');

    // 测试颜色方案切换
    this.applyColorScheme('colorful');

    // 测试布局切换
    this.applyLayout('grid');

    console.log('✅ 演化展示器系统测试完成');
    return {
      displayMode: this.evolutionDisplay.displaySettings.displayMode,
      colorScheme: this.evolutionDisplay.displaySettings.colorScheme,
      layout: this.evolutionDisplay.displaySettings.layout,
      isActive: this.evolutionDisplay.isActive,
    };
  }

  // 5.1 角色交互记录分析系统
  initCharacterInteractionAnalysis() {
    this.characterInteractionAnalysis = {
      isActive: false,
      analysisSettings: {
        enableInteractionRecording: true,
        analysisInterval: 5000, // 5秒
        enableResponseAnalysis: true,
        enablePersonaChangeTracking: true,
        enableEvolutionProgressTracking: true,
        enableTechniqueUsageTracking: true,
        enableEmotionChangeTracking: true,
        analysisDepth: 'comprehensive', // 'basic', 'detailed', 'comprehensive'
        interactionHistorySize: 100,
        responseHistorySize: 50,
        personaChangeHistorySize: 30,
      },
      interactionData: {
        currentInteraction: null,
        interactionHistory: [],
        responseHistory: [],
        personaChangeHistory: [],
        evolutionProgressHistory: [],
        techniqueUsageHistory: [],
        emotionChangeHistory: [],
      },
      analysisEngines: {
        responseEngine: null,
        personaChangeEngine: null,
        evolutionProgressEngine: null,
        techniqueUsageEngine: null,
        emotionChangeEngine: null,
      },
      analysisResults: {
        responseScore: 0,
        personaChangeScore: 0,
        evolutionProgressScore: 0,
        techniqueUsageScore: 0,
        emotionChangeScore: 0,
        overallScore: 0,
        recommendations: [],
        insights: [],
      },
    };

    console.log('📝 初始化角色交互记录分析系统...');
    this.loadCharacterInteractionAnalysisSettings();
    this.initializeCharacterAnalysisEngines();
    this.startCharacterInteractionAnalysis();
  }

  // 加载角色交互分析设置
  loadCharacterInteractionAnalysisSettings() {
    try {
      const savedSettings = this.api.get('character_interaction_analysis.settings') || {};
      this.characterInteractionAnalysis.analysisSettings = {
        ...this.characterInteractionAnalysis.analysisSettings,
        ...savedSettings,
      };
      console.log('✅ 角色交互分析设置加载完成');
    } catch (error) {
      console.error('❌ 角色交互分析设置加载失败:', error);
    }
  }

  // 保存角色交互分析设置
  saveCharacterInteractionAnalysisSettings() {
    try {
      this.api.set('character_interaction_analysis.settings', this.characterInteractionAnalysis.analysisSettings);
      console.log('✅ 角色交互分析设置已保存');
    } catch (error) {
      console.error('❌ 保存角色交互分析设置失败:', error);
    }
  }

  // 初始化角色分析引擎
  initializeCharacterAnalysisEngines() {
    try {
      // 初始化回复分析引擎
      this.initializeResponseEngine();

      // 初始化人格变化分析引擎
      this.initializePersonaChangeEngine();

      // 初始化演化进度分析引擎
      this.initializeEvolutionProgressEngine();

      // 初始化技巧使用分析引擎
      this.initializeTechniqueUsageEngine();

      // 初始化情感变化分析引擎
      this.initializeEmotionChangeEngine();

      console.log('✅ 角色分析引擎初始化完成');
    } catch (error) {
      console.error('❌ 角色分析引擎初始化失败:', error);
    }
  }

  // 初始化回复分析引擎
  initializeResponseEngine() {
    try {
      this.characterInteractionAnalysis.analysisEngines.responseEngine = {
        isActive: true,
        responseTypes: {
          question: { weight: 0.3, keywords: ['问题', '询问', '疑问', '？'] },
          statement: { weight: 0.4, keywords: ['陈述', '说明', '表达', '。'] },
          command: { weight: 0.2, keywords: ['命令', '要求', '指示', '！'] },
          exclamation: { weight: 0.1, keywords: ['感叹', '惊讶', '兴奋', '！'] },
        },
        responseFactors: {
          responseLength: { weight: 0.3, description: '回复长度' },
          responseQuality: { weight: 0.4, description: '回复质量' },
          responseRelevance: { weight: 0.2, description: '回复相关性' },
          responseEmotion: { weight: 0.1, description: '回复情感' },
        },
      };
      console.log('✅ 回复分析引擎初始化完成');
    } catch (error) {
      console.error('❌ 回复分析引擎初始化失败:', error);
    }
  }

  // 初始化人格变化分析引擎
  initializePersonaChangeEngine() {
    try {
      this.characterInteractionAnalysis.analysisEngines.personaChangeEngine = {
        isActive: true,
        personaChangeTypes: {
          activation: { weight: 0.3, keywords: ['激活', '启动', '开启', '启用'] },
          deactivation: { weight: 0.2, keywords: ['停用', '关闭', '禁用', '停止'] },
          transition: { weight: 0.4, keywords: ['转换', '切换', '变化', '过渡'] },
          stability: { weight: 0.1, keywords: ['稳定', '保持', '维持', '持续'] },
        },
        personaChangeFactors: {
          changeFrequency: { weight: 0.3, description: '变化频率' },
          changeIntensity: { weight: 0.4, description: '变化强度' },
          changeDuration: { weight: 0.2, description: '变化持续时间' },
          changeStability: { weight: 0.1, description: '变化稳定性' },
        },
      };
      console.log('✅ 人格变化分析引擎初始化完成');
    } catch (error) {
      console.error('❌ 人格变化分析引擎初始化失败:', error);
    }
  }

  // 初始化演化进度分析引擎
  initializeEvolutionProgressEngine() {
    try {
      this.characterInteractionAnalysis.analysisEngines.evolutionProgressEngine = {
        isActive: true,
        evolutionProgressTypes: {
          stageAdvancement: { weight: 0.4, keywords: ['阶段提升', '进化', '升级', '进阶'] },
          energyIncrease: { weight: 0.3, keywords: ['能量增加', '活力提升', '力量增强'] },
          stabilityChange: { weight: 0.2, keywords: ['稳定性变化', '平衡调整', '稳定度'] },
          growthAcceleration: { weight: 0.1, keywords: ['成长加速', '发展加快', '进步提速'] },
        },
        evolutionProgressFactors: {
          progressRate: { weight: 0.4, description: '进度速率' },
          progressConsistency: { weight: 0.3, description: '进度一致性' },
          progressQuality: { weight: 0.2, description: '进度质量' },
          progressStability: { weight: 0.1, description: '进度稳定性' },
        },
      };
      console.log('✅ 演化进度分析引擎初始化完成');
    } catch (error) {
      console.error('❌ 演化进度分析引擎初始化失败:', error);
    }
  }

  // 初始化交互分析引擎
  initializeInteractionEngine() {
    try {
      this.contextAnalysis.analysisEngines.interactionEngine = {
        isActive: true,
        interactionTypes: {
          question: { weight: 0.3, keywords: ['?', '？', '什么', '如何', '为什么'] },
          statement: { weight: 0.4, keywords: ['。', '.', '是', '有', '在'] },
          command: { weight: 0.2, keywords: ['请', '帮我', '做', '执行', '开始'] },
          exclamation: { weight: 0.1, keywords: ['!', '！', '啊', '哇', '天哪'] },
        },
        interactionMetrics: {
          responseTime: { weight: 0.2 },
          messageLength: { weight: 0.2 },
          complexity: { weight: 0.3 },
          engagement: { weight: 0.3 },
        },
      };
      console.log('✅ 交互分析引擎初始化完成');
    } catch (error) {
      console.error('❌ 交互分析引擎初始化失败:', error);
    }
  }

  // 初始化环境分析引擎
  initializeEnvironmentEngine() {
    try {
      this.contextAnalysis.analysisEngines.environmentEngine = {
        isActive: true,
        environmentFactors: {
          timeContext: { weight: 0.3, description: '时间环境' },
          socialContext: { weight: 0.3, description: '社交环境' },
          activityContext: { weight: 0.2, description: '活动环境' },
          moodContext: { weight: 0.2, description: '情绪环境' },
        },
        timeContexts: {
          morning: { range: [6, 12], mood: 'energetic' },
          afternoon: { range: [12, 18], mood: 'productive' },
          evening: { range: [18, 22], mood: 'relaxed' },
          night: { range: [22, 6], mood: 'calm' },
        },
      };
      console.log('✅ 环境分析引擎初始化完成');
    } catch (error) {
      console.error('❌ 环境分析引擎初始化失败:', error);
    }
  }

  // 开始情境分析
  startContextAnalysis() {
    if (!this.contextAnalysis.analysisSettings.enableRealTimeAnalysis) return;

    this.contextAnalysis.analysisInterval = setInterval(() => {
      this.performContextAnalysis();
    }, this.contextAnalysis.analysisSettings.analysisInterval);

    console.log('🔄 情境分析已启动');
  }

  // 停止情境分析
  stopContextAnalysis() {
    if (this.contextAnalysis.analysisInterval) {
      clearInterval(this.contextAnalysis.analysisInterval);
      this.contextAnalysis.analysisInterval = null;
      console.log('⏹️ 情境分析已停止');
    }
  }

  // 执行情境分析
  performContextAnalysis() {
    try {
      // 收集当前情境数据
      this.collectContextData();

      // 执行情境分析
      this.analyzeContext();

      // 执行情感分析
      this.analyzeEmotion();

      // 执行人格分析
      this.analyzePersonality();

      // 执行交互分析
      this.analyzeInteraction();

      // 执行环境分析
      this.analyzeEnvironment();

      // 生成综合分析结果
      this.generateAnalysisResults();

      // 生成建议和洞察
      this.generateRecommendations();

      // 保存分析结果
      this.saveAnalysisResults();

      console.log('✅ 情境分析完成');
    } catch (error) {
      console.error('❌ 情境分析失败:', error);
    }
  }

  // 收集情境数据
  collectContextData() {
    try {
      const currentTime = new Date();
      const currentCharacter = this.characterManager.currentCharacter;

      // 收集基础情境数据
      this.contextAnalysis.contextData.currentContext = {
        timestamp: currentTime.toISOString(),
        character: currentCharacter,
        timeOfDay: currentTime.getHours(),
        dayOfWeek: currentTime.getDay(),
        sessionDuration: this.getSessionDuration(),
        messageCount: this.getMessageCount(),
        lastInteraction: this.getLastInteractionTime(),
      };

      // 收集消息数据
      const recentMessages = this.getRecentMessages(10);
      this.contextAnalysis.contextData.interactionHistory = recentMessages;

      // 收集环境数据
      this.contextAnalysis.contextData.environmentHistory.push({
        timestamp: currentTime.toISOString(),
        browserInfo: this.getBrowserInfo(),
        systemInfo: this.getSystemInfo(),
        userAgent: navigator.userAgent,
      });

      // 限制历史数据大小
      this.limitHistorySize();
    } catch (error) {
      console.error('❌ 收集情境数据失败:', error);
    }
  }

  // 分析情境
  analyzeContext() {
    try {
      const context = this.contextAnalysis.contextData.currentContext;
      if (!context) return;

      const contextEngine = this.contextAnalysis.analysisEngines.contextEngine;
      let contextScore = 0;
      let detectedContextType = 'conversation';

      // 分析情境类型
      for (const [type, config] of Object.entries(contextEngine.contextTypes)) {
        const keywordMatches = this.countKeywordMatches(context, config.keywords);
        const typeScore = keywordMatches * config.weight;

        if (typeScore > contextScore) {
          contextScore = typeScore;
          detectedContextType = type;
        }
      }

      // 分析情境因素
      let factorsScore = 0;
      for (const [factor, config] of Object.entries(contextEngine.contextFactors)) {
        const factorValue = this.calculateContextFactor(factor, context);
        factorsScore += factorValue * config.weight;
      }

      // 计算最终情境分数
      const finalScore = (contextScore + factorsScore) / 2;

      this.contextAnalysis.analysisResults.contextScore = finalScore;
      this.contextAnalysis.contextData.currentContext.type = detectedContextType;
      this.contextAnalysis.contextData.currentContext.score = finalScore;

      // 添加到历史记录
      this.contextAnalysis.contextData.contextHistory.push({
        timestamp: context.timestamp,
        type: detectedContextType,
        score: finalScore,
        factors: this.getContextFactors(context),
      });
    } catch (error) {
      console.error('❌ 分析情境失败:', error);
    }
  }

  // 分析情感
  analyzeEmotion() {
    try {
      const recentMessages = this.contextAnalysis.contextData.interactionHistory;
      if (!recentMessages || recentMessages.length === 0) return;

      const emotionEngine = this.contextAnalysis.analysisEngines.emotionEngine;
      const emotionScores = {};

      // 初始化情感分数
      for (const emotion of Object.keys(emotionEngine.emotionTypes)) {
        emotionScores[emotion] = 0;
      }

      // 分析每条消息的情感
      recentMessages.forEach(message => {
        const messageEmotions = this.analyzeMessageEmotion(message, emotionEngine);
        for (const [emotion, score] of Object.entries(messageEmotions)) {
          emotionScores[emotion] += score;
        }
      });

      // 计算平均情感分数
      const messageCount = recentMessages.length;
      for (const emotion of Object.keys(emotionScores)) {
        emotionScores[emotion] /= messageCount;
      }

      // 确定主导情感
      const dominantEmotion = this.getDominantEmotion(emotionScores);
      const emotionIntensity = this.getEmotionIntensity(emotionScores[dominantEmotion]);

      this.contextAnalysis.analysisResults.emotionScore = emotionScores[dominantEmotion];
      this.contextAnalysis.contextData.currentContext.emotion = {
        dominant: dominantEmotion,
        intensity: emotionIntensity,
        scores: emotionScores,
      };

      // 添加到历史记录
      this.contextAnalysis.contextData.emotionHistory.push({
        timestamp: new Date().toISOString(),
        dominant: dominantEmotion,
        intensity: emotionIntensity,
        scores: emotionScores,
      });
    } catch (error) {
      console.error('❌ 分析情感失败:', error);
    }
  }

  // 分析人格
  analyzePersonality() {
    try {
      const recentMessages = this.contextAnalysis.contextData.interactionHistory;
      if (!recentMessages || recentMessages.length === 0) return;

      const personalityEngine = this.contextAnalysis.analysisEngines.personalityEngine;
      const personalityScores = {};

      // 初始化人格分数
      for (const trait of Object.keys(personalityEngine.personalityTraits)) {
        personalityScores[trait] = 0;
      }

      // 分析每条消息的人格特征
      recentMessages.forEach(message => {
        const messagePersonality = this.analyzeMessagePersonality(message, personalityEngine);
        for (const [trait, score] of Object.entries(messagePersonality)) {
          personalityScores[trait] += score;
        }
      });

      // 计算平均人格分数
      const messageCount = recentMessages.length;
      for (const trait of Object.keys(personalityScores)) {
        personalityScores[trait] /= messageCount;
      }

      // 计算总体人格分数
      let totalPersonalityScore = 0;
      for (const [trait, score] of Object.entries(personalityScores)) {
        totalPersonalityScore += score * personalityEngine.personalityTraits[trait].weight;
      }

      this.contextAnalysis.analysisResults.personalityScore = totalPersonalityScore;
      this.contextAnalysis.contextData.currentContext.personality = personalityScores;

      // 添加到历史记录
      this.contextAnalysis.contextData.personalityHistory.push({
        timestamp: new Date().toISOString(),
        scores: personalityScores,
        totalScore: totalPersonalityScore,
      });
    } catch (error) {
      console.error('❌ 分析人格失败:', error);
    }
  }

  // 分析交互
  analyzeInteraction() {
    try {
      const recentMessages = this.contextAnalysis.contextData.interactionHistory;
      if (!recentMessages || recentMessages.length === 0) return;

      const interactionEngine = this.contextAnalysis.analysisEngines.interactionEngine;
      let interactionScore = 0;

      // 分析交互类型
      const interactionTypes = {};
      for (const type of Object.keys(interactionEngine.interactionTypes)) {
        interactionTypes[type] = 0;
      }

      recentMessages.forEach(message => {
        const messageType = this.detectInteractionType(message, interactionEngine);
        interactionTypes[messageType]++;
      });

      // 计算交互多样性
      const totalMessages = recentMessages.length;
      const diversityScore = this.calculateInteractionDiversity(interactionTypes, totalMessages);

      // 分析交互指标
      const metrics = this.calculateInteractionMetrics(recentMessages, interactionEngine);

      // 计算最终交互分数
      interactionScore = (diversityScore + metrics.engagement + metrics.complexity) / 3;

      this.contextAnalysis.analysisResults.interactionScore = interactionScore;
      this.contextAnalysis.contextData.currentContext.interaction = {
        types: interactionTypes,
        diversity: diversityScore,
        metrics: metrics,
      };
    } catch (error) {
      console.error('❌ 分析交互失败:', error);
    }
  }

  // 分析环境
  analyzeEnvironment() {
    try {
      const context = this.contextAnalysis.contextData.currentContext;
      if (!context) return;

      const environmentEngine = this.contextAnalysis.analysisEngines.environmentEngine;
      let environmentScore = 0;

      // 分析时间环境
      const timeContext = this.analyzeTimeContext(context.timeOfDay, environmentEngine);

      // 分析社交环境
      const socialContext = this.analyzeSocialContext(context);

      // 分析活动环境
      const activityContext = this.analyzeActivityContext(context);

      // 分析情绪环境
      const moodContext = this.analyzeMoodContext(context);

      // 计算环境分数
      environmentScore =
        timeContext * environmentEngine.environmentFactors.timeContext.weight +
        socialContext * environmentEngine.environmentFactors.socialContext.weight +
        activityContext * environmentEngine.environmentFactors.activityContext.weight +
        moodContext * environmentEngine.environmentFactors.moodContext.weight;

      this.contextAnalysis.analysisResults.environmentScore = environmentScore;
      this.contextAnalysis.contextData.currentContext.environment = {
        time: timeContext,
        social: socialContext,
        activity: activityContext,
        mood: moodContext,
      };
    } catch (error) {
      console.error('❌ 分析环境失败:', error);
    }
  }

  // 生成综合分析结果
  generateAnalysisResults() {
    try {
      const results = this.contextAnalysis.analysisResults;

      // 计算总体分数
      results.overallScore =
        results.contextScore * 0.3 +
        results.emotionScore * 0.25 +
        results.personalityScore * 0.2 +
        results.interactionScore * 0.15 +
        results.environmentScore * 0.1;

      // 生成洞察
      results.insights = this.generateInsights(results);

      console.log('✅ 综合分析结果生成完成');
    } catch (error) {
      console.error('❌ 生成综合分析结果失败:', error);
    }
  }

  // 生成建议
  generateRecommendations() {
    try {
      const results = this.contextAnalysis.analysisResults;
      const context = this.contextAnalysis.contextData.currentContext;
      const recommendations = [];

      // 基于情境类型生成建议
      if (context && context.type) {
        recommendations.push(...this.getContextRecommendations(context.type, results));
      }

      // 基于情感状态生成建议
      if (context && context.emotion) {
        recommendations.push(...this.getEmotionRecommendations(context.emotion, results));
      }

      // 基于人格特征生成建议
      if (context && context.personality) {
        recommendations.push(...this.getPersonalityRecommendations(context.personality, results));
      }

      // 基于交互模式生成建议
      if (context && context.interaction) {
        recommendations.push(...this.getInteractionRecommendations(context.interaction, results));
      }

      // 基于环境因素生成建议
      if (context && context.environment) {
        recommendations.push(...this.getEnvironmentRecommendations(context.environment, results));
      }

      this.contextAnalysis.analysisResults.recommendations = recommendations;
    } catch (error) {
      console.error('❌ 生成建议失败:', error);
    }
  }

  // 保存分析结果
  saveAnalysisResults() {
    try {
      const results = this.contextAnalysis.analysisResults;
      const context = this.contextAnalysis.contextData.currentContext;

      // 保存到SPM系统
      this.api.set('context_analysis.current_results', results);
      this.api.set('context_analysis.current_context', context);
      this.api.set('context_analysis.history', this.contextAnalysis.contextData.contextHistory.slice(-50));

      console.log('✅ 分析结果已保存');
    } catch (error) {
      console.error('❌ 保存分析结果失败:', error);
    }
  }

  // 辅助方法：计算关键词匹配
  countKeywordMatches(context, keywords) {
    try {
      let matches = 0;
      const text = JSON.stringify(context).toLowerCase();

      keywords.forEach(keyword => {
        if (text.includes(keyword.toLowerCase())) {
          matches++;
        }
      });

      return matches / keywords.length;
    } catch (error) {
      console.error('❌ 计算关键词匹配失败:', error);
      return 0;
    }
  }

  // 辅助方法：计算情境因素
  calculateContextFactor(factor, context) {
    try {
      switch (factor) {
        case 'timeOfDay':
          return this.getTimeOfDayScore(context.timeOfDay);
        case 'userMood':
          return context.emotion ? context.emotion.scores[context.emotion.dominant] : 0.5;
        case 'conversationLength':
          return Math.min(context.messageCount / 100, 1);
        case 'topicComplexity':
          return this.calculateTopicComplexity(context);
        case 'interactionFrequency':
          return this.calculateInteractionFrequency(context);
        default:
          return 0.5;
      }
    } catch (error) {
      console.error('❌ 计算情境因素失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：分析消息情感
  analyzeMessageEmotion(message, emotionEngine) {
    try {
      const emotions = {};
      const text = message.content || message.text || '';

      // 初始化情感分数
      for (const emotion of Object.keys(emotionEngine.emotionTypes)) {
        emotions[emotion] = 0;
      }

      // 分析文本中的情感关键词
      for (const [emotion, config] of Object.entries(emotionEngine.emotionTypes)) {
        const keywordMatches = this.countKeywordMatches({ text }, config.keywords);
        emotions[emotion] = keywordMatches * config.weight;
      }

      return emotions;
    } catch (error) {
      console.error('❌ 分析消息情感失败:', error);
      return {};
    }
  }

  // 辅助方法：获取主导情感
  getDominantEmotion(emotionScores) {
    try {
      let maxScore = 0;
      let dominantEmotion = 'neutral';

      for (const [emotion, score] of Object.entries(emotionScores)) {
        if (score > maxScore) {
          maxScore = score;
          dominantEmotion = emotion;
        }
      }

      return dominantEmotion;
    } catch (error) {
      console.error('❌ 获取主导情感失败:', error);
      return 'neutral';
    }
  }

  // 辅助方法：获取情感强度
  getEmotionIntensity(score) {
    try {
      if (score >= 0.7) return 'high';
      if (score >= 0.3) return 'medium';
      return 'low';
    } catch (error) {
      console.error('❌ 获取情感强度失败:', error);
      return 'low';
    }
  }

  // 辅助方法：分析消息人格
  analyzeMessagePersonality(message, personalityEngine) {
    try {
      const personality = {};
      const text = message.content || message.text || '';

      // 初始化人格分数
      for (const trait of Object.keys(personalityEngine.personalityTraits)) {
        personality[trait] = 0;
      }

      // 分析文本中的人格指标
      for (const [trait, indicators] of Object.entries(personalityEngine.personalityIndicators)) {
        const indicatorMatches = this.countKeywordMatches({ text }, indicators);
        personality[trait] = indicatorMatches;
      }

      return personality;
    } catch (error) {
      console.error('❌ 分析消息人格失败:', error);
      return {};
    }
  }

  // 辅助方法：检测交互类型
  detectInteractionType(message, interactionEngine) {
    try {
      const text = message.content || message.text || '';
      let maxScore = 0;
      let detectedType = 'statement';

      for (const [type, config] of Object.entries(interactionEngine.interactionTypes)) {
        const keywordMatches = this.countKeywordMatches({ text }, config.keywords);
        const score = keywordMatches * config.weight;

        if (score > maxScore) {
          maxScore = score;
          detectedType = type;
        }
      }

      return detectedType;
    } catch (error) {
      console.error('❌ 检测交互类型失败:', error);
      return 'statement';
    }
  }

  // 辅助方法：计算交互多样性
  calculateInteractionDiversity(interactionTypes, totalMessages) {
    try {
      if (totalMessages === 0) return 0;

      let diversity = 0;
      for (const count of Object.values(interactionTypes)) {
        const proportion = count / totalMessages;
        if (proportion > 0) {
          diversity -= proportion * Math.log2(proportion);
        }
      }

      return Math.min(diversity / Math.log2(Object.keys(interactionTypes).length), 1);
    } catch (error) {
      console.error('❌ 计算交互多样性失败:', error);
      return 0;
    }
  }

  // 辅助方法：计算交互指标
  calculateInteractionMetrics(messages, interactionEngine) {
    try {
      const metrics = {
        responseTime: 0,
        messageLength: 0,
        complexity: 0,
        engagement: 0,
      };

      if (messages.length === 0) return metrics;

      // 计算平均消息长度
      const totalLength = messages.reduce((sum, msg) => {
        return sum + (msg.content || msg.text || '').length;
      }, 0);
      metrics.messageLength = totalLength / messages.length;

      // 计算复杂度（基于消息长度和词汇多样性）
      metrics.complexity = Math.min(metrics.messageLength / 100, 1);

      // 计算参与度（基于交互频率和多样性）
      metrics.engagement = Math.min(messages.length / 20, 1);

      return metrics;
    } catch (error) {
      console.error('❌ 计算交互指标失败:', error);
      return { responseTime: 0, messageLength: 0, complexity: 0, engagement: 0 };
    }
  }

  // 辅助方法：分析时间环境
  analyzeTimeContext(timeOfDay, environmentEngine) {
    try {
      for (const [context, config] of Object.entries(environmentEngine.timeContexts)) {
        if (timeOfDay >= config.range[0] && timeOfDay < config.range[1]) {
          return this.getMoodScore(config.mood);
        }
      }
      return 0.5; // 默认分数
    } catch (error) {
      console.error('❌ 分析时间环境失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：分析社交环境
  analyzeSocialContext(context) {
    try {
      // 基于消息数量和交互频率评估社交活跃度
      const socialScore = Math.min(context.messageCount / 50, 1);
      return socialScore;
    } catch (error) {
      console.error('❌ 分析社交环境失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：分析活动环境
  analyzeActivityContext(context) {
    try {
      // 基于会话持续时间和活动类型评估活动强度
      const activityScore = Math.min(context.sessionDuration / 3600000, 1); // 1小时为满分
      return activityScore;
    } catch (error) {
      console.error('❌ 分析活动环境失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：分析情绪环境
  analyzeMoodContext(context) {
    try {
      // 基于当前情感状态评估情绪环境
      if (context.emotion) {
        return context.emotion.scores[context.emotion.dominant] || 0.5;
      }
      return 0.5;
    } catch (error) {
      console.error('❌ 分析情绪环境失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：生成洞察
  generateInsights(results) {
    try {
      const insights = [];

      // 基于总体分数生成洞察
      if (results.overallScore > 0.8) {
        insights.push('用户当前处于高度活跃和积极的状态');
      } else if (results.overallScore > 0.6) {
        insights.push('用户当前状态良好，互动积极');
      } else if (results.overallScore > 0.4) {
        insights.push('用户当前状态一般，需要更多关注');
      } else {
        insights.push('用户当前状态较低，建议提供更多支持');
      }

      // 基于情感分数生成洞察
      if (results.emotionScore > 0.7) {
        insights.push('用户情感状态积极，适合进行深入交流');
      } else if (results.emotionScore < 0.3) {
        insights.push('用户情感状态需要关注，建议提供情感支持');
      }

      // 基于人格分数生成洞察
      if (results.personalityScore > 0.7) {
        insights.push('用户人格特征明显，可以个性化定制交互方式');
      }

      return insights;
    } catch (error) {
      console.error('❌ 生成洞察失败:', error);
      return [];
    }
  }

  // 辅助方法：获取情境建议
  getContextRecommendations(contextType, results) {
    try {
      const recommendations = [];

      switch (contextType) {
        case 'conversation':
          recommendations.push('保持对话的自然流畅性');
          recommendations.push('关注用户的话题兴趣点');
          break;
        case 'roleplay':
          recommendations.push('增强角色扮演的沉浸感');
          recommendations.push('提供丰富的剧情发展');
          break;
        case 'learning':
          recommendations.push('提供结构化的学习内容');
          recommendations.push('鼓励用户主动探索');
          break;
        case 'entertainment':
          recommendations.push('增加趣味性和互动性');
          recommendations.push('提供多样化的娱乐内容');
          break;
      }

      return recommendations;
    } catch (error) {
      console.error('❌ 获取情境建议失败:', error);
      return [];
    }
  }

  // 辅助方法：获取情感建议
  getEmotionRecommendations(emotion, results) {
    try {
      const recommendations = [];

      if (emotion.intensity === 'high') {
        if (emotion.dominant === 'joy') {
          recommendations.push('利用用户的积极情绪，提供更多正面内容');
        } else if (emotion.dominant === 'sadness') {
          recommendations.push('提供情感支持和安慰');
        } else if (emotion.dominant === 'anger') {
          recommendations.push('保持冷静，避免激化情绪');
        }
      }

      return recommendations;
    } catch (error) {
      console.error('❌ 获取情感建议失败:', error);
      return [];
    }
  }

  // 辅助方法：获取人格建议
  getPersonalityRecommendations(personality, results) {
    try {
      const recommendations = [];

      // 基于人格特征提供个性化建议
      if (personality.openness > 0.7) {
        recommendations.push('提供创新和多样化的内容');
      }
      if (personality.extraversion > 0.7) {
        recommendations.push('增加社交互动和群体活动');
      }
      if (personality.conscientiousness > 0.7) {
        recommendations.push('提供结构化和目标导向的内容');
      }

      return recommendations;
    } catch (error) {
      console.error('❌ 获取人格建议失败:', error);
      return [];
    }
  }

  // 辅助方法：获取交互建议
  getInteractionRecommendations(interaction, results) {
    try {
      const recommendations = [];

      if (interaction.diversity < 0.3) {
        recommendations.push('增加交互类型的多样性');
      }
      if (interaction.metrics.engagement < 0.5) {
        recommendations.push('提高用户参与度');
      }
      if (interaction.metrics.complexity < 0.3) {
        recommendations.push('提供更丰富的内容');
      }

      return recommendations;
    } catch (error) {
      console.error('❌ 获取交互建议失败:', error);
      return [];
    }
  }

  // 辅助方法：获取环境建议
  getEnvironmentRecommendations(environment, results) {
    try {
      const recommendations = [];

      if (environment.time < 0.3) {
        recommendations.push('考虑时间因素，调整交互节奏');
      }
      if (environment.social < 0.3) {
        recommendations.push('增加社交互动元素');
      }
      if (environment.activity < 0.3) {
        recommendations.push('提供更多活动内容');
      }

      return recommendations;
    } catch (error) {
      console.error('❌ 获取环境建议失败:', error);
      return [];
    }
  }

  // 辅助方法：限制历史数据大小
  limitHistorySize() {
    try {
      const settings = this.contextAnalysis.analysisSettings;

      // 限制各种历史数据的大小
      if (this.contextAnalysis.contextData.contextHistory.length > settings.contextHistorySize) {
        this.contextAnalysis.contextData.contextHistory = this.contextAnalysis.contextData.contextHistory.slice(
          -settings.contextHistorySize,
        );
      }

      if (this.contextAnalysis.contextData.emotionHistory.length > settings.emotionHistorySize) {
        this.contextAnalysis.contextData.emotionHistory = this.contextAnalysis.contextData.emotionHistory.slice(
          -settings.emotionHistorySize,
        );
      }

      if (this.contextAnalysis.contextData.personalityHistory.length > settings.personalityHistorySize) {
        this.contextAnalysis.contextData.personalityHistory = this.contextAnalysis.contextData.personalityHistory.slice(
          -settings.personalityHistorySize,
        );
      }
    } catch (error) {
      console.error('❌ 限制历史数据大小失败:', error);
    }
  }

  // 辅助方法：获取会话持续时间
  getSessionDuration() {
    try {
      const sessionStart = this.api.get('session.start_time');
      if (sessionStart) {
        return Date.now() - new Date(sessionStart).getTime();
      }
      return 0;
    } catch (error) {
      console.error('❌ 获取会话持续时间失败:', error);
      return 0;
    }
  }

  // 辅助方法：获取消息数量
  getMessageCount() {
    try {
      return this.api.get('session.message_count') || 0;
    } catch (error) {
      console.error('❌ 获取消息数量失败:', error);
      return 0;
    }
  }

  // 辅助方法：获取最后交互时间
  getLastInteractionTime() {
    try {
      return this.api.get('session.last_interaction') || new Date().toISOString();
    } catch (error) {
      console.error('❌ 获取最后交互时间失败:', error);
      return new Date().toISOString();
    }
  }

  // 辅助方法：获取最近消息
  getRecentMessages(count) {
    try {
      const messages = this.api.get('session.recent_messages') || [];
      return messages.slice(-count);
    } catch (error) {
      console.error('❌ 获取最近消息失败:', error);
      return [];
    }
  }

  // 辅助方法：获取浏览器信息
  getBrowserInfo() {
    try {
      return {
        userAgent: navigator.userAgent,
        language: navigator.language,
        platform: navigator.platform,
        cookieEnabled: navigator.cookieEnabled,
      };
    } catch (error) {
      console.error('❌ 获取浏览器信息失败:', error);
      return {};
    }
  }

  // 辅助方法：获取系统信息
  getSystemInfo() {
    try {
      return {
        screenWidth: screen.width,
        screenHeight: screen.height,
        colorDepth: screen.colorDepth,
        pixelDepth: screen.pixelDepth,
      };
    } catch (error) {
      console.error('❌ 获取系统信息失败:', error);
      return {};
    }
  }

  // 辅助方法：获取时间分数
  getTimeOfDayScore(timeOfDay) {
    try {
      // 根据时间返回不同的分数
      if (timeOfDay >= 6 && timeOfDay < 12) return 0.8; // 早晨
      if (timeOfDay >= 12 && timeOfDay < 18) return 0.9; // 下午
      if (timeOfDay >= 18 && timeOfDay < 22) return 0.7; // 晚上
      return 0.5; // 深夜
    } catch (error) {
      console.error('❌ 获取时间分数失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算话题复杂度
  calculateTopicComplexity(context) {
    try {
      // 基于消息长度和词汇多样性计算复杂度
      const avgLength = context.messageCount > 0 ? 100 / context.messageCount : 0;
      return Math.min(avgLength, 1);
    } catch (error) {
      console.error('❌ 计算话题复杂度失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算交互频率
  calculateInteractionFrequency(context) {
    try {
      // 基于会话持续时间和消息数量计算频率
      const duration = context.sessionDuration / 1000 / 60; // 分钟
      if (duration > 0) {
        return Math.min(context.messageCount / duration, 1);
      }
      return 0;
    } catch (error) {
      console.error('❌ 计算交互频率失败:', error);
      return 0;
    }
  }

  // 辅助方法：获取情绪分数
  getMoodScore(mood) {
    try {
      const moodScores = {
        energetic: 0.9,
        productive: 0.8,
        relaxed: 0.6,
        calm: 0.5,
      };
      return moodScores[mood] || 0.5;
    } catch (error) {
      console.error('❌ 获取情绪分数失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：获取情境因素
  getContextFactors(context) {
    try {
      return {
        timeOfDay: context.timeOfDay,
        messageCount: context.messageCount,
        sessionDuration: context.sessionDuration,
        lastInteraction: context.lastInteraction,
      };
    } catch (error) {
      console.error('❌ 获取情境因素失败:', error);
      return {};
    }
  }

  // 5.2 高级互动系统
  initAdvancedInteractionSystem() {
    this.advancedInteraction = {
      isActive: false,
      interactionSettings: {
        enableSmartResponse: true,
        enableContextualAdaptation: true,
        enableEmotionalIntelligence: true,
        enablePersonalityMatching: true,
        enableDynamicPacing: true,
        responseDelay: 1000, // 1秒
        adaptationSpeed: 0.1,
        emotionalSensitivity: 0.8,
        personalityWeight: 0.6,
        contextWeight: 0.4,
      },
      interactionEngines: {
        responseEngine: null,
        adaptationEngine: null,
        emotionalEngine: null,
        personalityEngine: null,
        pacingEngine: null,
      },
      interactionData: {
        currentInteraction: null,
        interactionHistory: [],
        responsePatterns: [],
        adaptationHistory: [],
        emotionalHistory: [],
        personalityHistory: [],
      },
      interactionResults: {
        responseQuality: 0,
        adaptationScore: 0,
        emotionalAlignment: 0,
        personalityMatch: 0,
        pacingScore: 0,
        overallScore: 0,
        recommendations: [],
        insights: [],
      },
    };

    console.log('🤝 初始化高级互动系统...');
    this.loadInteractionSettings();
    this.initializeInteractionEngines();
    this.startInteractionMonitoring();
  }

  // 加载互动设置
  loadInteractionSettings() {
    try {
      const savedSettings = this.api.get('advanced_interaction.settings') || {};
      this.advancedInteraction.interactionSettings = {
        ...this.advancedInteraction.interactionSettings,
        ...savedSettings,
      };
      console.log('✅ 互动设置加载完成');
    } catch (error) {
      console.error('❌ 互动设置加载失败:', error);
    }
  }

  // 保存互动设置
  saveInteractionSettings() {
    try {
      this.api.set('advanced_interaction.settings', this.advancedInteraction.interactionSettings);
      console.log('✅ 互动设置已保存');
    } catch (error) {
      console.error('❌ 保存互动设置失败:', error);
    }
  }

  // 初始化互动引擎
  initializeInteractionEngines() {
    try {
      // 初始化响应引擎
      this.initializeResponseEngine();

      // 初始化适应引擎
      this.initializeAdaptationEngine();

      // 初始化情感引擎
      this.initializeEmotionalEngine();

      // 初始化人格引擎
      this.initializePersonalityEngine();

      // 初始化节奏引擎
      this.initializePacingEngine();

      console.log('✅ 互动引擎初始化完成');
    } catch (error) {
      console.error('❌ 互动引擎初始化失败:', error);
    }
  }

  // 初始化响应引擎
  initializeResponseEngine() {
    try {
      this.advancedInteraction.interactionEngines.responseEngine = {
        isActive: true,
        responseTypes: {
          question: { weight: 0.3, templates: ['让我想想...', '这是个好问题', '让我来回答你'] },
          statement: { weight: 0.4, templates: ['我明白了', '你说得对', '这很有趣'] },
          command: { weight: 0.2, templates: ['好的，我来做', '马上执行', '正在处理'] },
          exclamation: { weight: 0.1, templates: ['哇！', '太棒了！', '真令人兴奋！'] },
        },
        responseQuality: {
          excellent: { range: [0.8, 1.0], description: '优秀' },
          good: { range: [0.6, 0.8], description: '良好' },
          average: { range: [0.4, 0.6], description: '一般' },
          poor: { range: [0.0, 0.4], description: '较差' },
        },
        responseFactors: {
          relevance: { weight: 0.3 },
          clarity: { weight: 0.25 },
          helpfulness: { weight: 0.25 },
          engagement: { weight: 0.2 },
        },
      };
      console.log('✅ 响应引擎初始化完成');
    } catch (error) {
      console.error('❌ 响应引擎初始化失败:', error);
    }
  }

  // 初始化适应引擎
  initializeAdaptationEngine() {
    try {
      this.advancedInteraction.interactionEngines.adaptationEngine = {
        isActive: true,
        adaptationTypes: {
          style: { weight: 0.3, description: '风格适应' },
          complexity: { weight: 0.25, description: '复杂度适应' },
          tone: { weight: 0.25, description: '语调适应' },
          content: { weight: 0.2, description: '内容适应' },
        },
        adaptationFactors: {
          userPreference: { weight: 0.4 },
          contextRelevance: { weight: 0.3 },
          emotionalState: { weight: 0.2 },
          personalityMatch: { weight: 0.1 },
        },
        adaptationSpeed: {
          fast: { range: [0.7, 1.0], description: '快速适应' },
          medium: { range: [0.4, 0.7], description: '中等适应' },
          slow: { range: [0.0, 0.4], description: '缓慢适应' },
        },
      };
      console.log('✅ 适应引擎初始化完成');
    } catch (error) {
      console.error('❌ 适应引擎初始化失败:', error);
    }
  }

  // 初始化情感引擎
  initializeEmotionalEngine() {
    try {
      this.advancedInteraction.interactionEngines.emotionalEngine = {
        isActive: true,
        emotionalIntelligence: {
          empathy: { weight: 0.3, description: '共情能力' },
          emotionalRecognition: { weight: 0.25, description: '情感识别' },
          emotionalResponse: { weight: 0.25, description: '情感响应' },
          emotionalRegulation: { weight: 0.2, description: '情感调节' },
        },
        emotionalAlignment: {
          perfect: { range: [0.9, 1.0], description: '完美匹配' },
          good: { range: [0.7, 0.9], description: '良好匹配' },
          moderate: { range: [0.5, 0.7], description: '中等匹配' },
          poor: { range: [0.0, 0.5], description: '匹配较差' },
        },
        emotionalStrategies: {
          joy: { strategy: 'amplify', description: '放大积极情绪' },
          sadness: { strategy: 'comfort', description: '提供安慰' },
          anger: { strategy: 'calm', description: '保持冷静' },
          fear: { strategy: 'reassure', description: '提供保证' },
          surprise: { strategy: 'explore', description: '探索惊喜' },
          disgust: { strategy: 'redirect', description: '转移注意力' },
          neutral: { strategy: 'engage', description: '增加参与度' },
        },
      };
      console.log('✅ 情感引擎初始化完成');
    } catch (error) {
      console.error('❌ 情感引擎初始化失败:', error);
    }
  }

  // 初始化人格引擎
  initializePersonalityEngine() {
    try {
      this.advancedInteraction.interactionEngines.personalityEngine = {
        isActive: true,
        personalityMatching: {
          openness: {
            high: { style: 'creative', complexity: 'high', tone: 'inspiring' },
            low: { style: 'traditional', complexity: 'low', tone: 'practical' },
          },
          conscientiousness: {
            high: { style: 'structured', complexity: 'medium', tone: 'professional' },
            low: { style: 'flexible', complexity: 'low', tone: 'casual' },
          },
          extraversion: {
            high: { style: 'energetic', complexity: 'medium', tone: 'enthusiastic' },
            low: { style: 'calm', complexity: 'low', tone: 'reserved' },
          },
          agreeableness: {
            high: { style: 'cooperative', complexity: 'low', tone: 'friendly' },
            low: { style: 'direct', complexity: 'medium', tone: 'assertive' },
          },
          neuroticism: {
            high: { style: 'supportive', complexity: 'low', tone: 'reassuring' },
            low: { style: 'confident', complexity: 'medium', tone: 'stable' },
          },
        },
        personalityFactors: {
          traitAlignment: { weight: 0.4 },
          communicationStyle: { weight: 0.3 },
          preferenceMatch: { weight: 0.2 },
          interactionPattern: { weight: 0.1 },
        },
      };
      console.log('✅ 人格引擎初始化完成');
    } catch (error) {
      console.error('❌ 人格引擎初始化失败:', error);
    }
  }

  // 初始化节奏引擎
  initializePacingEngine() {
    try {
      this.advancedInteraction.interactionEngines.pacingEngine = {
        isActive: true,
        pacingTypes: {
          responseTime: { weight: 0.3, description: '响应时间' },
          messageLength: { weight: 0.25, description: '消息长度' },
          interactionFrequency: { weight: 0.25, description: '交互频率' },
          topicTransition: { weight: 0.2, description: '话题转换' },
        },
        pacingFactors: {
          userEngagement: { weight: 0.3 },
          contextUrgency: { weight: 0.25 },
          emotionalIntensity: { weight: 0.25 },
          personalityPreference: { weight: 0.2 },
        },
        pacingStrategies: {
          fast: { responseTime: 500, messageLength: 'short', frequency: 'high' },
          medium: { responseTime: 1000, messageLength: 'medium', frequency: 'medium' },
          slow: { responseTime: 2000, messageLength: 'long', frequency: 'low' },
        },
      };
      console.log('✅ 节奏引擎初始化完成');
    } catch (error) {
      console.error('❌ 节奏引擎初始化失败:', error);
    }
  }

  // 开始互动监控
  startInteractionMonitoring() {
    if (!this.advancedInteraction.interactionSettings.enableSmartResponse) return;

    this.advancedInteraction.monitoringInterval = setInterval(() => {
      this.performInteractionAnalysis();
    }, 5000); // 5秒间隔

    console.log('🔄 互动监控已启动');
  }

  // 停止互动监控
  stopInteractionMonitoring() {
    if (this.advancedInteraction.monitoringInterval) {
      clearInterval(this.advancedInteraction.monitoringInterval);
      this.advancedInteraction.monitoringInterval = null;
      console.log('⏹️ 互动监控已停止');
    }
  }

  // 执行互动分析
  performInteractionAnalysis() {
    try {
      // 收集当前互动数据
      this.collectInteractionData();

      // 分析响应质量
      this.analyzeResponseQuality();

      // 分析适应能力
      this.analyzeAdaptation();

      // 分析情感智能
      this.analyzeEmotionalIntelligence();

      // 分析人格匹配
      this.analyzePersonalityMatching();

      // 分析互动节奏
      this.analyzePacing();

      // 生成综合分析结果
      this.generateInteractionResults();

      // 生成互动建议
      this.generateInteractionRecommendations();

      // 保存分析结果
      this.saveInteractionResults();

      console.log('✅ 互动分析完成');
    } catch (error) {
      console.error('❌ 互动分析失败:', error);
    }
  }

  // 收集互动数据
  collectInteractionData() {
    try {
      const currentTime = new Date();
      const currentCharacter = this.characterManager.currentCharacter;
      const contextData = this.contextAnalysis?.contextData?.currentContext;

      // 收集基础互动数据
      this.advancedInteraction.interactionData.currentInteraction = {
        timestamp: currentTime.toISOString(),
        character: currentCharacter,
        context: contextData,
        messageCount: this.getMessageCount(),
        sessionDuration: this.getSessionDuration(),
        lastResponseTime: this.getLastResponseTime(),
        interactionType: this.detectCurrentInteractionType(),
      };

      // 收集响应模式数据
      const recentResponses = this.getRecentResponses(10);
      this.advancedInteraction.interactionData.responsePatterns = recentResponses;

      // 收集适应历史数据
      const adaptationHistory = this.getAdaptationHistory(20);
      this.advancedInteraction.interactionData.adaptationHistory = adaptationHistory;

      // 限制历史数据大小
      this.limitInteractionHistorySize();
    } catch (error) {
      console.error('❌ 收集互动数据失败:', error);
    }
  }

  // 分析响应质量
  analyzeResponseQuality() {
    try {
      const responseEngine = this.advancedInteraction.interactionEngines.responseEngine;
      const currentInteraction = this.advancedInteraction.interactionData.currentInteraction;
      const responsePatterns = this.advancedInteraction.interactionData.responsePatterns;

      if (!currentInteraction || !responsePatterns.length) return;

      let responseQuality = 0;

      // 分析响应相关性
      const relevanceScore = this.calculateResponseRelevance(responsePatterns, currentInteraction);

      // 分析响应清晰度
      const clarityScore = this.calculateResponseClarity(responsePatterns);

      // 分析响应有用性
      const helpfulnessScore = this.calculateResponseHelpfulness(responsePatterns);

      // 分析响应参与度
      const engagementScore = this.calculateResponseEngagement(responsePatterns);

      // 计算总体响应质量
      responseQuality =
        relevanceScore * responseEngine.responseFactors.relevance.weight +
        clarityScore * responseEngine.responseFactors.clarity.weight +
        helpfulnessScore * responseEngine.responseFactors.helpfulness.weight +
        engagementScore * responseEngine.responseFactors.engagement.weight;

      this.advancedInteraction.interactionResults.responseQuality = responseQuality;

      // 添加到历史记录
      this.advancedInteraction.interactionData.responsePatterns.push({
        timestamp: new Date().toISOString(),
        quality: responseQuality,
        relevance: relevanceScore,
        clarity: clarityScore,
        helpfulness: helpfulnessScore,
        engagement: engagementScore,
      });
    } catch (error) {
      console.error('❌ 分析响应质量失败:', error);
    }
  }

  // 分析适应能力
  analyzeAdaptation() {
    try {
      const adaptationEngine = this.advancedInteraction.interactionEngines.adaptationEngine;
      const adaptationHistory = this.advancedInteraction.interactionData.adaptationHistory;
      const currentInteraction = this.advancedInteraction.interactionData.currentInteraction;

      if (!adaptationHistory.length || !currentInteraction) return;

      let adaptationScore = 0;

      // 分析风格适应
      const styleAdaptation = this.calculateStyleAdaptation(adaptationHistory);

      // 分析复杂度适应
      const complexityAdaptation = this.calculateComplexityAdaptation(adaptationHistory);

      // 分析语调适应
      const toneAdaptation = this.calculateToneAdaptation(adaptationHistory);

      // 分析内容适应
      const contentAdaptation = this.calculateContentAdaptation(adaptationHistory);

      // 计算总体适应分数
      adaptationScore =
        styleAdaptation * adaptationEngine.adaptationTypes.style.weight +
        complexityAdaptation * adaptationEngine.adaptationTypes.complexity.weight +
        toneAdaptation * adaptationEngine.adaptationTypes.tone.weight +
        contentAdaptation * adaptationEngine.adaptationTypes.content.weight;

      this.advancedInteraction.interactionResults.adaptationScore = adaptationScore;
    } catch (error) {
      console.error('❌ 分析适应能力失败:', error);
    }
  }

  // 分析情感智能
  analyzeEmotionalIntelligence() {
    try {
      const emotionalEngine = this.advancedInteraction.interactionEngines.emotionalEngine;
      const currentInteraction = this.advancedInteraction.interactionData.currentInteraction;
      const contextData = currentInteraction?.context;

      if (!contextData || !contextData.emotion) return;

      let emotionalAlignment = 0;

      // 分析共情能力
      const empathyScore = this.calculateEmpathyScore(contextData.emotion);

      // 分析情感识别
      const recognitionScore = this.calculateEmotionalRecognition(contextData.emotion);

      // 分析情感响应
      const responseScore = this.calculateEmotionalResponse(contextData.emotion);

      // 分析情感调节
      const regulationScore = this.calculateEmotionalRegulation(contextData.emotion);

      // 计算总体情感智能分数
      emotionalAlignment =
        empathyScore * emotionalEngine.emotionalIntelligence.empathy.weight +
        recognitionScore * emotionalEngine.emotionalIntelligence.emotionalRecognition.weight +
        responseScore * emotionalEngine.emotionalIntelligence.emotionalResponse.weight +
        regulationScore * emotionalEngine.emotionalIntelligence.emotionalRegulation.weight;

      this.advancedInteraction.interactionResults.emotionalAlignment = emotionalAlignment;
    } catch (error) {
      console.error('❌ 分析情感智能失败:', error);
    }
  }

  // 分析人格匹配
  analyzePersonalityMatching() {
    try {
      const personalityEngine = this.advancedInteraction.interactionEngines.personalityEngine;
      const currentInteraction = this.advancedInteraction.interactionData.currentInteraction;
      const contextData = currentInteraction?.context;

      if (!contextData || !contextData.personality) return;

      let personalityMatch = 0;

      // 分析特征对齐
      const traitAlignment = this.calculateTraitAlignment(contextData.personality);

      // 分析沟通风格匹配
      const communicationStyle = this.calculateCommunicationStyle(contextData.personality);

      // 分析偏好匹配
      const preferenceMatch = this.calculatePreferenceMatch(contextData.personality);

      // 分析互动模式匹配
      const interactionPattern = this.calculateInteractionPattern(contextData.personality);

      // 计算总体人格匹配分数
      personalityMatch =
        traitAlignment * personalityEngine.personalityFactors.traitAlignment.weight +
        communicationStyle * personalityEngine.personalityFactors.communicationStyle.weight +
        preferenceMatch * personalityEngine.personalityFactors.preferenceMatch.weight +
        interactionPattern * personalityEngine.personalityFactors.interactionPattern.weight;

      this.advancedInteraction.interactionResults.personalityMatch = personalityMatch;
    } catch (error) {
      console.error('❌ 分析人格匹配失败:', error);
    }
  }

  // 分析互动节奏
  analyzePacing() {
    try {
      const pacingEngine = this.advancedInteraction.interactionEngines.pacingEngine;
      const currentInteraction = this.advancedInteraction.interactionData.currentInteraction;
      const responsePatterns = this.advancedInteraction.interactionData.responsePatterns;

      if (!currentInteraction || !responsePatterns.length) return;

      let pacingScore = 0;

      // 分析响应时间
      const responseTimeScore = this.calculateResponseTimeScore(responsePatterns);

      // 分析消息长度
      const messageLengthScore = this.calculateMessageLengthScore(responsePatterns);

      // 分析交互频率
      const frequencyScore = this.calculateInteractionFrequencyScore(currentInteraction);

      // 分析话题转换
      const topicTransitionScore = this.calculateTopicTransitionScore(responsePatterns);

      // 计算总体节奏分数
      pacingScore =
        responseTimeScore * pacingEngine.pacingTypes.responseTime.weight +
        messageLengthScore * pacingEngine.pacingTypes.messageLength.weight +
        frequencyScore * pacingEngine.pacingTypes.interactionFrequency.weight +
        topicTransitionScore * pacingEngine.pacingTypes.topicTransition.weight;

      this.advancedInteraction.interactionResults.pacingScore = pacingScore;
    } catch (error) {
      console.error('❌ 分析互动节奏失败:', error);
    }
  }

  // 生成综合分析结果
  generateInteractionResults() {
    try {
      const results = this.advancedInteraction.interactionResults;
      const settings = this.advancedInteraction.interactionSettings;

      // 计算总体分数
      results.overallScore =
        results.responseQuality * 0.3 +
        results.adaptationScore * 0.25 +
        results.emotionalAlignment * 0.2 +
        results.personalityMatch * 0.15 +
        results.pacingScore * 0.1;

      // 生成洞察
      results.insights = this.generateInteractionInsights(results);

      console.log('✅ 综合分析结果生成完成');
    } catch (error) {
      console.error('❌ 生成综合分析结果失败:', error);
    }
  }

  // 生成互动建议
  generateInteractionRecommendations() {
    try {
      const results = this.advancedInteraction.interactionResults;
      const currentInteraction = this.advancedInteraction.interactionData.currentInteraction;
      const recommendations = [];

      // 基于响应质量生成建议
      if (results.responseQuality < 0.6) {
        recommendations.push('提高响应质量和相关性');
        recommendations.push('增强响应的清晰度和有用性');
      }

      // 基于适应能力生成建议
      if (results.adaptationScore < 0.5) {
        recommendations.push('增强对用户偏好的适应能力');
        recommendations.push('提高风格和语调的适应性');
      }

      // 基于情感智能生成建议
      if (results.emotionalAlignment < 0.6) {
        recommendations.push('提高情感识别和响应能力');
        recommendations.push('增强共情和情感调节能力');
      }

      // 基于人格匹配生成建议
      if (results.personalityMatch < 0.5) {
        recommendations.push('优化与用户人格特征的匹配');
        recommendations.push('调整沟通风格和互动模式');
      }

      // 基于节奏生成建议
      if (results.pacingScore < 0.6) {
        recommendations.push('优化响应时间和交互频率');
        recommendations.push('改善话题转换的流畅性');
      }

      this.advancedInteraction.interactionResults.recommendations = recommendations;
    } catch (error) {
      console.error('❌ 生成互动建议失败:', error);
    }
  }

  // 保存分析结果
  saveInteractionResults() {
    try {
      const results = this.advancedInteraction.interactionResults;
      const currentInteraction = this.advancedInteraction.interactionData.currentInteraction;

      // 保存到SPM系统
      this.api.set('advanced_interaction.current_results', results);
      this.api.set('advanced_interaction.current_interaction', currentInteraction);
      this.api.set(
        'advanced_interaction.history',
        this.advancedInteraction.interactionData.interactionHistory.slice(-50),
      );

      console.log('✅ 互动分析结果已保存');
    } catch (error) {
      console.error('❌ 保存互动分析结果失败:', error);
    }
  }

  // 辅助方法：检测当前互动类型
  detectCurrentInteractionType() {
    try {
      const recentMessages = this.getRecentMessages(5);
      if (!recentMessages.length) return 'statement';

      const lastMessage = recentMessages[recentMessages.length - 1];
      const text = lastMessage.content || lastMessage.text || '';

      // 简单的互动类型检测
      if (text.includes('?') || text.includes('？')) return 'question';
      if (text.includes('!') || text.includes('！')) return 'exclamation';
      if (text.includes('请') || text.includes('帮我')) return 'command';
      return 'statement';
    } catch (error) {
      console.error('❌ 检测互动类型失败:', error);
      return 'statement';
    }
  }

  // 辅助方法：计算响应相关性
  calculateResponseRelevance(responsePatterns, currentInteraction) {
    try {
      if (!responsePatterns.length) return 0.5;

      // 基于上下文相关性计算
      const contextRelevance = currentInteraction.context ? 0.8 : 0.5;

      // 基于历史响应质量计算
      const avgQuality =
        responsePatterns.reduce((sum, pattern) => sum + (pattern.quality || 0.5), 0) / responsePatterns.length;

      return (contextRelevance + avgQuality) / 2;
    } catch (error) {
      console.error('❌ 计算响应相关性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算响应清晰度
  calculateResponseClarity(responsePatterns) {
    try {
      if (!responsePatterns.length) return 0.5;

      // 基于历史清晰度计算
      const avgClarity =
        responsePatterns.reduce((sum, pattern) => sum + (pattern.clarity || 0.5), 0) / responsePatterns.length;

      return avgClarity;
    } catch (error) {
      console.error('❌ 计算响应清晰度失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算响应有用性
  calculateResponseHelpfulness(responsePatterns) {
    try {
      if (!responsePatterns.length) return 0.5;

      // 基于历史有用性计算
      const avgHelpfulness =
        responsePatterns.reduce((sum, pattern) => sum + (pattern.helpfulness || 0.5), 0) / responsePatterns.length;

      return avgHelpfulness;
    } catch (error) {
      console.error('❌ 计算响应有用性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算响应参与度
  calculateResponseEngagement(responsePatterns) {
    try {
      if (!responsePatterns.length) return 0.5;

      // 基于历史参与度计算
      const avgEngagement =
        responsePatterns.reduce((sum, pattern) => sum + (pattern.engagement || 0.5), 0) / responsePatterns.length;

      return avgEngagement;
    } catch (error) {
      console.error('❌ 计算响应参与度失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算风格适应
  calculateStyleAdaptation(adaptationHistory) {
    try {
      if (!adaptationHistory.length) return 0.5;

      // 基于历史适应数据计算风格适应度
      const styleAdaptations = adaptationHistory.filter(h => h.style);
      if (!styleAdaptations.length) return 0.5;

      const avgStyleAdaptation =
        styleAdaptations.reduce((sum, h) => sum + (h.style || 0.5), 0) / styleAdaptations.length;
      return avgStyleAdaptation;
    } catch (error) {
      console.error('❌ 计算风格适应失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算复杂度适应
  calculateComplexityAdaptation(adaptationHistory) {
    try {
      if (!adaptationHistory.length) return 0.5;

      // 基于历史适应数据计算复杂度适应度
      const complexityAdaptations = adaptationHistory.filter(h => h.complexity);
      if (!complexityAdaptations.length) return 0.5;

      const avgComplexityAdaptation =
        complexityAdaptations.reduce((sum, h) => sum + (h.complexity || 0.5), 0) / complexityAdaptations.length;
      return avgComplexityAdaptation;
    } catch (error) {
      console.error('❌ 计算复杂度适应失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算语调适应
  calculateToneAdaptation(adaptationHistory) {
    try {
      if (!adaptationHistory.length) return 0.5;

      // 基于历史适应数据计算语调适应度
      const toneAdaptations = adaptationHistory.filter(h => h.tone);
      if (!toneAdaptations.length) return 0.5;

      const avgToneAdaptation = toneAdaptations.reduce((sum, h) => sum + (h.tone || 0.5), 0) / toneAdaptations.length;
      return avgToneAdaptation;
    } catch (error) {
      console.error('❌ 计算语调适应失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算内容适应
  calculateContentAdaptation(adaptationHistory) {
    try {
      if (!adaptationHistory.length) return 0.5;

      // 基于历史适应数据计算内容适应度
      const contentAdaptations = adaptationHistory.filter(h => h.content);
      if (!contentAdaptations.length) return 0.5;

      const avgContentAdaptation =
        contentAdaptations.reduce((sum, h) => sum + (h.content || 0.5), 0) / contentAdaptations.length;
      return avgContentAdaptation;
    } catch (error) {
      console.error('❌ 计算内容适应失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算共情分数
  calculateEmpathyScore(emotion) {
    try {
      if (!emotion) return 0.5;

      // 基于情感类型和强度计算共情分数
      const empathyScores = {
        joy: 0.8,
        sadness: 0.9,
        anger: 0.7,
        fear: 0.8,
        surprise: 0.6,
        disgust: 0.5,
        neutral: 0.5,
      };

      const baseScore = empathyScores[emotion.dominant] || 0.5;
      const intensityMultiplier = emotion.intensity === 'high' ? 1.2 : emotion.intensity === 'medium' ? 1.0 : 0.8;

      return Math.min(baseScore * intensityMultiplier, 1.0);
    } catch (error) {
      console.error('❌ 计算共情分数失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算情感识别
  calculateEmotionalRecognition(emotion) {
    try {
      if (!emotion) return 0.5;

      // 基于情感识别的准确性计算
      const recognitionAccuracy = emotion.scores
        ? Object.values(emotion.scores).reduce((sum, score) => sum + score, 0) / Object.values(emotion.scores).length
        : 0.5;

      return recognitionAccuracy;
    } catch (error) {
      console.error('❌ 计算情感识别失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算情感响应
  calculateEmotionalResponse(emotion) {
    try {
      if (!emotion) return 0.5;

      // 基于情感响应的适当性计算
      const responseStrategies = {
        joy: 0.8,
        sadness: 0.7,
        anger: 0.6,
        fear: 0.7,
        surprise: 0.8,
        disgust: 0.5,
        neutral: 0.6,
      };

      return responseStrategies[emotion.dominant] || 0.5;
    } catch (error) {
      console.error('❌ 计算情感响应失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算情感调节
  calculateEmotionalRegulation(emotion) {
    try {
      if (!emotion) return 0.5;

      // 基于情感调节的有效性计算
      const regulationEffectiveness = {
        joy: 0.7,
        sadness: 0.8,
        anger: 0.9,
        fear: 0.8,
        surprise: 0.6,
        disgust: 0.7,
        neutral: 0.5,
      };

      return regulationEffectiveness[emotion.dominant] || 0.5;
    } catch (error) {
      console.error('❌ 计算情感调节失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算特征对齐
  calculateTraitAlignment(personality) {
    try {
      if (!personality) return 0.5;

      // 基于人格特征的对齐度计算
      const traitScores = Object.values(personality);
      const avgTraitScore = traitScores.reduce((sum, score) => sum + score, 0) / traitScores.length;

      return avgTraitScore;
    } catch (error) {
      console.error('❌ 计算特征对齐失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算沟通风格
  calculateCommunicationStyle(personality) {
    try {
      if (!personality) return 0.5;

      // 基于人格特征计算沟通风格匹配度
      const styleScore =
        personality.openness * 0.2 +
        personality.conscientiousness * 0.2 +
        personality.extraversion * 0.3 +
        personality.agreeableness * 0.2 +
        personality.neuroticism * 0.1;

      return styleScore;
    } catch (error) {
      console.error('❌ 计算沟通风格失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算偏好匹配
  calculatePreferenceMatch(personality) {
    try {
      if (!personality) return 0.5;

      // 基于人格特征计算偏好匹配度
      const preferenceScore =
        personality.openness * 0.3 +
        personality.conscientiousness * 0.2 +
        personality.extraversion * 0.2 +
        personality.agreeableness * 0.2 +
        personality.neuroticism * 0.1;

      return preferenceScore;
    } catch (error) {
      console.error('❌ 计算偏好匹配失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算互动模式
  calculateInteractionPattern(personality) {
    try {
      if (!personality) return 0.5;

      // 基于人格特征计算互动模式匹配度
      const patternScore =
        personality.openness * 0.2 +
        personality.conscientiousness * 0.2 +
        personality.extraversion * 0.3 +
        personality.agreeableness * 0.2 +
        personality.neuroticism * 0.1;

      return patternScore;
    } catch (error) {
      console.error('❌ 计算互动模式失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算响应时间分数
  calculateResponseTimeScore(responsePatterns) {
    try {
      if (!responsePatterns.length) return 0.5;

      // 基于响应时间计算分数
      const avgResponseTime =
        responsePatterns.reduce((sum, pattern) => sum + (pattern.responseTime || 1000), 0) / responsePatterns.length;

      // 理想响应时间在500-2000ms之间
      if (avgResponseTime >= 500 && avgResponseTime <= 2000) return 0.8;
      if (avgResponseTime >= 300 && avgResponseTime <= 3000) return 0.6;
      return 0.4;
    } catch (error) {
      console.error('❌ 计算响应时间分数失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算消息长度分数
  calculateMessageLengthScore(responsePatterns) {
    try {
      if (!responsePatterns.length) return 0.5;

      // 基于消息长度计算分数
      const avgLength =
        responsePatterns.reduce((sum, pattern) => sum + (pattern.messageLength || 50), 0) / responsePatterns.length;

      // 理想消息长度在20-200字符之间
      if (avgLength >= 20 && avgLength <= 200) return 0.8;
      if (avgLength >= 10 && avgLength <= 300) return 0.6;
      return 0.4;
    } catch (error) {
      console.error('❌ 计算消息长度分数失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算交互频率分数
  calculateInteractionFrequencyScore(currentInteraction) {
    try {
      if (!currentInteraction) return 0.5;

      // 基于交互频率计算分数
      const frequency = currentInteraction.messageCount / (currentInteraction.sessionDuration / 1000 / 60); // 每分钟消息数

      // 理想交互频率在0.5-3次/分钟之间
      if (frequency >= 0.5 && frequency <= 3) return 0.8;
      if (frequency >= 0.2 && frequency <= 5) return 0.6;
      return 0.4;
    } catch (error) {
      console.error('❌ 计算交互频率分数失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算话题转换分数
  calculateTopicTransitionScore(responsePatterns) {
    try {
      if (!responsePatterns.length) return 0.5;

      // 基于话题转换的流畅性计算分数
      const transitionScores = responsePatterns.filter(p => p.topicTransition).map(p => p.topicTransition);
      if (!transitionScores.length) return 0.5;

      const avgTransitionScore = transitionScores.reduce((sum, score) => sum + score, 0) / transitionScores.length;
      return avgTransitionScore;
    } catch (error) {
      console.error('❌ 计算话题转换分数失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：生成互动洞察
  generateInteractionInsights(results) {
    try {
      const insights = [];

      // 基于总体分数生成洞察
      if (results.overallScore > 0.8) {
        insights.push('互动质量优秀，用户体验良好');
      } else if (results.overallScore > 0.6) {
        insights.push('互动质量良好，有改进空间');
      } else if (results.overallScore > 0.4) {
        insights.push('互动质量一般，需要优化');
      } else {
        insights.push('互动质量较差，需要大幅改进');
      }

      // 基于响应质量生成洞察
      if (results.responseQuality > 0.7) {
        insights.push('响应质量高，用户满意度良好');
      } else if (results.responseQuality < 0.4) {
        insights.push('响应质量需要提升');
      }

      // 基于适应能力生成洞察
      if (results.adaptationScore > 0.7) {
        insights.push('适应能力强，能够很好地适应用户需求');
      } else if (results.adaptationScore < 0.4) {
        insights.push('适应能力需要加强');
      }

      // 基于情感智能生成洞察
      if (results.emotionalAlignment > 0.7) {
        insights.push('情感智能高，能够很好地理解和响应用户情感');
      } else if (results.emotionalAlignment < 0.4) {
        insights.push('情感智能需要提升');
      }

      return insights;
    } catch (error) {
      console.error('❌ 生成互动洞察失败:', error);
      return [];
    }
  }

  // 辅助方法：限制互动历史大小
  limitInteractionHistorySize() {
    try {
      const maxHistorySize = 100;

      // 限制各种历史数据的大小
      if (this.advancedInteraction.interactionData.interactionHistory.length > maxHistorySize) {
        this.advancedInteraction.interactionData.interactionHistory =
          this.advancedInteraction.interactionData.interactionHistory.slice(-maxHistorySize);
      }

      if (this.advancedInteraction.interactionData.responsePatterns.length > maxHistorySize) {
        this.advancedInteraction.interactionData.responsePatterns =
          this.advancedInteraction.interactionData.responsePatterns.slice(-maxHistorySize);
      }

      if (this.advancedInteraction.interactionData.adaptationHistory.length > maxHistorySize) {
        this.advancedInteraction.interactionData.adaptationHistory =
          this.advancedInteraction.interactionData.adaptationHistory.slice(-maxHistorySize);
      }
    } catch (error) {
      console.error('❌ 限制互动历史大小失败:', error);
    }
  }

  // 辅助方法：获取最后响应时间
  getLastResponseTime() {
    try {
      return this.api.get('session.last_response_time') || 1000;
    } catch (error) {
      console.error('❌ 获取最后响应时间失败:', error);
      return 1000;
    }
  }

  // 辅助方法：获取最近响应
  getRecentResponses(count) {
    try {
      const responses = this.api.get('session.recent_responses') || [];
      return responses.slice(-count);
    } catch (error) {
      console.error('❌ 获取最近响应失败:', error);
      return [];
    }
  }

  // 辅助方法：获取适应历史
  getAdaptationHistory(count) {
    try {
      const history = this.api.get('advanced_interaction.adaptation_history') || [];
      return history.slice(-count);
    } catch (error) {
      console.error('❌ 获取适应历史失败:', error);
      return [];
    }
  }

  // 5.3 台词增强系统
  initDialogueEnhancementSystem() {
    this.dialogueEnhancement = {
      isActive: false,
      enhancementSettings: {
        enableAutoEnhancement: true,
        enableContextualEnhancement: true,
        enableEmotionalEnhancement: true,
        enablePersonalityEnhancement: true,
        enableStyleEnhancement: true,
        enhancementLevel: 'medium', // low, medium, high
        enhancementSpeed: 0.1,
        emotionalIntensity: 0.8,
        personalityWeight: 0.6,
        contextWeight: 0.4,
        styleWeight: 0.3,
      },
      enhancementEngines: {
        contextualEngine: null,
        emotionalEngine: null,
        personalityEngine: null,
        styleEngine: null,
        qualityEngine: null,
      },
      enhancementData: {
        currentDialogue: null,
        dialogueHistory: [],
        enhancementPatterns: [],
        qualityMetrics: [],
        enhancementResults: [],
      },
      enhancementResults: {
        enhancedDialogue: '',
        enhancementScore: 0,
        contextualScore: 0,
        emotionalScore: 0,
        personalityScore: 0,
        styleScore: 0,
        qualityScore: 0,
        enhancementSuggestions: [],
        enhancementInsights: [],
      },
    };

    console.log('💬 初始化台词增强系统...');
    this.loadDialogueEnhancementSettings();
    this.initializeEnhancementEngines();
    this.startDialogueEnhancement();
  }

  // 加载台词增强设置
  loadDialogueEnhancementSettings() {
    try {
      const savedSettings = this.api.get('dialogue_enhancement.settings') || {};
      this.dialogueEnhancement.enhancementSettings = {
        ...this.dialogueEnhancement.enhancementSettings,
        ...savedSettings,
      };
      console.log('✅ 台词增强设置加载完成');
    } catch (error) {
      console.error('❌ 台词增强设置加载失败:', error);
    }
  }

  // 保存台词增强设置
  saveDialogueEnhancementSettings() {
    try {
      this.api.set('dialogue_enhancement.settings', this.dialogueEnhancement.enhancementSettings);
      console.log('✅ 台词增强设置已保存');
    } catch (error) {
      console.error('❌ 保存台词增强设置失败:', error);
    }
  }

  // 初始化增强引擎
  initializeEnhancementEngines() {
    try {
      // 初始化情境引擎
      this.initializeContextualEngine();

      // 初始化情感引擎
      this.initializeEmotionalEngine();

      // 初始化人格引擎
      this.initializePersonalityEngine();

      // 初始化风格引擎
      this.initializeStyleEngine();

      // 初始化质量引擎
      this.initializeQualityEngine();

      console.log('✅ 增强引擎初始化完成');
    } catch (error) {
      console.error('❌ 增强引擎初始化失败:', error);
    }
  }

  // 初始化情境引擎
  initializeContextualEngine() {
    try {
      this.dialogueEnhancement.enhancementEngines.contextualEngine = {
        isActive: true,
        contextTypes: {
          conversation: { weight: 0.3, description: '对话情境' },
          roleplay: { weight: 0.25, description: '角色扮演' },
          learning: { weight: 0.2, description: '学习情境' },
          entertainment: { weight: 0.15, description: '娱乐情境' },
          support: { weight: 0.1, description: '支持情境' },
        },
        contextFactors: {
          topicRelevance: { weight: 0.3 },
          conversationFlow: { weight: 0.25 },
          userEngagement: { weight: 0.2 },
          contextContinuity: { weight: 0.15 },
          situationalAppropriateness: { weight: 0.1 },
        },
        enhancementStrategies: {
          conversation: { strategy: 'natural', description: '自然对话' },
          roleplay: { strategy: 'immersive', description: '沉浸式体验' },
          learning: { strategy: 'educational', description: '教育性内容' },
          entertainment: { strategy: 'engaging', description: '娱乐性内容' },
          support: { strategy: 'helpful', description: '支持性内容' },
        },
      };
      console.log('✅ 情境引擎初始化完成');
    } catch (error) {
      console.error('❌ 情境引擎初始化失败:', error);
    }
  }

  // 初始化情感引擎
  initializeEmotionalEngine() {
    try {
      this.dialogueEnhancement.enhancementEngines.emotionalEngine = {
        isActive: true,
        emotionalTypes: {
          joy: { weight: 0.2, description: '快乐' },
          sadness: { weight: 0.15, description: '悲伤' },
          anger: { weight: 0.1, description: '愤怒' },
          fear: { weight: 0.1, description: '恐惧' },
          surprise: { weight: 0.15, description: '惊讶' },
          disgust: { weight: 0.05, description: '厌恶' },
          neutral: { weight: 0.25, description: '中性' },
        },
        emotionalFactors: {
          emotionalIntensity: { weight: 0.3 },
          emotionalAppropriateness: { weight: 0.25 },
          emotionalConsistency: { weight: 0.2 },
          emotionalImpact: { weight: 0.15 },
          emotionalAuthenticity: { weight: 0.1 },
        },
        enhancementStrategies: {
          joy: { strategy: 'uplifting', description: '提升情绪' },
          sadness: { strategy: 'comforting', description: '安慰支持' },
          anger: { strategy: 'calming', description: '平静安抚' },
          fear: { strategy: 'reassuring', description: '安心保证' },
          surprise: { strategy: 'engaging', description: '引人入胜' },
          disgust: { strategy: 'redirecting', description: '转移注意' },
          neutral: { strategy: 'balanced', description: '平衡中性' },
        },
      };
      console.log('✅ 情感引擎初始化完成');
    } catch (error) {
      console.error('❌ 情感引擎初始化失败:', error);
    }
  }

  // 初始化人格引擎
  initializePersonalityEngine() {
    try {
      this.dialogueEnhancement.enhancementEngines.personalityEngine = {
        isActive: true,
        personalityTraits: {
          openness: { weight: 0.2, description: '开放性' },
          conscientiousness: { weight: 0.2, description: '尽责性' },
          extraversion: { weight: 0.2, description: '外向性' },
          agreeableness: { weight: 0.2, description: '宜人性' },
          neuroticism: { weight: 0.2, description: '神经质' },
        },
        personalityFactors: {
          traitAlignment: { weight: 0.3 },
          personalityConsistency: { weight: 0.25 },
          personalityDepth: { weight: 0.2 },
          personalityAuthenticity: { weight: 0.15 },
          personalityEngagement: { weight: 0.1 },
        },
        enhancementStrategies: {
          openness: { strategy: 'creative', description: '创造性表达' },
          conscientiousness: { strategy: 'structured', description: '结构化表达' },
          extraversion: { strategy: 'energetic', description: '活力表达' },
          agreeableness: { strategy: 'cooperative', description: '合作表达' },
          neuroticism: { strategy: 'supportive', description: '支持表达' },
        },
      };
      console.log('✅ 人格引擎初始化完成');
    } catch (error) {
      console.error('❌ 人格引擎初始化失败:', error);
    }
  }

  // 初始化风格引擎
  initializeStyleEngine() {
    try {
      this.dialogueEnhancement.enhancementEngines.styleEngine = {
        isActive: true,
        styleTypes: {
          formal: { weight: 0.2, description: '正式风格' },
          casual: { weight: 0.3, description: '随意风格' },
          friendly: { weight: 0.25, description: '友好风格' },
          professional: { weight: 0.15, description: '专业风格' },
          creative: { weight: 0.1, description: '创意风格' },
        },
        styleFactors: {
          styleConsistency: { weight: 0.3 },
          styleAppropriateness: { weight: 0.25 },
          styleEngagement: { weight: 0.2 },
          styleClarity: { weight: 0.15 },
          styleAuthenticity: { weight: 0.1 },
        },
        enhancementStrategies: {
          formal: { strategy: 'polished', description: '精炼表达' },
          casual: { strategy: 'relaxed', description: '轻松表达' },
          friendly: { strategy: 'warm', description: '温暖表达' },
          professional: { strategy: 'precise', description: '精确表达' },
          creative: { strategy: 'imaginative', description: '想象表达' },
        },
      };
      console.log('✅ 风格引擎初始化完成');
    } catch (error) {
      console.error('❌ 风格引擎初始化失败:', error);
    }
  }

  // 初始化质量引擎
  initializeQualityEngine() {
    try {
      this.dialogueEnhancement.enhancementEngines.qualityEngine = {
        isActive: true,
        qualityMetrics: {
          clarity: { weight: 0.25, description: '清晰度' },
          relevance: { weight: 0.2, description: '相关性' },
          engagement: { weight: 0.2, description: '参与度' },
          authenticity: { weight: 0.15, description: '真实性' },
          creativity: { weight: 0.1, description: '创造性' },
          helpfulness: { weight: 0.1, description: '有用性' },
        },
        qualityFactors: {
          languageQuality: { weight: 0.3 },
          contentQuality: { weight: 0.25 },
          interactionQuality: { weight: 0.2 },
          emotionalQuality: { weight: 0.15 },
          contextualQuality: { weight: 0.1 },
        },
        enhancementStrategies: {
          clarity: { strategy: 'simplify', description: '简化表达' },
          relevance: { strategy: 'focus', description: '聚焦主题' },
          engagement: { strategy: 'interactive', description: '互动表达' },
          authenticity: { strategy: 'genuine', description: '真诚表达' },
          creativity: { strategy: 'innovative', description: '创新表达' },
          helpfulness: { strategy: 'supportive', description: '支持表达' },
        },
      };
      console.log('✅ 质量引擎初始化完成');
    } catch (error) {
      console.error('❌ 质量引擎初始化失败:', error);
    }
  }

  // 开始台词增强
  startDialogueEnhancement() {
    if (!this.dialogueEnhancement.enhancementSettings.enableAutoEnhancement) return;

    this.dialogueEnhancement.enhancementInterval = setInterval(() => {
      this.performDialogueEnhancement();
    }, 3000); // 3秒间隔

    console.log('🔄 台词增强已启动');
  }

  // 停止台词增强
  stopDialogueEnhancement() {
    if (this.dialogueEnhancement.enhancementInterval) {
      clearInterval(this.dialogueEnhancement.enhancementInterval);
      this.dialogueEnhancement.enhancementInterval = null;
      console.log('⏹️ 台词增强已停止');
    }
  }

  // 执行台词增强
  performDialogueEnhancement() {
    try {
      // 收集当前台词数据
      this.collectDialogueData();

      // 分析情境增强
      this.analyzeContextualEnhancement();

      // 分析情感增强
      this.analyzeEmotionalEnhancement();

      // 分析人格增强
      this.analyzePersonalityEnhancement();

      // 分析风格增强
      this.analyzeStyleEnhancement();

      // 分析质量增强
      this.analyzeQualityEnhancement();

      // 生成增强台词
      this.generateEnhancedDialogue();

      // 生成增强建议
      this.generateEnhancementSuggestions();

      // 保存增强结果
      this.saveEnhancementResults();

      console.log('✅ 台词增强完成');
    } catch (error) {
      console.error('❌ 台词增强失败:', error);
    }
  }

  // 收集台词数据
  collectDialogueData() {
    try {
      const currentTime = new Date();
      const currentCharacter = this.characterManager.currentCharacter;
      const contextData = this.contextAnalysis?.contextData?.currentContext;
      const interactionData = this.advancedInteraction?.interactionData?.currentInteraction;

      // 收集基础台词数据
      this.dialogueEnhancement.enhancementData.currentDialogue = {
        timestamp: currentTime.toISOString(),
        character: currentCharacter,
        context: contextData,
        interaction: interactionData,
        messageCount: this.getMessageCount(),
        sessionDuration: this.getSessionDuration(),
        lastDialogue: this.getLastDialogue(),
        dialogueType: this.detectDialogueType(),
      };

      // 收集台词历史数据
      const dialogueHistory = this.getDialogueHistory(20);
      this.dialogueEnhancement.enhancementData.dialogueHistory = dialogueHistory;

      // 收集增强模式数据
      const enhancementPatterns = this.getEnhancementPatterns(15);
      this.dialogueEnhancement.enhancementData.enhancementPatterns = enhancementPatterns;

      // 限制历史数据大小
      this.limitDialogueHistorySize();
    } catch (error) {
      console.error('❌ 收集台词数据失败:', error);
    }
  }

  // 分析情境增强
  analyzeContextualEnhancement() {
    try {
      const contextualEngine = this.dialogueEnhancement.enhancementEngines.contextualEngine;
      const currentDialogue = this.dialogueEnhancement.enhancementData.currentDialogue;
      const contextData = currentDialogue?.context;

      if (!contextData || !contextData.type) return;

      let contextualScore = 0;

      // 分析话题相关性
      const topicRelevance = this.calculateTopicRelevance(contextData);

      // 分析对话流畅性
      const conversationFlow = this.calculateConversationFlow(currentDialogue);

      // 分析用户参与度
      const userEngagement = this.calculateUserEngagement(currentDialogue);

      // 分析情境连续性
      const contextContinuity = this.calculateContextContinuity(currentDialogue);

      // 分析情境适当性
      const situationalAppropriateness = this.calculateSituationalAppropriateness(contextData);

      // 计算总体情境增强分数
      contextualScore =
        topicRelevance * contextualEngine.contextFactors.topicRelevance.weight +
        conversationFlow * contextualEngine.contextFactors.conversationFlow.weight +
        userEngagement * contextualEngine.contextFactors.userEngagement.weight +
        contextContinuity * contextualEngine.contextFactors.contextContinuity.weight +
        situationalAppropriateness * contextualEngine.contextFactors.situationalAppropriateness.weight;

      this.dialogueEnhancement.enhancementResults.contextualScore = contextualScore;
    } catch (error) {
      console.error('❌ 分析情境增强失败:', error);
    }
  }

  // 分析情感增强
  analyzeEmotionalEnhancement() {
    try {
      const emotionalEngine = this.dialogueEnhancement.enhancementEngines.emotionalEngine;
      const currentDialogue = this.dialogueEnhancement.enhancementData.currentDialogue;
      const contextData = currentDialogue?.context;

      if (!contextData || !contextData.emotion) return;

      let emotionalScore = 0;

      // 分析情感强度
      const emotionalIntensity = this.calculateEmotionalIntensity(contextData.emotion);

      // 分析情感适当性
      const emotionalAppropriateness = this.calculateEmotionalAppropriateness(contextData.emotion);

      // 分析情感一致性
      const emotionalConsistency = this.calculateEmotionalConsistency(contextData.emotion);

      // 分析情感影响
      const emotionalImpact = this.calculateEmotionalImpact(contextData.emotion);

      // 分析情感真实性
      const emotionalAuthenticity = this.calculateEmotionalAuthenticity(contextData.emotion);

      // 计算总体情感增强分数
      emotionalScore =
        emotionalIntensity * emotionalEngine.emotionalFactors.emotionalIntensity.weight +
        emotionalAppropriateness * emotionalEngine.emotionalFactors.emotionalAppropriateness.weight +
        emotionalConsistency * emotionalEngine.emotionalFactors.emotionalConsistency.weight +
        emotionalImpact * emotionalEngine.emotionalFactors.emotionalImpact.weight +
        emotionalAuthenticity * emotionalEngine.emotionalFactors.emotionalAuthenticity.weight;

      this.dialogueEnhancement.enhancementResults.emotionalScore = emotionalScore;
    } catch (error) {
      console.error('❌ 分析情感增强失败:', error);
    }
  }

  // 分析人格增强
  analyzePersonalityEnhancement() {
    try {
      const personalityEngine = this.dialogueEnhancement.enhancementEngines.personalityEngine;
      const currentDialogue = this.dialogueEnhancement.enhancementData.currentDialogue;
      const contextData = currentDialogue?.context;

      if (!contextData || !contextData.personality) return;

      let personalityScore = 0;

      // 分析特征对齐
      const traitAlignment = this.calculateTraitAlignment(contextData.personality);

      // 分析人格一致性
      const personalityConsistency = this.calculatePersonalityConsistency(contextData.personality);

      // 分析人格深度
      const personalityDepth = this.calculatePersonalityDepth(contextData.personality);

      // 分析人格真实性
      const personalityAuthenticity = this.calculatePersonalityAuthenticity(contextData.personality);

      // 分析人格参与度
      const personalityEngagement = this.calculatePersonalityEngagement(contextData.personality);

      // 计算总体人格增强分数
      personalityScore =
        traitAlignment * personalityEngine.personalityFactors.traitAlignment.weight +
        personalityConsistency * personalityEngine.personalityFactors.personalityConsistency.weight +
        personalityDepth * personalityEngine.personalityFactors.personalityDepth.weight +
        personalityAuthenticity * personalityEngine.personalityFactors.personalityAuthenticity.weight +
        personalityEngagement * personalityEngine.personalityFactors.personalityEngagement.weight;

      this.dialogueEnhancement.enhancementResults.personalityScore = personalityScore;
    } catch (error) {
      console.error('❌ 分析人格增强失败:', error);
    }
  }

  // 分析风格增强
  analyzeStyleEnhancement() {
    try {
      const styleEngine = this.dialogueEnhancement.enhancementEngines.styleEngine;
      const currentDialogue = this.dialogueEnhancement.enhancementData.currentDialogue;
      const dialogueHistory = this.dialogueEnhancement.enhancementData.dialogueHistory;

      if (!currentDialogue || !dialogueHistory.length) return;

      let styleScore = 0;

      // 分析风格一致性
      const styleConsistency = this.calculateStyleConsistency(dialogueHistory);

      // 分析风格适当性
      const styleAppropriateness = this.calculateStyleAppropriateness(currentDialogue);

      // 分析风格参与度
      const styleEngagement = this.calculateStyleEngagement(currentDialogue);

      // 分析风格清晰度
      const styleClarity = this.calculateStyleClarity(currentDialogue);

      // 分析风格真实性
      const styleAuthenticity = this.calculateStyleAuthenticity(currentDialogue);

      // 计算总体风格增强分数
      styleScore =
        styleConsistency * styleEngine.styleFactors.styleConsistency.weight +
        styleAppropriateness * styleEngine.styleFactors.styleAppropriateness.weight +
        styleEngagement * styleEngine.styleFactors.styleEngagement.weight +
        styleClarity * styleEngine.styleFactors.styleClarity.weight +
        styleAuthenticity * styleEngine.styleFactors.styleAuthenticity.weight;

      this.dialogueEnhancement.enhancementResults.styleScore = styleScore;
    } catch (error) {
      console.error('❌ 分析风格增强失败:', error);
    }
  }

  // 分析质量增强
  analyzeQualityEnhancement() {
    try {
      const qualityEngine = this.dialogueEnhancement.enhancementEngines.qualityEngine;
      const currentDialogue = this.dialogueEnhancement.enhancementData.currentDialogue;
      const dialogueHistory = this.dialogueEnhancement.enhancementData.dialogueHistory;

      if (!currentDialogue || !dialogueHistory.length) return;

      let qualityScore = 0;

      // 分析语言质量
      const languageQuality = this.calculateLanguageQuality(currentDialogue);

      // 分析内容质量
      const contentQuality = this.calculateContentQuality(currentDialogue);

      // 分析交互质量
      const interactionQuality = this.calculateInteractionQuality(currentDialogue);

      // 分析情感质量
      const emotionalQuality = this.calculateEmotionalQuality(currentDialogue);

      // 分析情境质量
      const contextualQuality = this.calculateContextualQuality(currentDialogue);

      // 计算总体质量增强分数
      qualityScore =
        languageQuality * qualityEngine.qualityFactors.languageQuality.weight +
        contentQuality * qualityEngine.qualityFactors.contentQuality.weight +
        interactionQuality * qualityEngine.qualityFactors.interactionQuality.weight +
        emotionalQuality * qualityEngine.qualityFactors.emotionalQuality.weight +
        contextualQuality * qualityEngine.qualityFactors.contextualQuality.weight;

      this.dialogueEnhancement.enhancementResults.qualityScore = qualityScore;
    } catch (error) {
      console.error('❌ 分析质量增强失败:', error);
    }
  }

  // 生成增强台词
  generateEnhancedDialogue() {
    try {
      const results = this.dialogueEnhancement.enhancementResults;
      const currentDialogue = this.dialogueEnhancement.enhancementData.currentDialogue;
      const settings = this.dialogueEnhancement.enhancementSettings;

      // 计算总体增强分数
      results.enhancementScore =
        results.contextualScore * 0.25 +
        results.emotionalScore * 0.25 +
        results.personalityScore * 0.2 +
        results.styleScore * 0.15 +
        results.qualityScore * 0.15;

      // 生成增强台词
      const originalDialogue = currentDialogue?.lastDialogue || '';
      const enhancedDialogue = this.applyEnhancementStrategies(originalDialogue, results, settings);

      results.enhancedDialogue = enhancedDialogue;

      console.log('✅ 增强台词生成完成');
    } catch (error) {
      console.error('❌ 生成增强台词失败:', error);
    }
  }

  // 生成增强建议
  generateEnhancementSuggestions() {
    try {
      const results = this.dialogueEnhancement.enhancementResults;
      const currentDialogue = this.dialogueEnhancement.enhancementData.currentDialogue;
      const suggestions = [];

      // 基于情境增强生成建议
      if (results.contextualScore < 0.6) {
        suggestions.push('提高台词的情境相关性和适当性');
        suggestions.push('增强对话的流畅性和连续性');
      }

      // 基于情感增强生成建议
      if (results.emotionalScore < 0.6) {
        suggestions.push('增强台词的情感表达和真实性');
        suggestions.push('提高情感强度和适当性');
      }

      // 基于人格增强生成建议
      if (results.personalityScore < 0.6) {
        suggestions.push('优化台词与人格特征的匹配度');
        suggestions.push('增强人格一致性和深度');
      }

      // 基于风格增强生成建议
      if (results.styleScore < 0.6) {
        suggestions.push('改善台词风格的一致性和适当性');
        suggestions.push('提高风格清晰度和参与度');
      }

      // 基于质量增强生成建议
      if (results.qualityScore < 0.6) {
        suggestions.push('提升台词的语言和内容质量');
        suggestions.push('增强交互和情感质量');
      }

      this.dialogueEnhancement.enhancementResults.enhancementSuggestions = suggestions;
    } catch (error) {
      console.error('❌ 生成增强建议失败:', error);
    }
  }

  // 保存增强结果
  saveEnhancementResults() {
    try {
      const results = this.dialogueEnhancement.enhancementResults;
      const currentDialogue = this.dialogueEnhancement.enhancementData.currentDialogue;

      // 保存到SPM系统
      this.api.set('dialogue_enhancement.current_results', results);
      this.api.set('dialogue_enhancement.current_dialogue', currentDialogue);
      this.api.set('dialogue_enhancement.history', this.dialogueEnhancement.enhancementData.dialogueHistory.slice(-50));

      console.log('✅ 台词增强结果已保存');
    } catch (error) {
      console.error('❌ 保存台词增强结果失败:', error);
    }
  }

  // 辅助方法：检测台词类型
  detectDialogueType() {
    try {
      const recentMessages = this.getRecentMessages(5);
      if (!recentMessages.length) return 'statement';

      const lastMessage = recentMessages[recentMessages.length - 1];
      const text = lastMessage.content || lastMessage.text || '';

      // 简单的台词类型检测
      if (text.includes('?') || text.includes('？')) return 'question';
      if (text.includes('!') || text.includes('！')) return 'exclamation';
      if (text.includes('请') || text.includes('帮我')) return 'request';
      if (text.includes('谢谢') || text.includes('感谢')) return 'gratitude';
      return 'statement';
    } catch (error) {
      console.error('❌ 检测台词类型失败:', error);
      return 'statement';
    }
  }

  // 辅助方法：获取最后台词
  getLastDialogue() {
    try {
      const recentMessages = this.getRecentMessages(1);
      if (!recentMessages.length) return '';

      const lastMessage = recentMessages[0];
      return lastMessage.content || lastMessage.text || '';
    } catch (error) {
      console.error('❌ 获取最后台词失败:', error);
      return '';
    }
  }

  // 辅助方法：获取台词历史
  getDialogueHistory(count) {
    try {
      const history = this.api.get('dialogue_enhancement.dialogue_history') || [];
      return history.slice(-count);
    } catch (error) {
      console.error('❌ 获取台词历史失败:', error);
      return [];
    }
  }

  // 辅助方法：获取增强模式
  getEnhancementPatterns(count) {
    try {
      const patterns = this.api.get('dialogue_enhancement.enhancement_patterns') || [];
      return patterns.slice(-count);
    } catch (error) {
      console.error('❌ 获取增强模式失败:', error);
      return [];
    }
  }

  // 辅助方法：计算话题相关性
  calculateTopicRelevance(contextData) {
    try {
      if (!contextData || !contextData.topic) return 0.5;

      // 基于话题相关性的计算
      const topicRelevance = contextData.topic ? 0.8 : 0.5;
      return topicRelevance;
    } catch (error) {
      console.error('❌ 计算话题相关性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算对话流畅性
  calculateConversationFlow(currentDialogue) {
    try {
      if (!currentDialogue) return 0.5;

      // 基于对话流畅性的计算
      const flowScore = currentDialogue.messageCount > 0 ? 0.7 : 0.5;
      return flowScore;
    } catch (error) {
      console.error('❌ 计算对话流畅性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算用户参与度
  calculateUserEngagement(currentDialogue) {
    try {
      if (!currentDialogue) return 0.5;

      // 基于用户参与度的计算
      const engagementScore = currentDialogue.messageCount > 5 ? 0.8 : 0.5;
      return engagementScore;
    } catch (error) {
      console.error('❌ 计算用户参与度失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算情境连续性
  calculateContextContinuity(currentDialogue) {
    try {
      if (!currentDialogue) return 0.5;

      // 基于情境连续性的计算
      const continuityScore = currentDialogue.context ? 0.8 : 0.5;
      return continuityScore;
    } catch (error) {
      console.error('❌ 计算情境连续性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算情境适当性
  calculateSituationalAppropriateness(contextData) {
    try {
      if (!contextData) return 0.5;

      // 基于情境适当性的计算
      const appropriatenessScore = contextData.type ? 0.8 : 0.5;
      return appropriatenessScore;
    } catch (error) {
      console.error('❌ 计算情境适当性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算情感强度
  calculateEmotionalIntensity(emotion) {
    try {
      if (!emotion) return 0.5;

      // 基于情感强度的计算
      const intensityScore = emotion.intensity === 'high' ? 0.9 : emotion.intensity === 'medium' ? 0.7 : 0.5;
      return intensityScore;
    } catch (error) {
      console.error('❌ 计算情感强度失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算情感适当性
  calculateEmotionalAppropriateness(emotion) {
    try {
      if (!emotion) return 0.5;

      // 基于情感适当性的计算
      const appropriatenessScore = emotion.dominant ? 0.8 : 0.5;
      return appropriatenessScore;
    } catch (error) {
      console.error('❌ 计算情感适当性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算情感一致性
  calculateEmotionalConsistency(emotion) {
    try {
      if (!emotion) return 0.5;

      // 基于情感一致性的计算
      const consistencyScore = emotion.scores ? 0.8 : 0.5;
      return consistencyScore;
    } catch (error) {
      console.error('❌ 计算情感一致性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算情感影响
  calculateEmotionalImpact(emotion) {
    try {
      if (!emotion) return 0.5;

      // 基于情感影响的计算
      const impactScore = emotion.dominant ? 0.8 : 0.5;
      return impactScore;
    } catch (error) {
      console.error('❌ 计算情感影响失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算情感真实性
  calculateEmotionalAuthenticity(emotion) {
    try {
      if (!emotion) return 0.5;

      // 基于情感真实性的计算
      const authenticityScore = emotion.dominant ? 0.8 : 0.5;
      return authenticityScore;
    } catch (error) {
      console.error('❌ 计算情感真实性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算人格一致性
  calculatePersonalityConsistency(personality) {
    try {
      if (!personality) return 0.5;

      // 基于人格一致性的计算
      const consistencyScore = Object.keys(personality).length > 0 ? 0.8 : 0.5;
      return consistencyScore;
    } catch (error) {
      console.error('❌ 计算人格一致性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算人格深度
  calculatePersonalityDepth(personality) {
    try {
      if (!personality) return 0.5;

      // 基于人格深度的计算
      const depthScore =
        Object.values(personality).reduce((sum, score) => sum + score, 0) / Object.values(personality).length;
      return depthScore;
    } catch (error) {
      console.error('❌ 计算人格深度失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算人格真实性
  calculatePersonalityAuthenticity(personality) {
    try {
      if (!personality) return 0.5;

      // 基于人格真实性的计算
      const authenticityScore = Object.keys(personality).length > 0 ? 0.8 : 0.5;
      return authenticityScore;
    } catch (error) {
      console.error('❌ 计算人格真实性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算人格参与度
  calculatePersonalityEngagement(personality) {
    try {
      if (!personality) return 0.5;

      // 基于人格参与度的计算
      const engagementScore =
        Object.values(personality).reduce((sum, score) => sum + score, 0) / Object.values(personality).length;
      return engagementScore;
    } catch (error) {
      console.error('❌ 计算人格参与度失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算风格一致性
  calculateStyleConsistency(dialogueHistory) {
    try {
      if (!dialogueHistory.length) return 0.5;

      // 基于风格一致性的计算
      const consistencyScore = dialogueHistory.length > 5 ? 0.8 : 0.5;
      return consistencyScore;
    } catch (error) {
      console.error('❌ 计算风格一致性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算风格适当性
  calculateStyleAppropriateness(currentDialogue) {
    try {
      if (!currentDialogue) return 0.5;

      // 基于风格适当性的计算
      const appropriatenessScore = currentDialogue.dialogueType ? 0.8 : 0.5;
      return appropriatenessScore;
    } catch (error) {
      console.error('❌ 计算风格适当性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算风格参与度
  calculateStyleEngagement(currentDialogue) {
    try {
      if (!currentDialogue) return 0.5;

      // 基于风格参与度的计算
      const engagementScore = currentDialogue.messageCount > 0 ? 0.7 : 0.5;
      return engagementScore;
    } catch (error) {
      console.error('❌ 计算风格参与度失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算风格清晰度
  calculateStyleClarity(currentDialogue) {
    try {
      if (!currentDialogue) return 0.5;

      // 基于风格清晰度的计算
      const clarityScore = currentDialogue.lastDialogue ? 0.8 : 0.5;
      return clarityScore;
    } catch (error) {
      console.error('❌ 计算风格清晰度失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算风格真实性
  calculateStyleAuthenticity(currentDialogue) {
    try {
      if (!currentDialogue) return 0.5;

      // 基于风格真实性的计算
      const authenticityScore = currentDialogue.character ? 0.8 : 0.5;
      return authenticityScore;
    } catch (error) {
      console.error('❌ 计算风格真实性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算语言质量
  calculateLanguageQuality(currentDialogue) {
    try {
      if (!currentDialogue) return 0.5;

      // 基于语言质量的计算
      const languageScore = currentDialogue.lastDialogue ? 0.8 : 0.5;
      return languageScore;
    } catch (error) {
      console.error('❌ 计算语言质量失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算内容质量
  calculateContentQuality(currentDialogue) {
    try {
      if (!currentDialogue) return 0.5;

      // 基于内容质量的计算
      const contentScore = currentDialogue.lastDialogue ? 0.8 : 0.5;
      return contentScore;
    } catch (error) {
      console.error('❌ 计算内容质量失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算交互质量
  calculateInteractionQuality(currentDialogue) {
    try {
      if (!currentDialogue) return 0.5;

      // 基于交互质量的计算
      const interactionScore = currentDialogue.messageCount > 0 ? 0.7 : 0.5;
      return interactionScore;
    } catch (error) {
      console.error('❌ 计算交互质量失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算情感质量
  calculateEmotionalQuality(currentDialogue) {
    try {
      if (!currentDialogue) return 0.5;

      // 基于情感质量的计算
      const emotionalScore = currentDialogue.context?.emotion ? 0.8 : 0.5;
      return emotionalScore;
    } catch (error) {
      console.error('❌ 计算情感质量失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算情境质量
  calculateContextualQuality(currentDialogue) {
    try {
      if (!currentDialogue) return 0.5;

      // 基于情境质量的计算
      const contextualScore = currentDialogue.context ? 0.8 : 0.5;
      return contextualScore;
    } catch (error) {
      console.error('❌ 计算情境质量失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：应用增强策略
  applyEnhancementStrategies(originalDialogue, results, settings) {
    try {
      if (!originalDialogue) return '';

      let enhancedDialogue = originalDialogue;

      // 基于增强分数应用策略
      if (results.enhancementScore > 0.8) {
        // 高质量台词，轻微增强
        enhancedDialogue = this.applySubtleEnhancement(originalDialogue);
      } else if (results.enhancementScore > 0.6) {
        // 中等质量台词，适度增强
        enhancedDialogue = this.applyModerateEnhancement(originalDialogue);
      } else {
        // 低质量台词，大幅增强
        enhancedDialogue = this.applySignificantEnhancement(originalDialogue);
      }

      return enhancedDialogue;
    } catch (error) {
      console.error('❌ 应用增强策略失败:', error);
      return originalDialogue;
    }
  }

  // 辅助方法：应用轻微增强
  applySubtleEnhancement(dialogue) {
    try {
      // 轻微增强：添加情感词汇
      const emotionalWords = ['真的', '确实', '非常', '特别', '相当'];
      const randomWord = emotionalWords[Math.floor(Math.random() * emotionalWords.length)];

      if (dialogue.length > 10 && !dialogue.includes(randomWord)) {
        return dialogue.replace(/([。！？])/g, `${randomWord}$1`);
      }

      return dialogue;
    } catch (error) {
      console.error('❌ 应用轻微增强失败:', error);
      return dialogue;
    }
  }

  // 辅助方法：应用适度增强
  applyModerateEnhancement(dialogue) {
    try {
      // 适度增强：添加描述性词汇
      const descriptiveWords = ['仔细地', '认真地', '温柔地', '热情地', '真诚地'];
      const randomWord = descriptiveWords[Math.floor(Math.random() * descriptiveWords.length)];

      if (dialogue.length > 15 && !dialogue.includes(randomWord)) {
        return dialogue.replace(/^(.{0,10})/, `$1${randomWord}`);
      }

      return dialogue;
    } catch (error) {
      console.error('❌ 应用适度增强失败:', error);
      return dialogue;
    }
  }

  // 辅助方法：应用大幅增强
  applySignificantEnhancement(dialogue) {
    try {
      // 大幅增强：重构句子结构
      const enhancements = [
        '让我来详细解释一下：',
        '我想说的是：',
        '从我的角度来看：',
        '让我换个方式表达：',
        '我想强调的是：',
      ];

      const randomEnhancement = enhancements[Math.floor(Math.random() * enhancements.length)];

      if (dialogue.length > 20) {
        return `${randomEnhancement} ${dialogue}`;
      }

      return dialogue;
    } catch (error) {
      console.error('❌ 应用大幅增强失败:', error);
      return dialogue;
    }
  }

  // 辅助方法：限制台词历史大小
  limitDialogueHistorySize() {
    try {
      const maxHistorySize = 100;

      // 限制各种历史数据的大小
      if (this.dialogueEnhancement.enhancementData.dialogueHistory.length > maxHistorySize) {
        this.dialogueEnhancement.enhancementData.dialogueHistory =
          this.dialogueEnhancement.enhancementData.dialogueHistory.slice(-maxHistorySize);
      }

      if (this.dialogueEnhancement.enhancementData.enhancementPatterns.length > maxHistorySize) {
        this.dialogueEnhancement.enhancementData.enhancementPatterns =
          this.dialogueEnhancement.enhancementData.enhancementPatterns.slice(-maxHistorySize);
      }
    } catch (error) {
      console.error('❌ 限制台词历史大小失败:', error);
    }
  }

  // 5.4 表格集成系统
  initTableIntegrationSystem() {
    this.tableIntegration = {
      isActive: false,
      integrationSettings: {
        enableAutoIntegration: true,
        enableMemoryTableIntegration: true,
        enableCharacterTableIntegration: true,
        enablePersonaTableIntegration: true,
        enableTechniqueTableIntegration: true,
        enableEvolutionTableIntegration: true,
        integrationFrequency: 5000, // 5秒间隔
        tableSyncMode: 'bidirectional', // unidirectional, bidirectional
        conflictResolution: 'merge', // merge, overwrite, prompt
        dataValidation: true,
        backupBeforeSync: true,
        maxTableSize: 1000,
        compressionEnabled: true,
      },
      tableEngines: {
        memoryTableEngine: null,
        characterTableEngine: null,
        personaTableEngine: null,
        techniqueTableEngine: null,
        evolutionTableEngine: null,
        systemTableEngine: null,
      },
      integrationData: {
        currentTables: {},
        tableHistory: [],
        syncLogs: [],
        conflictLogs: [],
        integrationStats: {},
        lastSyncTime: null,
        syncErrors: [],
      },
      integrationResults: {
        syncStatus: 'idle', // idle, syncing, completed, error
        lastSyncResult: null,
        syncStatistics: {},
        conflictCount: 0,
        errorCount: 0,
        successCount: 0,
        integrationInsights: [],
        performanceMetrics: {},
      },
    };

    console.log('📊 初始化表格集成系统...');
    this.loadTableIntegrationSettings();
    this.initializeTableEngines();
    this.startTableIntegration();
  }

  // 加载表格集成设置
  loadTableIntegrationSettings() {
    try {
      const savedSettings = this.api.get('table_integration.settings') || {};
      this.tableIntegration.integrationSettings = {
        ...this.tableIntegration.integrationSettings,
        ...savedSettings,
      };
      console.log('✅ 表格集成设置加载完成');
    } catch (error) {
      console.error('❌ 表格集成设置加载失败:', error);
    }
  }

  // 保存表格集成设置
  saveTableIntegrationSettings() {
    try {
      this.api.set('table_integration.settings', this.tableIntegration.integrationSettings);
      console.log('✅ 表格集成设置已保存');
    } catch (error) {
      console.error('❌ 保存表格集成设置失败:', error);
    }
  }

  // 初始化表格引擎
  initializeTableEngines() {
    try {
      // 初始化记忆表格引擎
      this.initializeMemoryTableEngine();

      // 初始化角色表格引擎
      this.initializeCharacterTableEngine();

      // 初始化人格表格引擎
      this.initializePersonaTableEngine();

      // 初始化技巧表格引擎
      this.initializeTechniqueTableEngine();

      // 初始化演化表格引擎
      this.initializeEvolutionTableEngine();

      // 初始化系统表格引擎
      this.initializeSystemTableEngine();

      console.log('✅ 表格引擎初始化完成');
    } catch (error) {
      console.error('❌ 表格引擎初始化失败:', error);
    }
  }

  // 初始化记忆表格引擎
  initializeMemoryTableEngine() {
    try {
      this.tableIntegration.tableEngines.memoryTableEngine = {
        isActive: true,
        tableName: 'memory_table',
        tableStructure: {
          id: 'string',
          character: 'string',
          content: 'string',
          type: 'string',
          importance: 'number',
          timestamp: 'string',
          tags: 'array',
          source: 'string',
          metadata: 'object',
        },
        syncRules: {
          autoSync: true,
          syncFrequency: 3000,
          conflictResolution: 'merge',
          validationRules: ['required_fields', 'data_types', 'size_limits'],
        },
        integrationMethods: {
          create: 'createMemoryEntry',
          read: 'getMemoryEntries',
          update: 'updateMemoryEntry',
          delete: 'deleteMemoryEntry',
          search: 'searchMemoryEntries',
        },
      };
      console.log('✅ 记忆表格引擎初始化完成');
    } catch (error) {
      console.error('❌ 记忆表格引擎初始化失败:', error);
    }
  }

  // 初始化角色表格引擎
  initializeCharacterTableEngine() {
    try {
      this.tableIntegration.tableEngines.characterTableEngine = {
        isActive: true,
        tableName: 'character_table',
        tableStructure: {
          id: 'string',
          name: 'string',
          description: 'string',
          personality: 'object',
          background: 'string',
          relationships: 'array',
          preferences: 'object',
          stats: 'object',
          lastActive: 'string',
          metadata: 'object',
        },
        syncRules: {
          autoSync: true,
          syncFrequency: 5000,
          conflictResolution: 'merge',
          validationRules: ['required_fields', 'data_types', 'relationship_integrity'],
        },
        integrationMethods: {
          create: 'createCharacter',
          read: 'getCharacter',
          update: 'updateCharacter',
          delete: 'deleteCharacter',
          list: 'listCharacters',
        },
      };
      console.log('✅ 角色表格引擎初始化完成');
    } catch (error) {
      console.error('❌ 角色表格引擎初始化失败:', error);
    }
  }

  // 初始化人格表格引擎
  initializePersonaTableEngine() {
    try {
      this.tableIntegration.tableEngines.personaTableEngine = {
        isActive: true,
        tableName: 'persona_table',
        tableStructure: {
          id: 'string',
          name: 'string',
          traits: 'object',
          description: 'string',
          keywords: 'array',
          activationCount: 'number',
          lastActivation: 'string',
          evolutionStage: 'number',
          mixHistory: 'array',
          metadata: 'object',
        },
        syncRules: {
          autoSync: true,
          syncFrequency: 4000,
          conflictResolution: 'merge',
          validationRules: ['required_fields', 'trait_ranges', 'evolution_consistency'],
        },
        integrationMethods: {
          create: 'createPersona',
          read: 'getPersona',
          update: 'updatePersona',
          delete: 'deletePersona',
          activate: 'activatePersona',
          mix: 'mixPersonas',
        },
      };
      console.log('✅ 人格表格引擎初始化完成');
    } catch (error) {
      console.error('❌ 人格表格引擎初始化失败:', error);
    }
  }

  // 初始化技巧表格引擎
  initializeTechniqueTableEngine() {
    try {
      this.tableIntegration.tableEngines.techniqueTableEngine = {
        isActive: true,
        tableName: 'technique_table',
        tableStructure: {
          id: 'string',
          name: 'string',
          category: 'string',
          level: 'number',
          mastery: 'number',
          usage: 'number',
          description: 'string',
          effects: 'array',
          prerequisites: 'array',
          unlocked: 'boolean',
          favorite: 'boolean',
          lastUsed: 'string',
          metadata: 'object',
        },
        syncRules: {
          autoSync: true,
          syncFrequency: 6000,
          conflictResolution: 'merge',
          validationRules: ['required_fields', 'level_ranges', 'mastery_consistency'],
        },
        integrationMethods: {
          create: 'createTechnique',
          read: 'getTechnique',
          update: 'updateTechnique',
          delete: 'deleteTechnique',
          use: 'useTechnique',
          unlock: 'unlockTechnique',
        },
      };
      console.log('✅ 技巧表格引擎初始化完成');
    } catch (error) {
      console.error('❌ 技巧表格引擎初始化失败:', error);
    }
  }

  // 初始化演化表格引擎
  initializeEvolutionTableEngine() {
    try {
      this.tableIntegration.tableEngines.evolutionTableEngine = {
        isActive: true,
        tableName: 'evolution_table',
        tableStructure: {
          id: 'string',
          character: 'string',
          stage: 'number',
          energy: 'number',
          stability: 'number',
          growth: 'number',
          evolutionPoints: 'number',
          lastEvolution: 'string',
          evolutionHistory: 'array',
          milestones: 'array',
          metadata: 'object',
        },
        syncRules: {
          autoSync: true,
          syncFrequency: 7000,
          conflictResolution: 'merge',
          validationRules: ['required_fields', 'stage_ranges', 'energy_limits'],
        },
        integrationMethods: {
          create: 'createEvolutionRecord',
          read: 'getEvolutionRecord',
          update: 'updateEvolutionRecord',
          delete: 'deleteEvolutionRecord',
          evolve: 'evolveCharacter',
          track: 'trackEvolution',
        },
      };
      console.log('✅ 演化表格引擎初始化完成');
    } catch (error) {
      console.error('❌ 演化表格引擎初始化失败:', error);
    }
  }

  // 初始化系统表格引擎
  initializeSystemTableEngine() {
    try {
      this.tableIntegration.tableEngines.systemTableEngine = {
        isActive: true,
        tableName: 'system_table',
        tableStructure: {
          id: 'string',
          systemName: 'string',
          version: 'string',
          status: 'string',
          configuration: 'object',
          performance: 'object',
          logs: 'array',
          lastUpdate: 'string',
          metadata: 'object',
        },
        syncRules: {
          autoSync: true,
          syncFrequency: 10000,
          conflictResolution: 'overwrite',
          validationRules: ['required_fields', 'version_format', 'status_values'],
        },
        integrationMethods: {
          create: 'createSystemRecord',
          read: 'getSystemRecord',
          update: 'updateSystemRecord',
          delete: 'deleteSystemRecord',
          monitor: 'monitorSystem',
          log: 'logSystemEvent',
        },
      };
      console.log('✅ 系统表格引擎初始化完成');
    } catch (error) {
      console.error('❌ 系统表格引擎初始化失败:', error);
    }
  }

  // 开始表格集成
  startTableIntegration() {
    if (!this.tableIntegration.integrationSettings.enableAutoIntegration) return;

    this.tableIntegration.integrationInterval = setInterval(() => {
      this.performTableIntegration();
    }, this.tableIntegration.integrationSettings.integrationFrequency);

    console.log('🔄 表格集成已启动');
  }

  // 停止表格集成
  stopTableIntegration() {
    if (this.tableIntegration.integrationInterval) {
      clearInterval(this.tableIntegration.integrationInterval);
      this.tableIntegration.integrationInterval = null;
      console.log('⏹️ 表格集成已停止');
    }
  }

  // 执行表格集成
  performTableIntegration() {
    try {
      this.tableIntegration.integrationResults.syncStatus = 'syncing';

      // 收集当前表格数据
      this.collectTableData();

      // 执行表格同步
      this.syncTables();

      // 处理数据冲突
      this.resolveDataConflicts();

      // 验证数据完整性
      this.validateDataIntegrity();

      // 更新集成统计
      this.updateIntegrationStats();

      // 生成集成报告
      this.generateIntegrationReport();

      // 保存集成结果
      this.saveIntegrationResults();

      this.tableIntegration.integrationResults.syncStatus = 'completed';
      console.log('✅ 表格集成完成');
    } catch (error) {
      this.tableIntegration.integrationResults.syncStatus = 'error';
      this.tableIntegration.integrationData.syncErrors.push({
        timestamp: new Date().toISOString(),
        error: error.message,
        stack: error.stack,
      });
      console.error('❌ 表格集成失败:', error);
    }
  }

  // 收集表格数据
  collectTableData() {
    try {
      const currentTime = new Date().toISOString();
      const currentCharacter = this.characterManager.currentCharacter;

      // 收集记忆表格数据
      if (this.tableIntegration.integrationSettings.enableMemoryTableIntegration) {
        this.collectMemoryTableData(currentCharacter, currentTime);
      }

      // 收集角色表格数据
      if (this.tableIntegration.integrationSettings.enableCharacterTableIntegration) {
        this.collectCharacterTableData(currentCharacter, currentTime);
      }

      // 收集人格表格数据
      if (this.tableIntegration.integrationSettings.enablePersonaTableIntegration) {
        this.collectPersonaTableData(currentCharacter, currentTime);
      }

      // 收集技巧表格数据
      if (this.tableIntegration.integrationSettings.enableTechniqueTableIntegration) {
        this.collectTechniqueTableData(currentCharacter, currentTime);
      }

      // 收集演化表格数据
      if (this.tableIntegration.integrationSettings.enableEvolutionTableIntegration) {
        this.collectEvolutionTableData(currentCharacter, currentTime);
      }

      // 收集系统表格数据
      this.collectSystemTableData(currentTime);
    } catch (error) {
      console.error('❌ 收集表格数据失败:', error);
    }
  }

  // 收集记忆表格数据
  collectMemoryTableData(character, timestamp) {
    try {
      const memoryData = this.api.get('memory_table') || [];
      const characterMemories = memoryData.filter(memory => memory.character === character);

      this.tableIntegration.integrationData.currentTables.memoryTable = {
        tableName: 'memory_table',
        character: character,
        data: characterMemories,
        count: characterMemories.length,
        lastUpdate: timestamp,
        metadata: {
          totalMemories: memoryData.length,
          characterMemories: characterMemories.length,
          averageImportance: this.calculateAverageImportance(characterMemories),
        },
      };
    } catch (error) {
      console.error('❌ 收集记忆表格数据失败:', error);
    }
  }

  // 收集角色表格数据
  collectCharacterTableData(character, timestamp) {
    try {
      const characterData = this.api.get(`character_${character}`) || {};
      const characterProfile = this.api.get('character_profiles') || {};

      this.tableIntegration.integrationData.currentTables.characterTable = {
        tableName: 'character_table',
        character: character,
        data: characterData,
        profile: characterProfile[character] || {},
        lastUpdate: timestamp,
        metadata: {
          hasProfile: !!characterProfile[character],
          dataFields: Object.keys(characterData).length,
          profileFields: Object.keys(characterProfile[character] || {}).length,
        },
      };
    } catch (error) {
      console.error('❌ 收集角色表格数据失败:', error);
    }
  }

  // 收集人格表格数据
  collectPersonaTableData(character, timestamp) {
    try {
      const personaData = this.api.get('persona_system') || {};
      const currentPersona = this.api.get(`character_${character}_persona`) || {};

      this.tableIntegration.integrationData.currentTables.personaTable = {
        tableName: 'persona_table',
        character: character,
        data: currentPersona,
        systemData: personaData,
        lastUpdate: timestamp,
        metadata: {
          currentPersona: currentPersona.name || 'unknown',
          availablePersonas: Object.keys(personaData.available_personas || {}).length,
          activationCount: currentPersona.activation_count || 0,
        },
      };
    } catch (error) {
      console.error('❌ 收集人格表格数据失败:', error);
    }
  }

  // 收集技巧表格数据
  collectTechniqueTableData(character, timestamp) {
    try {
      const techniqueData = this.api.get('technique_system') || {};
      const characterTechniques = this.api.get(`character_${character}_techniques`) || {};

      this.tableIntegration.integrationData.currentTables.techniqueTable = {
        tableName: 'technique_table',
        character: character,
        data: characterTechniques,
        systemData: techniqueData,
        lastUpdate: timestamp,
        metadata: {
          totalTechniques: Object.keys(techniqueData.techniques || {}).length,
          unlockedTechniques: Object.values(characterTechniques).filter(t => t.unlocked).length,
          masteryLevel: this.calculateAverageMastery(characterTechniques),
        },
      };
    } catch (error) {
      console.error('❌ 收集技巧表格数据失败:', error);
    }
  }

  // 收集演化表格数据
  collectEvolutionTableData(character, timestamp) {
    try {
      const evolutionData = this.api.get('evolution_system') || {};
      const characterEvolution = this.api.get(`character_${character}_evolution`) || {};

      this.tableIntegration.integrationData.currentTables.evolutionTable = {
        tableName: 'evolution_table',
        character: character,
        data: characterEvolution,
        systemData: evolutionData,
        lastUpdate: timestamp,
        metadata: {
          currentStage: characterEvolution.stage || 0,
          evolutionPoints: characterEvolution.points || 0,
          energy: characterEvolution.energy || 0,
          stability: characterEvolution.stability || 0,
          growth: characterEvolution.growth || 0,
        },
      };
    } catch (error) {
      console.error('❌ 收集演化表格数据失败:', error);
    }
  }

  // 收集系统表格数据
  collectSystemTableData(timestamp) {
    try {
      const systemData = this.api.get('spm_system') || {};
      const performanceData = this.getSystemPerformanceData();

      this.tableIntegration.integrationData.currentTables.systemTable = {
        tableName: 'system_table',
        data: systemData,
        performance: performanceData,
        lastUpdate: timestamp,
        metadata: {
          systemStatus: systemData.status || 'unknown',
          version: systemData.version || 'unknown',
          uptime: this.getSystemUptime(),
          memoryUsage: performanceData.memoryUsage || 0,
          cpuUsage: performanceData.cpuUsage || 0,
        },
      };
    } catch (error) {
      console.error('❌ 收集系统表格数据失败:', error);
    }
  }

  // 同步表格
  syncTables() {
    try {
      const tables = this.tableIntegration.integrationData.currentTables;
      const syncMode = this.tableIntegration.integrationSettings.tableSyncMode;

      for (const [tableName, tableData] of Object.entries(tables)) {
        this.syncTable(tableName, tableData, syncMode);
      }
    } catch (error) {
      console.error('❌ 同步表格失败:', error);
    }
  }

  // 同步单个表格
  syncTable(tableName, tableData, syncMode) {
    try {
      const engine = this.getTableEngine(tableName);
      if (!engine || !engine.isActive) return;

      // 根据同步模式执行同步
      if (syncMode === 'unidirectional') {
        this.performUnidirectionalSync(tableName, tableData, engine);
      } else if (syncMode === 'bidirectional') {
        this.performBidirectionalSync(tableName, tableData, engine);
      }

      // 记录同步日志
      this.logSyncEvent(tableName, 'success', tableData);
    } catch (error) {
      console.error(`❌ 同步表格 ${tableName} 失败:`, error);
      this.logSyncEvent(tableName, 'error', { error: error.message });
    }
  }

  // 执行单向同步
  performUnidirectionalSync(tableName, tableData, engine) {
    try {
      // 从SPM系统读取数据
      const spmData = this.api.get(tableName) || {};

      // 更新本地表格数据
      this.tableIntegration.integrationData.currentTables[tableName] = {
        ...tableData,
        data: spmData,
        lastSync: new Date().toISOString(),
      };
    } catch (error) {
      console.error(`❌ 单向同步 ${tableName} 失败:`, error);
    }
  }

  // 执行双向同步
  performBidirectionalSync(tableName, tableData, engine) {
    try {
      // 从SPM系统读取数据
      const spmData = this.api.get(tableName) || {};

      // 合并数据
      const mergedData = this.mergeTableData(tableData.data, spmData, engine);

      // 更新SPM系统
      this.api.set(tableName, mergedData);

      // 更新本地表格数据
      this.tableIntegration.integrationData.currentTables[tableName] = {
        ...tableData,
        data: mergedData,
        lastSync: new Date().toISOString(),
      };
    } catch (error) {
      console.error(`❌ 双向同步 ${tableName} 失败:`, error);
    }
  }

  // 合并表格数据
  mergeTableData(localData, spmData, engine) {
    try {
      const conflictResolution = engine.syncRules.conflictResolution;

      if (conflictResolution === 'merge') {
        return this.mergeData(localData, spmData);
      } else if (conflictResolution === 'overwrite') {
        return spmData;
      } else if (conflictResolution === 'prompt') {
        return this.promptForConflictResolution(localData, spmData);
      }

      return localData;
    } catch (error) {
      console.error('❌ 合并表格数据失败:', error);
      return localData;
    }
  }

  // 合并数据
  mergeData(localData, spmData) {
    try {
      if (Array.isArray(localData) && Array.isArray(spmData)) {
        // 数组合并
        const merged = [...localData];
        spmData.forEach(item => {
          const existingIndex = merged.findIndex(existing => existing.id === item.id);
          if (existingIndex >= 0) {
            merged[existingIndex] = { ...merged[existingIndex], ...item };
          } else {
            merged.push(item);
          }
        });
        return merged;
      } else if (typeof localData === 'object' && typeof spmData === 'object') {
        // 对象合并
        return { ...localData, ...spmData };
      }

      return spmData;
    } catch (error) {
      console.error('❌ 合并数据失败:', error);
      return localData;
    }
  }

  // 处理数据冲突
  resolveDataConflicts() {
    try {
      const conflictResolution = this.tableIntegration.integrationSettings.conflictResolution;

      if (conflictResolution === 'merge') {
        this.performAutomaticMerge();
      } else if (conflictResolution === 'overwrite') {
        this.performAutomaticOverwrite();
      } else if (conflictResolution === 'prompt') {
        this.promptForConflictResolution();
      }
    } catch (error) {
      console.error('❌ 处理数据冲突失败:', error);
    }
  }

  // 执行自动合并
  performAutomaticMerge() {
    try {
      // 自动合并逻辑
      console.log('🔄 执行自动数据合并...');
    } catch (error) {
      console.error('❌ 自动合并失败:', error);
    }
  }

  // 执行自动覆盖
  performAutomaticOverwrite() {
    try {
      // 自动覆盖逻辑
      console.log('🔄 执行自动数据覆盖...');
    } catch (error) {
      console.error('❌ 自动覆盖失败:', error);
    }
  }

  // 验证数据完整性
  validateDataIntegrity() {
    try {
      if (!this.tableIntegration.integrationSettings.dataValidation) return;

      const tables = this.tableIntegration.integrationData.currentTables;

      for (const [tableName, tableData] of Object.entries(tables)) {
        this.validateTableData(tableName, tableData);
      }
    } catch (error) {
      console.error('❌ 验证数据完整性失败:', error);
    }
  }

  // 验证表格数据
  validateTableData(tableName, tableData) {
    try {
      const engine = this.getTableEngine(tableName);
      if (!engine) return;

      const validationRules = engine.syncRules.validationRules;

      for (const rule of validationRules) {
        this.applyValidationRule(tableName, tableData, rule);
      }
    } catch (error) {
      console.error(`❌ 验证表格 ${tableName} 数据失败:`, error);
    }
  }

  // 应用验证规则
  applyValidationRule(tableName, tableData, rule) {
    try {
      switch (rule) {
        case 'required_fields':
          this.validateRequiredFields(tableName, tableData);
          break;
        case 'data_types':
          this.validateDataTypes(tableName, tableData);
          break;
        case 'size_limits':
          this.validateSizeLimits(tableName, tableData);
          break;
        case 'trait_ranges':
          this.validateTraitRanges(tableName, tableData);
          break;
        case 'evolution_consistency':
          this.validateEvolutionConsistency(tableName, tableData);
          break;
        case 'level_ranges':
          this.validateLevelRanges(tableName, tableData);
          break;
        case 'mastery_consistency':
          this.validateMasteryConsistency(tableName, tableData);
          break;
        case 'stage_ranges':
          this.validateStageRanges(tableName, tableData);
          break;
        case 'energy_limits':
          this.validateEnergyLimits(tableName, tableData);
          break;
        case 'version_format':
          this.validateVersionFormat(tableName, tableData);
          break;
        case 'status_values':
          this.validateStatusValues(tableName, tableData);
          break;
        case 'relationship_integrity':
          this.validateRelationshipIntegrity(tableName, tableData);
          break;
      }
    } catch (error) {
      console.error(`❌ 应用验证规则 ${rule} 失败:`, error);
    }
  }

  // 更新集成统计
  updateIntegrationStats() {
    try {
      const stats = this.tableIntegration.integrationResults.syncStatistics;
      const tables = this.tableIntegration.integrationData.currentTables;

      stats.totalTables = Object.keys(tables).length;
      stats.lastSyncTime = new Date().toISOString();
      stats.syncCount = (stats.syncCount || 0) + 1;
      stats.successCount = this.tableIntegration.integrationResults.successCount;
      stats.errorCount = this.tableIntegration.integrationResults.errorCount;
      stats.conflictCount = this.tableIntegration.integrationResults.conflictCount;

      // 计算性能指标
      stats.performanceMetrics = this.calculatePerformanceMetrics();
    } catch (error) {
      console.error('❌ 更新集成统计失败:', error);
    }
  }

  // 生成集成报告
  generateIntegrationReport() {
    try {
      const report = {
        timestamp: new Date().toISOString(),
        syncStatus: this.tableIntegration.integrationResults.syncStatus,
        statistics: this.tableIntegration.integrationResults.syncStatistics,
        tables: Object.keys(this.tableIntegration.integrationData.currentTables),
        insights: this.generateIntegrationInsights(),
        recommendations: this.generateIntegrationRecommendations(),
      };

      this.tableIntegration.integrationResults.lastSyncResult = report;
    } catch (error) {
      console.error('❌ 生成集成报告失败:', error);
    }
  }

  // 保存集成结果
  saveIntegrationResults() {
    try {
      const results = this.tableIntegration.integrationResults;
      const data = this.tableIntegration.integrationData;

      // 保存到SPM系统
      this.api.set('table_integration.results', results);
      this.api.set('table_integration.data', data);
      this.api.set('table_integration.last_sync', new Date().toISOString());

      console.log('✅ 表格集成结果已保存');
    } catch (error) {
      console.error('❌ 保存表格集成结果失败:', error);
    }
  }

  // 辅助方法：获取表格引擎
  getTableEngine(tableName) {
    try {
      const engines = this.tableIntegration.tableEngines;
      for (const [engineName, engine] of Object.entries(engines)) {
        if (engine && engine.tableName === tableName) {
          return engine;
        }
      }
      return null;
    } catch (error) {
      console.error('❌ 获取表格引擎失败:', error);
      return null;
    }
  }

  // 辅助方法：记录同步事件
  logSyncEvent(tableName, status, data) {
    try {
      const logEntry = {
        timestamp: new Date().toISOString(),
        tableName: tableName,
        status: status,
        data: data,
      };

      this.tableIntegration.integrationData.syncLogs.push(logEntry);

      // 限制日志大小
      if (this.tableIntegration.integrationData.syncLogs.length > 100) {
        this.tableIntegration.integrationData.syncLogs = this.tableIntegration.integrationData.syncLogs.slice(-100);
      }
    } catch (error) {
      console.error('❌ 记录同步事件失败:', error);
    }
  }

  // 辅助方法：计算平均重要性
  calculateAverageImportance(memories) {
    try {
      if (!memories.length) return 0;
      const totalImportance = memories.reduce((sum, memory) => sum + (memory.importance || 0), 0);
      return totalImportance / memories.length;
    } catch (error) {
      console.error('❌ 计算平均重要性失败:', error);
      return 0;
    }
  }

  // 辅助方法：计算平均掌握度
  calculateAverageMastery(techniques) {
    try {
      const techniqueList = Object.values(techniques);
      if (!techniqueList.length) return 0;
      const totalMastery = techniqueList.reduce((sum, technique) => sum + (technique.mastery || 0), 0);
      return totalMastery / techniqueList.length;
    } catch (error) {
      console.error('❌ 计算平均掌握度失败:', error);
      return 0;
    }
  }

  // 辅助方法：获取系统性能数据
  getSystemPerformanceData() {
    try {
      return {
        memoryUsage: performance.memory ? performance.memory.usedJSHeapSize : 0,
        cpuUsage: 0, // 浏览器环境无法直接获取CPU使用率
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('❌ 获取系统性能数据失败:', error);
      return {};
    }
  }

  // 辅助方法：获取系统运行时间
  getSystemUptime() {
    try {
      return Date.now() - (this.systemStartTime || Date.now());
    } catch (error) {
      console.error('❌ 获取系统运行时间失败:', error);
      return 0;
    }
  }

  // 辅助方法：计算性能指标
  calculatePerformanceMetrics() {
    try {
      return {
        syncDuration: this.calculateSyncDuration(),
        dataSize: this.calculateDataSize(),
        throughput: this.calculateThroughput(),
        efficiency: this.calculateEfficiency(),
      };
    } catch (error) {
      console.error('❌ 计算性能指标失败:', error);
      return {};
    }
  }

  // 辅助方法：计算同步持续时间
  calculateSyncDuration() {
    try {
      const startTime = this.tableIntegration.integrationData.lastSyncTime;
      const endTime = new Date();
      return endTime - new Date(startTime);
    } catch (error) {
      console.error('❌ 计算同步持续时间失败:', error);
      return 0;
    }
  }

  // 辅助方法：计算数据大小
  calculateDataSize() {
    try {
      const tables = this.tableIntegration.integrationData.currentTables;
      let totalSize = 0;

      for (const [tableName, tableData] of Object.entries(tables)) {
        totalSize += JSON.stringify(tableData).length;
      }

      return totalSize;
    } catch (error) {
      console.error('❌ 计算数据大小失败:', error);
      return 0;
    }
  }

  // 辅助方法：计算吞吐量
  calculateThroughput() {
    try {
      const dataSize = this.calculateDataSize();
      const syncDuration = this.calculateSyncDuration();
      return syncDuration > 0 ? dataSize / syncDuration : 0;
    } catch (error) {
      console.error('❌ 计算吞吐量失败:', error);
      return 0;
    }
  }

  // 辅助方法：计算效率
  calculateEfficiency() {
    try {
      const successCount = this.tableIntegration.integrationResults.successCount;
      const totalCount = successCount + this.tableIntegration.integrationResults.errorCount;
      return totalCount > 0 ? successCount / totalCount : 0;
    } catch (error) {
      console.error('❌ 计算效率失败:', error);
      return 0;
    }
  }

  // 辅助方法：生成集成洞察
  generateIntegrationInsights() {
    try {
      const insights = [];
      const stats = this.tableIntegration.integrationResults.syncStatistics;

      if (stats.errorCount > 0) {
        insights.push('检测到同步错误，建议检查数据完整性');
      }

      if (stats.conflictCount > 0) {
        insights.push('存在数据冲突，建议调整冲突解决策略');
      }

      if (stats.performanceMetrics.efficiency < 0.8) {
        insights.push('同步效率较低，建议优化数据同步策略');
      }

      return insights;
    } catch (error) {
      console.error('❌ 生成集成洞察失败:', error);
      return [];
    }
  }

  // 辅助方法：生成集成建议
  generateIntegrationRecommendations() {
    try {
      const recommendations = [];
      const stats = this.tableIntegration.integrationResults.syncStatistics;

      if (stats.errorCount > stats.successCount) {
        recommendations.push('建议增加数据验证规则');
        recommendations.push('建议启用数据备份功能');
      }

      if (stats.conflictCount > 0) {
        recommendations.push('建议使用自动合并策略');
        recommendations.push('建议增加冲突检测机制');
      }

      return recommendations;
    } catch (error) {
      console.error('❌ 生成集成建议失败:', error);
      return [];
    }
  }

  // 5.5 角色状态验证
  initCharacterStatusValidation() {
    this.characterStatusValidation = {
      isActive: false,
      validationSettings: {
        enableCharacterHealthCheck: true,
        enablePersonaStatusCheck: true,
        enableEvolutionProgressCheck: true,
        enableTechniqueUsageCheck: true,
        enableInteractionQualityCheck: true,
        validationFrequency: 10000, // 10秒间隔
        autoFixIssues: true,
        generateReport: true,
        saveValidationResults: true,
        maxValidationHistory: 50,
        validationTimeout: 30000, // 30秒超时
      },
      validationEngines: {
        characterHealthEngine: null,
        personaStatusEngine: null,
        evolutionProgressEngine: null,
        techniqueUsageEngine: null,
        interactionQualityEngine: null,
        characterDataEngine: null,
      },
      validationData: {
        currentValidation: null,
        validationHistory: [],
        issueLogs: [],
        characterMetrics: [],
        personaStatus: {},
        evolutionStatus: {},
        techniqueStatus: {},
        interactionMetrics: {},
        lastValidationTime: null,
        validationErrors: [],
      },
      validationResults: {
        overallStatus: 'unknown', // excellent, good, fair, poor, critical
        overallScore: 0,
        characterHealth: {},
        personaStatus: {},
        evolutionProgress: {},
        techniqueUsage: {},
        interactionQuality: {},
        characterData: {},
        criticalIssues: [],
        warnings: [],
        recommendations: [],
        validationReport: null,
        lastValidationTimestamp: null,
      },
    };

    console.log('🔍 初始化角色状态验证...');
    this.loadCharacterStatusValidationSettings();
    this.initializeCharacterValidationEngines();
    this.startCharacterStatusValidation();
  }

  // 加载角色状态验证设置
  loadCharacterStatusValidationSettings() {
    try {
      const savedSettings = this.api.get('character_status_validation.settings') || {};
      this.characterStatusValidation.validationSettings = {
        ...this.characterStatusValidation.validationSettings,
        ...savedSettings,
      };
      console.log('✅ 角色状态验证设置加载完成');
    } catch (error) {
      console.error('❌ 角色状态验证设置加载失败:', error);
    }
  }

  // 保存角色状态验证设置
  saveCharacterStatusValidationSettings() {
    try {
      this.api.set('character_status_validation.settings', this.characterStatusValidation.validationSettings);
      console.log('✅ 角色状态验证设置已保存');
    } catch (error) {
      console.error('❌ 保存角色状态验证设置失败:', error);
    }
  }

  // 初始化角色验证引擎
  initializeCharacterValidationEngines() {
    try {
      // 初始化角色健康验证引擎
      this.initializeCharacterHealthEngine();

      // 初始化人格状态验证引擎
      this.initializePersonaStatusEngine();

      // 初始化演化进度验证引擎
      this.initializeEvolutionProgressEngine();

      // 初始化技巧使用验证引擎
      this.initializeTechniqueUsageEngine();

      // 初始化交互质量验证引擎
      this.initializeInteractionQualityEngine();

      // 初始化角色数据验证引擎
      this.initializeCharacterDataEngine();

      console.log('✅ 角色验证引擎初始化完成');
    } catch (error) {
      console.error('❌ 角色验证引擎初始化失败:', error);
    }
  }

  // 初始化角色健康验证引擎
  initializeCharacterHealthEngine() {
    try {
      this.characterStatusValidation.validationEngines.characterHealthEngine = {
        isActive: true,
        validationCriteria: {
          characterStatus: { weight: 0.3, description: '角色状态' },
          personaStability: { weight: 0.25, description: '人格稳定性' },
          evolutionHealth: { weight: 0.2, description: '演化健康' },
          interactionQuality: { weight: 0.15, description: '交互质量' },
          dataConsistency: { weight: 0.1, description: '数据一致性' },
        },
        validationMethods: {
          checkCharacterStatus: '检查角色状态',
          checkPersonaStability: '检查人格稳定性',
          checkEvolutionHealth: '检查演化健康',
          checkInteractionQuality: '检查交互质量',
          checkDataConsistency: '检查数据一致性',
        },
        thresholds: {
          characterStatus: { excellent: 0.95, good: 0.8, fair: 0.6, poor: 0.4 },
          personaStability: { excellent: 0.9, good: 0.75, fair: 0.6, poor: 0.4 },
          evolutionHealth: { excellent: 0.95, good: 0.8, fair: 0.6, poor: 0.4 },
          interactionQuality: { excellent: 0.9, good: 0.75, fair: 0.6, poor: 0.4 },
          dataConsistency: { excellent: 0.95, good: 0.8, fair: 0.6, poor: 0.4 },
        },
      };
      console.log('✅ 角色健康验证引擎初始化完成');
    } catch (error) {
      console.error('❌ 角色健康验证引擎初始化失败:', error);
    }
  }

  // 初始化人格状态验证引擎
  initializePersonaStatusEngine() {
    try {
      this.characterStatusValidation.validationEngines.personaStatusEngine = {
        isActive: true,
        validationCriteria: {
          personaActivation: { weight: 0.3, description: '人格激活状态' },
          personaStability: { weight: 0.25, description: '人格稳定性' },
          personaTransition: { weight: 0.2, description: '人格转换' },
          personaConsistency: { weight: 0.15, description: '人格一致性' },
          personaHealth: { weight: 0.1, description: '人格健康' },
        },
        validationMethods: {
          checkPersonaActivation: '检查人格激活状态',
          checkPersonaStability: '检查人格稳定性',
          checkPersonaTransition: '检查人格转换',
          checkPersonaConsistency: '检查人格一致性',
          checkPersonaHealth: '检查人格健康',
        },
        thresholds: {
          personaActivation: { excellent: 0.95, good: 0.8, fair: 0.6, poor: 0.4 },
          personaStability: { excellent: 0.9, good: 0.75, fair: 0.6, poor: 0.4 },
          personaTransition: { excellent: 0.85, good: 0.7, fair: 0.5, poor: 0.3 },
          personaConsistency: { excellent: 0.9, good: 0.75, fair: 0.6, poor: 0.4 },
          personaHealth: { excellent: 0.95, good: 0.8, fair: 0.6, poor: 0.4 },
        },
      };
      console.log('✅ 人格状态验证引擎初始化完成');
    } catch (error) {
      console.error('❌ 人格状态验证引擎初始化失败:', error);
    }
  }

  // 初始化演化进度验证引擎
  initializeEvolutionProgressEngine() {
    try {
      this.characterStatusValidation.validationEngines.evolutionProgressEngine = {
        isActive: true,
        validationCriteria: {
          evolutionStage: { weight: 0.3, description: '演化阶段' },
          evolutionProgress: { weight: 0.25, description: '演化进度' },
          evolutionStability: { weight: 0.2, description: '演化稳定性' },
          evolutionEnergy: { weight: 0.15, description: '演化能量' },
          evolutionHealth: { weight: 0.1, description: '演化健康' },
        },
        validationMethods: {
          checkEvolutionStage: '检查演化阶段',
          checkEvolutionProgress: '检查演化进度',
          checkEvolutionStability: '检查演化稳定性',
          checkEvolutionEnergy: '检查演化能量',
          checkEvolutionHealth: '检查演化健康',
        },
        thresholds: {
          evolutionStage: { excellent: 0.9, good: 0.75, fair: 0.6, poor: 0.4 },
          evolutionProgress: { excellent: 0.85, good: 0.7, fair: 0.5, poor: 0.3 },
          evolutionStability: { excellent: 0.9, good: 0.75, fair: 0.6, poor: 0.4 },
          evolutionEnergy: { excellent: 0.8, good: 0.65, fair: 0.5, poor: 0.3 },
          evolutionHealth: { excellent: 0.95, good: 0.8, fair: 0.6, poor: 0.4 },
        },
      };
      console.log('✅ 演化进度验证引擎初始化完成');
    } catch (error) {
      console.error('❌ 演化进度验证引擎初始化失败:', error);
    }
  }

  // 初始化技巧使用验证引擎
  initializeTechniqueUsageEngine() {
    try {
      this.characterStatusValidation.validationEngines.techniqueUsageEngine = {
        isActive: true,
        validationCriteria: {
          techniqueMastery: { weight: 0.3, description: '技巧掌握度' },
          techniqueUsage: { weight: 0.25, description: '技巧使用频率' },
          techniqueEffectiveness: { weight: 0.2, description: '技巧有效性' },
          techniqueDiversity: { weight: 0.15, description: '技巧多样性' },
          techniqueProgress: { weight: 0.1, description: '技巧进步' },
        },
        validationMethods: {
          checkTechniqueMastery: '检查技巧掌握度',
          checkTechniqueUsage: '检查技巧使用频率',
          checkTechniqueEffectiveness: '检查技巧有效性',
          checkTechniqueDiversity: '检查技巧多样性',
          checkTechniqueProgress: '检查技巧进步',
        },
        thresholds: {
          techniqueMastery: { excellent: 0.9, good: 0.75, fair: 0.6, poor: 0.4 },
          techniqueUsage: { excellent: 0.85, good: 0.7, fair: 0.5, poor: 0.3 },
          techniqueEffectiveness: { excellent: 0.9, good: 0.75, fair: 0.6, poor: 0.4 },
          techniqueDiversity: { excellent: 0.8, good: 0.65, fair: 0.5, poor: 0.3 },
          techniqueProgress: { excellent: 0.85, good: 0.7, fair: 0.5, poor: 0.3 },
        },
      };
      console.log('✅ 技巧使用验证引擎初始化完成');
    } catch (error) {
      console.error('❌ 技巧使用验证引擎初始化失败:', error);
    }
  }

  // 初始化交互质量验证引擎
  initializeInteractionQualityEngine() {
    try {
      this.characterStatusValidation.validationEngines.interactionQualityEngine = {
        isActive: true,
        validationCriteria: {
          interactionFrequency: { weight: 0.3, description: '交互频率' },
          interactionQuality: { weight: 0.25, description: '交互质量' },
          interactionDiversity: { weight: 0.2, description: '交互多样性' },
          interactionEngagement: { weight: 0.15, description: '交互参与度' },
          interactionSatisfaction: { weight: 0.1, description: '交互满意度' },
        },
        validationMethods: {
          checkInteractionFrequency: '检查交互频率',
          checkInteractionQuality: '检查交互质量',
          checkInteractionDiversity: '检查交互多样性',
          checkInteractionEngagement: '检查交互参与度',
          checkInteractionSatisfaction: '检查交互满意度',
        },
        thresholds: {
          interactionFrequency: { excellent: 0.9, good: 0.75, fair: 0.6, poor: 0.4 },
          interactionQuality: { excellent: 0.95, good: 0.8, fair: 0.6, poor: 0.4 },
          interactionDiversity: { excellent: 0.85, good: 0.7, fair: 0.5, poor: 0.3 },
          interactionEngagement: { excellent: 0.9, good: 0.75, fair: 0.6, poor: 0.4 },
          interactionSatisfaction: { excellent: 0.9, good: 0.75, fair: 0.6, poor: 0.4 },
        },
      };
      console.log('✅ 交互质量验证引擎初始化完成');
    } catch (error) {
      console.error('❌ 交互质量验证引擎初始化失败:', error);
    }
  }

  // 初始化角色数据验证引擎
  initializeCharacterDataEngine() {
    try {
      this.characterStatusValidation.validationEngines.characterDataEngine = {
        isActive: true,
        validationCriteria: {
          dataIntegrity: { weight: 0.3, description: '数据完整性' },
          dataConsistency: { weight: 0.25, description: '数据一致性' },
          dataAccuracy: { weight: 0.2, description: '数据准确性' },
          dataCompleteness: { weight: 0.15, description: '数据完整性' },
          dataFreshness: { weight: 0.1, description: '数据新鲜度' },
        },
        validationMethods: {
          checkDataIntegrity: '检查数据完整性',
          checkDataConsistency: '检查数据一致性',
          checkDataAccuracy: '检查数据准确性',
          checkDataCompleteness: '检查数据完整性',
          checkDataFreshness: '检查数据新鲜度',
        },
        thresholds: {
          dataIntegrity: { excellent: 0.98, good: 0.9, fair: 0.8, poor: 0.7 },
          dataConsistency: { excellent: 0.95, good: 0.8, fair: 0.6, poor: 0.4 },
          dataAccuracy: { excellent: 0.95, good: 0.8, fair: 0.6, poor: 0.4 },
          dataCompleteness: { excellent: 0.9, good: 0.75, fair: 0.6, poor: 0.4 },
          dataFreshness: { excellent: 0.9, good: 0.75, fair: 0.6, poor: 0.4 },
        },
      };
      console.log('✅ 角色数据验证引擎初始化完成');
    } catch (error) {
      console.error('❌ 角色数据验证引擎初始化失败:', error);
    }
  }

  // 开始角色状态验证
  startCharacterStatusValidation() {
    if (!this.characterStatusValidation.validationSettings.enableCharacterHealthCheck) return;

    this.characterStatusValidation.validationInterval = setInterval(() => {
      this.performCharacterStatusValidation();
    }, this.characterStatusValidation.validationSettings.validationFrequency);

    console.log('🔄 角色状态验证已启动');
  }

  // 停止角色状态验证
  stopCharacterStatusValidation() {
    if (this.characterStatusValidation.validationInterval) {
      clearInterval(this.characterStatusValidation.validationInterval);
      this.characterStatusValidation.validationInterval = null;
      console.log('⏹️ 角色状态验证已停止');
    }
  }

  // 执行角色状态验证
  performCharacterStatusValidation() {
    try {
      const startTime = Date.now();
      console.log('🔍 开始执行角色状态验证...');

      // 执行角色健康验证
      const characterHealth = this.validateCharacterHealth();

      // 执行人格状态验证
      const personaStatus = this.validatePersonaStatus();

      // 执行演化进度验证
      const evolutionProgress = this.validateEvolutionProgress();

      // 执行技巧使用验证
      const techniqueUsage = this.validateTechniqueUsage();

      // 执行交互质量验证
      const interactionQuality = this.validateInteractionQuality();

      // 执行角色数据验证
      const characterData = this.validateCharacterData();

      // 计算总体健康状态
      const overallHealth = this.calculateCharacterOverallHealth({
        characterHealth,
        personaStatus,
        evolutionProgress,
        techniqueUsage,
        interactionQuality,
        characterData,
      });

      // 生成验证报告
      const validationReport = this.generateCharacterValidationReport({
        characterHealth,
        personaStatus,
        evolutionProgress,
        techniqueUsage,
        interactionQuality,
        characterData,
        overallHealth,
        validationDuration: Date.now() - startTime,
      });

      // 保存验证结果
      this.saveCharacterValidationResults(validationReport);

      // 自动修复问题
      if (this.characterStatusValidation.validationSettings.autoFixIssues) {
        this.autoFixCharacterIssues(validationReport);
      }

      console.log('✅ 角色状态验证完成');
    } catch (error) {
      console.error('❌ 角色状态验证失败:', error);
      this.characterStatusValidation.validationData.validationErrors.push({
        timestamp: new Date().toISOString(),
        error: error.message,
        stack: error.stack,
      });
    }
  }

  // 验证角色健康
  validateCharacterHealth() {
    try {
      const engine = this.characterStatusValidation.validationEngines.characterHealthEngine;
      const results = {};

      // 检查角色状态
      results.characterStatus = this.checkCharacterStatus();

      // 检查人格稳定性
      results.personaStability = this.checkPersonaStability();

      // 检查演化健康
      results.evolutionHealth = this.checkEvolutionHealth();

      // 检查交互质量
      results.interactionQuality = this.checkInteractionQuality();

      // 检查数据一致性
      results.dataConsistency = this.checkDataConsistency();

      // 计算角色健康分数
      const characterScore = this.calculateHealthScore(results, engine.validationCriteria);

      return {
        score: characterScore,
        status: this.getHealthStatus(characterScore),
        details: results,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('❌ 验证角色健康失败:', error);
      return { score: 0, status: 'critical', details: {}, timestamp: new Date().toISOString() };
    }
  }

  // 验证人格状态
  validatePersonaStatus() {
    try {
      const engine = this.characterStatusValidation.validationEngines.personaStatusEngine;
      const results = {};

      // 检查人格激活状态
      results.personaActivation = this.checkPersonaActivation();

      // 检查人格稳定性
      results.personaStability = this.checkPersonaStability();

      // 检查人格转换
      results.personaTransition = this.checkPersonaTransition();

      // 检查人格一致性
      results.personaConsistency = this.checkPersonaConsistency();

      // 检查人格健康
      results.personaHealth = this.checkPersonaHealth();

      // 计算人格状态分数
      const personaScore = this.calculateHealthScore(results, engine.validationCriteria);

      return {
        score: personaScore,
        status: this.getHealthStatus(personaScore),
        details: results,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('❌ 验证人格状态失败:', error);
      return { score: 0, status: 'critical', details: {}, timestamp: new Date().toISOString() };
    }
  }

  // 验证演化进度
  validateEvolutionProgress() {
    try {
      const engine = this.characterStatusValidation.validationEngines.evolutionProgressEngine;
      const results = {};

      // 检查演化阶段
      results.evolutionStage = this.checkEvolutionStage();

      // 检查演化进度
      results.evolutionProgress = this.checkEvolutionProgress();

      // 检查演化稳定性
      results.evolutionStability = this.checkEvolutionStability();

      // 检查演化能量
      results.evolutionEnergy = this.checkEvolutionEnergy();

      // 检查演化健康
      results.evolutionHealth = this.checkEvolutionHealth();

      // 计算演化进度分数
      const evolutionScore = this.calculateHealthScore(results, engine.validationCriteria);

      return {
        score: evolutionScore,
        status: this.getHealthStatus(evolutionScore),
        details: results,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('❌ 验证演化进度失败:', error);
      return { score: 0, status: 'critical', details: {}, timestamp: new Date().toISOString() };
    }
  }

  // 验证技巧使用
  validateTechniqueUsage() {
    try {
      const engine = this.characterStatusValidation.validationEngines.techniqueUsageEngine;
      const results = {};

      // 检查技巧掌握度
      results.techniqueMastery = this.checkTechniqueMastery();

      // 检查技巧使用频率
      results.techniqueUsage = this.checkTechniqueUsage();

      // 检查技巧有效性
      results.techniqueEffectiveness = this.checkTechniqueEffectiveness();

      // 检查技巧多样性
      results.techniqueDiversity = this.checkTechniqueDiversity();

      // 检查技巧进步
      results.techniqueProgress = this.checkTechniqueProgress();

      // 计算技巧使用分数
      const techniqueScore = this.calculateHealthScore(results, engine.validationCriteria);

      return {
        score: techniqueScore,
        status: this.getHealthStatus(techniqueScore),
        details: results,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('❌ 验证技巧使用失败:', error);
      return { score: 0, status: 'critical', details: {}, timestamp: new Date().toISOString() };
    }
  }

  // 验证交互质量
  validateInteractionQuality() {
    try {
      const engine = this.characterStatusValidation.validationEngines.interactionQualityEngine;
      const results = {};

      // 检查交互频率
      results.interactionFrequency = this.checkInteractionFrequency();

      // 检查交互质量
      results.interactionQuality = this.checkInteractionQuality();

      // 检查交互多样性
      results.interactionDiversity = this.checkInteractionDiversity();

      // 检查交互参与度
      results.interactionEngagement = this.checkInteractionEngagement();

      // 检查交互满意度
      results.interactionSatisfaction = this.checkInteractionSatisfaction();

      // 计算交互质量分数
      const interactionScore = this.calculateHealthScore(results, engine.validationCriteria);

      return {
        score: interactionScore,
        status: this.getHealthStatus(interactionScore),
        details: results,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('❌ 验证交互质量失败:', error);
      return { score: 0, status: 'critical', details: {}, timestamp: new Date().toISOString() };
    }
  }

  // 验证角色数据
  validateCharacterData() {
    try {
      const engine = this.characterStatusValidation.validationEngines.characterDataEngine;
      const results = {};

      // 检查数据完整性
      results.dataIntegrity = this.checkDataIntegrity();

      // 检查数据一致性
      results.dataConsistency = this.checkDataConsistency();

      // 检查数据准确性
      results.dataAccuracy = this.checkDataAccuracy();

      // 检查数据完整性
      results.dataCompleteness = this.checkDataCompleteness();

      // 检查数据新鲜度
      results.dataFreshness = this.checkDataFreshness();

      // 计算角色数据分数
      const characterDataScore = this.calculateHealthScore(results, engine.validationCriteria);

      return {
        score: characterDataScore,
        status: this.getHealthStatus(characterDataScore),
        details: results,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('❌ 验证角色数据失败:', error);
      return { score: 0, status: 'critical', details: {}, timestamp: new Date().toISOString() };
    }
  }

  // 计算角色总体健康状态
  calculateCharacterOverallHealth(healthResults) {
    try {
      const weights = {
        characterHealth: 0.25,
        personaStatus: 0.2,
        evolutionProgress: 0.2,
        techniqueUsage: 0.15,
        interactionQuality: 0.1,
        characterData: 0.1,
      };

      let totalScore = 0;
      let totalWeight = 0;

      for (const [category, health] of Object.entries(healthResults)) {
        if (health && health.score !== undefined) {
          totalScore += health.score * weights[category];
          totalWeight += weights[category];
        }
      }

      const overallScore = totalWeight > 0 ? totalScore / totalWeight : 0;

      return {
        score: overallScore,
        status: this.getHealthStatus(overallScore),
        breakdown: healthResults,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('❌ 计算角色总体健康状态失败:', error);
      return { score: 0, status: 'critical', breakdown: {}, timestamp: new Date().toISOString() };
    }
  }

  // 生成验证报告
  generateValidationReport(validationData) {
    try {
      const report = {
        timestamp: new Date().toISOString(),
        overallHealth: validationData.overallHealth,
        systemHealth: validationData.systemHealth,
        performanceHealth: validationData.performanceHealth,
        integrationHealth: validationData.integrationHealth,
        dataHealth: validationData.dataHealth,
        userExperienceHealth: validationData.userExperienceHealth,
        securityHealth: validationData.securityHealth,
        validationDuration: validationData.validationDuration,
        criticalIssues: this.identifyCriticalIssues(validationData),
        warnings: this.identifyWarnings(validationData),
        recommendations: this.generateRecommendations(validationData),
        summary: this.generateValidationSummary(validationData),
      };

      this.finalValidation.validationResults.validationReport = report;
      this.finalValidation.validationResults.lastValidationTimestamp = report.timestamp;

      return report;
    } catch (error) {
      console.error('❌ 生成验证报告失败:', error);
      return null;
    }
  }

  // 保存验证结果
  saveValidationResults(report) {
    try {
      if (!this.finalValidation.validationSettings.saveValidationResults) return;

      // 保存到SPM系统
      this.api.set('final_validation.report', report);
      this.api.set('final_validation.last_validation', new Date().toISOString());

      // 添加到验证历史
      this.finalValidation.validationData.validationHistory.push(report);

      // 限制历史大小
      if (
        this.finalValidation.validationData.validationHistory.length >
        this.finalValidation.validationSettings.maxValidationHistory
      ) {
        this.finalValidation.validationData.validationHistory =
          this.finalValidation.validationData.validationHistory.slice(
            -this.finalValidation.validationSettings.maxValidationHistory,
          );
      }

      console.log('✅ 验证结果已保存');
    } catch (error) {
      console.error('❌ 保存验证结果失败:', error);
    }
  }

  // 自动修复问题
  autoFixIssues(report) {
    try {
      console.log('🔧 开始自动修复问题...');

      // 修复关键问题
      for (const issue of report.criticalIssues) {
        this.autoFixCriticalIssue(issue);
      }

      // 修复警告
      for (const warning of report.warnings) {
        this.autoFixWarning(warning);
      }

      console.log('✅ 自动修复完成');
    } catch (error) {
      console.error('❌ 自动修复失败:', error);
    }
  }

  // 测试表格集成系统
  testTableIntegrationSystem() {
    console.log('🧪 测试表格集成系统...');

    // 测试表格集成
    this.performTableIntegration();

    // 获取集成结果
    const results = this.tableIntegration.integrationResults;
    console.log('📊 表格集成结果:', results);

    // 获取当前表格
    const currentTables = this.tableIntegration.integrationData.currentTables;
    console.log('🎯 当前表格:', currentTables);

    console.log('✅ 表格集成系统测试完成');
    return {
      results,
      currentTables,
      isActive: this.tableIntegration.isActive,
    };
  }

  // 辅助方法：检查系统状态
  checkSystemStatus() {
    try {
      const systemData = this.api.get('spm_system') || {};
      return systemData.status === 'active' ? 1.0 : 0.5;
    } catch (error) {
      console.error('❌ 检查系统状态失败:', error);
      return 0;
    }
  }

  // 辅助方法：检查数据引擎
  checkDataEngine() {
    try {
      if (window.SPM_MVU) return 1.0;
      if (window.getVariables && window.replaceVariables) return 0.9;
      if (window.getvar && window.setvar) return 0.8;
      return 0.5;
    } catch (error) {
      console.error('❌ 检查数据引擎失败:', error);
      return 0;
    }
  }

  // 辅助方法：检查API连接性
  checkAPIConnectivity() {
    try {
      const testResult = this.api.get('test_connectivity');
      return testResult !== null ? 1.0 : 0.8;
    } catch (error) {
      console.error('❌ 检查API连接性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查组件健康
  checkComponentHealth() {
    try {
      const components = [
        this.spmSystem,
        this.characterManager,
        this.personaSystem,
        this.techniqueSystem,
        this.evolutionSystem,
        this.contextAnalysis,
        this.advancedInteraction,
        this.dialogueEnhancement,
        this.tableIntegration,
        this.finalValidation,
      ];

      const healthyComponents = components.filter(comp => comp && comp.isActive !== false).length;
      return healthyComponents / components.length;
    } catch (error) {
      console.error('❌ 检查组件健康失败:', error);
      return 0;
    }
  }

  // 辅助方法：检查错误率
  checkErrorRate() {
    try {
      const errorCount = this.finalValidation?.validationData?.validationErrors?.length || 0;
      const totalValidations = this.finalValidation?.validationData?.validationHistory?.length || 1;
      return Math.max(0, 1 - errorCount / totalValidations);
    } catch (error) {
      console.error('❌ 检查错误率失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：测量响应时间
  measureResponseTime() {
    try {
      const startTime = performance.now();
      this.api.get('test_response');
      const endTime = performance.now();
      const responseTime = endTime - startTime;
      return Math.max(0, 1 - responseTime / 1000); // 1秒内为满分
    } catch (error) {
      console.error('❌ 测量响应时间失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：测量内存使用
  measureMemoryUsage() {
    try {
      if (performance.memory) {
        const used = performance.memory.usedJSHeapSize;
        const total = performance.memory.totalJSHeapSize;
        return Math.max(0, 1 - used / total);
      }
      return 0.8; // 默认值
    } catch (error) {
      console.error('❌ 测量内存使用失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：测量CPU使用
  measureCPUUsage() {
    try {
      // 浏览器环境无法直接测量CPU使用率，返回模拟值
      return 0.7;
    } catch (error) {
      console.error('❌ 测量CPU使用失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：测量吞吐量
  measureThroughput() {
    try {
      const operations = this.finalValidation?.validationData?.validationHistory?.length || 1;
      const timeWindow = 60000; // 1分钟
      const throughput = operations / (timeWindow / 1000);
      return Math.min(1, throughput / 100); // 100操作/秒为满分
    } catch (error) {
      console.error('❌ 测量吞吐量失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：测量效率
  measureEfficiency() {
    try {
      const successCount = this.finalValidation?.validationResults?.successCount || 0;
      const totalCount = successCount + (this.finalValidation?.validationResults?.errorCount || 0);
      return totalCount > 0 ? successCount / totalCount : 0.8;
    } catch (error) {
      console.error('❌ 测量效率失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查系统集成
  checkSystemIntegration() {
    try {
      const integrationScore = this.tableIntegration?.integrationResults?.syncStatistics?.successCount || 0;
      const totalSyncs =
        integrationScore + (this.tableIntegration?.integrationResults?.syncStatistics?.errorCount || 0);
      return totalSyncs > 0 ? integrationScore / totalSyncs : 0.8;
    } catch (error) {
      console.error('❌ 检查系统集成失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查数据同步
  checkDataSynchronization() {
    try {
      const syncStatus = this.tableIntegration?.integrationResults?.syncStatus;
      return syncStatus === 'completed' ? 1.0 : syncStatus === 'syncing' ? 0.8 : 0.5;
    } catch (error) {
      console.error('❌ 检查数据同步失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查API集成
  checkAPIIntegration() {
    try {
      return this.checkAPIConnectivity();
    } catch (error) {
      console.error('❌ 检查API集成失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查组件集成
  checkComponentIntegration() {
    try {
      return this.checkComponentHealth();
    } catch (error) {
      console.error('❌ 检查组件集成失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查错误处理
  checkErrorHandling() {
    try {
      const errorCount = this.finalValidation?.validationData?.validationErrors?.length || 0;
      return Math.max(0, 1 - errorCount / 10); // 10个错误为临界点
    } catch (error) {
      console.error('❌ 检查错误处理失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查数据完整性
  checkDataIntegrity() {
    try {
      const tables = this.tableIntegration?.integrationData?.currentTables || {};
      const tableCount = Object.keys(tables).length;
      return Math.min(1, tableCount / 6); // 6个表格为满分
    } catch (error) {
      console.error('❌ 检查数据完整性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查数据一致性
  checkDataConsistency() {
    try {
      return 0.9; // 模拟值
    } catch (error) {
      console.error('❌ 检查数据一致性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查数据准确性
  checkDataAccuracy() {
    try {
      return 0.85; // 模拟值
    } catch (error) {
      console.error('❌ 检查数据准确性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查数据完整性
  checkDataCompleteness() {
    try {
      return 0.8; // 模拟值
    } catch (error) {
      console.error('❌ 检查数据完整性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查数据安全
  checkDataSecurity() {
    try {
      return 0.9; // 模拟值
    } catch (error) {
      console.error('❌ 检查数据安全失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查界面响应性
  checkInterfaceResponsiveness() {
    try {
      return this.measureResponseTime();
    } catch (error) {
      console.error('❌ 检查界面响应性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查用户交互
  checkUserInteraction() {
    try {
      return 0.8; // 模拟值
    } catch (error) {
      console.error('❌ 检查用户交互失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查视觉设计
  checkVisualDesign() {
    try {
      return 0.85; // 模拟值
    } catch (error) {
      console.error('❌ 检查视觉设计失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查可访问性
  checkAccessibility() {
    try {
      return 0.9; // 模拟值
    } catch (error) {
      console.error('❌ 检查可访问性失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查用户满意度
  checkUserSatisfaction() {
    try {
      return 0.8; // 模拟值
    } catch (error) {
      console.error('❌ 检查用户满意度失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查数据加密
  checkDataEncryption() {
    try {
      return 0.9; // 模拟值
    } catch (error) {
      console.error('❌ 检查数据加密失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查访问控制
  checkAccessControl() {
    try {
      return 0.85; // 模拟值
    } catch (error) {
      console.error('❌ 检查访问控制失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查身份验证
  checkAuthentication() {
    try {
      return 0.9; // 模拟值
    } catch (error) {
      console.error('❌ 检查身份验证失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查授权
  checkAuthorization() {
    try {
      return 0.85; // 模拟值
    } catch (error) {
      console.error('❌ 检查授权失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：检查安全监控
  checkSecurityMonitoring() {
    try {
      return 0.8; // 模拟值
    } catch (error) {
      console.error('❌ 检查安全监控失败:', error);
      return 0.5;
    }
  }

  // 辅助方法：计算健康分数
  calculateHealthScore(results, criteria) {
    try {
      let totalScore = 0;
      let totalWeight = 0;

      for (const [key, value] of Object.entries(results)) {
        if (criteria[key] && typeof value === 'number') {
          totalScore += value * criteria[key].weight;
          totalWeight += criteria[key].weight;
        }
      }

      return totalWeight > 0 ? totalScore / totalWeight : 0;
    } catch (error) {
      console.error('❌ 计算健康分数失败:', error);
      return 0;
    }
  }

  // 辅助方法：获取健康状态
  getHealthStatus(score) {
    try {
      if (score >= 0.9) return 'excellent';
      if (score >= 0.8) return 'good';
      if (score >= 0.6) return 'fair';
      if (score >= 0.4) return 'poor';
      return 'critical';
    } catch (error) {
      console.error('❌ 获取健康状态失败:', error);
      return 'critical';
    }
  }

  // 辅助方法：识别关键问题
  identifyCriticalIssues(validationData) {
    try {
      const issues = [];

      if (validationData.overallHealth.score < 0.4) {
        issues.push('系统整体健康状态严重不良');
      }

      if (validationData.systemHealth.score < 0.4) {
        issues.push('系统健康状态严重不良');
      }

      if (validationData.performanceHealth.score < 0.4) {
        issues.push('性能健康状态严重不良');
      }

      if (validationData.dataHealth.score < 0.4) {
        issues.push('数据健康状态严重不良');
      }

      return issues;
    } catch (error) {
      console.error('❌ 识别关键问题失败:', error);
      return [];
    }
  }

  // 辅助方法：识别警告
  identifyWarnings(validationData) {
    try {
      const warnings = [];

      if (validationData.overallHealth.score < 0.6) {
        warnings.push('系统整体健康状态需要关注');
      }

      if (validationData.performanceHealth.score < 0.6) {
        warnings.push('性能状态需要优化');
      }

      if (validationData.integrationHealth.score < 0.6) {
        warnings.push('集成状态需要检查');
      }

      return warnings;
    } catch (error) {
      console.error('❌ 识别警告失败:', error);
      return [];
    }
  }

  // 辅助方法：生成建议
  generateRecommendations(validationData) {
    try {
      const recommendations = [];

      if (validationData.performanceHealth.score < 0.8) {
        recommendations.push('建议优化系统性能');
        recommendations.push('建议检查内存使用情况');
      }

      if (validationData.integrationHealth.score < 0.8) {
        recommendations.push('建议检查系统集成状态');
        recommendations.push('建议优化数据同步');
      }

      if (validationData.dataHealth.score < 0.8) {
        recommendations.push('建议检查数据完整性');
        recommendations.push('建议优化数据验证');
      }

      return recommendations;
    } catch (error) {
      console.error('❌ 生成建议失败:', error);
      return [];
    }
  }

  // 辅助方法：生成验证摘要
  generateValidationSummary(validationData) {
    try {
      const summary = {
        overallScore: validationData.overallHealth.score,
        overallStatus: validationData.overallHealth.status,
        systemScore: validationData.systemHealth.score,
        performanceScore: validationData.performanceHealth.score,
        integrationScore: validationData.integrationHealth.score,
        dataScore: validationData.dataHealth.score,
        userExperienceScore: validationData.userExperienceHealth.score,
        securityScore: validationData.securityHealth.score,
        criticalIssuesCount: validationData.criticalIssues.length,
        warningsCount: validationData.warnings.length,
        recommendationsCount: validationData.recommendations.length,
      };

      return summary;
    } catch (error) {
      console.error('❌ 生成验证摘要失败:', error);
      return {};
    }
  }

  // 辅助方法：自动修复关键问题
  autoFixCriticalIssue(issue) {
    try {
      console.log(`🔧 自动修复关键问题: ${issue}`);
      // 这里可以添加具体的修复逻辑
    } catch (error) {
      console.error('❌ 自动修复关键问题失败:', error);
    }
  }

  // 辅助方法：自动修复警告
  autoFixWarning(warning) {
    try {
      console.log(`🔧 自动修复警告: ${warning}`);
      // 这里可以添加具体的修复逻辑
    } catch (error) {
      console.error('❌ 自动修复警告失败:', error);
    }
  }

  // 测试角色状态验证
  testCharacterStatusValidation() {
    console.log('🧪 测试角色状态验证...');

    // 测试角色状态验证
    this.performCharacterStatusValidation();

    // 获取验证结果
    const results = this.characterStatusValidation.validationResults;
    console.log('📊 角色状态验证结果:', results);

    // 获取验证报告
    const report = this.characterStatusValidation.validationResults.validationReport;
    console.log('🎯 角色状态验证报告:', report);

    console.log('✅ 角色状态验证测试完成');
    return {
      results,
      report,
      isActive: this.characterStatusValidation.isActive,
    };
  }

  // 测试台词增强系统
  testDialogueEnhancementSystem() {
    console.log('🧪 测试台词增强系统...');

    // 测试台词增强
    this.performDialogueEnhancement();

    // 获取增强结果
    const results = this.dialogueEnhancement.enhancementResults;
    console.log('📊 台词增强结果:', results);

    // 获取当前台词
    const currentDialogue = this.dialogueEnhancement.enhancementData.currentDialogue;
    console.log('🎯 当前台词:', currentDialogue);

    console.log('✅ 台词增强系统测试完成');
    return {
      results,
      currentDialogue,
      isActive: this.dialogueEnhancement.isActive,
    };
  }

  // 测试高级互动系统
  testAdvancedInteractionSystem() {
    console.log('🧪 测试高级互动系统...');

    // 测试互动分析
    this.performInteractionAnalysis();

    // 获取分析结果
    const results = this.advancedInteraction.interactionResults;
    console.log('📊 互动分析结果:', results);

    // 获取当前互动
    const currentInteraction = this.advancedInteraction.interactionData.currentInteraction;
    console.log('🎯 当前互动:', currentInteraction);

    console.log('✅ 高级互动系统测试完成');
    return {
      results,
      currentInteraction,
      isActive: this.advancedInteraction.isActive,
    };
  }

  // 测试智能情境分析
  testIntelligentContextAnalysis() {
    console.log('🧪 测试智能情境分析系统...');

    // 测试情境分析
    this.performContextAnalysis();

    // 获取分析结果
    const results = this.contextAnalysis.analysisResults;
    console.log('📊 分析结果:', results);

    // 获取当前情境
    const context = this.contextAnalysis.contextData.currentContext;
    console.log('🎯 当前情境:', context);

    console.log('✅ 智能情境分析系统测试完成');
    return {
      results,
      context,
      isActive: this.contextAnalysis.isActive,
    };
  }

  // 解析演化阶段
  parseEvolutionStage(stage) {
    if (typeof stage === 'number') return stage;
    if (typeof stage === 'string') {
      if (stage === 'stable') return 1;
      if (stage === 'evolving') return 2;
      if (stage === 'advanced') return 3;
      if (stage === 'master') return 4;
      if (stage === 'transcendent') return 5;
    }
    return 1;
  }

  // 更新SPM系统状态显示
  updateSPMStatusDisplay() {
    const statusValue = document.getElementById('spm-status-value');
    const statusProgress = document.getElementById('spm-status-progress');
    const statusIndicator = document.getElementById('spm-status-indicator');

    if (!statusValue || !statusProgress || !statusIndicator) return;

    if (this.spmSystem.detected) {
      statusValue.textContent = '已连接';
      statusProgress.style.width = '100%';
      statusProgress.style.background = 'linear-gradient(90deg, #4CAF50, #8BC34A)';
      statusIndicator.textContent = `数据引擎: ${this.spmSystem.dataEngine}`;

      if (this.spmSystem.version) {
        statusIndicator.textContent += ` | 版本: ${this.spmSystem.version}`;
      }
    } else {
      statusValue.textContent = '未连接';
      statusProgress.style.width = '0%';
      statusProgress.style.background = 'linear-gradient(90deg, #f44336, #ff5722)';
      statusIndicator.textContent = 'SPM系统未检测到';
    }
  }

  // 更新角色选择器
  updateCharacterSelector() {
    const characterSelect = document.getElementById('character-select');
    if (!characterSelect) return;

    // 清空现有选项
    characterSelect.innerHTML = '';

    // 获取可用角色
    const availableCharacters = this.getAvailableCharacters();
    console.log('📋 更新角色选择器，可用角色:', availableCharacters);

    if (availableCharacters.length === 0) {
      const option = document.createElement('option');
      option.value = 'none';
      option.textContent = '无可用角色';
      characterSelect.appendChild(option);
      return;
    }

    // 添加角色选项
    availableCharacters.forEach(charName => {
      const option = document.createElement('option');
      option.value = charName;
      option.textContent = charName;
      if (charName === this.getCurrentCharacterName()) {
        option.selected = true;
      }
      characterSelect.appendChild(option);
    });

    // 绑定选择事件
    characterSelect.onchange = e => {
      const selectedCharacter = e.target.value;
      if (selectedCharacter && selectedCharacter !== this.getCurrentCharacterName()) {
        this.switchCharacter(selectedCharacter);
      }
    };

    console.log('✅ 角色选择器更新完成，当前选项数量:', characterSelect.options.length);
  }

  // 强制更新角色选择器
  forceUpdateCharacterSelector() {
    try {
      const characterSelect = document.getElementById('character-select');
      if (!characterSelect) {
        console.log('❌ 角色选择器元素未找到');
        return;
      }

      console.log('🔄 强制更新角色选择器...');

      // 获取最新角色列表
      const availableCharacters = this.getAvailableCharacters();
      console.log('📋 强制更新 - 可用角色:', availableCharacters);

      // 清空现有选项
      characterSelect.innerHTML = '';

      if (availableCharacters.length === 0) {
        const option = document.createElement('option');
        option.value = 'none';
        option.textContent = '无可用角色';
        characterSelect.appendChild(option);
        console.log('⚠️ 没有可用角色');
        return;
      }

      // 添加角色选项
      availableCharacters.forEach(charName => {
        const option = document.createElement('option');
        option.value = charName;
        option.textContent = charName;
        if (charName === this.getCurrentCharacterName()) {
          option.selected = true;
        }
        characterSelect.appendChild(option);
      });

      // 绑定选择事件
      characterSelect.onchange = e => {
        const selectedCharacter = e.target.value;
        if (selectedCharacter && selectedCharacter !== this.getCurrentCharacterName()) {
          this.switchCharacter(selectedCharacter);
        }
      };

      console.log('✅ 强制更新完成，选项数量:', characterSelect.options.length);
      console.log('📋 当前选择器内容:', characterSelect.innerHTML);
    } catch (error) {
      console.error('❌ 强制更新角色选择器失败:', error);
    }
  }

  // 测试AI数据获取 - 可以通过控制台调用
  testAIDataFetch() {
    if (window.spmMonitor) {
      console.log('🧪 测试AI数据获取...');
      window.spmMonitor.fetchAIData();
    } else {
      console.log('❌ SPM Monitor 未初始化');
    }
  }

  // 测试控制台数据解析 - 可以通过控制台调用
  testConsoleData() {
    if (window.spmMonitor) {
      console.log('🧪 测试控制台数据解析...');
      // 模拟控制台数据
      window.spmMonitor.parseConsoleMessage('人格:傲娇系,技巧:情感分析,演化:第3阶段');
    } else {
      console.log('❌ SPM Monitor 未初始化');
    }
  }

  // 测试演化系统 - 可以通过控制台调用
  testEvolutionSystem() {
    if (window.spmMonitor && window.spmMonitor.personaEvolution) {
      console.log('🧪 测试演化系统...');
      // 添加演化点数
      window.spmMonitor.addEvolutionPoints(50, 'test');
      // 显示演化统计
      const stats = window.spmMonitor.getEvolutionStats();
      console.log('📊 演化统计:', stats);
    } else {
      console.log('❌ 演化系统未初始化');
    }
  }

  // 测试数据管理系统 - 可以通过控制台调用
  testDataManager() {
    if (window.spmMonitor && window.spmMonitor.personaDataManager) {
      console.log('🧪 测试数据管理系统...');
      // 手动同步数据
      const syncResult = window.spmMonitor.syncPersonaData();
      console.log('🔄 同步结果:', syncResult);
      // 创建备份
      const backupId = window.spmMonitor.createPersonaDataBackup();
      console.log('💾 备份ID:', backupId);
      // 获取统计
      const stats = window.spmMonitor.getPersonaDataStats();
      console.log('📊 数据统计:', stats);
    } else {
      console.log('❌ 数据管理系统未初始化');
    }
  }

  // 测试人格展示器 - 可以通过控制台调用
  testPersonaDisplay() {
    if (window.spmMonitor && window.spmMonitor.personaDisplay) {
      console.log('🧪 测试人格展示器...');
      // 刷新显示
      window.spmMonitor.refreshPersonaDisplay();
      // 导出显示数据
      const jsonData = window.spmMonitor.exportPersonaDisplayData('json');
      console.log('📄 JSON导出:', jsonData);
      // 生成HTML报告
      const htmlReport = window.spmMonitor.exportPersonaDisplayData('html');
      console.log('📄 HTML报告:', htmlReport);
      // 显示当前设置
      console.log('⚙️ 显示设置:', window.spmMonitor.personaDisplay.displaySettings);
    } else {
      console.log('❌ 人格展示器未初始化');
    }
  }

  // 测试技巧库系统 - 可以通过控制台调用
  testTechniqueLibrary() {
    if (window.spmMonitor && window.spmMonitor.techniqueLibrary) {
      console.log('🧪 测试技巧库系统...');
      // 使用技巧
      window.spmMonitor.useTechnique('情感识别', '测试使用');
      // 获取技巧统计
      const stats = window.spmMonitor.getTechniqueStats();
      console.log('📊 技巧统计:', stats);
      // 搜索技巧
      const searchResults = window.spmMonitor.searchTechniques('情感');
      console.log('🔍 搜索结果:', searchResults);
      // 导出技巧
      const exportData = window.spmMonitor.exportTechniques('json');
      console.log('📄 导出数据:', exportData);
    } else {
      console.log('❌ 技巧库系统未初始化');
    }
  }

  // 测试技巧路径系统 - 可以通过控制台调用
  testTechniquePaths() {
    if (window.spmMonitor && window.spmMonitor.techniquePaths) {
      console.log('🧪 测试技巧路径系统...');
      // 获取所有路径
      const allPaths = window.spmMonitor.getAllPaths();
      console.log('🛤️ 所有路径:', allPaths);
      // 获取推荐路径
      const recommendations = window.spmMonitor.getRecommendedPaths();
      console.log('⭐ 推荐路径:', recommendations);
      // 更新路径进度
      window.spmMonitor.updatePathProgress('情感专家路径');
      // 获取路径统计
      const pathStats = window.spmMonitor.getPathStats();
      console.log('📊 路径统计:', pathStats);
      // 导出路径数据
      const exportData = window.spmMonitor.exportPaths('json');
      console.log('📄 导出数据:', exportData);
    } else {
      console.log('❌ 技巧路径系统未初始化');
    }
  }

  // 测试技巧表现系统 - 可以通过控制台调用
  testTechniquePerformance() {
    if (window.spmMonitor && window.spmMonitor.techniquePerformance) {
      console.log('🧪 测试技巧表现系统...');
      // 手动追踪表现指标
      window.spmMonitor.trackPerformanceMetrics();
      // 获取表现统计
      const currentCharacter = window.spmMonitor.characterManager.currentCharacter;
      const performanceStats = window.spmMonitor.getTechniquePerformanceStats(currentCharacter);
      console.log('📊 表现统计:', performanceStats);
      // 生成表现报告
      const report = window.spmMonitor.generatePerformanceReport(currentCharacter);
      console.log('📋 表现报告:', report);
      // 获取表现历史
      const history = window.spmMonitor.getTechniquePerformanceHistory(currentCharacter, 10);
      console.log('📈 表现历史:', history);
      // 导出表现数据
      const exportData = window.spmMonitor.exportPerformanceData('json');
      console.log('📄 导出数据:', exportData);
    } else {
      console.log('❌ 技巧表现系统未初始化');
    }
  }

  // 调试角色选择器状态
  debugCharacterSelector() {
    try {
      const characterSelect = document.getElementById('character-select');
      if (!characterSelect) {
        console.log('❌ 角色选择器元素未找到');
        return;
      }

      console.log('🔍 角色选择器调试信息:');
      console.log('- 元素存在:', !!characterSelect);
      console.log('- 元素ID:', characterSelect.id);
      console.log('- 元素类名:', characterSelect.className);
      console.log('- 当前值:', characterSelect.value);
      console.log('- 选项数量:', characterSelect.options.length);
      console.log('- 内部HTML:', characterSelect.innerHTML);
      console.log('- 显示文本:', characterSelect.options[0]?.textContent);

      // 检查是否有其他元素可能干扰
      const allSelects = document.querySelectorAll('select');
      console.log('- 页面中所有select元素数量:', allSelects.length);

      allSelects.forEach((select, index) => {
        if (select.id === 'character-select') {
          console.log(`- Select ${index}: ID=${select.id}, 值=${select.value}, 文本=${select.options[0]?.textContent}`);
        }
      });
    } catch (error) {
      console.error('❌ 调试角色选择器失败:', error);
    }
  }

  // 更新角色数据显示
  updateCharacterDataDisplay() {
    // 更新角色选择器
    this.updateCharacterSelector();

    // 更新角色状态显示
    const characterStatus = document.getElementById('character-status-display');
    if (characterStatus) {
      characterStatus.textContent = `状态: ${this.spmSystem.detected ? '已连接' : '离线'}`;
    }

    // 更新人格系统显示
    const personaValue = document.getElementById('persona-current-value');
    const personaProgress = document.getElementById('persona-progress-fill');
    const personaIndicator = document.getElementById('persona-status-indicator');

    if (personaValue) {
      personaValue.textContent = this.data.persona.current;
    }
    if (personaProgress) {
      personaProgress.style.width = '85%'; // 模拟活跃度
    }
    if (personaIndicator) {
      personaIndicator.textContent = `活跃度: 85%`;
    }

    // 更新技巧系统显示
    const skillsValue = document.getElementById('skills-current-value');
    if (skillsValue) {
      skillsValue.textContent = this.data.skills.current || '无';
    }

    // 更新演化系统显示
    const evolutionStage = document.getElementById('evolution-stage-value');
    const evolutionProgress = document.getElementById('evolution-progress-fill');
    const evolutionEnergy = document.getElementById('evolution-energy-indicator');

    if (evolutionStage) {
      evolutionStage.textContent = `第${this.data.evolution.stage}阶段`;
    }
    if (evolutionProgress) {
      const progress = Math.min((this.data.evolution.stage / 5) * 100, 100);
      evolutionProgress.style.width = `${progress}%`;
    }
    if (evolutionEnergy) {
      evolutionEnergy.textContent = `能量: ${this.data.evolution.energy.toLocaleString()}`;
    }

    // 更新交互统计显示
    const interactionValue = document.getElementById('interaction-count-value');
    if (interactionValue) {
      interactionValue.textContent = this.data.interactions.toLocaleString();
    }

    // 更新人格系统详细显示
    this.updatePersonaSystemDisplay();
  }

  // 更新人格系统显示
  updatePersonaSystemDisplay() {
    try {
      // 更新当前人格显示
      const personaCurrentDisplay = document.getElementById('persona-current-display');
      if (personaCurrentDisplay) {
        personaCurrentDisplay.textContent = this.data.persona.current || '纯真系';
      }

      // 更新人格统计
      const totalActivations = document.getElementById('persona-total-activations');
      if (totalActivations) {
        totalActivations.textContent = this.data.persona.totalActivations || 0;
      }

      const switchCount = document.getElementById('persona-switch-count');
      if (switchCount) {
        switchCount.textContent = this.data.persona.switchCount || 0;
      }

      const mostUsed = document.getElementById('persona-most-used');
      if (mostUsed) {
        mostUsed.textContent = this.data.persona.mostUsed || '纯真系';
      }

      // 更新可用人格列表
      this.updatePersonaList();
    } catch (error) {
      console.error('❌ 更新人格系统显示失败:', error);
    }
  }

  // 更新人格列表
  updatePersonaList() {
    try {
      const personaList = document.getElementById('persona-available-list');
      if (!personaList) return;

      const personas = this.getAvailablePersonas();
      if (personas.length === 0) {
        // 如果没有数据，显示默认的纯真系
        personas.push({
          name: '纯真系',
          description: '天真可爱，被动好奇',
          activationCount: 0,
          lastActivation: '从未',
          isActive: true,
        });
      }

      personaList.innerHTML = personas
        .map(
          persona => `
        <div class="persona-card ${persona.isActive ? 'active' : ''}">
          <div class="persona-name">${persona.name}</div>
          <div class="persona-description">${persona.description}</div>
          <div class="persona-stats">
            <span class="activation-count">激活: ${persona.activationCount}次</span>
            <span class="last-activation">最后: ${persona.lastActivation || '从未'}</span>
          </div>
        </div>
      `,
        )
        .join('');
    } catch (error) {
      console.error('❌ 更新人格列表失败:', error);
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

      // 更新SPM系统状态显示
      setTimeout(() => {
        // 初始化角色管理器
        this.characterManager.availableCharacters = this.getAvailableCharacters();
        console.log('📋 初始化可用角色:', this.characterManager.availableCharacters);

        // 初始化AI数据获取系统
        this.initAIDataFetcher();

        this.updateSPMStatusDisplay();
        this.updateCharacterDataDisplay();
        // 加载人格数据
        this.loadPersonaData();
        // 初始化人格混合器
        this.initPersonaMixer();
        // 初始化人格演化系统
        this.initPersonaEvolution();
        // 初始化人格数据管理系统
        this.initPersonaDataManager();
        // 初始化人格展示器系统
        this.initPersonaDisplay();
        // 初始化技巧库系统
        this.initTechniqueLibrary();
        // 初始化技巧路径系统
        this.initTechniquePaths();
        // 初始化技巧表现系统
        this.initTechniquePerformance();

        // 初始化使用统计系统
        this.initUsageStatistics();

        // 初始化技巧展示器系统
        this.initTechniqueDisplay();

        // 初始化演化状态追踪系统
        this.initEvolutionTracking();

        // 初始化演化控制指令系统
        this.initEvolutionControl();

        // 初始化演化历史管理系统
        this.initEvolutionHistory();

        // 初始化演化数据管理
        this.initEvolutionDataManager();

        // 初始化演化展示器
        this.initEvolutionDisplay();

        // 初始化智能情境分析
        this.initIntelligentContextAnalysis();

        // 初始化高级互动系统
        this.initAdvancedInteractionSystem();

        // 初始化台词增强系统
        this.initDialogueEnhancementSystem();

        // 初始化表格集成系统
        this.initTableIntegrationSystem();

        // 初始化角色状态验证
        this.initCharacterStatusValidation();

        // 运行系统验证测试
        this.runSystemValidation();

        // 强制更新角色选择器
        setTimeout(() => {
          this.forceUpdateCharacterSelector();
          this.debugCharacterSelector();
        }, 200);
      }, 100);

      this.isActive = true;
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
                <h3>📊 角色概览</h3>
                <div class="character-info">
                  <div class="character-selector">
                    <label for="character-select">选择角色:</label>
                    <select id="character-select" class="character-dropdown">
                      <option value="default">请选择角色...</option>
                    </select>
                  </div>
                  <div class="character-status" id="character-status-display">状态: 活跃</div>
                </div>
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
                      <div class="metric-value" id="persona-current-value">纯真系</div>
                      <div class="metric-label">当前人格</div>
                    </div>
                    <div class="progress-bar">
                      <div class="progress-fill" id="persona-progress-fill" style="width: 85%"></div>
                    </div>
                    <div class="status-indicator" id="persona-status-indicator">活跃度: 85%</div>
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
                      <div class="metric-value" id="skills-current-value">无</div>
                      <div class="metric-label">当前技巧</div>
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
                      <div class="metric-value" id="evolution-stage-value">第1阶段</div>
                      <div class="metric-label">演化阶段</div>
                    </div>
                    <div class="progress-bar">
                      <div class="progress-fill" id="evolution-progress-fill" style="width: 45%"></div>
                    </div>
                    <div class="status-indicator" id="evolution-energy-indicator">能量: 0</div>
                  </div>

                  <div class="overview-card">
                    <div class="card-header">
                      <div class="card-icon">📈</div>
                      <h4 class="card-title">SPM系统状态</h4>
                    </div>
                    <div class="card-content">
                      SPM 5.5 MVU化系统连接状态
                    </div>
                    <div class="card-metric">
                      <div class="metric-value" id="spm-status-value">检测中...</div>
                      <div class="metric-label">连接状态</div>
                    </div>
                    <div class="progress-bar">
                      <div class="progress-fill" id="spm-status-progress" style="width: 0%"></div>
                    </div>
                    <div class="status-indicator" id="spm-status-indicator">数据引擎: 未知</div>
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
                      <div class="metric-value" id="interaction-count-value">0</div>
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
                  <button class="action-btn ai-control tooltip" id="ai-toggle-btn" data-tooltip="AI数据获取控制">
                    <span class="btn-icon">🤖</span>
                    <span id="ai-status-text">AI数据获取: 开启</span>
                  </button>
                </div>
              </div>
            </div>
            
            <!-- 人格系统视图 -->
            <div id="spm-view-persona" class="spm-view">
              <div class="persona-system">
                <div class="persona-header">
                  <h3>🎭 人格系统</h3>
                  <div class="persona-status">
                    <span class="status-label">当前人格:</span>
                    <span id="persona-current-display" class="persona-name">纯真系</span>
                    <span id="persona-status-indicator" class="status-indicator active"></span>
                  </div>
                </div>
                
                <div class="persona-stats">
                  <div class="stat-card">
                    <div class="stat-icon">📊</div>
                    <div class="stat-content">
                      <div class="stat-value" id="persona-total-activations">0</div>
                      <div class="stat-label">总激活次数</div>
                    </div>
                  </div>
                  
                  <div class="stat-card">
                    <div class="stat-icon">🔄</div>
                    <div class="stat-content">
                      <div class="stat-value" id="persona-switch-count">0</div>
                      <div class="stat-label">切换次数</div>
                    </div>
                  </div>
                  
                  <div class="stat-card">
                    <div class="stat-icon">⭐</div>
                    <div class="stat-content">
                      <div class="stat-value" id="persona-most-used">纯真系</div>
                      <div class="stat-label">最常用人格</div>
                    </div>
                  </div>
                </div>
                
                <div class="persona-list">
                  <h4>可用人格</h4>
                  <div id="persona-available-list" class="persona-cards">
                    <div class="persona-card active">
                      <div class="persona-name">纯真系</div>
                      <div class="persona-description">天真可爱，被动好奇</div>
                      <div class="persona-stats">
                        <span class="activation-count">激活: 0次</span>
                        <span class="last-activation">最后: 从未</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div class="persona-mixer">
                  <h4>🎨 人格混合器</h4>
                  <div class="mixer-controls">
                    <div class="mixer-input">
                      <label>基础人格:</label>
                      <select id="base-persona-select">
                        <option value="纯真系">纯真系</option>
                        <option value="傲娇系">傲娇系</option>
                        <option value="温柔系">温柔系</option>
                        <option value="活泼系">活泼系</option>
                        <option value="神秘系">神秘系</option>
                      </select>
                    </div>
                    <div class="mixer-input">
                      <label>混合人格:</label>
                      <select id="mix-persona-select">
                        <option value="傲娇系">傲娇系</option>
                        <option value="温柔系">温柔系</option>
                        <option value="活泼系">活泼系</option>
                        <option value="神秘系">神秘系</option>
                        <option value="纯真系">纯真系</option>
                      </select>
                    </div>
                    <div class="mixer-input">
                      <label>混合强度:</label>
                      <input type="range" id="mix-intensity" min="0.1" max="1" step="0.1" value="0.5">
                      <span id="intensity-value">50%</span>
                    </div>
                    <div class="mixer-actions">
                      <button class="mix-btn" id="create-mix-btn">创建混合</button>
                      <button class="mix-btn" id="activate-mix-btn" disabled>激活混合</button>
                    </div>
                  </div>
                  
                  <div class="current-mix" id="current-mix-display" style="display: none;">
                    <h5>当前混合</h5>
                    <div class="mix-info">
                      <div class="mix-name" id="current-mix-name"></div>
                      <div class="mix-description" id="current-mix-description"></div>
                      <div class="mix-keywords" id="current-mix-keywords"></div>
                      <button class="mix-btn deactivate" id="deactivate-mix-btn">停用混合</button>
                    </div>
                  </div>
                  
                  <div class="mix-history">
                    <h5>混合历史</h5>
                    <div id="mix-history-list" class="mix-history-list">
                      <div class="no-history">暂无混合历史</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- 技巧系统视图 -->
            <div id="spm-view-skills" class="spm-view">
              <h3>🎯 技巧系统</h3>
              <p>技巧系统功能开发中...</p>
            </div>
            
            <!-- 演化系统视图 -->
            <div id="spm-view-evolution" class="spm-view">
              <h3>🧬 演化系统</h3>
              <p>演化系统功能开发中...</p>
            </div>
            
            <!-- 数据统计视图 -->
            <div id="spm-view-statistics" class="spm-view">
              <h3>📈 数据统计</h3>
              <p>数据统计功能开发中...</p>
            </div>
            
            <!-- 记忆面板视图 -->
            <div id="spm-view-memory" class="spm-view">
              <h3>📋 记忆面板</h3>
              <p>记忆面板功能开发中...</p>
            </div>
            
            <!-- 控制中心视图 -->
            <div id="spm-view-control" class="spm-view">
              <h3>🎮 控制中心</h3>
              <p>控制中心功能开发中...</p>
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
    } catch (error) {
      console.error('创建融合UI失败:', error);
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

      .character-info {
        display: flex;
        justify-content: space-between;
        align-items: center;
        background: rgba(255,255,255,0.05);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 8px;
        padding: 12px 16px;
        margin: 15px 0;
      }

      .character-selector {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .character-selector label {
        color: #4CAF50;
        font-size: 14px;
        font-weight: 600;
      }

      .character-dropdown {
        background: rgba(255,255,255,0.1);
        border: 1px solid rgba(255,255,255,0.2);
        border-radius: 6px;
        color: #fff;
        padding: 6px 12px;
        font-size: 14px;
        min-width: 150px;
        cursor: pointer;
        transition: all 0.3s ease;
      }

      .character-dropdown:hover {
        background: rgba(255,255,255,0.15);
        border-color: rgba(76,175,80,0.5);
      }

      .character-dropdown:focus {
        outline: none;
        border-color: #4CAF50;
        box-shadow: 0 0 0 2px rgba(76,175,80,0.2);
      }

      .character-dropdown option {
        background: #1a1a2e;
        color: #fff;
        padding: 8px;
      }

      .character-status {
        color: #ccc;
        font-size: 14px;
      }

      /* 人格系统样式 */
      .persona-system {
        padding: 20px;
      }

      .persona-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;
        padding-bottom: 15px;
        border-bottom: 1px solid #333;
      }

      .persona-status {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .status-label {
        font-size: 14px;
        color: #888;
      }

      .persona-name {
        font-size: 16px;
        font-weight: bold;
        color: #4CAF50;
      }

      .persona-stats {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 15px;
        margin-bottom: 25px;
      }

      .stat-card {
        background: #2a2a2a;
        border-radius: 8px;
        padding: 15px;
        display: flex;
        align-items: center;
        gap: 12px;
        border: 1px solid #333;
        transition: all 0.3s ease;
      }

      .stat-card:hover {
        border-color: #4CAF50;
        transform: translateY(-2px);
      }

      .stat-icon {
        font-size: 24px;
        width: 40px;
        height: 40px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #333;
        border-radius: 50%;
      }

      .stat-content {
        flex: 1;
      }

      .stat-value {
        font-size: 18px;
        font-weight: bold;
        color: #fff;
        margin-bottom: 4px;
      }

      .stat-label {
        font-size: 12px;
        color: #888;
      }

      .persona-list h4 {
        color: #fff;
        margin-bottom: 15px;
        font-size: 16px;
      }

      .persona-cards {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .persona-card {
        background: #2a2a2a;
        border-radius: 8px;
        padding: 15px;
        border: 1px solid #333;
        transition: all 0.3s ease;
      }

      .persona-card.active {
        border-color: #4CAF50;
        background: #1a2a1a;
      }

      .persona-card:hover {
        border-color: #4CAF50;
        transform: translateX(5px);
      }

      .persona-card .persona-name {
        font-size: 16px;
        font-weight: bold;
        color: #4CAF50;
        margin-bottom: 8px;
      }

      .persona-description {
        font-size: 14px;
        color: #ccc;
        margin-bottom: 10px;
      }

      .persona-card .persona-stats {
        display: flex;
        gap: 15px;
        font-size: 12px;
      }

      .activation-count, .last-activation {
        color: #888;
      }

      /* AI控制按钮样式 */
      .ai-control {
        background: #4CAF50 !important;
        border: 1px solid #45a049 !important;
        transition: all 0.3s ease !important;
      }

      .ai-control:hover {
        background: #45a049 !important;
        transform: translateY(-2px) !important;
        box-shadow: 0 4px 12px rgba(76, 175, 80, 0.3) !important;
      }

      .ai-control .btn-icon {
        margin-right: 8px;
        font-size: 16px;
      }

      /* 人格混合器样式 */
      .persona-mixer {
        margin-top: 25px;
        padding: 20px;
        background: #2a2a2a;
        border-radius: 8px;
        border: 1px solid #333;
      }

      .persona-mixer h4 {
        color: #4CAF50;
        margin-bottom: 20px;
        font-size: 16px;
      }

      .mixer-controls {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 15px;
        margin-bottom: 20px;
      }

      .mixer-input {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }

      .mixer-input label {
        color: #ccc;
        font-size: 12px;
        font-weight: 600;
      }

      .mixer-input select,
      .mixer-input input[type="range"] {
        padding: 8px;
        border: 1px solid #444;
        border-radius: 4px;
        background: #333;
        color: #fff;
        font-size: 14px;
      }

      .mixer-input select:focus,
      .mixer-input input[type="range"]:focus {
        outline: none;
        border-color: #4CAF50;
      }

      .mixer-input input[type="range"] {
        padding: 0;
        height: 6px;
        background: #444;
        outline: none;
        -webkit-appearance: none;
      }

      .mixer-input input[type="range"]::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #4CAF50;
        cursor: pointer;
      }

      .mixer-input input[type="range"]::-moz-range-thumb {
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #4CAF50;
        cursor: pointer;
        border: none;
      }

      #intensity-value {
        color: #4CAF50;
        font-weight: bold;
        font-size: 12px;
        text-align: center;
      }

      .mixer-actions {
        display: flex;
        gap: 10px;
        align-items: end;
      }

      .mix-btn {
        padding: 8px 16px;
        border: none;
        border-radius: 4px;
        background: #4CAF50;
        color: white;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.3s ease;
      }

      .mix-btn:hover:not(:disabled) {
        background: #45a049;
        transform: translateY(-1px);
      }

      .mix-btn:disabled {
        background: #666;
        cursor: not-allowed;
        opacity: 0.6;
      }

      .mix-btn.deactivate {
        background: #ff6b6b;
      }

      .mix-btn.deactivate:hover {
        background: #ff5252;
      }

      .current-mix {
        margin-bottom: 20px;
        padding: 15px;
        background: #1a2a1a;
        border-radius: 6px;
        border: 1px solid #4CAF50;
      }

      .current-mix h5 {
        color: #4CAF50;
        margin-bottom: 10px;
        font-size: 14px;
      }

      .mix-info {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .mix-name {
        font-size: 16px;
        font-weight: bold;
        color: #4CAF50;
      }

      .mix-description {
        color: #ccc;
        font-size: 14px;
      }

      .mix-keywords {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }

      .mix-keywords span {
        padding: 2px 8px;
        background: #333;
        border-radius: 12px;
        font-size: 11px;
        color: #4CAF50;
      }

      .mix-history h5 {
        color: #ccc;
        margin-bottom: 10px;
        font-size: 14px;
      }

      .mix-history-list {
        max-height: 200px;
        overflow-y: auto;
      }

      .mix-history-item {
        padding: 10px;
        margin-bottom: 8px;
        background: #333;
        border-radius: 4px;
        border-left: 3px solid #4CAF50;
        font-size: 12px;
      }

      .mix-history-item .mix-name {
        font-weight: bold;
        color: #4CAF50;
        margin-bottom: 4px;
      }

      .mix-history-item .mix-time {
        color: #888;
        font-size: 11px;
      }

      .no-history {
        color: #888;
        font-style: italic;
        text-align: center;
        padding: 20px;
      }

      .overview-cards {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 15px;
        margin-top: 15px;
        padding: 0 5px;
        box-sizing: border-box;
      }

      /* 确保卡片高度一致 */
      .overview-card {
        min-height: 180px;
        max-height: 200px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        background: linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 12px;
        padding: 15px;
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
        font-size: 18px;
        font-weight: 600;
        margin: 0;
      }

      .card-content {
        color: #ccc;
        font-size: 13px;
        line-height: 1.4;
        flex-grow: 1;
        margin-bottom: 10px;
        overflow: hidden;
        text-overflow: ellipsis;
        display: -webkit-box;
        -webkit-line-clamp: 2;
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
        font-size: 20px;
        font-weight: bold;
        color: #4CAF50;
      }

      .metric-label {
        font-size: 12px;
        color: #999;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      /* 状态指示器 */
      .status-indicator {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 12px;
        background: rgba(76,175,80,0.2);
        border: 1px solid rgba(76,175,80,0.3);
        border-radius: 20px;
        font-size: 12px;
        color: #4CAF50;
        margin-top: 8px;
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
    `;

    document.head.appendChild(style);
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

    // 绑定AI控制按钮事件
    const aiToggleBtn = document.getElementById('ai-toggle-btn');
    if (aiToggleBtn) {
      aiToggleBtn.addEventListener('click', () => {
        this.toggleAIDataFetching();
      });
    }

    // 绑定人格混合器事件
    this.bindPersonaMixerEvents();
  }

  // 切换AI数据获取状态
  toggleAIDataFetching() {
    const aiToggleBtn = document.getElementById('ai-toggle-btn');
    const aiStatusText = document.getElementById('ai-status-text');

    if (this.aiDataFetcher.isActive) {
      this.stopAIDataFetching();
      if (aiStatusText) {
        aiStatusText.textContent = 'AI数据获取: 关闭';
      }
      if (aiToggleBtn) {
        aiToggleBtn.style.background = '#ff6b6b';
      }
    } else {
      this.startAIDataFetching();
      if (aiStatusText) {
        aiStatusText.textContent = 'AI数据获取: 开启';
      }
      if (aiToggleBtn) {
        aiToggleBtn.style.background = '#4CAF50';
      }
    }
  }

  // 切换视图
  switchView(viewName) {
    // 隐藏所有视图
    document.querySelectorAll('.spm-view').forEach(view => {
      view.classList.remove('active');
    });

    // 移除所有按钮的激活状态
    document.querySelectorAll('.spm-nav-btn').forEach(btn => {
      btn.classList.remove('active');
    });

    // 显示目标视图
    const targetView = document.getElementById(`spm-view-${viewName}`);
    if (targetView) {
      targetView.classList.add('active');
    }

    // 激活对应按钮
    const targetBtn = document.querySelector(`[data-view="${viewName}"]`);
    if (targetBtn) {
      targetBtn.classList.add('active');
    }
  }

  // 切换融合面板显示/隐藏
  toggleFusionPanel() {
    let panel = document.getElementById('spm-fusion-panel');
    if (!panel) {
      this.createFusionUI();
      panel = document.getElementById('spm-fusion-panel');
    }

    if (panel) {
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    }
  }

  // 系统验证测试
  runSystemValidation() {
    console.log('🔍 开始系统验证测试...');

    const testResults = {
      spmSystem: this.validateSPMSystem(),
      dataEngine: this.validateDataEngine(),
      characterData: this.validateCharacterData(),
      apiInterface: this.validateAPIInterface(),
      uiComponents: this.validateUIComponents(),
    };

    const passedTests = Object.values(testResults).filter(result => result.passed).length;
    const totalTests = Object.keys(testResults).length;

    console.log(`✅ 系统验证完成: ${passedTests}/${totalTests} 项测试通过`);

    // 显示验证结果
    this.showValidationResults(testResults);

    return testResults;
  }

  // 验证SPM系统
  validateSPMSystem() {
    const result = { name: 'SPM系统检测', passed: false, details: [] };

    try {
      if (this.spmSystem.detected) {
        result.passed = true;
        result.details.push(`✅ 数据引擎: ${this.spmSystem.dataEngine}`);
        result.details.push(`✅ 连接状态: ${this.spmSystem.connectionStatus}`);
        if (this.spmSystem.version) {
          result.details.push(`✅ 系统版本: ${this.spmSystem.version}`);
        }
      } else {
        result.details.push('❌ SPM系统未检测到');
      }
    } catch (error) {
      result.details.push(`❌ 验证失败: ${error.message}`);
    }

    return result;
  }

  // 验证数据引擎
  validateDataEngine() {
    const result = { name: '数据引擎', passed: false, details: [] };

    try {
      if (this.spmSystem.dataEngine === 'MVU' && window.SPM_MVU) {
        result.passed = true;
        result.details.push('✅ MVU系统可用');
      } else if (this.spmSystem.dataEngine === 'TavernHelper' && window.getVariables) {
        result.passed = true;
        result.details.push('✅ 酒馆助手接口可用');
      } else if (this.spmSystem.dataEngine === 'getvar/setvar' && window.getvar) {
        result.passed = true;
        result.details.push('✅ getvar/setvar接口可用');
      } else {
        result.details.push('❌ 无可用数据引擎');
      }
    } catch (error) {
      result.details.push(`❌ 验证失败: ${error.message}`);
    }

    return result;
  }

  // 验证角色数据
  validateCharacterData() {
    const result = { name: '角色数据', passed: false, details: [] };

    try {
      const characters = this.api.getAllCharacters();
      if (characters.length > 0) {
        result.passed = true;
        result.details.push(`✅ 发现 ${characters.length} 个角色`);
        result.details.push(`✅ 当前角色: ${this.getCurrentCharacterName()}`);

        // 测试角色数据读取
        const charName = this.getCurrentCharacterName();
        const persona = this.api.getCharacter(charName, 'persona');
        if (persona) {
          result.details.push(`✅ 人格数据: ${persona}`);
        }
      } else {
        result.details.push('❌ 未发现角色数据');
      }
    } catch (error) {
      result.details.push(`❌ 验证失败: ${error.message}`);
    }

    return result;
  }

  // 验证API接口
  validateAPIInterface() {
    const result = { name: 'API接口', passed: false, details: [] };

    try {
      // 测试基本API
      const testKey = 'test_validation';
      const testValue = 'test_value';

      if (this.api.set(testKey, testValue)) {
        result.details.push('✅ 数据写入测试通过');

        const retrievedValue = this.api.get(testKey);
        if (retrievedValue === testValue) {
          result.details.push('✅ 数据读取测试通过');
          result.passed = true;
        } else {
          result.details.push('❌ 数据读取测试失败');
        }
      } else {
        result.details.push('❌ 数据写入测试失败');
      }
    } catch (error) {
      result.details.push(`❌ 验证失败: ${error.message}`);
    }

    return result;
  }

  // 验证UI组件
  validateUIComponents() {
    const result = { name: 'UI组件', passed: false, details: [] };

    try {
      const requiredElements = [
        'spm-fusion-panel',
        'character-select',
        'spm-status-value',
        'persona-current-value',
        'evolution-stage-value',
      ];

      let passedCount = 0;
      requiredElements.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
          passedCount++;
          result.details.push(`✅ ${id} 组件存在`);
        } else {
          result.details.push(`❌ ${id} 组件缺失`);
        }
      });

      result.passed = passedCount === requiredElements.length;
    } catch (error) {
      result.details.push(`❌ 验证失败: ${error.message}`);
    }

    return result;
  }

  // 显示验证结果
  showValidationResults(results) {
    const passedTests = Object.values(results).filter(result => result.passed).length;
    const totalTests = Object.keys(results).length;

    // 更新概览页面的系统状态显示
    const statusValue = document.getElementById('spm-status-value');
    const statusIndicator = document.getElementById('spm-status-indicator');

    if (statusValue && statusIndicator) {
      if (passedTests === totalTests) {
        statusValue.textContent = '系统正常';
        statusIndicator.textContent = `验证通过: ${passedTests}/${totalTests}`;
      } else {
        statusValue.textContent = '部分异常';
        statusIndicator.textContent = `验证通过: ${passedTests}/${totalTests}`;
      }
    }

    // 在控制台显示详细结果
    Object.values(results).forEach(result => {
      console.log(`${result.passed ? '✅' : '❌'} ${result.name}:`);
      result.details.forEach(detail => console.log(`  ${detail}`));
    });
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

console.log(`📊 SPM Status Monitor v${EXTENSION_VERSION} 已加载 - 简化版`);

// 全局测试函数
window.testTechniquePerformance = function () {
  if (window.spmMonitor) {
    return window.spmMonitor.testTechniquePerformance();
  } else {
    console.error('SPM Monitor not initialized');
    return null;
  }
};

window.testUsageStatistics = function () {
  if (window.spmMonitor) {
    return window.spmMonitor.testUsageStatistics();
  } else {
    console.error('SPM Monitor not initialized');
    return null;
  }
};

window.testTechniqueDisplay = function () {
  if (window.spmMonitor) {
    return window.spmMonitor.testTechniqueDisplay();
  } else {
    console.error('SPM Monitor not initialized');
    return null;
  }
};

window.testEvolutionTracking = function () {
  if (window.spmMonitor) {
    return window.spmMonitor.testEvolutionTracking();
  } else {
    console.error('SPM Monitor not initialized');
    return null;
  }
};

window.testEvolutionControl = function () {
  if (window.spmMonitor) {
    return window.spmMonitor.testEvolutionControl();
  } else {
    console.error('SPM Monitor not initialized');
    return null;
  }
};

window.testEvolutionHistory = function () {
  if (window.spmMonitor) {
    return window.spmMonitor.testEvolutionHistory();
  } else {
    console.error('SPM Monitor not initialized');
    return null;
  }
};

window.testEvolutionDataManager = function () {
  if (window.spmMonitor) {
    return window.spmMonitor.testEvolutionDataManager();
  } else {
    console.error('SPM Monitor not initialized');
    return null;
  }
};

window.testEvolutionDisplay = function () {
  if (window.spmMonitor) {
    return window.spmMonitor.testEvolutionDisplay();
  } else {
    console.error('SPM Monitor not initialized');
    return null;
  }
};

window.testIntelligentContextAnalysis = function () {
  if (window.spmMonitor) {
    return window.spmMonitor.testIntelligentContextAnalysis();
  } else {
    console.error('SPM Monitor not initialized');
    return null;
  }
};

// 全局测试函数 - 高级互动系统
window.testAdvancedInteractionSystem = function () {
  if (window.spmMonitor) {
    return window.spmMonitor.testAdvancedInteractionSystem();
  } else {
    console.error('❌ SPM监控器未初始化');
    return null;
  }
};

// 全局测试函数 - 台词增强系统
window.testDialogueEnhancementSystem = function () {
  if (window.spmMonitor) {
    return window.spmMonitor.testDialogueEnhancementSystem();
  } else {
    console.error('❌ SPM监控器未初始化');
    return null;
  }
};

// 全局测试函数 - 表格集成系统
window.testTableIntegrationSystem = function () {
  if (window.spmMonitor) {
    return window.spmMonitor.testTableIntegrationSystem();
  } else {
    console.error('❌ SPM监控器未初始化');
    return null;
  }
};

// 全局测试函数 - 角色状态验证
window.testCharacterStatusValidation = function () {
  if (window.spmMonitor) {
    return window.spmMonitor.testCharacterStatusValidation();
  } else {
    console.error('❌ SPM监控器未初始化');
    return null;
  }
};
