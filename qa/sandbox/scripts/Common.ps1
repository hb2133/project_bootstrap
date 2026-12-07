# Shared helpers for the steps. Every step dot-sources this file. Keep it ASCII (see runner.ps1).
$env:WINAPP_CLI_TELEMETRY_OPTOUT = '1'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Results = 'C:\pb\results'
$Develop = Join-Path $env:USERPROFILE 'develop'
$NpmGlobal = Join-Path $env:APPDATA 'npm'
$WinappExe = 'C:\pb\winapp\x\winapp.exe'

# Screen labels the steps find buttons by. They are the Korean texts of src/core/localization/Strings.ts, built from code points.
# When one of those texts changes, change it here too.
$ToolStatusLabel = -join @([char]0xB3C4, [char]0xAD6C, ' ', [char]0xC0C1, [char]0xD0DC)                    # Dock.ToolStatus
$RemoveLabel = -join @([char]0xC9C0, [char]0xC6B0, [char]0xAE30)                                            # ToolStatus.Reset, ToolStatus.ConfirmAction, end of ConfirmTitle
$RecheckLabel = -join @([char]0xB2E4, [char]0xC2DC, ' ', [char]0xD655, [char]0xC778)                        # ToolStatus.Recheck
$InstallLabel = -join @([char]0xC124, [char]0xCE58)                                                         # Tools.Install
$WebCard = -join @([char]0xC6F9, ' ', [char]0xC571, ' Next.js')                                             # Types.WebApp and the type's label
$ElectronCard = -join @([char]0xB370, [char]0xC2A4, [char]0xD06C, [char]0xD1B1, ' ', [char]0xC571, ' Electron')  # Types.DesktopApp and the type's label

function Check($Label, $Condition)
{
    if ($Condition) { "PASS: $Label" } else { "FAIL: $Label" }
}

function Get-Cmd { return (Get-Content 'C:\pb\installed-cmd.txt').Trim() }

function Invoke-Cli($Arguments, $Name)
{
    $Cmd = Get-Cmd
    cmd.exe /c "`"$Cmd`" call $Arguments --standalone > $Results\$Name.json 2> $Results\$Name.stderr.txt"
    return $LASTEXITCODE
}

function Get-UserPath { return @([Environment]::GetEnvironmentVariable('Path', 'User') -split ';' | Where-Object { $_ -ne '' }) }
function Test-OnUserPath($Folder) { return (Get-UserPath) -contains $Folder }
function Get-Leftovers { return @(Get-ChildItem $Develop -Force -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name.StartsWith('.') } | ForEach-Object { $_.Name }) }
function Get-Tools { return @(Get-ChildItem $Develop -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name.StartsWith('.') -eq $false } | ForEach-Object { $_.Name }) }

function Start-App
{
    $Exe = (Get-Content 'C:\pb\installed-exe.txt').Trim()
    $Process = Start-Process -FilePath $Exe -PassThru
    Set-Content -Path 'C:\pb\app-pid.txt' -Value $Process.Id -Encoding ascii
    Start-Sleep -Seconds 8
    return $Process.Id
}

function Get-AppId { return [int](Get-Content 'C:\pb\app-pid.txt').Trim() }
# 32 levels: with the window's default title bar (no custom title bar drawn by the app) the buttons sit deeper than 16.
function Read-Tree($AppId) { return @(& $WinappExe ui inspect -a $AppId -d 32 2>&1 | ForEach-Object { "$_" }) }

# The remove button of a tool row. It is an icon-only button named "<tool> <remove>" (Node.js, Flutter SDK, Git).
function Get-RowButton($Tree, $ToolName)
{
    foreach ($Line in $Tree)
    {
        if ($Line -match "^\s*(btn-\S+) Button `"$ToolName $RemoveLabel`"") { return $Matches[1] }
    }
    return $null
}

