// SPM前端状态栏测试脚本
// 用于测试状态栏功能是否正常工作

console.log('🧪 开始SPM前端状态栏测试...');

// 测试函数
function testStatusBar() {
  console.log('📊 测试SPM状态栏功能...');

  // 1. 检查扩展是否加载
  if (window.spmMonitor) {
    console.log('✅ SPM扩展已加载');

    // 2. 检查UI元素
    const panel = document.getElementById('spm-fusion-panel');
    if (panel) {
      console.log('✅ SPM融合面板已创建');

      // 3. 检查状态栏元素
      const statusBar = document.querySelector('.spm-status-bar');
      if (statusBar) {
        console.log('✅ 状态栏元素存在');

        // 4. 测试状态栏数据更新
        testStatusBarData();

        // 5. 测试状态栏交互
        testStatusBarInteraction();
      } else {
        console.log('❌ 状态栏元素不存在');
        createTestStatusBar();
      }
    } else {
      console.log('❌ SPM融合面板不存在');
      createTestPanel();
    }
  } else {
    console.log('❌ SPM扩展未加载');
    createEmergencyStatusBar();
  }
}

// 测试状态栏数据更新
function testStatusBarData() {
  console.log('🔄 测试状态栏数据更新...');

  const statusElements = {
    'spm-system-status': '活跃',
    'spm-last-update': new Date().toLocaleTimeString(),
    'spm-total-requests': '42',
    'spm-character-interactions': '夏语冰: 15, 逍遥: 8',
    'spm-persona-status': '纯真系',
    'spm-technique-status': '无',
    'spm-evolution-progress': '25%',
    'spm-interaction-count': '23',
  };

  Object.entries(statusElements).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) {
      element.textContent = value;
      console.log(`✅ 更新 ${id}: ${value}`);
    } else {
      console.log(`❌ 元素 ${id} 不存在`);
    }
  });
}

// 测试状态栏交互
function testStatusBarInteraction() {
  console.log('🖱️ 测试状态栏交互...');

  // 测试点击事件
  const statusBar = document.querySelector('.spm-status-bar');
  if (statusBar) {
    statusBar.addEventListener('click', () => {
      console.log('✅ 状态栏点击事件正常');
      showStatusBarInfo();
    });

    // 测试悬停效果
    statusBar.addEventListener('mouseenter', () => {
      statusBar.style.backgroundColor = 'rgba(0, 255, 0, 0.1)';
      console.log('✅ 状态栏悬停效果正常');
    });

    statusBar.addEventListener('mouseleave', () => {
      statusBar.style.backgroundColor = '';
      console.log('✅ 状态栏悬停恢复正常');
    });
  }
}

// 显示状态栏信息
function showStatusBarInfo() {
  const info = `
📊 SPM状态栏信息:
- 系统状态: ${document.getElementById('spm-system-status')?.textContent || '未知'}
- 最后更新: ${document.getElementById('spm-last-update')?.textContent || '未知'}
- 总请求数: ${document.getElementById('spm-total-requests')?.textContent || '未知'}
- 角色交互: ${document.getElementById('spm-character-interactions')?.textContent || '未知'}
- 人格状态: ${document.getElementById('spm-persona-status')?.textContent || '未知'}
- 技巧状态: ${document.getElementById('spm-technique-status')?.textContent || '未知'}
- 演化进度: ${document.getElementById('spm-evolution-progress')?.textContent || '未知'}
- 交互次数: ${document.getElementById('spm-interaction-count')?.textContent || '未知'}
  `;

  console.log(info);

  // 显示通知
  if (window.spmMonitor && window.spmMonitor.showNotification) {
    window.spmMonitor.showNotification('状态栏信息已输出到控制台', 'info');
  }
}

// 创建测试状态栏
function createTestStatusBar() {
  console.log('🔧 创建测试状态栏...');

  const statusBar = document.createElement('div');
  statusBar.className = 'spm-status-bar test';
  statusBar.style.cssText = `
    position: fixed;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.8);
    color: #00ff00;
    padding: 10px 20px;
    border-radius: 20px;
    border: 2px solid #00ff00;
    font-family: 'Courier New', monospace;
    font-size: 12px;
    z-index: 10000;
    cursor: pointer;
    transition: all 0.3s ease;
    box-shadow: 0 0 20px rgba(0, 255, 0, 0.3);
  `;

  statusBar.innerHTML = `
    <span>📊 SPM系统: <span id="spm-system-status">测试中</span></span>
    <span style="margin-left: 15px;">🕒 更新: <span id="spm-last-update">${new Date().toLocaleTimeString()}</span></span>
    <span style="margin-left: 15px;">📈 请求: <span id="spm-total-requests">0</span></span>
    <span style="margin-left: 15px;">👥 交互: <span id="spm-character-interactions">0</span></span>
  `;

  document.body.appendChild(statusBar);

  // 绑定事件
  statusBar.addEventListener('click', () => {
    console.log('✅ 测试状态栏点击正常');
    showStatusBarInfo();
  });

  console.log('✅ 测试状态栏已创建');
}

