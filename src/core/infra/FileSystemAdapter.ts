import fs from 'fs';
import os from 'os';
import path from 'path';

// 매니저가 쓰는 파일 시스템 접근을 한곳에 모은다. Node API는 core/infra 밖으로 새지 않는다.

export function PathExists(TargetPath: string): boolean
{
    return fs.existsSync(TargetPath);
}

export function IsDirectory(TargetPath: string): boolean
{
    return fs.existsSync(TargetPath) && fs.statSync(TargetPath).isDirectory();
}

export function IsFile(TargetPath: string): boolean
{
    return fs.existsSync(TargetPath) && fs.statSync(TargetPath).isFile();
}

export function EnsureDirectory(TargetPath: string): void
{
    // Windows 드라이브 루트는 recursive mkdir도 실패하므로 기존 폴더는 그대로 쓴다.
    if (IsDirectory(TargetPath))
    {
        return;
    }

    fs.mkdirSync(TargetPath, { recursive: true });
}

export function ReadText(TargetPath: string): string
{
    return fs.readFileSync(TargetPath, 'utf-8');
}

// 새로 만드는 파일은 운영체제와 무관하게 LF로 쓴다.
export function WriteText(TargetPath: string, Content: string): void
{
    fs.mkdirSync(path.dirname(TargetPath), { recursive: true });
    fs.writeFileSync(TargetPath, Content, 'utf-8');
}

// 기존 파일을 고칠 때는 줄바꿈을 LF로 맞춰 처리하고, 원래 줄바꿈 방식으로 되돌려 쓴다.
export function EditText(TargetPath: string, Edit: (Content: string) => string): void
{
    const Raw = fs.readFileSync(TargetPath, 'utf-8');
    const UsesCrlf = Raw.includes('\r\n');
    const Edited = Edit(Raw.replace(/\r\n/g, '\n'));

    fs.writeFileSync(TargetPath, UsesCrlf ? Edited.replace(/\n/g, '\r\n') : Edited, 'utf-8');
}

export function ReadTextNormalized(TargetPath: string): string
{
    return fs.readFileSync(TargetPath, 'utf-8').replace(/\r\n/g, '\n');
}

export function CopyFile(SourcePath: string, DestinationPath: string): void
{
    fs.mkdirSync(path.dirname(DestinationPath), { recursive: true });
    fs.copyFileSync(SourcePath, DestinationPath);
}

// 폴더 안의 내용을 대상 폴더에 합친다. 같은 이름의 파일은 덮어쓴다.
export function CopyDirectoryContents(SourceDirectory: string, DestinationDirectory: string): void
{
    fs.mkdirSync(DestinationDirectory, { recursive: true });
    fs.cpSync(SourceDirectory, DestinationDirectory, { recursive: true, force: true });
}

// 폴더 바로 아래의 파일만 복사한다. 하위 폴더는 건드리지 않는다.
export function CopyTopLevelFiles(SourceDirectory: string, DestinationDirectory: string): void
{
    fs.mkdirSync(DestinationDirectory, { recursive: true });

    fs.readdirSync(SourceDirectory, { withFileTypes: true }).forEach((Entry) =>
    {
        if (Entry.isFile())
        {
            fs.copyFileSync(path.join(SourceDirectory, Entry.name), path.join(DestinationDirectory, Entry.name));
        }
    });
}

export function MovePath(SourcePath: string, DestinationPath: string): void
{
    fs.mkdirSync(path.dirname(DestinationPath), { recursive: true });
    fs.renameSync(SourcePath, DestinationPath);
}

// 폴더 안의 것을 다른 폴더 안으로 하나씩 옮기고, 비워진 폴더를 지운다. 같은 이름이 이미 있으면 그 이름을 알리며 멈춘다.
export function MoveDirectoryContents(SourceDirectory: string, DestinationDirectory: string): void
{
    const Names = fs.readdirSync(SourceDirectory);
    const Taken = Names.find((Name) => fs.existsSync(path.join(DestinationDirectory, Name)));

    if (Taken != null)
    {
        throw new Error(`Target path already exists: ${path.join(DestinationDirectory, Taken)}`);
    }

    fs.mkdirSync(DestinationDirectory, { recursive: true });
    Names.forEach((Name) => fs.renameSync(path.join(SourceDirectory, Name), path.join(DestinationDirectory, Name)));
    fs.rmdirSync(SourceDirectory);
}

export function RemoveFile(TargetPath: string): void
{
    fs.rmSync(TargetPath, { force: true });
}