function Get-ConfirmButton($Tree)
{
    $Inside = $false
    foreach ($Line in $Tree)
    {
        if ($Line -match '^\s*win-\S+ Window "') { $Inside = $Line -match "Window `"[^`"]* $RemoveLabel`"" }
        if ($Inside -and $Line -match "^\s*(btn-\S+) Button `"$RemoveLabel`"") { return $Matches[1] }
    }
    return $null
}

function Get-ButtonByLabel($Tree, $Label)
{
    foreach ($Line in $Tree) { if ($Line -match "^\s*(btn-\S+) Button `"$Label`"") { return $Matches[1] } }
    return $null
}

function Open-ToolStatus($AppId)
{
    # The first start after install can draw the page later than Start-App's wait. Pressing before the button exists does nothing.
    $Started = Get-Date
    while ((((Get-Date) - $Started).TotalSeconds -lt 30) -and ((Get-ButtonByLabel (Read-Tree $AppId) $ToolStatusLabel) -eq $null)) { Start-Sleep -Milliseconds 500 }
    & $WinappExe ui invoke $ToolStatusLabel -a $AppId 2>&1 | Out-Null
    Start-Sleep -Seconds 6
}

function Invoke-Recheck($AppId)
{
    & $WinappExe ui invoke $RecheckLabel -a $AppId 2>&1 | Out-Null
    Start-Sleep -Seconds 6
}

function Close-Popup($AppId)
{
    & $WinappExe ui send-keys escape -a $AppId 2>&1 | Out-Null
    Start-Sleep -Seconds 2
}

# Wait until the window is not checking (the recheck button shows its idle label). Row buttons are disabled while it checks.
function Wait-Idle($AppId, $Seconds)
{
    $Started = Get-Date
    while (((Get-Date) - $Started).TotalSeconds -lt $Seconds)
    {
        if ((Get-ButtonByLabel (Read-Tree $AppId) $RecheckLabel) -ne $null) { return [int]((Get-Date) - $Started).TotalSeconds }
        Start-Sleep -Milliseconds 500
    }
    return -1
}

# Press the row's remove button, then the remove button of the confirm window.
function Remove-Row($AppId, $ToolName)
{
    $Idle = Wait-Idle $AppId 120
    "  window idle after about $Idle s"
    $Row = Get-RowButton (Read-Tree $AppId) $ToolName
    "  row button for ${ToolName}: $Row"
    & $WinappExe ui invoke $Row -a $AppId 2>&1 | Out-Null
    $Confirm = $null
    for ($Try = 0; ($Try -lt 20) -and ($Confirm -eq $null); $Try += 1)
    {
        Start-Sleep -Milliseconds 500
        $Confirm = Get-ConfirmButton (Read-Tree $AppId)
    }
    "  confirm button: $Confirm"
    if ($Confirm -eq $null) { (Read-Tree $AppId) | Where-Object { $_ -match '^\s*win-' } | ForEach-Object { "  window line: $_" }; return }
    & $WinappExe ui click $Confirm -a $AppId 2>&1 | Out-Null
}

function Get-TreeText($AppId) { return (Read-Tree $AppId) -join "`n" }

function Save-Screenshot($AppId, $Name) { & $WinappExe ui screenshot -a $AppId -o (Join-Path $Results "$Name.png") 2>&1 | Out-Null }

# Sample the app every half second while Work runs or for Seconds; count how often the window did not answer.
function Watch-App($AppId, $Seconds, $StopWhen)
{
    $NotResponding = 0
    $Samples = 0
    for ($Tick = 0; $Tick -lt ($Seconds * 2); $Tick += 1)
    {
        $Main = Get-Process -Id $AppId -ErrorAction SilentlyContinue
        if ($Main -eq $null) { break }
        $Samples += 1
        if ($Main.Responding -eq $false) { $NotResponding += 1 }
        if ($StopWhen -ne $null -and (& $StopWhen)) { break }
        Start-Sleep -Milliseconds 500
    }
    return [pscustomobject]@{ Samples = $Samples; NotResponding = $NotResponding }
}

function Wait-AppExit($AppId, $Seconds)
{
    for ($Tick = 0; $Tick -lt ($Seconds * 2); $Tick += 1)
    {
        if ((Get-Process -Id $AppId -ErrorAction SilentlyContinue) -eq $null) { return $Tick / 2 }
        Start-Sleep -Milliseconds 500
    }
    return -1
}

function Kill-Command($Word)
{
    Get-CimInstance Win32_Process -Filter "Name = 'project-bootstrap.exe'" | Where-Object { $_.CommandLine.Contains($Word) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
}

function Wait-LogLine($Log, $Text, $Seconds)
{
    for ($Tick = 0; $Tick -lt ($Seconds * 5); $Tick += 1)
    {
        if ((Test-Path $Log) -and ((Get-Content $Log -Raw -ErrorAction SilentlyContinue) -ne $null) -and (Get-Content $Log -Raw).Contains($Text)) { return $true }
        Start-Sleep -Milliseconds 200
    }
    return $false
}

function Show-State($Label)
{
    "  [$Label] tools=[$((Get-Tools) -join ',')] leftovers=[$((Get-Leftovers) -join ',')] userPATH=[$((Get-UserPath) -join ';')]"
}
