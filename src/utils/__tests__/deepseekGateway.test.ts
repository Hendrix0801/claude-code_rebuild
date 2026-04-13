import { afterEach, describe, expect, test } from 'bun:test'
import { isDeepSeekAnthropicGateway } from '../context.js'

describe('isDeepSeekAnthropicGateway', () => {
  const saved = process.env.ANTHROPIC_BASE_URL

  afterEach(() => {
    if (saved === undefined) delete process.env.ANTHROPIC_BASE_URL
    else process.env.ANTHROPIC_BASE_URL = saved
  })

  test('true for official DeepSeek Anthropic path', () => {
    process.env.ANTHROPIC_BASE_URL = 'https://api.deepseek.com/anthropic'
    expect(isDeepSeekAnthropicGateway()).toBe(true)
  })

  test('false when unset', () => {
    delete process.env.ANTHROPIC_BASE_URL
    expect(isDeepSeekAnthropicGateway()).toBe(false)
  })

  test('false for api.anthropic.com', () => {
    process.env.ANTHROPIC_BASE_URL = 'https://api.anthropic.com'
    expect(isDeepSeekAnthropicGateway()).toBe(false)
  })
})
