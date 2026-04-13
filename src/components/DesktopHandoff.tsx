import React, { useEffect, useState } from 'react'
import type { CommandResultDisplay } from '../commands.js'
// eslint-disable-next-line custom-rules/prefer-use-keybindings -- raw input for "any key" dismiss and y/n prompt
import { Box, Text, useInput, LoadingState } from '@anthropic/ink'
import { getDesktopInstallStatus, openCurrentSessionInDesktop } from '../utils/desktopDeepLink.js'
import { openBrowser } from '../utils/browser.js'

import { errorMessage } from '../utils/errors.js'
import { gracefulShutdown } from '../utils/gracefulShutdown.js'
import { flushSessionStorage } from '../utils/sessionStorage.js'

const DESKTOP_DOCS_URL = 'https://clau.de/desktop'

export function getDownloadUrl(): string {
  switch (process.platform) {
    case 'win32':
      return 'https://claude.ai/api/desktop/win32/x64/exe/latest/redirect'
    default:
      return 'https://claude.ai/api/desktop/darwin/universal/dmg/latest/redirect'
  }
}

type DesktopHandoffState =
  | 'checking'
  | 'prompt-download'
  | 'flushing'
  | 'opening'
  | 'success'
  | 'error'

type Props = {
  onDone: (
    result?: string,
    options?: { display?: CommandResultDisplay },
  ) => void
}

export function DesktopHandoff({ onDone }: Props): React.ReactNode {
  const [state, setState] = useState<DesktopHandoffState>('checking')
  const [error, setError] = useState<string | null>(null)
  const [downloadMessage, setDownloadMessage] = useState<string>('')

  // Handle keyboard input for error and prompt-download states
  useInput(input => {
    if (state === 'error') {
      onDone(error ?? 'Unknown error', { display: 'system' })
      return
    }
    if (state === 'prompt-download') {
      if (input === 'y' || input === 'Y') {
        openBrowser(getDownloadUrl()).catch(() => {})
        onDone(
          `开始下载。安装应用后重新运行 /desktop。\n了解更多：${DESKTOP_DOCS_URL}`,
          { display: 'system' },
        )
      } else if (input === 'n' || input === 'N') {
        onDone(
          `/desktop 需要桌面应用。了解更多：${DESKTOP_DOCS_URL}`,
          { display: 'system' },
        )
      }
    }
  })

  useEffect(() => {
    async function performHandoff(): Promise<void> {
      // Check Desktop install status
      setState('checking')
      const installStatus = await getDesktopInstallStatus()

      if (installStatus.status === 'not-installed') {
        setDownloadMessage('Claude Desktop未安装。')
        setState('prompt-download')
        return
      }

      if (installStatus.status === 'version-too-old') {
        setDownloadMessage(
          `Claude Desktop需要更新（当前版本v${installStatus.version}，需要v1.1.2396+）。`,
        )
        setState('prompt-download')
        return
      }

      // Flush session storage to ensure transcript is fully written
      setState('flushing')
      await flushSessionStorage()

      // Open the deep link (uses claude-dev:// in dev mode)
      setState('opening')
      const result = await openCurrentSessionInDesktop()

      if (!result.success) {
        setError(result.error ?? '打开Claude Desktop失败')
        setState('error')
        return
      }

      // Success - exit the CLI
      setState('success')

      // Give the user a moment to see the success message
      setTimeout(
        async (onDone: Props['onDone']) => {
          onDone('会话已转移到Claude Desktop', { display: 'system' })
          await gracefulShutdown(0, 'other')
        },
        500,
        onDone,
      )
    }

    performHandoff().catch(err => {
      setError(errorMessage(err))
      setState('error')
    })
  }, [onDone])

  if (state === 'error') {
    return (
      <Box flexDirection="column" paddingX={2}>
        <Text color="error">Error: {error}</Text>
        <Text dimColor>按任意键继续…</Text>
      </Box>
    )
  }

  if (state === 'prompt-download') {
    return (
      <Box flexDirection="column" paddingX={2}>
        <Text>{downloadMessage}</Text>
        <Text>现在下载？(y/n)</Text>
      </Box>
    )
  }

  const messages: Record<
    Exclude<DesktopHandoffState, 'error' | 'prompt-download'>,
    string
  > = {
    checking: '检查Claude Desktop…',
    flushing: '保存会话…',
    opening: '打开Claude Desktop…',
    success: '在Claude Desktop中打开…',
  }

  return <LoadingState message={messages[state]} />
}
