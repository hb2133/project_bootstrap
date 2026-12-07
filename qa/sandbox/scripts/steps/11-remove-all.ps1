# 11: remove everything this app installed. The PC must look like the start again, except the user's own npm global folder.
. 'C:\pb\scripts\Common.ps1'
foreach ($Tool in @('node', 'flutter', 'git'))
{
    $Exit = Invoke-Cli "Tool.Reset --Tool=$Tool" "11-reset-$Tool"
    "reset ${Tool}: exit $Exit"
}
$Exit = Invoke-Cli 'Tool.Status' '11-status'
Get-Content "$Results\11-status.stderr.txt" | Where-Object { $_.StartsWith('Missing') -or $_.StartsWith('Ready') }
Show-State 'end'
Check 'no tools and no leftovers in develop' (((Get-Tools).Count -eq 0) -and ((Get-Leftovers).Count -eq 0))
Check 'user PATH has no develop entries' (@(Get-UserPath | Where-Object { $_.StartsWith($Develop) }).Count -eq 0)
Check 'Tool.Status says all three are missing' (@(Get-Content "$Results\11-status.stderr.txt" | Where-Object { $_.StartsWith('Missing') }).Count -eq 3)
Check 'the npm global folder and its PATH entry are kept (user packages)' ((Test-Path (Join-Path $NpmGlobal 'semver.cmd')) -and (Test-OnUserPath $NpmGlobal))
