# 09: start installing Git from the window and close the window while it downloads. It must cancel, clean up and exit by itself.
. 'C:\pb\scripts\Common.ps1'
$AppId = Get-AppId
$Exit = Invoke-Cli 'Tool.Reset --Tool=git' '09-reset'

Open-ToolStatus $AppId
Invoke-Recheck $AppId
Close-Popup $AppId
& $WinappExe ui invoke $WebCard -a $AppId 2>&1 | Out-Null
Start-Sleep -Seconds 2
& $WinappExe ui invoke $ElectronCard -a $AppId 2>&1 | Out-Null
Start-Sleep -Seconds 4
$Button = Get-ButtonByLabel (Read-Tree $AppId) $InstallLabel
& $WinappExe ui invoke $Button -a $AppId 2>&1 | Out-Null
for ($Tick = 0; $Tick -lt 100; $Tick += 1)
{
    if (@(Get-Leftovers | Where-Object { $_.StartsWith('.git-install-') }).Count -gt 0) { break }
    Start-Sleep -Milliseconds 200
}
Start-Sleep -Seconds 2
$Downloading = @(Get-Leftovers | Where-Object { $_.StartsWith('.git-install-') }).Count -gt 0
$Closed = (Get-Process -Id $AppId).CloseMainWindow()
$ExitAfter = Wait-AppExit $AppId 60
"closed: $Closed, app exited after about $ExitAfter s"
Show-State 'after close during install'
Check 'the install was running when the window closed' $Downloading
Check 'app exited by itself' ($ExitAfter -ge 0)
Check 'install cancelled: no Git, no PATH entry, no leftovers' (((Test-Path (Join-Path $Develop 'git')) -eq $false) -and ((Test-OnUserPath (Join-Path $Develop 'git\cmd')) -eq $false) -and ((Get-Leftovers).Count -eq 0))
Check 'no app process and nothing running from develop' (((Get-Process project-bootstrap -ErrorAction SilentlyContinue | Measure-Object).Count -eq 0) -and ((Get-Process | Where-Object { $_.Path -ne $null -and $_.Path.StartsWith($Develop) } | Measure-Object).Count -eq 0))
