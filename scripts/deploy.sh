#!/usr/bin/env bash
# 一键：安装依赖 → 构建 → bun link --global（注册 ccb / claude / claude-code-best）
# 用法：在仓库根目录执行  bash scripts/deploy.sh
# 或：chmod +x scripts/deploy.sh && ./scripts/deploy.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$REPO_ROOT"

echo "==> 仓库根目录: $REPO_ROOT"

if ! command -v bun >/dev/null 2>&1; then
  echo "错误: 未找到 bun。请先安装: https://bun.sh" >&2
  exit 1
fi

echo "==> bun 版本: $(bun --version)"
echo "==> 安装依赖 (bun install)..."
bun install

echo "==> 构建产物 (bun run build)..."
bun run build

if [[ ! -f "$REPO_ROOT/dist/cli.js" ]]; then
  echo "错误: 构建后未找到 dist/cli.js" >&2
  exit 1
fi

echo "==> 修复 Bun 全局 package.json（缺少 name 时 bun link --global 会失败）..."
bun "$REPO_ROOT/scripts/ensure-bun-global-package.cjs"

echo "==> 注册全局命令 (bun link --global)..."
echo "    将提供: claude, ccb, claude-code-best → dist/cli.js"
bun link --global || true

echo "==> 更新 CLI shim（~/.claude-code-best/bin，含本仓库绝对路径）..."
export CCB_REPO_ROOT="$REPO_ROOT"
bun "$REPO_ROOT/scripts/install-cli-shims.cjs"
unset CCB_REPO_ROOT

GLOBAL_HINT="${HOME}/.bun/bin"
SHIM_HINT="${HOME}/.claude-code-best/bin"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "部署完成。"
echo ""
echo "若 claude 未找到，可把 shim 目录放到 PATH 前面，例如:"
echo "  export PATH=\"$SHIM_HINT:$GLOBAL_HINT:\$PATH\""
echo "（bun link 失败时 shim 仍可用；移动仓库后请重新执行本脚本）"
echo ""
echo "或仅使用 Bun 全局 bin:"
echo "  export PATH=\"$GLOBAL_HINT:\$PATH\""
echo "（若使用官方安装脚本安装 Bun，通常已写入 ~/.zshrc / ~/.bashrc）"
echo ""
echo "然后在新终端中运行:"
echo "  claude"
echo ""
echo "注意: 若本机已安装 Anthropic 官方的 claude，全局命令会同名冲突，"
echo "请保证 PATH 中只有一方在前，或改用: ccb"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
