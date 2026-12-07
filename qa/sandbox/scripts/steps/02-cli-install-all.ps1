# 02: install the three tools from the command, then check what a terminal opened from Explorer sees, npm and npx.
. 'C:\pb\scripts\Common.ps1'
$Started = Get-Date
$ElectronExit = Invoke-Cli 'Tool.Install --ProjectType=electron-desktop' '02-install-electron'
"electron-desktop: exit $ElectronExit, $([int]((Get-Date) - $Started).TotalSeconds) s"
$Started = Get-Date
$FlutterExit = Invoke-Cli 'Tool.Install --ProjectType=flutter-desktop' '02-install-flutter'
"flutter-desktop: exit $FlutterExit, $([int]((Get-Date) - $Started).TotalSeconds) s"
Show-State 'after install'
Check 'install for electron-desktop succeeded' ($ElectronExit -eq 0)
Check 'install for flutter-desktop succeeded' ($FlutterExit -eq 0)
Check 'no leftovers' ((Get-Leftovers).Count -eq 0)
Check 'user PATH has the three tools and APPDATA\npm' ((Test-OnUserPath (Join-Path $Develop 'nodejs')) -and (Test-OnUserPath (Join-Path $Develop 'git\cmd')) -and (Test-OnUserPath (Join-Path $Develop 'flutter\bin')) -and (Test-OnUserPath $NpmGlobal))
Check 'APPDATA\npm exists before any global install' (Test-Path $NpmGlobal)
Check 'npmrc in Node.js points at APPDATA\npm' ((Get-Content (Join-Path $Develop 'nodejs\node_modules\npm\npmrc') -Raw).Trim() -eq 'prefix=${APPDATA}\npm')

$Probe = 'C:\pb\probe.cmd'
Remove-Item "$Results\02-explorer-probe.txt" -ErrorAction SilentlyContinue
Set-Content -Path $Probe -Encoding ascii -Value @'
@echo off
(
where node
where git
where flutter
call npx --version
) > C:\pb\results\02-explorer-probe.txt 2>&1
'@
Start-Process explorer.exe -ArgumentList $Probe
Start-Sleep -Seconds 12
$ProbeText = Get-Content "$Results\02-explorer-probe.txt" -Raw -ErrorAction SilentlyContinue
$ProbeText
Check 'a terminal opened from Explorer finds node, git, flutter and runs npx' (($ProbeText -ne $null) -and $ProbeText.Contains('develop\nodejs\node.exe') -and $ProbeText.Contains('develop\git\cmd\git.exe') -and $ProbeText.Contains('develop\flutter\bin\flutter.bat') -and ($ProbeText -match '\n\d+\.\d+\.\d+'))

$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
cmd.exe /c npm install -g --no-fund --no-audit semver 2>&1 | Out-Null
Check 'npm install -g goes to APPDATA\npm' ((Test-Path (Join-Path $NpmGlobal 'semver.cmd')) -and ((Test-Path (Join-Path $Develop 'nodejs\semver.cmd')) -eq $false))
