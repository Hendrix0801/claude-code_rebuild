/**
 * npm/bun "prepare": set git hooks path when Git is available and this is a git
 * repo. Friends unpacking a zip (no .git) or machines without Git must not fail install.
 */
const { execSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

function gitAvailable() {
  try {
    execSync('git --version', { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

function main() {
  const root = process.cwd()
  if (!fs.existsSync(path.join(root, '.git'))) {
    process.exit(0)
  }
  if (!gitAvailable()) {
    process.exit(0)
  }
  try {
    execSync('git config core.hooksPath .githooks', {
      cwd: root,
      stdio: 'inherit',
    })
  } catch {
    // non-fatal (e.g. read-only, sandbox)
  }
  process.exit(0)
}

main()
