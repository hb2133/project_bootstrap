# 07: the command installs Flutter SDK while the window is open. Removing from another command and from the window must stop with "busy",
# and the window's refresh must not touch the install's temp folder. The install must succeed.
. 'C:\pb\scripts\Common.ps1'
$Cmd = Get-Cmd
$AppId = Start-App
Open-ToolStatus $AppId

$Log = "$Results\07-install.stderr.txt"
$Install = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', "`"$Cmd`" call Tool.Install --ProjectType=flutter-desktop --standalone > $Results\07-install.json 2> $Log" -PassThru -WindowStyle Hidden
$Reached = Wait-LogLine $Log 'Downloaded 10%' 180
$TempBefore = @(Get-Leftovers | Where-Object { $_.StartsWith('.flutter-install-') })
"install temp folder: $($TempBefore -join ',')"

$Exit = Invoke-Cli 'Tool.Reset --Tool=git' '07-reset'
$Json = Get-Content "$Results\07-reset.json" -Raw
Check 'another command is refused with busy (exit 1, reason in JSON)' ($Reached -and ($Exit -eq 1) -and $Json.Contains('Another window or command is installing or removing tools'))

Invoke-Recheck $AppId
Remove-Row $AppId 'Git'
Start-Sleep -Seconds 6
Save-Screenshot $AppId '07-window-busy'
$Busy = -join @([char]0xB2E4, [char]0xB978, ' ', [char]0xCC3D, [char]0xC774, [char]0xB098, ' ', [char]0xBA85, [char]0xB839, [char]0xC5D0, [char]0xC11C)
Check 'the window is refused with busy' ((Get-TreeText $AppId).Contains($Busy))
Check 'Git untouched' (Test-Path (Join-Path $Develop 'git\cmd\git.exe'))
Check 'the window did not touch the running install temp folder' (($TempBefore.Count -eq 1) -and (Test-Path (Join-Path $Develop $TempBefore[0])))

$Install.WaitForExit()
Show-State 'after the install'
Check 'the install finished and succeeded' (($Install.ExitCode -eq 0) -and (Test-Path (Join-Path $Develop 'flutter\bin\flutter.bat')) -and ((Get-Leftovers).Count -eq 0))
Close-Popup $AppId
