<#
Clean-PC check of Project Bootstrap in Windows Sandbox (see README.md in this folder).
Builds Setup.exe with make, installs it in a fresh sandbox, runs scripts\steps in name order there
(real tool installs and removals from the official sources, the window driven by winapp, one new project of each type),
then prints PASS/FAIL per step.

  npm run qa:sandbox
  npm run qa:sandbox -- -NoMake -KeepOpen
  npm run qa:sandbox -- -CreateOnly

  -NoMake           use the Setup.exe already under out\make instead of building it
  -KeepOpen         leave the sandbox open after the run (close its window yourself)
  -CreateOnly       only install the app and the tools, then create one project of each type (skips the window and removal steps)
  -TimeoutMinutes   give up waiting after this many minutes (default 60)

Exit code: 0 when every step ran and nothing failed, 1 when something failed or did not run, 2 when the run could not start.
Keep this file ASCII: Windows PowerShell 5.1 reads a file without BOM in the system code page.
#>
param(
    [switch]$NoMake,
    [switch]$KeepOpen,
    [switch]$CreateOnly,
    [int]$TimeoutMinutes = 60
)

$ErrorActionPreference = 'Stop'
$Repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$SandboxExe = Join-Path $env:SystemRoot 'System32\WindowsSandbox.exe'
$SandboxProcessNames = @('WindowsSandboxRemoteSession', 'WindowsSandboxServer')

function Stop-Run($Message)
{
    Write-Host "ERROR: $Message"
    exit 2
}

function Get-SandboxProcesses { return @(Get-Process -Name $SandboxProcessNames -ErrorAction SilentlyContinue) }

function Read-StepLines($Name)
{
    $File = Join-Path $Results "$Name.out.txt"
    if ((Test-Path $File) -eq $false) { return @() }
    return @(Get-Content -Path $File -Encoding UTF8)
}

# A step that wrote nothing gives no lines; piping that still sends one null, so skip nulls.
function Get-PassLines($Lines) { return @($Lines | Where-Object { ($_ -ne $null) -and $_.StartsWith('PASS:') }) }
function Get-FailLines($Lines) { return @($Lines | Where-Object { ($_ -ne $null) -and ($_.StartsWith('FAIL:') -or $_.StartsWith('RUNNER ERROR')) }) }

# The sandbox's VM process (vmmemWindowsSandbox) can outlive its window, once for over ten minutes (2026-10-17).
# Starting another sandbox meanwhile was not tried, so wait for it to go before starting, and after closing.
function Wait-SandboxVmGone($Seconds)
{
    for ($Tick = 0; $Tick -lt $Seconds; $Tick += 2)
    {
        if (@(Get-Process -Name 'vmmemWindowsSandbox' -ErrorAction SilentlyContinue).Count -eq 0) { return $true }
        Start-Sleep -Seconds 2
    }
    return $false
}

if ((Test-Path $SandboxExe) -eq $false) { Stop-Run 'Windows Sandbox is not enabled on this PC (Windows features > Windows Sandbox, then restart).' }
if ((Get-SandboxProcesses).Count -gt 0) { Stop-Run 'A Windows Sandbox is already running. Only one can run at a time; close it first.' }
if ((Wait-SandboxVmGone 180) -eq $false) { Stop-Run 'The previous Windows Sandbox is still shutting down (vmmemWindowsSandbox). Try again in a few minutes.' }

# 1. The installer to test.
if ($NoMake -eq $false)
{
    Write-Host '== npm run make'
    Push-Location $Repo
    try { cmd.exe /c 'npm run make'; $MakeExit = $LASTEXITCODE } finally { Pop-Location }
    if ($MakeExit -ne 0) { Stop-Run "npm run make failed (exit $MakeExit)." }
}

$Setup = Get-ChildItem (Join-Path $Repo 'out\make\squirrel.windows\x64') -Filter '*Setup.exe' -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if ($Setup -eq $null) { Stop-Run 'No Setup.exe under out\make\squirrel.windows\x64. Run without -NoMake.' }
Write-Host "Setup.exe: $($Setup.FullName) (built $($Setup.LastWriteTime.ToString('yyyy-MM-dd HH:mm')))"

