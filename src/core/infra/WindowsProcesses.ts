import path from 'path';
import { RunPowerShell } from '@/core/infra/WindowsPowerShell';

// 돌고 있는 프로세스 가운데, 실행 파일이 그 폴더 아래에 있는 것을 찾는다. Windows에서만 본다.
// 도구를 지우거나 새것으로 바꾸기 전에 쓴다. Windows는 실행 중인 exe가 든 폴더도 이름을 바꿔 주기 때문에, 옮겨 보는 것으로는 알 수 없다 (2026-10-17 확인).
// Scoop과 nvm-windows도 같은 방법(실행 파일 경로의 앞부분)으로 본다. 이름으로 찾으면 다른 방법으로 설치한 같은 이름의 프로그램까지 잡힌다.
// 한계: 실행 파일만 본다. 다른 프로그램이 그 폴더의 파일을 열어 둔 것과, 경로를 읽을 수 없는 프로세스(다른 사용자, 관리자 권한)는 못 본다.

const FolderVariable = 'PROJECT_BOOTSTRAP_PROCESS_FOLDER';
const IsWindows = process.platform === 'win32';

export interface RunningProcess
{
    Id: number;
    // 확장자 없는 이름 (예: node).
    Name: string;
    Path: string;
}

// 경로의 앞부분을 글자 그대로 비교한다. -like는 [ ] 같은 글자를 와일드카드로 읽는다.
// 경로는 프로세스마다 한 번만 읽는다. Path는 읽을 때마다 그 프로세스에 묻는 값이라, 그 사이에 끝난 프로세스는 두 번째에 null이 되어
// 확인 전체가 실패했다 (2026-10-17, 전체 테스트 중 한 번). 읽지 못한 프로세스는 건너뛴다.
const FindScript = `
$folder = [IO.Path]::GetFullPath($env:${FolderVariable}).TrimEnd('\\') + '\\'
$found = @(foreach ($process in Get-Process) {
    try { $processPath = $process.Path } catch { $processPath = $null }
    if ($processPath -and $processPath.StartsWith($folder, [StringComparison]::OrdinalIgnoreCase)) {
        [pscustomobject]@{ Id = $process.Id; Name = $process.ProcessName; Path = $processPath }
    }
})
ConvertTo-Json -InputObject $found -Compress
`;

function IsRunningProcess(Value: unknown): Value is RunningProcess
{
    if (typeof Value !== 'object' || Value === null)
    {
        return false;
    }

    const Item = Value as Record<string, unknown>;

    return typeof Item.Id === 'number' && typeof Item.Name === 'string' && typeof Item.Path === 'string';
}

// 그 폴더 아래의 실행 파일로 돌고 있는 프로세스. 없으면 빈 목록. 확인하지 못하면(PowerShell이 실패하면) 그 까닭을 담은 Error로 끝난다.
export async function FindProcessesUnder(Folder: string): Promise<RunningProcess[]>
{
    if (IsWindows === false)
    {
        return [];
    }

    const Output = await RunPowerShell(FindScript, { [FolderVariable]: path.resolve(Folder) });
    const Parsed: unknown = JSON.parse(Output.trim() === '' ? '[]' : Output);
    const Items = Array.isArray(Parsed) ? Parsed : [Parsed];

    return Items.filter(IsRunningProcess);
}
