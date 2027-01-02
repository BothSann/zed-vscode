# Links the Windows config files in this repo to where each editor reads them.
# Safe to re-run. An existing real file is moved aside to <name>.pre-link first.
# Needs symlink rights: turn on Windows Developer Mode, or run as administrator.
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent

function New-ConfigLink($Source, $Target) {
  $src = (Resolve-Path (Join-Path $repo $Source)).Path
  New-Item -ItemType Directory -Force (Split-Path $Target) | Out-Null
  $old = Get-Item -LiteralPath $Target -Force -ErrorAction SilentlyContinue
  if ($old -and $old.LinkType) { Remove-Item -LiteralPath $Target -Force }
  elseif ($old) {
    $backup = "$Target.pre-link"
    if (Test-Path -LiteralPath $backup) { $backup += '.' + (Get-Date -Format yyyyMMddHHmmss) }
    Move-Item -LiteralPath $Target $backup
  }
  New-Item -ItemType SymbolicLink -Path $Target -Target $src | Out-Null
  "linked $Target -> $Source"
}

foreach ($f in 'settings', 'keymap', 'tasks') { New-ConfigLink "windows/zed/$f.json" "$env:APPDATA\Zed\$f.json" }
foreach ($f in 'settings', 'keybindings', 'tasks') { New-ConfigLink "windows/vscode/$f.json" "$env:APPDATA\Code\User\$f.json" }
New-ConfigLink 'prettier/home.prettierrc' "$HOME\.prettierrc"
if (Test-Path D:\) { New-ConfigLink 'prettier/home.prettierrc' 'D:\.prettierrc' }
New-ConfigLink 'windows/bin/zed-pint.mjs' "$HOME\.local\bin\zed-pint.mjs"
New-ConfigLink 'windows/bin/fmt-js.mjs' "$HOME\.local\bin\fmt-js.mjs"
New-ConfigLink 'windows/claude/format-after-edit.mjs' "$HOME\.claude\hooks\format-after-edit.mjs"

if (-not (Test-Path "$HOME\intelephense\licence.txt")) {
  'NOTE: put your Intelephense key in ~\intelephense\licence.txt (both editors read it)'
}
