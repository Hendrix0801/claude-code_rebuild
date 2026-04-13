#!/usr/bin/env bash
# 薄包装：跨平台一键 build + zip 由 Bun 脚本完成（Mac / Windows 均可 bun run）
cd "$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")/.." && pwd)" && exec bun run scripts/package-for-friend.ts
