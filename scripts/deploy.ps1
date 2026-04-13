# One-shot: bun install -> build -> install CLI shims (no bun link --global on Windows).
# Run from repo root:
#   powershell -ExecutionPolicy Bypass -File .\scripts\deploy.ps1
# Windows: writes ~/.claude-code-best/bin/*.cmd and prepends that dir to user PATH.

$ErrorActionPreference = 'Stop'
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $RepoRoot

Write-Host "==> Repo root: $RepoRoot"

if (-not (Get-Command bun -ErrorAction SilentlyContinue)) {
  Write-Error "bun not found. Install from https://bun.sh"
}

Write-Host "==> bun version: $(bun --version)"
Write-Host "==> bun install..."
bun install
if ($LASTEXITCODE -ne 0) {
  Write-Error "bun install failed."
}

Write-Host "==> bun run build..."
bun run build
if ($LASTEXITCODE -ne 0) {
  Write-Error "bun run build failed"
}

$cli = Join-Path $RepoRoot 'dist\cli.js'
if (-not (Test-Path -LiteralPath $cli)) {
  Write-Error "dist\cli.js missing after build"
}

Write-Host "==> Optional: fix Bun global package.json (for bun link if you use it elsewhere)..."
bun (Join-Path $RepoRoot 'scripts\ensure-bun-global-package.cjs')
$ensureRc = $LASTEXITCODE
if ($ensureRc -ne 0) {
  Write-Warning "ensure-bun-global-package.cjs exited $ensureRc (ignored)."
}

Write-Host "==> Install CLI shims to %USERPROFILE%\.claude-code-best\bin (reliable on Windows)..."
$env:CCB_REPO_ROOT = $RepoRoot
bun (Join-Path $RepoRoot 'scripts\install-cli-shims.cjs')
Remove-Item Env:CCB_REPO_ROOT -ErrorAction SilentlyContinue
if ($LASTEXITCODE -ne 0) {
  Write-Error "install-cli-shims.cjs failed"
}

$shimBin = Join-Path $env:USERPROFILE '.claude-code-best\bin'

function Resolve-Dir([string]$p) {
  try {
    return (Resolve-Path -LiteralPath $p -ErrorAction Stop).Path
  } catch {
    return $null
  }
}

function UserPathHasDir([string]$dirFull) {
  $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
  if ([string]::IsNullOrWhiteSpace($userPath)) {
    return $false
  }
  $want = $dirFull.TrimEnd('\')
  foreach ($seg in $userPath.Split(';')) {
    if ([string]::IsNullOrWhiteSpace($seg)) {
      continue
    }
    $r = Resolve-Dir $seg
    if ($null -ne $r -and $r.TrimEnd('\') -ieq $want) {
      return $true
    }
  }
  return $false
}

Write-Host "==> Ensure shim directory is on user PATH..."
if (-not (Test-Path -LiteralPath $shimBin)) {
  Write-Error "Shim dir missing: $shimBin"
}
$shimBinFull = Resolve-Dir $shimBin
if ($null -eq $shimBinFull) {
  Write-Error "Could not resolve: $shimBin"
}
if (-not (UserPathHasDir $shimBinFull)) {
  $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
  if ($null -eq $userPath) {
    $userPath = ''
  }
  $newUserPath = "$shimBinFull;$userPath".TrimEnd(';')
  [Environment]::SetEnvironmentVariable('Path', $newUserPath, 'User')
  Write-Host "Prepended to user PATH: $shimBinFull"
} else {
  Write-Host "User PATH already contains: $shimBinFull"
}
if ($env:Path -notlike "*$shimBinFull*") {
  $env:Path = "$shimBinFull;$env:Path"
  Write-Host "Prepended to this session PATH."
}

Write-Host ""
Write-Host "------------------------------------------------------------"
Write-Host "Done. Shims call: bun <your-repo>\dist\cli.js"
Write-Host "If you move this repo, re-run deploy.ps1 to refresh shims."
Write-Host ""

$claude = Get-Command claude -ErrorAction SilentlyContinue
if ($null -ne $claude) {
  Write-Host "claude in this session:"
  Write-Host "  $($claude.Source)"
  Write-Host "Try: claude --version"
} else {
  Write-Host "claude still not found. Listing $shimBin :"
  Get-ChildItem -LiteralPath $shimBin -ErrorAction SilentlyContinue | ForEach-Object { Write-Host "  $($_.Name)" }
  Write-Host "Open a NEW terminal, then: claude --version"
}

Write-Host "------------------------------------------------------------"
