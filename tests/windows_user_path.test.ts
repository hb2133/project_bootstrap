// 사용자 PATH 등록과 PATH 새로 읽기.
// 실제 PATH(HKCU\Environment) 대신 임시 레지스트리 키에 써 보고, 끝나면 그 키를 지운다.
// "환경이 바뀌었다"는 알림은 실제로 띄우지 않는다. 무엇을 띄우려 했는지만 받아서 본다.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { AddToUserPath, NotifyEnvironmentChange, RefreshProcessPath, RemoveFromUserPath } from '@/core/infra/WindowsUserPath';
import type { DetachedLauncher } from '@/core/infra/WindowsUserPath';

const IsWindows = process.platform === 'win32';
const ScratchSubKey = `Software\\ProjectBootstrapTest\\run-${process.pid}`;
const ScratchKey = `HKCU\\${ScratchSubKey}`;
const Quiet = (): void => undefined;

function Reg(Args: string[]): string
{
    const Result = spawnSync('reg.exe', Args, { encoding: 'utf-8', windowsHide: true });

    return `${Result.stdout ?? ''}${Result.stderr ?? ''}`;
}

function ReadScratchPath(): { Kind: string; Value: string } | null
{
    const Match = /^\s+Path\s+(REG_\w+)\s+(.*)$/im.exec(Reg(['query', ScratchKey, '/v', 'Path']));

    return Match == null ? null : { Kind: Match[1], Value: Match[2].trim() };
}

test('PATH에 없을 때만 끝에 덧붙이고, 값의 종류와 %변수% 표기는 그대로 둔다', { skip: IsWindows === false }, async () =>
{
    try
    {
        Reg(['add', ScratchKey, '/v', 'Path', '/t', 'REG_EXPAND_SZ', '/d', '%USERPROFILE%\\tools;C:\\Existing\\Bin', '/f']);

        await AddToUserPath('C:\\New\\Flutter\\bin', ScratchSubKey, Quiet);
        assert.deepEqual(ReadScratchPath(), {
            Kind: 'REG_EXPAND_SZ',
            Value: '%USERPROFILE%\\tools;C:\\Existing\\Bin;C:\\New\\Flutter\\bin',
        });

        // 같은 폴더는 대소문자나 끝의 \\가 달라도 다시 넣지 않는다.
        await AddToUserPath('C:\\New\\Flutter\\bin', ScratchSubKey, Quiet);
        await AddToUserPath('c:\\existing\\bin\\', ScratchSubKey, Quiet);
        assert.equal(ReadScratchPath()?.Value, '%USERPROFILE%\\tools;C:\\Existing\\Bin;C:\\New\\Flutter\\bin');
    }
    finally
    {
        Reg(['delete', 'HKCU\\Software\\ProjectBootstrapTest', '/f']);
    }
});

test('PATH 값이 없으면 새로 만든다', { skip: IsWindows === false }, async () =>
{
    try
    {
        await AddToUserPath('C:\\New\\Flutter\\bin', ScratchSubKey, Quiet);
        assert.deepEqual(ReadScratchPath(), { Kind: 'REG_EXPAND_SZ', Value: 'C:\\New\\Flutter\\bin' });
    }
    finally
    {
        Reg(['delete', 'HKCU\\Software\\ProjectBootstrapTest', '/f']);
    }
});

test('PATH에서 그 폴더만 빼고, 남은 항목의 순서와 값의 종류와 %변수% 표기는 그대로 둔다', { skip: IsWindows === false }, async () =>
{
    try
    {
        Reg(['add', ScratchKey, '/v', 'Path', '/t', 'REG_EXPAND_SZ', '/d', '%USERPROFILE%\\tools;C:\\New\\Flutter\\bin;C:\\Existing\\Bin', '/f']);

        // 대소문자나 끝의 \\가 달라도 같은 폴더로 본다.
        await RemoveFromUserPath('c:\\new\\flutter\\bin\\', ScratchSubKey, Quiet);
        assert.deepEqual(ReadScratchPath(), { Kind: 'REG_EXPAND_SZ', Value: '%USERPROFILE%\\tools;C:\\Existing\\Bin' });

        // 없는 폴더를 빼라고 하면 아무것도 바꾸지 않는다.
        await RemoveFromUserPath('C:\\Not\\There', ScratchSubKey, Quiet);
        assert.deepEqual(ReadScratchPath(), { Kind: 'REG_EXPAND_SZ', Value: '%USERPROFILE%\\tools;C:\\Existing\\Bin' });
    }
    finally
    {
        Reg(['delete', 'HKCU\\Software\\ProjectBootstrapTest', '/f']);
    }
});

