# 05: remove Flutter SDK from the window and close the window right away. The app must finish the removal, then exit by itself.
. 'C:\pb\scripts\Common.ps1'
$AppId = Get-AppId
Remove-Row $AppId 'Flutter SDK'
Start-Sleep -Milliseconds 700
$Closed = (Get-Process -Id $AppId).CloseMainWindow()
$WindowGone = $false
for ($Tick = 0; $Tick -lt 10; $Tick += 1) { $Main = Get-Process -Id $AppId -ErrorAction SilentlyContinue; if ($Main -ne $null -and $Main.MainWindowHandle -eq 0) { $WindowGone = $true; break }; Start-Sleep -Milliseconds 200 }
$FlutterStillThere = (Test-Path (Join-Path $Develop 'flutter')) -or (@(Get-Leftovers | Where-Object { $_.StartsWith('.flutter-remove-') }).Count -gt 0)
$StillAliveWhileRemoving = ((Get-Process -Id $AppId -ErrorAction SilentlyContinue) -ne $null) -and $FlutterStillThere
$ExitAfter = Wait-AppExit $AppId 60
"window closed: $Closed, gone: $WindowGone, app exited after about $ExitAfter s"
Show-State 'after close during remove'
Check 'window closed at once and the app stayed while removing' ($WindowGone -and $StillAliveWhileRemoving)
Check 'app exited by itself after the removal' ($ExitAfter -ge 0)
Check 'Flutter SDK folder gone, PATH entry gone, no leftovers' (((Test-Path (Join-Path $Develop 'flutter')) -eq $false) -and ((Test-OnUserPath (Join-Path $Develop 'flutter\bin')) -eq $false) -and ((Get-Leftovers).Count -eq 0))
Check 'no app process left' ((Get-Process project-bootstrap -ErrorAction SilentlyContinue | Measure-Object).Count -eq 0)
