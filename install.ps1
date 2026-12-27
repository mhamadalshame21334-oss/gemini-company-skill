<#
.SYNOPSIS
  Install and enable Gemini Company Skill v3.0 (2.5D Pixel Campus + 5-Pillar Low-Usage Swarm + 15-Tool MCP + company CLI) on Windows.
#>
param(
  [ValidateSet('gemini', 'antigravity', 'claude', 'cursor', 'windsurf', 'codex', 'all')]
  [string]$Platform = 'gemini',
  [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PluginName = "company"

Write-Host "==> Installing '$PluginName' v3.0.0 (platform: $Platform)" -ForegroundColor Cyan
Write-Host "    Source: $ScriptDir"

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Error "Node.js (>=20) is required. Install Node.js from https://nodejs.org and re-run."
  exit 1
}

if ($DryRun) {
  Write-Host "[dry-run] Would install '$PluginName' v3.0.0 for platform '$Platform' and add company.cmd shim"
  exit 0
}

function Copy-CleanRepo([string]$Dest) {
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $Dest) | Out-Null
  if (Test-Path $Dest) { Remove-Item -Recurse -Force $Dest }
  New-Item -ItemType Directory -Force -Path $Dest | Out-Null
  Get-ChildItem -Path $ScriptDir -Force | Where-Object { $_.Name -notin @('.git', 'node_modules', 'dist') } | ForEach-Object {
    Copy-Item -Path $_.FullName -Destination $Dest -Recurse -Force
  }
}