test('따옴표로 감싼 항목도 같은 폴더로 본다', { skip: IsWindows === false }, async () =>
{
    try
    {
        Reg(['add', ScratchKey, '/v', 'Path', '/t', 'REG_EXPAND_SZ', '/d', '"C:\\New\\Flutter\\bin";C:\\Existing\\Bin', '/f']);

        await AddToUserPath('C:\\New\\Flutter\\bin', ScratchSubKey, Quiet);
        assert.equal(ReadScratchPath()?.Value, '"C:\\New\\Flutter\\bin";C:\\Existing\\Bin');

        await RemoveFromUserPath('C:\\New\\Flutter\\bin', ScratchSubKey, Quiet);
        assert.equal(ReadScratchPath()?.Value, 'C:\\Existing\\Bin');
    }
    finally
    {
        Reg(['delete', 'HKCU\\Software\\ProjectBootstrapTest', '/f']);
    }
});

test('슬래시로 적은 항목도 같은 폴더로 본다 (이 프로세스의 PATH와 같은 규칙)', { skip: IsWindows === false }, async () =>
{
    // 이 프로세스의 PATH는 path.normalize로 비교한다. 레지스트리 쪽이 다르게 보면, 맞추기가 빼라고 해도 빠지지 않고 켤 때마다 PowerShell을 띄운다.
    try
    {
        Reg(['add', ScratchKey, '/v', 'Path', '/t', 'REG_EXPAND_SZ', '/d', 'C:/New//Flutter/bin;C:\\Existing\\Bin', '/f']);

        await AddToUserPath('C:\\New\\Flutter\\bin', ScratchSubKey, Quiet);
        assert.equal(ReadScratchPath()?.Value, 'C:/New//Flutter/bin;C:\\Existing\\Bin');

        await RemoveFromUserPath('C:\\New\\Flutter\\bin', ScratchSubKey, Quiet);
        assert.equal(ReadScratchPath()?.Value, 'C:\\Existing\\Bin');
    }
    finally
    {
        Reg(['delete', 'HKCU\\Software\\ProjectBootstrapTest', '/f']);
    }
});

test('PATH가 문자열 값이 아니면 고치지 않고 실패로 알린다', { skip: IsWindows === false }, async () =>
{
    // 다른 프로그램이 넣은 값을 우리 규칙으로 덮어쓰지 않는다 (rustup도 같은 경우에 손대지 않는다).
    try
    {
        Reg(['add', ScratchKey, '/v', 'Path', '/t', 'REG_DWORD', '/d', '7', '/f']);

        await assert.rejects(AddToUserPath('C:\\New\\Flutter\\bin', ScratchSubKey, Quiet), /not a string value/);
        await assert.rejects(RemoveFromUserPath('C:\\New\\Flutter\\bin', ScratchSubKey, Quiet), /not a string value/);
        assert.deepEqual(ReadScratchPath(), { Kind: 'REG_DWORD', Value: '0x7' });
    }
    finally
    {
        Reg(['delete', 'HKCU\\Software\\ProjectBootstrapTest', '/f']);
    }
});

