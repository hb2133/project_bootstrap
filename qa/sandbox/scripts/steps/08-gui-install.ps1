# 08: install Git from the window's tool guide (the install button). The window must keep answering; Git must be installed and on PATH.
. 'C:\pb\scripts\Common.ps1'
$AppId = Get-AppId
$Exit = Invoke-Cli 'Tool.Reset --Tool=git' '08-reset'
Check 'Git removed from the command first' (($Exit -eq 0) -and ((Test-Path (Join-Path $Develop 'git')) -eq $false))

Open-ToolStatus $AppId
Invoke-Recheck $AppId
Close-Popup $AppId
& $WinappExe ui invoke $WebCard -a $AppId 2>&1 | Out-Null
Start-Sleep -Seconds 2
& $WinappExe ui invoke $ElectronCard -a $AppId 2>&1 | Out-Null
Start-Sleep -Seconds 4
$Button = Get-ButtonByLabel (Read-Tree $AppId) $InstallLabel
"install button: $Button"
Check 'the window offers to install Git' ($Button -ne $null)
& $WinappExe ui invoke $Button -a $AppId 2>&1 | Out-Null
$Watch = Watch-App $AppId 120 { (Test-Path (Join-Path $Develop 'git\cmd\git.exe')) -and ((Get-Leftovers).Count -eq 0) -and (Test-OnUserPath (Join-Path $Develop 'git\cmd')) }
Start-Sleep -Seconds 3
Save-Screenshot $AppId '08-after-install'
"samples $($Watch.Samples), not responding $($Watch.NotResponding)"
Check 'window kept answering' ($Watch.NotResponding -eq 0)
Check 'Git installed from the window, on PATH, no leftovers' ((Test-Path (Join-Path $Develop 'git\cmd\git.exe')) -and (Test-OnUserPath (Join-Path $Develop 'git\cmd')) -and ((Get-Leftovers).Count -eq 0))
