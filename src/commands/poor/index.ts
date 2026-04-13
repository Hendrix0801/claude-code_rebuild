import type { Command } from '../../commands.js'

const poor = {
  type: 'local',
  name: 'poor',
  description: '切换省流模式 — 禁用 extract_memories 和 prompt_suggestion 以节省令牌',
  supportsNonInteractive: false,
  load: () => import('./poor.js'),
} satisfies Command

export default poor
