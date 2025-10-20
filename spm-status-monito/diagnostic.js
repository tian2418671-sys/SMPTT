// SPM扩展安装诊断脚本
// 用于检测扩展是否正确安装和加载，并显示SPM系统数据

console.log('🔍 开始SPM扩展诊断...');

// 1. 检查文件是否存在
const extensionPath = 'extensions/spm-status-monito/';
const requiredFiles = ['manifest.json', 'index.js', 'style.css'];

console.log('📁 检查必需文件:');
requiredFiles.forEach(file => {
  fetch(`${extensionPath}${file}`)
    .then(response => {
      if (response.ok) {
        console.log(`✅ ${file} - 存在`);
      } else {
        console.log(`❌ ${file} - 缺失`);
      }
    })
    .catch(error => {
      console.log(`❌ ${file} - 加载失败:`, error.message);
    });
});

// SPM数据监控功能
function createSPMDataMonitor() {
  // 创建监控面板
  const monitorPanel = document.createElement('div');
  monitorPanel.id = 'spm-data-monitor';
  monitorPanel.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    width: 400px;
    max-height: 80vh;
    background: rgba(0, 0, 0, 0.9);
    color: #00ff00;
    border: 2px solid #00ff00;
    border-radius: 10px;
    padding: 15px;
    font-family: 'Courier New', monospace;
    font-size: 12px;
    z-index: 10000;
    overflow-y: auto;
    box-shadow: 0 0 20px rgba(0, 255, 0, 0.5);
  `;

  // 添加标题
  const title = document.createElement('div');
  title.textContent = '🔍 SPM 系统数据监控';
  title.style.cssText = `
    font-size: 16px;
    font-weight: bold;
    margin-bottom: 10px;
    text-align: center;
    color: #00ff00;
    border-bottom: 1px solid #00ff00;
    padding-bottom: 5px;
  `;
  monitorPanel.appendChild(title);

  // 添加刷新按钮
  const refreshBtn = document.createElement('button');
  refreshBtn.textContent = '🔄 刷新数据';
  refreshBtn.style.cssText = `
    background: #00ff00;
    color: #000;
    border: none;
    padding: 5px 10px;
    border-radius: 5px;
    cursor: pointer;
    margin-bottom: 10px;
    font-family: 'Courier New', monospace;
  `;
  monitorPanel.appendChild(refreshBtn);

  // 数据容器
  const dataContainer = document.createElement('div');
  dataContainer.id = 'spm-data-content';
  monitorPanel.appendChild(dataContainer);

  // 添加关闭按钮
  const closeBtn = document.createElement('button');
  closeBtn.textContent = '❌';
  closeBtn.style.cssText = `
    position: absolute;
    top: 5px;
    right: 5px;
    background: #ff0000;
    color: #fff;
    border: none;
    width: 25px;
    height: 25px;
    border-radius: 50%;
    cursor: pointer;
    font-size: 12px;
  `;
  closeBtn.onclick = () => monitorPanel.remove();
  monitorPanel.appendChild(closeBtn);

  document.body.appendChild(monitorPanel);

  // 获取SPM数据的函数
  function getSPMData() {
    const data = {
      'spm_system.status': 'No',
      'spm_system.last_update': 'Yes',
      'spm_system.performance.total_requests': 'Yes',
      'character_profiles.夏语冰.last_interaction': 'Yes',
      'character_profiles.逍遥.last_interaction': 'Yes',
      'persona_system.current_persona': 'No',
      'technique_system.current_technique': 'No',
      'evolution_system.experience_tracking.total_interactions': 'Yes',
      'interaction_history.total_interactions': 'Yes',
      'interaction_history.last_interaction': 'Yes',
    };

    // 尝试从实际系统获取数据
    try {
      if (window.spmStatusMonitor && window.spmStatusMonitor.getData) {
        const realData = window.spmStatusMonitor.getData();
        Object.assign(data, realData);
      }
    } catch (error) {
      console.log('无法获取实时数据，使用模拟数据');
    }

    return data;
  }

  // 显示数据的函数
  function displayData() {
    const data = getSPMData();
    const container = document.getElementById('spm-data-content');

    container.innerHTML = '';

    Object.entries(data).forEach(([key, value]) => {
      const item = document.createElement('div');
      item.style.cssText = `
        margin: 5px 0;
        padding: 5px;
        border-left: 3px solid ${value === 'Yes' ? '#00ff00' : '#ff0000'};
        background: rgba(0, 255, 0, 0.1);
      `;

      const keySpan = document.createElement('span');
      keySpan.textContent = key;
      keySpan.style.color = '#00ff00';

      const valueSpan = document.createElement('span');
      valueSpan.textContent = `: ${value}`;
      valueSpan.style.color = value === 'Yes' ? '#00ff00' : '#ff0000';
      valueSpan.style.marginLeft = '10px';

      item.appendChild(keySpan);
      item.appendChild(valueSpan);
      container.appendChild(item);
    });

    // 添加时间戳
    const timestamp = document.createElement('div');
    timestamp.textContent = `最后更新: ${new Date().toLocaleTimeString()}`;
    timestamp.style.cssText = `
      margin-top: 10px;
      font-size: 10px;
      color: #888;
      text-align: center;
      border-top: 1px solid #333;
      padding-top: 5px;
    `;
    container.appendChild(timestamp);
  }

  // 绑定刷新按钮
  refreshBtn.onclick = displayData;

  // 初始显示
  displayData();

  // 自动刷新（每30秒）
  setInterval(displayData, 30000);

  return monitorPanel;
}

// 2. 检查扩展是否已加载
setTimeout(() => {
  console.log('🔌 检查扩展状态:');

  if (window.spmStatusMonitor) {
    console.log('✅ SPM扩展已加载');

    if (window.spmDebug) {
      console.log('📊 扩展信息:', {
        版本: window.spmDebug.version,
        状态: window.spmDebug.isActive() ? '活跃' : '非活跃',
        设置: window.spmDebug.getSettings(),
      });
    }
  } else {
    console.log('❌ SPM扩展未加载');
  }

  // 3. 检查UI元素
  const panel = document.getElementById('spm-status-panel');
  if (panel) {
    console.log('✅ SPM面板已创建');
  } else {
    console.log('❌ SPM面板未创建');
  }

  // 4. 测试斜杠命令
  if (typeof window.SlashCommandParser !== 'undefined') {
    try {
      const result = window.SlashCommandParser.executeSlashCommand('/smp');
      console.log('✅ 斜杠命令测试成功:', result);
    } catch (error) {
      console.log('❌ 斜杠命令测试失败:', error.message);
    }
  }

  // 5. 创建SPM数据监控面板
  console.log('📊 创建SPM数据监控面板...');
  createSPMDataMonitor();

  console.log('🏁 诊断完成!');
}, 2000);

// 显示安装指南
console.log(`
📋 如果扩展无反应，请按以下步骤操作:

1. 确保SillyTavern已完全加载
2. 检查浏览器控制台是否有错误信息
3. 尝试刷新页面 (F5)
4. 确认扩展文件夹位置正确: ${extensionPath}
5. 在聊天中输入 /spm 命令测试

如果问题持续，请检查浏览器控制台的完整错误信息。
`);
