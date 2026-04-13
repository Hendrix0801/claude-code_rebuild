import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import {
  clampOpenAIMaxTokens,
  DEEPSEEK_CHAT_MAX_COMPLETION_TOKENS,
  getOpenAICompatMaxOutputTokensCeiling,
} from '../maxTokens.js'

const KEYS = ['OPENAI_MAX_OUTPUT_TOKENS', 'OPENAI_BASE_URL'] as const

describe('getOpenAICompatMaxOutputTokensCeiling', () => {
  const snapshot: Record<string, string | undefined> = {}

  beforeEach(() => {
    for (const k of KEYS) {
      snapshot[k] = process.env[k]
      delete process.env[k]
    }
  })

  afterEach(() => {
    for (const k of KEYS) {
      const v = snapshot[k]
      if (v === undefined) delete process.env[k]
      else process.env[k] = v
    }
  })

  test('DeepSeek model id implies 8192 cap', () => {
    expect(
      getOpenAICompatMaxOutputTokensCeiling('deepseek-chat'),
    ).toBe(DEEPSEEK_CHAT_MAX_COMPLETION_TOKENS)
  })

  test('DeepSeek base URL implies 8192 cap', () => {
    process.env.OPENAI_BASE_URL = 'https://api.deepseek.com'
    expect(getOpenAICompatMaxOutputTokensCeiling('gpt-4o')).toBe(
      DEEPSEEK_CHAT_MAX_COMPLETION_TOKENS,
    )
  })

  test('DeepSeek: OPENAI_MAX_OUTPUT_TOKENS above API max is clamped to 8192', () => {
    process.env.OPENAI_MAX_OUTPUT_TOKENS = '65536'
    expect(
      getOpenAICompatMaxOutputTokensCeiling('deepseek-reasoner'),
    ).toBe(DEEPSEEK_CHAT_MAX_COMPLETION_TOKENS)
  })

  test('DeepSeek: OPENAI_MAX_OUTPUT_TOKENS below 8192 is preserved', () => {
    process.env.OPENAI_MAX_OUTPUT_TOKENS = '4096'
    expect(getOpenAICompatMaxOutputTokensCeiling('deepseek-chat')).toBe(4096)
  })

  test('non-DeepSeek: only OPENAI_MAX_OUTPUT_TOKENS applies', () => {
    process.env.OPENAI_MAX_OUTPUT_TOKENS = '16384'
    expect(getOpenAICompatMaxOutputTokensCeiling('gpt-4o')).toBe(16384)
  })

  test('non-DeepSeek: no env → no ceiling', () => {
    expect(getOpenAICompatMaxOutputTokensCeiling('gpt-4o')).toBeUndefined()
  })
})

describe('clampOpenAIMaxTokens', () => {
  const snapshot: Record<string, string | undefined> = {}

  beforeEach(() => {
    for (const k of KEYS) {
      snapshot[k] = process.env[k]
      delete process.env[k]
    }
  })

  afterEach(() => {
    for (const k of KEYS) {
      const v = snapshot[k]
      if (v === undefined) delete process.env[k]
      else process.env[k] = v
    }
  })

  test('clamps 64000 to 8192 for DeepSeek', () => {
    expect(clampOpenAIMaxTokens('deepseek-chat', 64_000)).toBe(
      DEEPSEEK_CHAT_MAX_COMPLETION_TOKENS,
    )
  })

  test('passes through large value when no ceiling', () => {
    expect(clampOpenAIMaxTokens('gpt-4o', 64_000)).toBe(64_000)
  })
})