function Merge-McpJson([string]$CfgPath, [string]$McpScript) {
  $Patch = @"
const fs = require('fs');
const path = require('path');
const [cfgPath, mcpPath] = process.argv.slice(1);
fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
let cfg = {};
if (fs.existsSync(cfgPath)) { try { cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')); } catch { cfg = {}; } }
if (!cfg || typeof cfg !== 'object') cfg = {};
if (!cfg.mcpServers || typeof cfg.mcpServers !== 'object') cfg.mcpServers = {};
cfg.mcpServers['company-office'] = { command: 'node', args: [mcpPath] };
fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
"@
  node -e $Patch $CfgPath $McpScript
}

function Install-CliShim([string]$TargetRepo) {
  $BinDir = Join-Path $env:USERPROFILE ".local\bin"
  New-Item -ItemType Directory -Force -Path $BinDir | Out-Null
  $CliPath = Join-Path $TargetRepo "bin\company.mjs"
  $ShimPath = Join-Path $BinDir "company.cmd"
  "@echo off`r`nnode `"$CliPath`" %*`r`n" | Set-Content -Path $ShimPath -Encoding ASCII
  Write-Host "  [OK] Local CLI shim -> $ShimPath" -ForegroundColor Green
}

function Install-Gemini {
  $ExtDir = Join-Path $env:USERPROFILE ".gemini\extensions\$PluginName"
  $CmdDir = Join-Path $env:USERPROFILE ".gemini\commands"
  Copy-CleanRepo $ExtDir
  New-Item -ItemType Directory -Force -Path $CmdDir | Out-Null
  Copy-Item -Path (Join-Path $ScriptDir "platforms\gemini-company.toml") -Destination (Join-Path $CmdDir "company.toml") -Force
  Merge-McpJson (Join-Path $env:USERPROFILE ".gemini\settings.json") (Join-Path $ExtDir "mcp\company-mcp.mjs")
  Install-CliShim $ExtDir
  Write-Host "  [OK] Gemini CLI extension -> $ExtDir" -ForegroundColor Green
  Write-Host "  [OK] Gemini /company cmd  -> $CmdDir\company.toml" -ForegroundColor Green
}

function Install-Antigravity {
  $ConfigDir = Join-Path $env:USERPROFILE ".gemini\config"
  $TargetDir = Join-Path $ConfigDir "plugins\$PluginName"
  $ConfigFile = Join-Path $ConfigDir "config.json"
  Copy-CleanRepo $TargetDir
  $NodePatch = @"
const fs = require('fs');
const path = require('path');
const [cfgPath, pluginName] = process.argv.slice(1);
fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
let cfg = {};
if (fs.existsSync(cfgPath)) { try { cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')); } catch { cfg = {}; } }
if (!cfg || typeof cfg !== 'object') cfg = {};
if (!cfg.plugins || typeof cfg.plugins !== 'object') cfg.plugins = {};
cfg.plugins[pluginName] = { ...(cfg.plugins[pluginName] || {}), enabled: true };
fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
"@
  node -e $NodePatch $ConfigFile $PluginName
  Install-CliShim $TargetDir
  if (Get-Command agy -ErrorAction SilentlyContinue) { agy plugin install $ScriptDir }
  Write-Host "  [OK] Antigravity plugin -> $TargetDir" -ForegroundColor Green
}

function Install-Claude {
  $PluginDir = Join-Path $env:USERPROFILE ".claude\plugins\$PluginName"
  $SkillDir = Join-Path $env:USERPROFILE ".claude\skills\$PluginName"
  Copy-CleanRepo $PluginDir
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $SkillDir) | Out-Null
  if (Test-Path $SkillDir) { Remove-Item -Recurse -Force $SkillDir }
  Copy-Item -Path (Join-Path $ScriptDir "skills\$PluginName") -Destination $SkillDir -Recurse -Force
  $McpScript = Join-Path $PluginDir "mcp\company-mcp.mjs"
  Merge-McpJson (Join-Path $env:USERPROFILE ".claude.json") $McpScript
  if ($env:APPDATA) {
    Merge-McpJson (Join-Path $env:APPDATA "Claude\claude_desktop_config.json") $McpScript
  }
  Install-CliShim $PluginDir
  Write-Host "  [OK] Claude Code + Desktop -> $SkillDir" -ForegroundColor Green
}

function Install-Cursor {
  $PluginDir = Join-Path $env:USERPROFILE ".cursor\plugins\$PluginName"
  Copy-CleanRepo $PluginDir
  $RulesDir = Join-Path $env:USERPROFILE ".cursor\rules"
  New-Item -ItemType Directory -Force -Path $RulesDir | Out-Null
  Copy-Item -Path (Join-Path $ScriptDir ".cursor\rules\company.mdc") -Destination (Join-Path $RulesDir "company.mdc") -Force
  Merge-McpJson (Join-Path $env:USERPROFILE ".cursor\mcp.json") (Join-Path $PluginDir "mcp\company-mcp.mjs")
  Install-CliShim $PluginDir
  Write-Host "  [OK] Cursor rules + MCP -> $RulesDir\company.mdc" -ForegroundColor Green
}

function Install-Windsurf {
  $PluginDir = Join-Path $env:USERPROFILE ".codeium\windsurf\plugins\$PluginName"
  Copy-CleanRepo $PluginDir
  $MemDir = Join-Path $env:USERPROFILE ".codeium\windsurf\memories"
  New-Item -ItemType Directory -Force -Path $MemDir | Out-Null
  Copy-Item -Path (Join-Path $ScriptDir ".windsurf\rules\company.md") -Destination (Join-Path $MemDir "company.md") -Force
  Merge-McpJson (Join-Path $env:USERPROFILE ".codeium\windsurf\mcp_config.json") (Join-Path $PluginDir "mcp\company-mcp.mjs")
  Install-CliShim $PluginDir
  Write-Host "  [OK] Windsurf rules + MCP -> $MemDir\company.md" -ForegroundColor Green
}

function Install-Codex {
  $SkillDir = Join-Path $env:USERPROFILE ".codex\skills\$PluginName"
  $PluginDir = Join-Path $env:USERPROFILE ".codex\plugins\$PluginName"
  Copy-CleanRepo $PluginDir
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $SkillDir) | Out-Null
  if (Test-Path $SkillDir) { Remove-Item -Recurse -Force $SkillDir }
  Copy-Item -Path (Join-Path $ScriptDir "skills\$PluginName") -Destination $SkillDir -Recurse -Force
  Copy-Item -Path (Join-Path $ScriptDir "AGENTS.md") -Destination (Join-Path $SkillDir "AGENTS.md") -Force
  Install-CliShim $PluginDir
  Write-Host "  [OK] OpenAI Codex skill -> $SkillDir" -ForegroundColor Green
}

switch ($Platform) {
  'gemini' { Install-Gemini }
  'antigravity' { Install-Antigravity }
  'claude' { Install-Claude }
  'cursor' { Install-Cursor }
  'windsurf' { Install-Windsurf }
  'codex' { Install-Codex }
  'all' {
    Install-Gemini
    Install-Antigravity
    Install-Claude
    Install-Cursor
    Install-Windsurf
    Install-Codex
  }
}

Write-Host ""
Write-Host "[install] Done! Ensure %USERPROFILE%\.local\bin is on PATH, then run 'company start' or '/company <goal>'." -ForegroundColor Green
