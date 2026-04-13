/**
 * Copy command - minimal metadata only.
 * Implementation is lazy-loaded from copy.tsx to reduce startup time.
 */
import type { Command } from '../../commands.js'

const copy = {
  type: 'local-jsx',
  name: 'copy',
  description:
    "将Claude的最新回复复制到剪贴板（或使用/copy N复制第N个最新回复）",
  load: () => import('./copy.js'),
} satisfies Command

export default copy
