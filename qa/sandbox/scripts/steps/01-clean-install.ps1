# 01: a clean sandbox. Check nothing is there yet, install the app from Setup.exe, get winapp (sandbox only).
. 'C:\pb\scripts\Common.ps1'
"user: $(whoami)   os: $((Get-CimInstance Win32_OperatingSystem).Version)   culture: $((Get-Culture).Name)"
Check 'clean start: no develop folder' ((Test-Path $Develop) -eq $false)
Check 'clean start: no node, git, flutter on PATH' ((@('node', 'git', 'flutter') | Where-Object { Get-Command $_ -ErrorAction SilentlyContinue }).Count -eq 0)
Check 'clean start: no APPDATA\npm' ((Test-Path $NpmGlobal) -eq $false)
Show-State 'start'

$Setup = Get-ChildItem 'C:\pb\scripts\setup' -Filter '*Setup.exe' | Select-Object -First 1
$Process = Start-Process -FilePath $Setup.FullName -ArgumentList '--silent' -PassThru -Wait
Start-Sleep -Seconds 15
$Exe = Get-ChildItem $env:LOCALAPPDATA -Recurse -Filter 'project-bootstrap.exe' -ErrorAction SilentlyContinue | Where-Object { $_.FullName.Contains('\app-') } | Select-Object -First 1
$Cmd = Get-ChildItem $env:LOCALAPPDATA -Recurse -Filter 'project-bootstrap.cmd' -ErrorAction SilentlyContinue | Select-Object -First 1
Set-Content -Path 'C:\pb\installed-exe.txt' -Value $Exe.FullName -Encoding ascii
Set-Content -Path 'C:\pb\installed-cmd.txt' -Value $Cmd.FullName -Encoding ascii
"app: $($Exe.FullName)"
Check 'Setup.exe finished' ($Process.ExitCode -eq 0)
Check 'app and its command are installed' (($Exe -ne $null) -and ($Cmd -ne $null))

$Dir = 'C:\pb\winapp'
New-Item -ItemType Directory -Force $Dir | Out-Null
$Zip = Join-Path $Dir 'winappcli-x64.zip'
curl.exe -sSL -o $Zip 'https://github.com/microsoft/winappCli/releases/download/v0.7.1/winappcli-x64.zip'
$Hash = (Get-FileHash $Zip -Algorithm SHA256).Hash.ToLower()
if ($Hash -eq 'd925d1e32cdc320b6d271f653fd2cd3c05b5d7558deb20d1b548bead77900fcf') { Expand-Archive -Path $Zip -DestinationPath (Join-Path $Dir 'x') -Force }
Check 'winapp ready (SHA-256 matches)' (Test-Path $WinappExe)