// 폴더와 그 안의 것을 모두 지운다. 없으면 그대로 둔다.
// 도구 폴더는 파일이 수만 개라 몇 초 걸린다 (Flutter SDK 8초). 기다리는 동안 이 프로세스(화면의 메인 프로세스)를 멈추지 않는다.
// 지우지 못한 파일이 있으면 잠깐씩 기다리며 Retries번 다시 해 본다. 0이면 한 번만 해 본다.
export async function RemoveDirectory(TargetPath: string, Retries: number = 5): Promise<void>
{
    await fs.promises.rm(TargetPath, { recursive: true, force: true, maxRetries: Retries, retryDelay: 500 });
}

// 폴더 바로 아래에 있는 것의 이름. 폴더가 없으면 빈 목록.
export function ListDirectory(TargetPath: string): string[]
{
    if (IsDirectory(TargetPath) === false)
    {
        return [];
    }

    return fs.readdirSync(TargetPath);
}

// ParentPath 아래에 Prefix로 시작하는 새 폴더를 만들고 그 경로를 돌려준다. ParentPath가 없으면 만든다.
export function CreateTempDirectory(ParentPath: string, Prefix: string): string
{
    fs.mkdirSync(ParentPath, { recursive: true });

    return fs.mkdtempSync(path.join(ParentPath, Prefix));
}

// TargetPath가 DirectoryPath 안(그 자신 포함)에 있는지. Windows에서는 대소문자를 가리지 않는다.
export function IsInsideDirectory(DirectoryPath: string, TargetPath: string): boolean
{
    let Base = path.resolve(DirectoryPath);
    let Target = path.resolve(TargetPath);

    if (process.platform === 'win32')
    {
        Base = Base.toLowerCase();
        Target = Target.toLowerCase();
    }

    const Relative = path.relative(Base, Target);

    return Relative === '' || (Relative.startsWith('..') === false && path.isAbsolute(Relative) === false);
}

const MoveAttempts = 10;
const MoveRetryDelayMs = 1500;
const MoveRetryCodes = ['EPERM', 'EBUSY', 'EACCES'];

// 폴더나 파일을 옮긴다. 같은 드라이브 안에서 이름만 바꾸는 이동이다.
// 압축을 푼 직후에는 백신이나 색인 프로그램이 파일을 잡고 있어서 이동이 잠깐 거부될 수 있다. 몇 번 다시 시도한다.
export async function MovePathWithRetry(SourcePath: string, DestinationPath: string): Promise<void>
{
    for (let Attempt = 1; ; Attempt += 1)
    {
        try
        {
            fs.renameSync(SourcePath, DestinationPath);
            return;
        }
        catch (Problem)
        {
            const Code = (Problem as NodeJS.ErrnoException).code ?? '';

            if (Attempt >= MoveAttempts || MoveRetryCodes.includes(Code) === false)
            {
                throw Problem;
            }

            await new Promise<void>((Resolve) =>
            {
                setTimeout(Resolve, MoveRetryDelayMs);
            });
        }
    }
}

// "~"로 시작하는 경로를 사용자 홈으로 풀고 절대 경로로 만든다.
export function ResolveUserPath(InputPath: string): string
{
    const Expanded = InputPath === '~' || InputPath.startsWith('~/') || InputPath.startsWith('~\\')
        ? path.join(os.homedir(), InputPath.slice(1))
        : InputPath;

    return path.resolve(Expanded);
}

// 어디서 실행해도 같은 곳을 가리키는 경로인지. "~"로 시작하는 경로도 그렇게 본다.
export function IsAbsolutePath(TargetPath: string): boolean
{
    return TargetPath === '~' || TargetPath.startsWith('~/') || TargetPath.startsWith('~\\') || path.isAbsolute(TargetPath);
}

export function JoinPath(...Parts: string[]): string
{
    return path.join(...Parts);
}

export function ParentDirectory(TargetPath: string): string
{
    return path.dirname(TargetPath);
}

export function BaseName(TargetPath: string): string
{
    return path.basename(TargetPath);
}

// BasePath를 기준으로 한 상대 경로. 운영체제와 무관하게 "/"로 구분한다.
export function RelativePath(BasePath: string, TargetPath: string): string
{
    return path.relative(BasePath, TargetPath).split(path.sep).join('/');
}

// POSIX 구분자로 적힌 상대 경로를 운영체제 경로로 바꿔 붙인다.
export function JoinRelative(BasePath: string, RelativePath: string): string
{
    return path.join(BasePath, ...RelativePath.split('/').filter((Part) => Part !== ''));
}
