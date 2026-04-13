import { describe, expect, test } from 'bun:test'
import { selectOptionForegroundColor } from '../selectOptionForegroundColor.js'

describe('selectOptionForegroundColor', () => {
  test('disabled omits color', () => {
    expect(selectOptionForegroundColor(true, true, true)).toBeUndefined()
  })

  test('idle uses text so bold children inherit theme fg', () => {
    expect(selectOptionForegroundColor(false, false, false)).toBe('text')
  })

  test('selected and focused precedence', () => {
    expect(selectOptionForegroundColor(false, true, false)).toBe('success')
    expect(selectOptionForegroundColor(false, false, true)).toBe('suggestion')
    expect(selectOptionForegroundColor(false, true, true)).toBe('success')
  })
})