test('PATH를 새로 읽어도 이미 있던 항목의 순서는 바뀌지 않는다', { skip: IsWindows === false }, async () =>
{
    const Original = process.env.PATH ?? '';
    const Kept = ['C:\\ProjectBootstrapFake\\First', 'C:\\ProjectBootstrapFake\\Second'];
    const SystemDirectory = `${process.env.SystemRoot ?? 'C:\\Windows'}\\System32`.toLowerCase();

    try
    {
        process.env.PATH = Kept.join(';');
        await RefreshProcessPath();

        const Refreshed = (process.env.PATH ?? '').split(';');
        const Lowered = Refreshed.map((Entry) => Entry.toLowerCase().replace(/\\+$/, ''));

        assert.deepEqual(Refreshed.slice(0, Kept.length), Kept);
        // 시스템 PATH에 항상 있는 System32가 레지스트리에서 읽혀 뒤에 붙어야 한다.
        assert.ok(Lowered.includes(SystemDirectory), Refreshed.join(';'));
        assert.equal(new Set(Lowered).size, Lowered.length, '중복이 없어야 한다');
    }
    finally
    {
        process.env.PATH = Original;
    }
});

test('등록이 끝난 뒤에 한 번 알린다', { skip: IsWindows === false }, async () =>
{
    // 알림을 받는 시점에 값이 이미 레지스트리에 들어가 있어야 한다. 등록과 알림이 한 묶음이던 때에는 가를 수 없던 순서다.
    const SeenAtNotify: Array<string | undefined> = [];

    try
    {
        await AddToUserPath('C:\\New\\Flutter\\bin', ScratchSubKey, () => SeenAtNotify.push(ReadScratchPath()?.Value));

        assert.deepEqual(SeenAtNotify, ['C:\\New\\Flutter\\bin']);
    }
    finally
    {
        Reg(['delete', 'HKCU\\Software\\ProjectBootstrapTest', '/f']);
    }
});

test('알림이 실패해도 등록은 성공이다', { skip: IsWindows === false }, async () =>
{
    // Windows는 이 알림을 열려 있는 모든 창에 전달하고 답을 기다린다. 응답하지 않는 창이 하나 있으면 수십 초가 걸린다.
    // 등록과 함께 기다렸을 때는, 그런 PC에서 등록이 끝났는데도 시간 초과로 "등록에 실패했습니다"가 나왔다.
    try
    {
        await assert.doesNotReject(() => AddToUserPath('C:\\New\\Flutter\\bin', ScratchSubKey, () =>
        {
            throw new Error('알림을 보내지 못했다');
        }));
        assert.equal(ReadScratchPath()?.Value, 'C:\\New\\Flutter\\bin');
    }
    finally
    {
        Reg(['delete', 'HKCU\\Software\\ProjectBootstrapTest', '/f']);
    }
});

test('알림은 따로 띄우고 끝나기를 기다리지 않는다', { skip: IsWindows === false }, () =>
{
    // 띄운 프로그램이 끝났다고 알려 오지 않아도 바로 돌아와야 한다. 가짜는 끝나지 않는 프로그램이다.
    const Launched: Array<{ Command: string; Args: string[]; Options: Parameters<DetachedLauncher>[2] }> = [];
    let UnrefCount = 0;
    const Launch: DetachedLauncher = (Command, Args, Options) =>
    {
        Launched.push({ Command, Args, Options });

        return { on: () => undefined, unref: () => { UnrefCount += 1; } };
    };

    NotifyEnvironmentChange(Launch);

    assert.equal(Launched.length, 1);
    assert.match(Launched[0].Command, /WindowsPowerShell\\v1\.0\\powershell\.exe$/i);
    assert.ok(Launched[0].Args.includes('-Command'));
    // 없는 변수를 지우는 호출이다. 남는 값 없이 "환경이 바뀌었다"는 알림만 나간다.
    assert.match(Launched[0].Args[Launched[0].Args.length - 1], /SetEnvironmentVariable\('ProjectBootstrapPathRefresh', \$null, 'User'\)/);
    assert.deepEqual(Launched[0].Options, { detached: true, stdio: 'ignore', windowsHide: true });
    assert.equal(UnrefCount, 1, '띄운 프로그램을 붙잡고 있으면 이 프로세스가 끝나지 못한다');
});

test('알림을 띄우지 못해도 예외를 내지 않는다', { skip: IsWindows === false }, () =>
{
    assert.doesNotThrow(() => NotifyEnvironmentChange(() =>
    {
        throw new Error('powershell을 띄우지 못했다');
    }));
});
