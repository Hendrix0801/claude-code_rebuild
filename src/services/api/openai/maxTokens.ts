/**
 * OpenAI Chat Completions `max_tokens` limits differ by host. This module clamps
 * outgoing values so compatible gateways (e.g. DeepSeek) do not reject requests.
 */

/** DeepSeek API documents a valid `max_tokens` range of [1, 8192]. */
export const DEEPSEEK_CHAT_MAX_COMPLETION_TOKENS = 8192

function parsePositiveIntEnv(value: string | undefined): number | undefined {
  if (value === undefined || value === '') return undefined
  const n = Number.parseInt(value, 10)
  if (!Number.isFinite(n) || n < 1) return undefined
  return n
}

/**
 * Returns an upper bound for `max_tokens` on the OpenAI-compatible path, or
 * `undefined` when no extra cap applies beyond caller-provided limits.
 *
 * - Non-DeepSeek: optional `OPENAI_MAX_OUTPUT_TOKENS` only.
 * - DeepSeek (model id or base URL contains "deepseek"): always capped at 8192;
 *   if `OPENAI_MAX_OUTPUT_TOKENS` is set, uses `min(env, 8192)` so a too-large
 *   env value cannot bypass the API limit.
 */
export function getOpenAICompatMaxOutputTokensCeiling(
  resolvedOpenAiModel: string,
  openAiBaseUrl?: string,
): number | undefined {
  const modelLower = resolvedOpenAiModel.toLowerCase()
  const baseLower = (
    openAiBaseUrl ??
    process.env.OPENAI_BASE_URL ??
    ''
  ).toLowerCase()
  const isDeepSeek =
    modelLower.includes('deepseek') || baseLower.includes('deepseek')

  const envCap = parsePositiveIntEnv(process.env.OPENAI_MAX_OUTPUT_TOKENS)

  if (isDeepSeek) {
    const hard = DEEPSEEK_CHAT_MAX_COMPLETION_TOKENS
    if (envCap !== undefined) {
      return Math.min(envCap, hard)
    }
    return hard
  }

  return envCap
}

/** Clamp `requested` to [1, ceiling] when a ceiling is defined. */
export function clampOpenAIMaxTokens(
  resolvedOpenAiModel: string,
  requested: number,
  openAiBaseUrl?: string,
): number {
  const ceiling = getOpenAICompatMaxOutputTokensCeiling(
    resolvedOpenAiModel,
    openAiBaseUrl,
  )
  if (ceiling === undefined) {
    return Math.max(1, requested)
  }
  return Math.min(Math.max(1, requested), ceiling)
}
