import * as React from 'react'
import { Text } from '@anthropic/ink'

export function InterruptedByUser(): React.ReactNode {
  return (
    <>
      <Text dimColor>被打断了 </Text>
      {process.env.USER_TYPE === 'ant' ? (
        <Text dimColor>· [ANT-ONLY] /issue 报告模型问题</Text>
      ) : (
        <Text dimColor>· Claude 应该怎么做？</Text>
      )}
    </>
  )
}
