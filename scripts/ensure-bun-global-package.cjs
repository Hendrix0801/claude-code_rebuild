/**
 * Bun on Windows (and some fresh installs) may leave ~/.bun/install/global/package.json
 * empty or without "name", which breaks `bun link --global`. Ensure a minimal valid file.
 */
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')

const dir = path.join(os.homedir(), '.bun', 'install', 'global')
const pkgPath = path.join(dir, 'package.json')

fs.mkdirSync(dir, { recursive: true })

let data = {}
if (fs.existsSync(pkgPath)) {
  try {
    const raw = fs.readFileSync(pkgPath, 'utf8').trim()
    if (raw) data = JSON.parse(raw)
  } catch {
    data = {}
  }
}

if (!data.name || typeof data.name !== 'string') {
  data = {
    name: 'bun-global-root',
    version: typeof data.version === 'string' ? data.version : '0.0.0',
    private: true,
  }
  fs.writeFileSync(pkgPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
}
