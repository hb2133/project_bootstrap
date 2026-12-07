# 06: kill the command in the middle of a removal and of a download (like a crash or power loss). The next Tool.Status must clean up.
. 'C:\pb\scripts\Common.ps1'
$Cmd = Get-Cmd
$NodeDir = Join-Path $Develop 'nodejs'

# Removal killed right after the folder was moved aside.
$Reset = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', "`"$Cmd`" call Tool.Reset --Tool=node --standalone > $Results\06-reset.json 2> $Results\06-reset.stderr.txt" -PassThru -WindowStyle Hidden
for ($Tick = 0; $Tick -lt 1200 -and $Reset.HasExited -eq $false; $Tick += 1)
{
    if (@(Get-Leftovers | Where-Object { $_.StartsWith('.node-remove-') }).Count -gt 0) { break }
    Start-Sleep -Milliseconds 50
}
Kill-Command 'Tool.Reset'
Start-Sleep -Seconds 2
Show-State 'after killing the removal'
Check 'killed removal left something behind (the case to recover)' (@(Get-Leftovers | Where-Object { $_.StartsWith('.node-remove-') }).Count -gt 0)
$Exit = Invoke-Cli 'Tool.Status' '06-status-1'
Show-State 'after Tool.Status'
Check 'Tool.Status removed the leftover and the dangling PATH entry' (((Get-Leftovers).Count -eq 0) -and ((Test-OnUserPath $NodeDir) -eq $false) -and ((Test-Path $NodeDir) -eq $false))

# Download killed at 30 %.
$Log = "$Results\06-install.stderr.txt"
$Install = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', "`"$Cmd`" call Tool.Install --ProjectType=nodejs-front --Git=false --standalone > $Results\06-install.json 2> $Log" -PassThru -WindowStyle Hidden
$Reached = Wait-LogLine $Log 'Downloaded 30%' 120
Kill-Command 'Tool.Install'
Start-Sleep -Seconds 2
Show-State 'after killing the install'
Check 'killed install left its temp folder (the case to recover)' ($Reached -and (@(Get-Leftovers | Where-Object { $_.StartsWith('.node-install-') }).Count -gt 0))
$Exit = Invoke-Cli 'Tool.Status' '06-status-2'
Show-State 'after Tool.Status'
Check 'Tool.Status removed the install temp folder' ((Get-Leftovers).Count -eq 0)

# Put Node.js and Git back.
$Exit = Invoke-Cli 'Tool.Install --ProjectType=electron-desktop' '06-reinstall'
Show-State 'after reinstall'
Check 'reinstall of Node.js and Git succeeded' (($Exit -eq 0) -and (Test-Path (Join-Path $NodeDir 'node.exe')) -and (Test-Path (Join-Path $Develop 'git\cmd\git.exe')))
Check 'the npm global package survived removing and reinstalling Node.js' (Test-Path (Join-Path $NpmGlobal 'semver.cmd'))
