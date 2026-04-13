import { getInitialSettings } from '../utils/settings/settings.js'

export function getSpinnerVerbs(): string[] {
  const settings = getInitialSettings()
  const config = settings.spinnerVerbs
  if (!config) {
    return SPINNER_VERBS
  }
  if (config.mode === 'replace') {
    return config.verbs.length > 0 ? config.verbs : SPINNER_VERBS
  }
  return [...SPINNER_VERBS, ...config.verbs]
}

// Spinner verbs for loading messages
export const SPINNER_VERBS = [
  '计算中',
  '思考中',
  '处理中',
  '工作中',
  '分析中',
  '推理中',
  '理解中',
  '生成中',
  '创作中',
  '优化中',
  '搜索中',
  '加载中',
  '等待中',
  '准备中',
  '执行中',
  '运算中',
  '编译中',
  '构建中',
  '测试中',
  '验证中',
  '调试中',
  '整理中',
  '分类中',
  '总结中',
  '翻译中',
  '提取中',
  '比较中',
  '评估中',
  '规划中',
  '设计中',
  '深思中',
  '考虑中',
  '沉思中',
  '思索中',
  '反思中',
  '斟酌中',
  '调制中',
  '酝酿中',
  '协调中',
  '整合中',
  '优化中',
  '迭代中',
  '演化中',
]
