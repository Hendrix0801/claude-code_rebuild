/**
 * Foreground for select option labels/descriptions. Disabled options omit
 * color (dim only). Otherwise `success` / `suggestion` when selected/focused.
 * Idle options use `text` so nested `<Text bold>` inherits theme foreground
 * instead of the terminal default (often black on dark profiles).
 */
export function selectOptionForegroundColor(
  disabled: boolean,
  selected: boolean,
  focused: boolean,
): 'success' | 'suggestion' | 'text' | undefined {
  if (disabled) return undefined
  if (selected) return 'success'
  if (focused) return 'suggestion'
  return 'text'
}
