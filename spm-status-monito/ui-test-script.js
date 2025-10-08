// SPM Status Monitor V8.4 - 快速测试脚本
// 用于验证UI重新设计是否正确集成

function testUIRedesign() {
  console.log('🔍 开始测试 SPM UI 重新设计集成...');

  const tests = [
    {
      name: '检查UI重新设计集成器加载',
      test: () => typeof UIRedesignIntegrator !== 'undefined',
      expected: true,
    },
    {
      name: '检查集成脚本加载',
      test: () => typeof window.integrateRedesignedUI === 'function',
      expected: true,
    },
    {
      name: '检查重新设计应用状态',
      test: () => window.spmUIRedesignApplied === true,
      expected: true,
    },
    {
      name: '检查集成器实例',
      test: () => window.spmUIRedesignIntegrator instanceof UIRedesignIntegrator,
      expected: true,
    },
    {
      name: '检查重新设计样式注入',
      test: () => document.getElementById('spm-redesigned-styles') !== null,
      expected: true,
    },
  ];

  let passed = 0;
  let failed = 0;

  console.log('\n📋 测试结果：');
  console.log('='.repeat(60));

  tests.forEach((test, index) => {
    try {
      const result = test.test();
      const success = result === test.expected;

      if (success) {
        console.log(`✅ ${index + 1}. ${test.name}`);
        passed++;
      } else {
        console.log(`❌ ${index + 1}. ${test.name} (期望: ${test.expected}, 实际: ${result})`);
        failed++;
      }
    } catch (error) {
      console.log(`🔥 ${index + 1}. ${test.name} - 执行错误: ${error.message}`);
      failed++;
    }
  });

  console.log('='.repeat(60));
  console.log(`📊 测试总结: ${passed} 通过, ${failed} 失败`);

  if (failed === 0) {
    console.log('🎉 所有测试通过！UI重新设计集成成功。');
  } else {
    console.log('⚠️ 部分测试失败，可能需要检查集成配置。');
  }

  // 额外的诊断信息
  console.log('\n🔧 诊断信息：');
  console.log('- UIRedesignIntegrator:', typeof UIRedesignIntegrator);
  console.log('- window.spmUIRedesignApplied:', window.spmUIRedesignApplied);
  console.log('- window.spmUIRedesignIntegrator:', !!window.spmUIRedesignIntegrator);
  console.log('- 重新设计样式元素:', !!document.getElementById('spm-redesigned-styles'));
  console.log('- SPM面板存在:', !!document.getElementById('spm-status-panel'));

  return { passed, failed, total: tests.length };
}

// 手动测试UI重新设计功能
function manualUITest() {
  console.log('🎭 手动UI测试...');

  // 检查是否可以创建重新设计的面板
  if (window.spmUIRedesignIntegrator) {
    console.log('📱 尝试显示重新设计的面板...');
    try {
      window.spmUIRedesignIntegrator.showRedesignedPanel();
      console.log('✅ 面板显示成功');
    } catch (error) {
      console.error('❌ 面板显示失败:', error);
    }
  } else {
    console.log('⚠️ 未找到UI重新设计集成器实例');
  }
}

// 性能测试
function performanceTest() {
  console.log('⚡ 性能测试...');

  const startTime = performance.now();

  // 测试UI集成启动时间
  if (typeof window.integrateRedesignedUI === 'function') {
    window.integrateRedesignedUI();
  }

  const endTime = performance.now();
  const duration = endTime - startTime;

  console.log(`⏱️ UI集成耗时: ${duration.toFixed(2)}ms`);

  if (duration < 100) {
    console.log('🚀 性能优秀');
  } else if (duration < 500) {
    console.log('✅ 性能良好');
  } else {
    console.log('⚠️ 性能需要优化');
  }
}

// 导出测试函数
window.testSPMUIRedesign = {
  runTests: testUIRedesign,
  manualTest: manualUITest,
  performanceTest: performanceTest,
  runAll: function () {
    console.log('🧪 运行完整测试套件...\n');
    const results = testUIRedesign();
    manualUITest();
    performanceTest();
    return results;
  },
};

// 在控制台提供快速测试命令
console.log(`
🧪 SPM UI重新设计测试工具已加载

使用方法：
- testSPMUIRedesign.runTests()     // 运行自动测试
- testSPMUIRedesign.manualTest()   // 手动UI测试
- testSPMUIRedesign.performanceTest() // 性能测试
- testSPMUIRedesign.runAll()       // 运行所有测试

快速测试：
window.testSPMUIRedesign.runAll()
`);

// 自动运行基础测试
setTimeout(() => {
  if (window.location.search.includes('spm-test')) {
    testUIRedesign();
  }
}, 1000);
