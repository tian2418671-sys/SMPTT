// SPM Status Monitor - 重新设计的UI布局和样式方案
// 基于现代Material Design 3和Apple Design Guidelines的混合设计理念

const REDESIGNED_UI = {
  // 设计理念：现代化、简洁、功能性
  designPrinciples: {
    // 1. 卡片化布局 - 将功能模块化为独立的卡片
    // 2. 响应式设计 - 适配不同屏幕尺寸
    // 3. 渐进式信息披露 - 重要信息优先显示
    // 4. 视觉层次 - 使用颜色、大小、空白来建立信息层次
    // 5. 一致性 - 统一的交互模式和视觉语言
  },

  // 新的布局结构
  layout: {
    // 主面板采用侧边栏+主内容区的布局
    structure: 'sidebar-main',
    components: {
      // 左侧导航栏
      sidebar: {
        width: '280px',
        sections: ['overview', 'monitor', 'data', 'tools', 'settings'],
      },
      // 主内容区
      mainContent: {
        layout: 'grid', // 使用CSS Grid布局
        columns: 'auto-fit',
        minColumnWidth: '320px',
      },
      // 顶部状态栏
      statusBar: {
        height: '56px',
        items: ['systemStatus', 'dataSource', 'lastUpdate', 'actions'],
      },
    },
  },

  // 重新组织的功能模块
  modules: {
    // 1. 系统概览模块
    overview: {
      position: 'main-grid-1',
      components: [
        'systemHealthCard', // 系统健康度
        'quickStatsCard', // 快速统计
        'recentActivityCard', // 最近活动
        'alertsCard', // 警告和通知
      ],
    },

    // 2. 实时监控模块
    monitor: {
      position: 'main-grid-2',
      components: [
        'liveDataStream', // 实时数据流
        'performanceMetrics', // 性能指标
        'connectionStatus', // 连接状态
        'dataSourcesCard', // 数据源状态
      ],
    },

    // 3. 数据分析模块
    dataAnalysis: {
      position: 'main-grid-3',
      components: [
        'characterInsights', // 角色洞察
        'personaAnalytics', // 人格分析
        'resonanceChart', // 共鸣趋势图
        'experienceProgress', // 经验进度
      ],
    },

    // 4. 数据管理模块
    dataManagement: {
      position: 'main-grid-4',
      components: [
        'dataTable', // 智能数据表格
        'searchAndFilter', // 搜索和筛选
        'bulkActions', // 批量操作
        'exportOptions', // 导出选项
      ],
    },

    // 5. 工具和诊断模块
    tools: {
      position: 'sidebar-tools',
      components: [
        'quickActions', // 快速操作
        'diagnosticTools', // 诊断工具
        'systemInfo', // 系统信息
        'troubleshooting', // 故障排除
      ],
    },
  },

  // 新的视觉设计系统
  designSystem: {
    // 色彩系统 - 支持深色和浅色主题
    colors: {
      light: {
        primary: '#2563eb', // 蓝色主色
        secondary: '#7c3aed', // 紫色辅助色
        success: '#059669', // 绿色成功
        warning: '#d97706', // 橙色警告
        error: '#dc2626', // 红色错误
        surface: '#ffffff', // 表面色
        background: '#f8fafc', // 背景色
        onSurface: '#1f2937', // 表面上的文字
        onBackground: '#374151', // 背景上的文字
      },
      dark: {
        primary: '#3b82f6',
        secondary: '#8b5cf6',
        success: '#10b981',
        warning: '#f59e0b',
        error: '#ef4444',
        surface: '#1f2937',
        background: '#111827',
        onSurface: '#f9fafb',
        onBackground: '#e5e7eb',
      },
    },

    // 间距系统
    spacing: {
      xs: '4px',
      sm: '8px',
      md: '16px',
      lg: '24px',
      xl: '32px',
      xxl: '48px',
    },

    // 圆角系统
    borderRadius: {
      sm: '6px',
      md: '12px',
      lg: '16px',
      xl: '24px',
      full: '50%',
    },

    // 阴影系统
    shadows: {
      sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
      md: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
      lg: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
      xl: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
    },

    // 字体系统
    typography: {
      display: {
        fontSize: '32px',
        fontWeight: '700',
        lineHeight: '1.2',
      },
      headline: {
        fontSize: '24px',
        fontWeight: '600',
        lineHeight: '1.3',
      },
      title: {
        fontSize: '18px',
        fontWeight: '600',
        lineHeight: '1.4',
      },
      body: {
        fontSize: '14px',
        fontWeight: '400',
        lineHeight: '1.5',
      },
      caption: {
        fontSize: '12px',
        fontWeight: '400',
        lineHeight: '1.4',
      },
    },
  },

  // 交互设计
  interactions: {
    // 动画时长
    animations: {
      fast: '150ms',
      normal: '250ms',
      slow: '400ms',
    },

    // 过渡效果
    transitions: {
      easeOut: 'cubic-bezier(0.0, 0.0, 0.2, 1)',
      easeIn: 'cubic-bezier(0.4, 0.0, 1, 1)',
      easeInOut: 'cubic-bezier(0.4, 0.0, 0.2, 1)',
    },

    // 状态反馈
    feedback: {
      hover: 'scale(1.02)',
      active: 'scale(0.98)',
      focus: 'outline: 2px solid primary-color',
    },
  },

  // 响应式断点
  breakpoints: {
    mobile: '640px',
    tablet: '768px',
    desktop: '1024px',
    wide: '1280px',
  },
};

export { REDESIGNED_UI };
