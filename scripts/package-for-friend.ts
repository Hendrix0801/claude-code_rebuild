/**
 * 一键：bun install → build → 打朋友分发 zip（Mac / Windows 通用，仅需 Bun）
 * 用法（在仓库根目录）: bun run package:friend
 */

import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const ROOT = join(__dirname, '..')

const FRIEND_README = `claude-code-best（CCB）朋友包 — Windows / macOS 通用
================================================

你需要先安装 Bun（自带包管理 + 运行 JS）:
  https://bun.sh/docs/installation

解压本文件夹后:

  1) 打开终端 / PowerShell，进入解压后的 claude-code-best 目录

  2) 安装依赖并注册全局命令（任选其一）:

     Windows（推荐）:
       powershell -ExecutionPolicy Bypass -File .\\scripts\\deploy.ps1

     macOS / Linux:
       bash scripts/deploy.sh

  3) Windows：deploy.ps1 会把 %USERPROFILE%\\.claude-code-best\\bin 写入用户 PATH，
     该目录下的 claude.cmd 直接调用本解压目录里的 dist\\cli.js（不依赖 bun link）。
     移动解压文件夹后请重新运行 deploy.ps1。

     macOS/Linux：建议 export PATH=\"$HOME/.claude-code-best/bin:$HOME/.bun/bin:$PATH\"
     新开终端后运行: claude

  若与 Anthropic 官方 claude 命令冲突，请改用: ccb

无需安装 Git；prepare 在无 .git 或无 git 时不会失败。

本压缩包已包含构建产物 dist/；若对方 bun 版本差异导致异常，可在解压目录执行:
  bun run build
再执行 deploy 脚本。
`

function run(label: string, cmd: string[], cwd: string) {
  console.log(`==> ${label}`)
  const r = Bun.spawnSync(cmd, {
    cwd,
    stdout: 'inherit',
    stderr: 'inherit',
    stdin: 'inherit',
  })
  if (r.exitCode !== 0) {
    console.error(`失败: ${cmd.join(' ')} (exit ${r.exitCode})`)
    process.exit(r.exitCode ?? 1)
  }
}

function copyPackageFilter(src: string, _dest: string): boolean {
  void _dest
  const rel = relative(ROOT, src)
  if (rel === '') return true
  for (const seg of rel.split(/[/\\]/)) {
    if (seg === 'node_modules' || seg === '.git') return false
    if (seg === '.DS_Store') return false
    if (seg === 'terminals') return false
    if (seg.endsWith('.zip') && seg.includes('-friend-')) return false
  }
  return true
}

function zipFolder(
  folderParent: string,
  folderName: string,
  zipPath: string,
): void {
  if (process.platform === 'win32') {
    // Windows 10+ 自带 bsdtar，可生成 zip
    run('打包 (tar -a zip)', ['tar', '-a', '-c', '-f', zipPath, '-C', folderParent, folderName], folderParent)
  } else {
    run('打包 (zip)', ['zip', '-q', '-r', zipPath, folderName], folderParent)
  }
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

async function main() {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf-8')) as {
    version: string
  }
  const d = new Date()
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  const outName = `claude-code-best-v${pkg.version}-friend-${stamp}.zip`
  const outAbs = join(ROOT, outName)

  console.log(`仓库: ${ROOT}`)

  run('安装依赖', ['bun', 'install'], ROOT)
  run('构建 dist/', ['bun', 'run', 'build'], ROOT)

  const cli = join(ROOT, 'dist', 'cli.js')
  if (!existsSync(cli)) {
    console.error('错误: 构建后未找到 dist/cli.js')
    process.exit(1)
  }

  const tmpBase = mkdtempSync(join(tmpdir(), 'ccb-friend-'))
  const stageDir = join(tmpBase, 'claude-code-best')
  try {
    cpSync(ROOT, stageDir, { recursive: true, filter: copyPackageFilter })
    Bun.write(join(stageDir, 'FRIEND-README.txt'), FRIEND_README)

    if (existsSync(outAbs)) rmSync(outAbs)
    zipFolder(tmpBase, 'claude-code-best', outAbs)

    const st = statSync(outAbs)
    console.log('')
    console.log(`完成: ${outName} (${formatSize(st.size)})`)
    console.log(`路径: ${outAbs}`)
    console.log('把该 zip 发给 Windows 朋友即可；对方解压后按 FRIEND-README 执行 deploy。')
  } finally {
    rmSync(tmpBase, { recursive: true, force: true })
  }
}

main().catch(e => {
  console.error(e)
  process.exit(1)
})
