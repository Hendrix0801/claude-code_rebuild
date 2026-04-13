/**
 * Install claude / ccb / claude-code-best shims without `bun link --global`
 * (avoids Bun global link bugs on Windows + monorepos).
 *
 * Windows: writes ~/.claude-code-best/bin/*.cmd
 * Unix:    writes ~/.claude-code-best/bin/* shell scripts (755)
 *
 * Env: CCB_REPO_ROOT = absolute path to repo root (directory containing dist/cli.js)
 */
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')

const repoRoot = process.env.CCB_REPO_ROOT
if (!repoRoot || typeof repoRoot !== 'string') {
  console.error('install-cli-shims: set CCB_REPO_ROOT to the repository root')
  process.exit(1)
}

const cliJs = path.join(repoRoot, 'dist', 'cli.js')
if (!fs.existsSync(cliJs)) {
  console.error('install-cli-shims: missing', cliJs)
  process.exit(1)
}

const shimDir = path.join(os.homedir(), '.claude-code-best', 'bin')
fs.mkdirSync(shimDir, { recursive: true })

const names = ['claude', 'ccb', 'claude-code-best']
const win = process.platform === 'win32'

if (win) {
  // JSON.stringify(cliJs) -> safe double-quoted path for cmd.exe
  const body = `@echo off\r\nbun ${JSON.stringify(cliJs)} %*\r\n`
  for (const name of names) {
    fs.writeFileSync(path.join(shimDir, `${name}.cmd`), body, 'utf8')
  }
  console.log('Wrote:', shimDir, '(*.cmd)')
} else {
  for (const name of names) {
    const p = path.join(shimDir, name)
    const body = `#!/usr/bin/env bash\nexec bun ${JSON.stringify(cliJs)} "$@"\n`
    fs.writeFileSync(p, body, 'utf8')
    try {
      fs.chmodSync(p, 0o755)
    } catch {
      /* ignore */
    }
  }
  console.log('Wrote:', shimDir, '(claude, ccb, claude-code-best)')
}
