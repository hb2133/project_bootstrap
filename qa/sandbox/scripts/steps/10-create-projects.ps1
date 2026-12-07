# 10: create one project of each type from the command, each add-on at least once. PASS means the run finished (exit 0, Ok).
# Warnings (work the generator could not finish, AgentWorks/GENERATION_WARNINGS.md in the project) are not failures.
# They are listed so that a warning that keeps coming back shows the generator needs a change.
. 'C:\pb\scripts\Common.ps1'

# Earlier steps remove and reinstall tools (09 leaves Git removed). Get what the types need first; a tool that is ready is left as it is.
foreach ($Type in @('electron-desktop', 'flutter-desktop'))
{
    $Exit = Invoke-Cli "Tool.Install --ProjectType=$Type" "10-tools-$Type"
    "tools for ${Type}: exit $Exit"
}

$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
$Work = 'C:\pb\work'
New-Item -ItemType Directory -Force -Path $Work | Out-Null

# Flutter names follow the Dart package rule (lower case and underscores), the others the npm rule.
$Cases = @(
    @{ Name = 'web-app'; Args = '--ProjectType=nodejs-front --Addons=supabase,cloudflare-workers' },
    @{ Name = 'ext-app'; Args = '--ProjectType=wxt-browser-extension --Addons=supabase' },
    @{ Name = 'desk-app'; Args = '--ProjectType=electron-desktop --Addons=supabase' },
    @{ Name = 'flutter_desk'; Args = '--ProjectType=flutter-desktop' },
    @{ Name = 'flutter_mobile'; Args = '--ProjectType=flutter-mobile' }
)

foreach ($Case in $Cases)
{
    $Started = Get-Date
    $Exit = Invoke-Cli "Project.Create $($Case.Args) --Name=$($Case.Name) --Path=$Work" "10-create-$($Case.Name)"
    $Answer = $null

    try { $Answer = Get-Content "$Results\10-create-$($Case.Name).json" -Raw | ConvertFrom-Json } catch { }

    $Warnings = @()

    if (($Answer -ne $null) -and ($Answer.Ok -eq $true)) { $Warnings = @($Answer.Result.Warnings) }

    "$($Case.Name): exit $Exit, $([int]((Get-Date) - $Started).TotalSeconds) s, warnings $($Warnings.Count)"

    if (($Answer -ne $null) -and ($Answer.Ok -eq $false)) { "  error: $($Answer.Error)" }

    # The first three lines of a warning say what it is, what the generator meant to do and why it could not.
    foreach ($Warning in $Warnings) { '  warning: ' + ((@($Warning -split "`n") | Select-Object -First 3) -join ' / ') }

    Check "$($Case.Name) is created ($($Case.Args))" (($Exit -eq 0) -and ($Answer -ne $null) -and ($Answer.Ok -eq $true))
}
