import { spawn } from 'child_process';
import path from 'path';
import { ResolvePowerShell, RunPowerShell } from '@/core/infra/WindowsPowerShell';

// Windows 사용자 PATH를 읽고 고친다. 다른 운영체제에서는 아무 일도 하지 않는다.
// 레지스트리 값에는 한글 경로가 있을 수 있어서, 출력 인코딩을 정할 수 있는 PowerShell로 다룬다 (WindowsPowerShell.ts).
// PATH 항목이 같은지는 변수를 펼치고, 감싼 따옴표와 끝의 \를 떼고, 대소문자를 가리지 않고 본다.

const IsWindows = process.platform === 'win32';
const EntryVariable = 'PROJECT_BOOTSTRAP_PATH_ENTRY';
const SubKeyVariable = 'PROJECT_BOOTSTRAP_PATH_SUBKEY';
const UserEnvironmentSubKey = 'Environment';
// 사용자 PATH가 문자열 값이 아니면 고치지 않고 이 코드로 끝난다. 다른 프로그램이 넣은 값을 바꾸지 않는다.
const NotStringExitCode = 3;

const ReadPathsScript = `
$values = @()
foreach ($location in @('HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment', 'HKCU:\\Environment'))
{
    $key = Get-Item -LiteralPath $location -ErrorAction SilentlyContinue
    if ($key -and ($key.GetValueNames() -contains 'Path'))
    {
        $values += [string]$key.GetValue('Path', '', 'DoNotExpandEnvironmentNames')
    }
}
ConvertTo-Json -InputObject $values -Compress
`;

// 같은 폴더인지 보는 규칙. 위의 설명과 같다. 아래의 NormalizeEntry(이 프로세스의 PATH)와 같은 답을 내야 한다.
// 드라이브부터 적은 경로는 GetFullPath로 슬래시 방향, 겹친 구분자, . 과 .. 을 정리한다 (path.normalize와 같다). 정리하지 못하는 값은 그대로 비교한다.
const NormalizeScript = `
$normalize = {
    param($entry)
    $value = [Environment]::ExpandEnvironmentVariables($entry.Trim().Trim('"'))
    if ([IO.Path]::IsPathRooted($value)) { try { $value = [IO.Path]::GetFullPath($value) } catch { } }
    else { $value = $value.Replace('/', '\\') }
    $value.TrimEnd('\\').ToLowerInvariant()
}
`;

// 값이 문자열(REG_SZ, REG_EXPAND_SZ)이 아니면 고치지 않고 멈춘다.
const RequireStringScript = `
function Test-StringKind($kind)
{
    return $kind -eq [Microsoft.Win32.RegistryValueKind]::String -or $kind -eq [Microsoft.Win32.RegistryValueKind]::ExpandString
}
`;

// 값의 종류(REG_SZ / REG_EXPAND_SZ)와 %변수% 표기를 그대로 두고, 없을 때만 끝에 덧붙인다.
const AddPathScript = `${NormalizeScript}${RequireStringScript}
$target = $env:${EntryVariable}
$key = [Microsoft.Win32.Registry]::CurrentUser.CreateSubKey($env:${SubKeyVariable})
$kind = [Microsoft.Win32.RegistryValueKind]::ExpandString
$current = ''
if ($key.GetValueNames() -contains 'Path')
{
    $kind = $key.GetValueKind('Path')
    if ((Test-StringKind $kind) -eq $false)
    {
        $key.Close()
        [Console]::Error.WriteLine("The user PATH is not a string value ($kind). It was left as it is.")
        exit ${NotStringExitCode}
    }
    $current = [string]$key.GetValue('Path', '', 'DoNotExpandEnvironmentNames')
}
$wanted = & $normalize $target
$found = $false
foreach ($entry in $current.Split(';'))
{
    if ($entry.Trim() -ne '' -and (& $normalize $entry) -eq $wanted) { $found = $true }
}
if ($found -eq $false)
{
    $updated = if ($current.Trim() -ne '') { $current.TrimEnd(';') + ';' + $target } else { $target }
    $key.SetValue('Path', $updated, $kind)
}
$key.Close()
`;