// 创建测试面板
function createTestPanel() {
  console.log('🔧 创建测试面板...');

  const panel = document.createElement('div');
  panel.id = 'spm-fusion-panel';
  panel.className = 'spm-fusion-panel test';
  panel.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 600px;
    height: 400px;
    background: rgba(0, 0, 0, 0.9);
    border: 2px solid #00ff00;
    border-radius: 10px;
    color: #00ff00;
    font-family: 'Courier New', monospace;
    z-index: 10000;
    padding: 20px;
  `;

  panel.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
      <h3>🧪 SPM测试面板</h3>
      <button onclick="this.parentElement.parentElement.remove()" style="background: #ff0000; color: white; border: none; padding: 5px 10px; border-radius: 5px; cursor: pointer;">✕</button>
    </div>
    
    <div class="spm-status-bar" style="background: rgba(0, 255, 0, 0.1); padding: 10px; border-radius: 5px; margin-bottom: 20px;">
      <span>📊 系统状态: <span id="spm-system-status">测试中</span></span>
      <span style="margin-left: 15px;">🕒 最后更新: <span id="spm-last-update">${new Date().toLocaleTimeString()}</span></span>
    </div>
    
    <div style="margin-bottom: 15px;">
      <h4>📈 测试数据</h4>
      <p>总请求数: <span id="spm-total-requests">0</span></p>
      <p>角色交互: <span id="spm-character-interactions">夏语冰: 0, 逍遥: 0</span></p>
      <p>人格状态: <span id="spm-persona-status">无</span></p>
      <p>技巧状态: <span id="spm-technique-status">无</span></p>
      <p>演化进度: <span id="spm-evolution-progress">0%</span></p>
      <p>交互次数: <span id="spm-interaction-count">0</span></p>
    </div>
    
    <div style="text-align: center;">
      <button onclick="testStatusBarData()" style="background: #00ff00; color: #000; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; margin: 5px;">🔄 更新数据</button>
      <button onclick="showStatusBarInfo()" style="background: #2196F3; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; margin: 5px;">ℹ️ 显示信息</button>
    </div>
  `;

  document.body.appendChild(panel);
  console.log('✅ 测试面板已创建');
}

// 创建紧急状态栏
function createEmergencyStatusBar() {
  console.log('🚨 创建紧急状态栏...');

  const emergencyBar = document.createElement('div');
  emergencyBar.className = 'spm-emergency-status-bar';
  emergencyBar.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    background: linear-gradient(90deg, #ff0000, #ff6600);
    color: white;
    padding: 10px;
    text-align: center;
    font-family: 'Courier New', monospace;
    font-size: 14px;
    z-index: 10000;
    box-shadow: 0 2px 10px rgba(255, 0, 0, 0.5);
  `;

  emergencyBar.innerHTML = `
    🚨 SPM扩展未加载 - 紧急状态栏模式 | 
    系统状态: 未知 | 
    最后更新: ${new Date().toLocaleTimeString()} | 
    <button onclick="testStatusBar()" style="background: rgba(255,255,255,0.2); color: white; border: 1px solid white; padding: 5px 10px; border-radius: 3px; cursor: pointer; margin-left: 10px;">重新测试</button>
  `;

  document.body.appendChild(emergencyBar);
  console.log('✅ 紧急状态栏已创建');
}

// 自动运行测试
setTimeout(() => {
  testStatusBar();
}, 1000);

// 显示测试结果
console.log(`
🧪 SPM前端状态栏测试脚本已加载

可用命令:
- testStatusBar() : 运行完整测试
- testStatusBarData() : 测试数据更新
- testStatusBarInteraction() : 测试交互功能
- showStatusBarInfo() : 显示状态栏信息
- createTestStatusBar() : 创建测试状态栏
- createTestPanel() : 创建测试面板
- createEmergencyStatusBar() : 创建紧急状态栏

测试将在1秒后自动开始...
`);
