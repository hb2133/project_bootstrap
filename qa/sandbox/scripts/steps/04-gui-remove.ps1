# 04: remove Git from the window (this froze the app before the rework). The window must keep answering and the removal must finish cleanly.
. 'C:\pb\scripts\Common.ps1'
$AppId = Get-AppId
Invoke-Recheck $AppId
$Started = Get-Date
Remove-Row $AppId 'Git'
$Watch = Watch-App $AppId 30 { (Test-Path (Join-Path $Develop 'git')) -eq $false -and (Get-Leftovers).Count -eq 0 -and ((Test-OnUserPath (Join-Path $Develop 'git\cmd')) -eq $false) }
"removal took about $([int]((Get-Date) - $Started).TotalSeconds) s, samples $($Watch.Samples), not responding $($Watch.NotResponding)"
Start-Sleep -Seconds 2
Save-Screenshot $AppId '04-after-remove'
Show-State 'after GUI remove'
Check 'window kept answering' ($Watch.NotResponding -eq 0)
Check 'Git folder gone, PATH entry gone, no leftovers' (((Test-Path (Join-Path $Develop 'git')) -eq $false) -and ((Test-OnUserPath (Join-Path $Develop 'git\cmd')) -eq $false) -and ((Get-Leftovers).Count -eq 0))
Check 'window says it was removed' ((Get-TreeText $AppId).Contains((-join @([char]0xC9C0, [char]0xC6E0, [char]0xC2B5, [char]0xB2C8, [char]0xB2E4, ': Git'))))