// 값의 종류(REG_SZ / REG_EXPAND_SZ)와 남은 항목의 %변수% 표기, 순서를 그대로 두고, 같은 폴더를 가리키는 항목만 뺀다. 없으면 그대로 둔다.
const RemovePathScript = `${NormalizeScript}${RequireStringScript}
$target = $env:${EntryVariable}
$key = [Microsoft.Win32.Registry]::CurrentUser.CreateSubKey($env:${SubKeyVariable})
if ($key.GetValueNames() -contains 'Path')
{
    $kind = $key.GetValueKind('Path')
    if ((Test-StringKind $kind) -eq $false)
    {
        $key.Close()
        [Console]::Error.WriteLine("The user PATH is not a string value ($kind). It was left as it is.")
        exit ${NotStringExitCode}
    }
    $current = [string]$key.GetValue('Path', '', 'DoNotExpandEnvironmentNames')
    $wanted = & $normalize $target
    $kept = @()
    $removed = $false
    foreach ($entry in $current.Split(';'))
    {
        if ($entry.Trim() -ne '' -and (& $normalize $entry) -eq $wanted) { $removed = $true } else { $kept += $entry }
    }
    if ($removed)
    {
        $key.SetValue('Path', ($kept -join ';'), $kind)
    }
}
$key.Close()
`;

// 탐색기와 새로 여는 터미널이 바뀐 PATH를 다시 읽도록 알린다. 없는 변수를 지우는 호출이라 남는 값은 없다.
// Windows는 이 알림을 열려 있는 모든 창에 차례로 전달하고 답을 기다린다. 응답하지 않는 창이 있으면 수십 초가 걸린다.
const NotifyEnvironmentChangeScript = `
[Environment]::SetEnvironmentVariable('ProjectBootstrapPathRefresh', $null, 'User')
`;

function ExpandVariables(Value: string): string
{
    return Value.replace(/%([^%]+)%/g, (Whole: string, Name: string) => process.env[Name] ?? Whole);
}

function NormalizeEntry(Entry: string): string
{
    return path.normalize(ExpandVariables(Entry.trim().replace(/^"(.*)"$/, '$1'))).replace(/[\\/]+$/, '').toLowerCase();
}

async function ReadRegistryPathEntries(): Promise<string[]>
{
    let Output = '';

    try
    {
        Output = await RunPowerShell(ReadPathsScript, {});
    }
    catch
    {
        return [];
    }

    if (Output.trim() === '')
    {
        return [];
    }

    try
    {
        const Parsed: unknown = JSON.parse(Output);
        const Values = Array.isArray(Parsed) ? Parsed : [Parsed];

        return Values
            .filter((Value): Value is string => typeof Value === 'string')
            .flatMap((Value) => Value.split(';'))
            .map((Entry) => ExpandVariables(Entry.trim()))
            .filter((Entry) => Entry !== '');
    }
    catch
    {
        return [];
    }
}

// 환경 변수가 가리키는 폴더 아래의 경로. 그 환경 변수가 없으면 null.
export function ResolveEnvironmentPath(BaseVariable: string, Segments: string[]): string | null
{
    const Base = process.env[BaseVariable];

    if (Base == null || Base === '')
    {
        return null;
    }

    return path.join(Base, ...Segments);
}

// 이 프로세스의 PATH에 그 폴더가 있는지. 레지스트리를 읽지 않는다 (PowerShell을 띄우지 않는다).
// 이 프로세스의 PATH는 켤 때 받은 것에, 이 프로세스가 등록하거나 다시 읽은 것이 더해진 것이다.
export function IsOnProcessPath(Directory: string): boolean
{
    const Wanted = NormalizeEntry(path.resolve(Directory));

    return (process.env.PATH ?? '').split(';').some((Entry) => Entry.trim() !== '' && NormalizeEntry(Entry) === Wanted);
}

// 앱을 켠 뒤에 설치한 도구도 찾을 수 있도록, 이 프로세스의 PATH에 레지스트리의 PATH를 덧붙인다.
// 이미 있는 항목의 순서는 바꾸지 않는다. 레지스트리를 읽지 못하면 아무것도 바꾸지 않는다.
export async function RefreshProcessPath(): Promise<void>
{
    if (IsWindows === false)
    {
        return;
    }

    const Registered = await ReadRegistryPathEntries();
    const Entries = (process.env.PATH ?? '').split(';').filter((Entry) => Entry.trim() !== '');
    const Seen = new Set(Entries.map(NormalizeEntry));

    Registered.forEach((Entry) =>
    {
        const Normalized = NormalizeEntry(Entry);

        if (Seen.has(Normalized) === false)
        {
            Seen.add(Normalized);
            Entries.push(Entry);
        }
    });

    process.env.PATH = Entries.join(';');
}

// 따로 띄운 프로그램에서 이 모듈이 쓰는 부분. 테스트는 실제로 띄우지 않고 무엇을 띄우려 했는지만 받는다.
export interface DetachedProcess
{
    on(Event: 'error', Listener: (Problem: Error) => void): unknown;
    unref(): void;
}

