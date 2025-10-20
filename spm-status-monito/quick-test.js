// SPM状态栏快速测试脚本
console.log('🚀 SPM状态栏快速测试开始...');

// 测试状态栏是否存在
function testStatusBar() {
  const statusBar = document.getElementById('spm-status-bar');
  if (statusBar) {
    console.log('✅ 状态栏存在');

    // 测试状态栏元素
    const elements = [
      'spm-system-status',
      'spm-last-update',
      'spm-total-requests',
      'spm-character-interactions',
      'spm-persona-status',
      'spm-technique-status',
      'spm-evolution-progress',
      'spm-interaction-count',
    ];

    elements.forEach(id => {
      const element = document.getElementById(id);
      if (element) {
        console.log(`✅ ${id}: ${element.textContent}`);
      } else {
        console.log(`❌ ${id}: 不存在`);
      }
    });

    // 测试点击事件
    statusBar.click();
    console.log('✅ 状态栏点击测试完成');
  } else {
    console.log('❌ 状态栏不存在');

    // 尝试创建状态栏
    if (window.spmMonitor && window.spmMonitor.createStatusBar) {
      console.log('🔧 尝试创建状态栏...');
      window.spmMonitor.createStatusBar();
      setTimeout(() => {
        const newStatusBar = document.getElementById('spm-status-bar');
        if (newStatusBar) {
          console.log('✅ 状态栏创建成功');
        } else {
          console.log('❌ 状态栏创建失败');
        }
      }, 1000);
    } else {
      console.log('❌ 无法创建状态栏，spmMonitor不存在');
    }
  }
}

// 测试数据更新
function testDataUpdate() {
  if (window.spmMonitor && window.spmMonitor.updateStatusBar) {
    console.log('🔄 测试数据更新...');
    window.spmMonitor.updateStatusBar();
    console.log('✅ 数据更新测试完成');
  } else {
    console.log('❌ 无法测试数据更新');
  }
}

// 运行测试
setTimeout(() => {
  testStatusBar();
  setTimeout(() => {
    testDataUpdate();
  }, 1000);
}, 2000);

console.log('📋 测试命令:');
console.log('- testStatusBar() : 测试状态栏');
console.log('- testDataUpdate() : 测试数据更新');