# 2. A fresh work folder. The sandbox maps scripts (read-only) and results. Do not map out\: the sandbox locks it and the next make fails.
$Work = Join-Path $env:TEMP ('pb-sandbox-qa\' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
$Scripts = Join-Path $Work 'scripts'
$Results = Join-Path $Work 'results'
New-Item -ItemType Directory -Force -Path $Scripts, $Results, (Join-Path $Scripts 'setup') | Out-Null
Copy-Item -Path (Join-Path $PSScriptRoot 'scripts\*') -Destination $Scripts -Recurse -Force
Copy-Item -Path $Setup.FullName -Destination (Join-Path $Scripts 'setup')

# -CreateOnly keeps the steps that install the app and the tools and the one that creates the projects.
if ($CreateOnly)
{
    $CreateOnlySteps = @('01-clean-install', '02-cli-install-all', '10-create-projects')
    Get-ChildItem (Join-Path $Scripts 'steps') -Filter '*.ps1' | Where-Object { $CreateOnlySteps -notcontains $_.BaseName } | Remove-Item -Force
}

$StepNames =@(Get-ChildItem (Join-Path $Scripts 'steps') -Filter '*.ps1' | Sort-Object Name | ForEach-Object { $_.BaseName })

$Wsb = Join-Path $Work 'qa.wsb'
$WsbText = @"
<Configuration>
  <Networking>Enable</Networking>
  <MemoryInMB>8192</MemoryInMB>
  <MappedFolders>
    <MappedFolder>
      <HostFolder>$([System.Security.SecurityElement]::Escape($Scripts))</HostFolder>
      <SandboxFolder>C:\pb\scripts</SandboxFolder>
      <ReadOnly>true</ReadOnly>
    </MappedFolder>
    <MappedFolder>
      <HostFolder>$([System.Security.SecurityElement]::Escape($Results))</HostFolder>
      <SandboxFolder>C:\pb\results</SandboxFolder>
      <ReadOnly>false</ReadOnly>
    </MappedFolder>
  </MappedFolders>
  <LogonCommand>
    <Command>powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Minimized -File C:\pb\scripts\runner.ps1</Command>
  </LogonCommand>
</Configuration>
"@
[System.IO.File]::WriteAllText($Wsb, $WsbText)

# 3. Start the sandbox. Remember its processes so that only those are closed at the end.
Write-Host "== Windows Sandbox, $($StepNames.Count) steps (work folder: $Work)"
Start-Process -FilePath $SandboxExe -ArgumentList "`"$Wsb`""
$Started = Get-Date
$OwnIds = @()
for ($Tick = 0; $Tick -lt 60 -and $OwnIds.Count -lt $SandboxProcessNames.Count; $Tick += 1)
{
    Start-Sleep -Seconds 1
    $OwnIds = @(Get-SandboxProcesses | ForEach-Object { $_.Id })
}
if ($OwnIds.Count -eq 0) { Stop-Run 'Windows Sandbox did not start.' }

$Finished = $false
$Problem = $null
try
{
    $Reported = @{}
    $Deadline = $Started.AddMinutes($TimeoutMinutes)

    while ($true)
    {
        foreach ($Name in $StepNames)
        {
            if ($Reported.ContainsKey($Name) -or ((Test-Path (Join-Path $Results "$Name.done")) -eq $false)) { continue }

            $Reported[$Name] = $true
            $Lines = Read-StepLines $Name
            $Elapsed = (Get-Date) - $Started
            Write-Host ('  {0}  PASS {1}  FAIL {2}  ({3:mm\:ss})' -f $Name, (Get-PassLines $Lines).Count, (Get-FailLines $Lines).Count, $Elapsed)
        }

        if (Test-Path (Join-Path $Results 'runner.finished')) { $Finished = $true; break }
        if ((Get-Date) -gt $Deadline) { $Problem = "Gave up after $TimeoutMinutes minutes."; break }
        if (((Get-Date) - $Started).TotalMinutes -gt 10 -and ((Test-Path (Join-Path $Results 'runner.started')) -eq $false)) { $Problem = 'The runner did not start in the sandbox within 10 minutes.'; break }
        if (@(Get-Process -Id $OwnIds -ErrorAction SilentlyContinue).Count -eq 0) { $Problem = 'The sandbox was closed before the run finished.'; break }

        Start-Sleep -Seconds 10
    }
}
finally
{
    if ($KeepOpen)
    {
        Write-Host 'The sandbox is left open (-KeepOpen). Close its window when done.'
    }
    else
    {
        Get-Process -Id $OwnIds -ErrorAction SilentlyContinue | Stop-Process -Force
        if ((Wait-SandboxVmGone 180) -eq $false) { Write-Host 'The sandbox window is closed but its VM is still shutting down; the next run waits for it.' }
    }
}

# 4. Summary, also written to results\summary.txt.
$Pass = 0
$Fail = 0
$NotRun = @()
$Report = @()
foreach ($Name in $StepNames)
{
    $Lines = Read-StepLines $Name
    $StepPass = (Get-PassLines $Lines).Count
    $StepFail = Get-FailLines $Lines
    if ((Test-Path (Join-Path $Results "$Name.done")) -eq $false) { $NotRun += $Name }
    $Pass += $StepPass
    $Fail += $StepFail.Count
    $Report += "$Name  PASS $StepPass  FAIL $($StepFail.Count)"
    foreach ($Line in $StepFail) { $Report += "    $Line" }
}

if ($Problem -ne $null) { $Report += "PROBLEM: $Problem" }
if ($NotRun.Count -gt 0) { $Report += "NOT RUN: $($NotRun -join ', ')" }
$Ok = $Finished -and ($Fail -eq 0) -and ($NotRun.Count -eq 0)
if ($Ok) { $Report += "RESULT: PASS ($Pass checks)" } else { $Report += "RESULT: FAIL ($Pass passed, $Fail failed)" }
$Report += "Details and screenshots: $Results"

Set-Content -Path (Join-Path $Results 'summary.txt') -Value $Report -Encoding UTF8
Write-Host '== Summary'
$Report | ForEach-Object { Write-Host $_ }

if ($Ok) { exit 0 }
exit 1
