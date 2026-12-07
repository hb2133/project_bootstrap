# 03: open the app; removing Node.js while node runs must stop and change nothing, in the window and from the command (JSON keeps the reason).
. 'C:\pb\scripts\Common.ps1'
$AppId = Start-App
Open-ToolStatus $AppId
Save-Screenshot $AppId '03-tool-status'
$Tree = Read-Tree $AppId
Check 'tool status shows a remove button on each of the three tools' (((Get-RowButton $Tree 'Node.js') -ne $null) -and ((Get-RowButton $Tree 'Flutter SDK') -ne $null) -and ((Get-RowButton $Tree 'Git') -ne $null))

$NodeDir = Join-Path $Develop 'nodejs'
$Busy = Start-Process -FilePath (Join-Path $NodeDir 'node.exe') -ArgumentList '-e', '"setInterval(() => {}, 1000)"' -PassThru -WindowStyle Hidden
Start-Sleep -Seconds 2

Remove-Row $AppId 'Node.js'
$Watch = Watch-App $AppId 8 $null
$Tree = Get-TreeText $AppId
Save-Screenshot $AppId '03-in-use'
Check 'window kept answering' ($Watch.NotResponding -eq 0)
Check 'window says the program is running, with its process id' ($Tree.Contains("node ($($Busy.Id))"))
Check 'Node.js folder and PATH entry unchanged' ((Test-Path (Join-Path $NodeDir 'node.exe')) -and (Test-OnUserPath $NodeDir))

$Exit = Invoke-Cli 'Tool.Reset --Tool=node' '03-reset-cli'
$Json = Get-Content "$Results\03-reset-cli.json" -Raw
$Json
Check 'command refuses with exit 1 and the reason in the JSON Error' (($Exit -eq 1) -and $Json.Contains("Programs from that folder are running") -and $Json.Contains("node ($($Busy.Id))"))
Check 'still unchanged after the command' ((Test-Path (Join-Path $NodeDir 'node.exe')) -and (Test-OnUserPath $NodeDir) -and ((Get-Leftovers).Count -eq 0))
Stop-Process -Id $Busy.Id -Force
