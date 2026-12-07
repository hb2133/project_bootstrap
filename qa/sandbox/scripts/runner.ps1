# Runs inside Windows Sandbox at logon (see Start-SandboxQa.ps1, which writes the .wsb).
# Runs every steps\NN-*.ps1 once, in name order. Output of a step goes to results\<name>.out.txt; when it ends, results\<name>.done gets the time.
# results\runner.current names the running step; results\runner.finished is written after the last one.
# Everything inside the sandbox is discarded when it closes. Keep this file ASCII: PowerShell 5.1 reads a file without BOM in the system code page.
$ErrorActionPreference = 'Continue'
$Steps = 'C:\pb\scripts\steps'
$Results = 'C:\pb\results'

Set-Content -Path (Join-Path $Results 'runner.started') -Value (Get-Date -Format o) -Encoding utf8

foreach ($Step in (Get-ChildItem -Path $Steps -Filter '*.ps1' | Sort-Object Name))
{
    $Out = Join-Path $Results ($Step.BaseName + '.out.txt')
    Set-Content -Path (Join-Path $Results 'runner.current') -Value $Step.Name -Encoding utf8

    try
    {
        & $Step.FullName *>&1 | ForEach-Object { "$_" } | Out-File -FilePath $Out -Encoding utf8 -Append
    }
    catch
    {
        "RUNNER ERROR: $_" | Out-File -FilePath $Out -Encoding utf8 -Append
    }

    Set-Content -Path (Join-Path $Results ($Step.BaseName + '.done')) -Value (Get-Date -Format o) -Encoding utf8
}

Set-Content -Path (Join-Path $Results 'runner.finished') -Value (Get-Date -Format o) -Encoding utf8