export type DetachedLauncher = (
    Command: string,
    Args: string[],
    Options: { detached: boolean; stdio: 'ignore'; windowsHide: boolean },
) => DetachedProcess;

const LaunchDetached: DetachedLauncher = (Command, Args, Options) => spawn(Command, Args, Options);

// 환경 변수가 바뀌었다고 Windows에 알린다. 끝나기를 기다리지 않는다.
// 알림이 늦거나 실패해도 등록은 이미 끝난 뒤다. 잃는 것은 이미 열려 있던 터미널이 새 PATH를 바로 보지 못하는 것뿐이다.
// 기다렸을 때는, 응답하지 않는 창이 하나 있는 PC에서 등록이 끝났는데도 시간 초과로 실패라고 알렸다.
export function NotifyEnvironmentChange(Launch: DetachedLauncher = LaunchDetached): void
{
    if (IsWindows === false)
    {
        return;
    }

    try
    {
        const Child = Launch(
            ResolvePowerShell(),
            ['-NoProfile', '-NonInteractive', '-Command', NotifyEnvironmentChangeScript],
            { detached: true, stdio: 'ignore', windowsHide: true },
        );

        Child.on('error', () => undefined);
        Child.unref();
    }
    catch
    {
        // 알림은 되면 좋은 일이다. 실패해도 등록 결과는 바뀌지 않는다.
    }
}

// 등록과 빼기가 끝난 뒤에 알린다. 알림이 실패해도 결과는 바뀌지 않는다.
function NotifyQuietly(Notify: () => void): void
{
    try
    {
        Notify();
    }
    catch
    {
        // 알림을 보내지 못해도 값은 이미 바뀌었다.
    }
}

// 폴더를 사용자 PATH에 등록하고, 이 프로세스의 PATH에도 넣는다.
// RegistrySubKey는 테스트에서 실제 PATH 대신 임시 키에 써 보기 위한 값이다. notify도 테스트에서 바꿔 끼운다.
export async function AddToUserPath(
    Directory: string,
    RegistrySubKey: string = UserEnvironmentSubKey,
    Notify: () => void = NotifyEnvironmentChange,
): Promise<void>
{
    if (IsWindows === false)
    {
        return;
    }

    const Target = path.resolve(Directory);

    try
    {
        await RunPowerShell(AddPathScript, { [EntryVariable]: Target, [SubKeyVariable]: RegistrySubKey });
    }
    catch (Problem)
    {
        throw new Error(`Could not add the entry to the user PATH: ${Target} (${DescribeProblem(Problem)})`);
    }

    // 등록은 여기서 끝났다. 알림은 그 뒤의 일이다.
    NotifyQuietly(Notify);

    if (RegistrySubKey !== UserEnvironmentSubKey)
    {
        return;
    }

    const Entries = (process.env.PATH ?? '').split(';').filter((Entry) => Entry.trim() !== '');

    if (Entries.map(NormalizeEntry).includes(NormalizeEntry(Target)) === false)
    {
        process.env.PATH = [Target, ...Entries].join(';');
    }
}

// 폴더를 사용자 PATH에서 빼고, 이 프로세스의 PATH에서도 뺀다. 사용자 PATH에 없으면 아무것도 바꾸지 않는다.
// 시스템 PATH는 건드리지 않는다. RegistrySubKey와 Notify는 AddToUserPath와 같이 테스트에서 바꿔 끼운다.
export async function RemoveFromUserPath(
    Directory: string,
    RegistrySubKey: string = UserEnvironmentSubKey,
    Notify: () => void = NotifyEnvironmentChange,
): Promise<void>
{
    if (IsWindows === false)
    {
        return;
    }

    const Target = path.resolve(Directory);

    try
    {
        await RunPowerShell(RemovePathScript, { [EntryVariable]: Target, [SubKeyVariable]: RegistrySubKey });
    }
    catch (Problem)
    {
        throw new Error(`Could not remove the entry from the user PATH: ${Target} (${DescribeProblem(Problem)})`);
    }

    NotifyQuietly(Notify);

    if (RegistrySubKey !== UserEnvironmentSubKey)
    {
        return;
    }

    const Wanted = NormalizeEntry(Target);

    process.env.PATH = (process.env.PATH ?? '')
        .split(';')
        .filter((Entry) => Entry.trim() !== '' && NormalizeEntry(Entry) !== Wanted)
        .join(';');
}

function DescribeProblem(Problem: unknown): string
{
    if (Problem instanceof Error)
    {
        return Problem.message;
    }

    return String(Problem);
}
